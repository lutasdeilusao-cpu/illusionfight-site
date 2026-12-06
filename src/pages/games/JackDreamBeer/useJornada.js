import { useCallback, useEffect, useRef, useState } from 'react'
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from '../../../lib/supabase'
import { MAX_AUSENCIA, TIPOS_TRANSACAO, VERSAO_SAVE, avancar, migrarEstadoJack, novaPartida, reduzir, restaurarPercurso,
  rotasAssistiveis } from './engine.js'
import { TABELA_SAVES, agoraDoServidor, criarRelogioServidor } from './tempoServidor.js'
import { comparar } from './Vigia'
import { recuperarRascunho } from './recuperacaoSave.js'

const CAMPOS = 'slot,revision,schema_version,clock_at,state'
const BLOCO_AUSENCIA = 30 * 60
const INTERVALO_REPETICAO = 600
const LIMITE_GRAVACAO = 8000
const FILA_DE_GRAVACAO = { current: Promise.resolve() }
const CHAVE_SESSAO = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`

const chaveRascunho = (userId, slot) => `jdb-rascunho:${userId}:${slot}`

function estadoParaGravar(estado) {
  return { ...estado, avisosNivel: {}, resultadosAuto: {}, erro: null, ausencia: null,
    idGravacao: crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-') }
}

function lerRascunho(userId, slot) {
  try { return JSON.parse(sessionStorage.getItem(chaveRascunho(userId, slot)) || 'null') }
  catch { return null }
}

function escreverRascunho(sessao, userId) {
  if (!sessao || sessao.conflito || !userId) return null
  const dados = {
    schema_version: VERSAO_SAVE, revision: sessao.revision + 1,
    clock_at: new Date(sessao.clock).toISOString(),
    state: estadoParaGravar(sessao.estado),
  }
  const rascunho = { dados, idBase: sessao.idGravacao, idEmTransito: sessao.envio?.dados.state.idGravacao }
  try { sessionStorage.setItem(chaveRascunho(userId, sessao.slot), JSON.stringify(rascunho)) }
  catch { /* O servidor continua sendo a fonte do save quando não há armazenamento na aba. */ }
  return dados
}

// O keepalive pode perder a disputa para o autosave em trânsito. O rascunho
// permite recuperar os segundos e ações mais recentes ao recarregar a aba.
function salvarSaindo(sessao, userId) {
  const dados = escreverRascunho(sessao, userId)
  if (!dados || !sessao.revision) return
  let token = null
  try { token = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null')?.access_token } catch { /* sem sessão */ }
  if (!token) return
  const filtro = `user_id=eq.${userId}&slot=eq.${sessao.slot}&revision=eq.${sessao.revision}&schema_version=lte.${VERSAO_SAVE}`
  fetch(`${SUPABASE_URL}/rest/v1/${TABELA_SAVES}?${filtro}`, {
    method: 'PATCH', keepalive: true,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ ...dados, clock_at: 'now' }),
  }).catch(() => {})
}

export const SLOT_ACELERADO = 4
// Save acelerado: o slot de QA do bot ou um save de admin criado com a opção acelerada
const ehAcelerado = sessao => sessao?.slot === SLOT_ACELERADO || sessao?.estado?.acelerada === true

function segundosDecorridos(agora, salvoEm, velocidade = 1) {
  if (!Number.isFinite(salvoEm)) return 0
  const segundos = Math.floor((agora - salvoEm) * velocidade / 1000)
  return Math.min(MAX_AUSENCIA, Math.max(0, segundos))
}

async function avancarEmBlocos(estado, segundos) {
  let avancado = estado
  for (let restante = segundos; restante > 0; restante -= BLOCO_AUSENCIA) {
    avancado = avancar(avancado, Math.min(restante, BLOCO_AUSENCIA))
    if (restante > BLOCO_AUSENCIA) await new Promise(resolve => setTimeout(resolve, 0))
  }
  return avancado
}

export async function restaurar(registro, agora) {
  if (!registro) return { estado: reduzir(novaPartida(), { tipo: 'comecar' }), clock: agora, revision: 0 }
  const salvo = migrarEstadoJack(registro.state, registro.schema_version)
  const tela = salvo.batalha ? 'batalha' : salvo.resultado ? 'resultado'
    : ['intro', 'producao'].includes(salvo.tela) ? salvo.tela
      : salvo.concluidas?.ilha ? 'final' : rotasAssistiveis(salvo).length ? 'automaticas' : 'mapa'
  const estado = restaurarPercurso({ ...novaPartida(), ...salvo, erro: null, tela })
  // O cabeçalho Date tem precisão de segundos. Compara os carimbos na mesma escala.
  const salvoEm = Math.floor(Date.parse(registro.clock_at) / 1000) * 1000
  const segundos = segundosDecorridos(agora, salvoEm)
  const avancado = await avancarEmBlocos(estado, segundos)
  return { estado: { ...avancado, resultadosAuto: {}, ausencia: comparar(estado, avancado) }, clock: agora, revision: registro.revision }
}

export default function useJornada(userId) {
  const [estado, setEstado] = useState(novaPartida)
  const [slot, setSlot] = useState(null)
  const [registros, setRegistros] = useState({})
  const [status, setStatus] = useState('carregando')
  const atual = useRef(null)
  // Fila única do módulo: sair da tela e voltar cria outro hook, mas abrir o save espera a última gravação
  const fila = FILA_DE_GRAVACAO
  const abrindo = useRef(false)

  const carregar = useCallback(async () => {
    if (!userId) return
    setStatus('carregando')
    const { data, error } = await supabase.from(TABELA_SAVES).select(CAMPOS).eq('user_id', userId)
    if (error) {
      setStatus('erroSave')
      return
    }
    setRegistros(Object.fromEntries(data.map(registro => [registro.slot, registro])))
    setStatus(null)
  }, [userId])

  useEffect(() => { carregar() }, [carregar])

  const aplicar = useCallback(acao => {
    const sessao = atual.current
    if (!sessao) return
    sessao.estado = reduzir(sessao.estado, acao)
    setEstado(sessao.estado)
  }, [])

  const retomar = useCallback((sessao, velocidade = 1) => {
    if (!sessao || sessao.conflito || sessao.sincronizando) return sessao?.sincronizando
    const sincronizar = async () => {
      const hora = await agoraDoServidor(supabase, sessao.agora)
      const agora = Math.max(hora, sessao.agora())
      sessao.agora = criarRelogioServidor(agora)
      const segundos = segundosDecorridos(agora, sessao.clock, velocidade)
      if (segundos < 1) return
      sessao.estado = await avancarEmBlocos(sessao.estado, segundos)
      if (segundos > 1) sessao.estado = { ...sessao.estado, resultadosAuto: {} }
      sessao.clock = segundos === MAX_AUSENCIA ? agora : sessao.clock + segundos * 1000 / velocidade
      if (atual.current === sessao) setEstado(sessao.estado)
    }
    sessao.sincronizando = sincronizar().finally(() => { sessao.sincronizando = null })
    return sessao.sincronizando
  }, [])

  const medirTempo = useCallback(sessao => {
    if (!sessao || sessao.conflito || sessao.sincronizando) return sessao?.sincronizando
    const agora = sessao.agora()
    const velocidade = ehAcelerado(sessao) ? sessao.estado.velocidade : 1
    const segundos = segundosDecorridos(agora, sessao.clock, velocidade)
    if (segundos < 1) return
    if (segundos > BLOCO_AUSENCIA) return retomar(sessao, velocidade)
    sessao.clock += segundos * 1000 / velocidade
    sessao.estado = avancar(sessao.estado, segundos)
    if (atual.current === sessao) setEstado(sessao.estado)
  }, [retomar])

  const publicarRegistro = useCallback(async sessao => {
    const avisarPendente = () => {
      if (atual.current === sessao) setStatus('savePendente')
      return false
    }
    if (navigator.onLine === false) return avisarPendente()
    try {
      const sincronizando = medirTempo(sessao)
      if (sincronizando) await sincronizando
      const retentativa = !!sessao.envio
      sessao.envio ??= {
        estado: sessao.estado,
        dados: {
          user_id: userId,
          slot: sessao.slot,
          schema_version: VERSAO_SAVE,
          revision: sessao.revision + 1,
          // O banco resolve o horário e o identificador distingue uma resposta perdida de outro escritor.
          clock_at: 'now',
          state: estadoParaGravar(sessao.estado),
        },
      }
      const { estado, dados } = sessao.envio
      const tabela = supabase.from(TABELA_SAVES)
      const operacao = sessao.revision
        ? tabela.update(dados).eq('user_id', userId).eq('slot', sessao.slot).eq('revision', sessao.revision)
          .lte('schema_version', VERSAO_SAVE)
        : tabela.insert(dados)
      let { data, error } = await operacao.select(CAMPOS).abortSignal(AbortSignal.timeout(LIMITE_GRAVACAO)).maybeSingle()
      if (error && error.code !== '23505') return avisarPendente()
      if (!data && retentativa) {
        const consulta = await supabase.from(TABELA_SAVES).select(CAMPOS).eq('user_id', userId).eq('slot', sessao.slot)
          .abortSignal(AbortSignal.timeout(LIMITE_GRAVACAO)).maybeSingle()
        if (consulta.error) return avisarPendente()
        if (consulta.data?.revision === dados.revision && consulta.data.state?.idGravacao === dados.state.idGravacao) {
          data = consulta.data
        }
      }
      if (!data) {
        sessao.conflito = true
        if (atual.current === sessao) setStatus('conflitoSave')
        return false
      }
      sessao.revision = data.revision
      sessao.idGravacao = data.state.idGravacao
      sessao.envio = null
      if (retentativa && sessao.estado !== estado) sessao.repetir = true
      setRegistros(anteriores => ({ ...anteriores, [sessao.slot]: data }))
      if (!sessao.repetir && atual.current === sessao) setStatus(null)
      return true
    } catch {
      return avisarPendente()
    }
  }, [medirTempo, userId])

  const salvar = useCallback(() => {
    const sessao = atual.current
    if (!sessao) return Promise.resolve(true)
    if (sessao.conflito) return Promise.resolve(false)
    if (sessao.pendente) {
      sessao.repetir = true
      return sessao.pendente
    }
    const gravar = async () => {
      let salvo
      do {
        sessao.repetir = false
        salvo = await publicarRegistro(sessao)
      } while (salvo && sessao.repetir && !sessao.conflito)
      return salvo
    }
    sessao.pendente = fila.current.then(gravar).finally(() => { sessao.pendente = null })
    fila.current = sessao.pendente.catch(() => false)
    return sessao.pendente
  }, [publicarRegistro])

  // novo = { acelerada, velocidade } só ao criar um save (escolha do admin)
  const abrir = async (id, reiniciar = false, novo = null) => {
    if (abrindo.current || !userId) return
    abrindo.current = true
    try {
      await fila.current
      setStatus('carregando')
      const { data, error } = await supabase.from(TABELA_SAVES).select(CAMPOS).eq('user_id', userId).eq('slot', id).maybeSingle()
      if (error) throw error
      if (data?.schema_version > VERSAO_SAVE) throw new Error('Versão de save incompatível')
      const agora = await agoraDoServidor(supabase, () => null)
      // Um save remoto só pode ser reconciliado com outra referência do servidor.
      if (agora === null) throw new Error('Relógio do servidor indisponível')
      const relogio = criarRelogioServidor(agora)
      const rascunho = reiniciar ? null : lerRascunho(userId, id)
      const sessao = await restaurar(reiniciar ? null : recuperarRascunho(data, rascunho, VERSAO_SAVE), agora)
      sessao.idGravacao = data?.state?.idGravacao ?? null
      sessao.agora = relogio
      sessao.revision = data?.revision ?? sessao.revision
      sessao.slot = id
      if ((!data || reiniciar) && novo?.acelerada) sessao.estado = { ...sessao.estado, acelerada: true, velocidade: novo.velocidade }
      if (!ehAcelerado(sessao)) sessao.estado.velocidade = 1
      else if ((!data || reiniciar) && !novo) sessao.estado.velocidade = 12
      atual.current = sessao
      setEstado(sessao.estado)
      setSlot(id)
      setStatus(null)
      salvar()
    } catch {
      setStatus('erroSave')
    } finally {
      abrindo.current = false
    }
  }

  const agir = async (tipo, id, segundos) => {
    const sessao = atual.current
    if (!sessao || sessao.conflito) return
    if (['qaBonus', 'avancar', 'velocidade', 'horario'].includes(tipo) && !ehAcelerado(sessao)) return
    const transacional = TIPOS_TRANSACAO.has(tipo)
    if (transacional) {
      const chave = JSON.stringify([tipo, id, segundos])
      const agora = performance.now()
      const anterior = sessao.ultimaEntrada
      if (sessao.transacaoEmCurso || (anterior?.chave === chave && agora - anterior.instante < INTERVALO_REPETICAO)) return
      sessao.transacaoEmCurso = true
      sessao.ultimaEntrada = { chave, instante: agora }
    }
    try {
      const sincronizando = medirTempo(sessao)
      if (sincronizando) await sincronizando
      if (atual.current !== sessao || sessao.conflito) return
      const transacao = transacional ? (sessao.estado.ultimaTransacao ?? 0) + 1 : undefined
      aplicar({ tipo, id, segundos, extra: segundos, transacao })
      if (transacional) await salvar()
      else if (!['tela', 'local'].includes(tipo)) salvar()
    } finally {
      if (transacional) sessao.transacaoEmCurso = false
    }
  }

  // Apaga o save de um slot (começar do zero). O slot aberto não pode ser apagado.
  const apagar = async id => {
    if (!userId || atual.current?.slot === id) return false
    setStatus('carregando')
    const { error } = await supabase.from(TABELA_SAVES).delete().eq('user_id', userId).eq('slot', id)
    if (error) { setStatus('erroSave'); return false }
    try { sessionStorage.removeItem(chaveRascunho(userId, id)) } catch { /* armazenamento indisponível */ }
    await carregar()
    return true
  }

  const sair = async () => {
    if (!atual.current?.conflito && !(await salvar())) return
    atual.current = null
    setEstado(novaPartida())
    setSlot(null)
    carregar()
  }

  useEffect(() => {
    if (slot === null) return
    const atualizar = () => medirTempo(atual.current)
    const intervalo = setInterval(atualizar, 250)
    const autosave = setInterval(salvar, 5000)
    const mudarVisibilidade = () => {
      if (document.visibilityState === 'hidden') {
        escreverRascunho(atual.current, userId)
        salvar()
      }
      else retomar(atual.current)
    }
    const voltarDoCache = evento => { if (evento.persisted) retomar(atual.current) }
    const voltarRede = () => { salvar() }
    document.addEventListener('visibilitychange', mudarVisibilidade)
    // Saída de verdade grava com keepalive; página guardada no cache do navegador volta viva e salva normal
    const sair = evento => {
      if (evento.persisted) salvar()
      else salvarSaindo(atual.current, userId)
    }
    window.addEventListener('pagehide', sair)
    window.addEventListener('pageshow', voltarDoCache)
    window.addEventListener('online', voltarRede)
    return () => {
      clearInterval(intervalo)
      clearInterval(autosave)
      document.removeEventListener('visibilitychange', mudarVisibilidade)
      window.removeEventListener('pagehide', sair)
      window.removeEventListener('pageshow', voltarDoCache)
      window.removeEventListener('online', voltarRede)
      escreverRascunho(atual.current, userId)
      salvar()
    }
  }, [slot, userId, medirTempo, retomar, salvar])

  return { estado, agir, abrir, apagar, sair, salvar, carregar, registros, status, slot, acelerada: slot === SLOT_ACELERADO || estado.acelerada === true }
}
