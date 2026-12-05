import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { MAX_AUSENCIA, VERSAO_SAVE, avancar, migrarEstadoJack, novaPartida, reduzir, restaurarPercurso } from './engine.js'
import { TABELA_SAVES, agoraDoServidor, criarRelogioServidor } from './tempoServidor.js'
import { comparar } from './Vigia'

const CAMPOS = 'slot,revision,schema_version,clock_at,state'
const BLOCO_AUSENCIA = 30 * 60
export const SLOT_ACELERADO = 4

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
    : ['intro', 'producao'].includes(salvo.tela) ? salvo.tela : salvo.concluidas?.ilha ? 'final' : 'mapa'
  const estado = restaurarPercurso({ ...novaPartida(), ...salvo, erro: null, tela })
  // O cabeçalho Date tem precisão de segundos. Compara os carimbos na mesma escala.
  const salvoEm = Math.floor(Date.parse(registro.clock_at) / 1000) * 1000
  const segundos = segundosDecorridos(agora, salvoEm)
  const avancado = await avancarEmBlocos(estado, segundos)
  return { estado: { ...avancado, ausencia: comparar(estado, avancado) }, clock: agora, revision: registro.revision }
}

export default function useJornada(userId) {
  const [estado, setEstado] = useState(novaPartida)
  const [slot, setSlot] = useState(null)
  const [registros, setRegistros] = useState({})
  const [status, setStatus] = useState('carregando')
  const atual = useRef(null)
  const fila = useRef(Promise.resolve())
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
      sessao.clock = segundos === MAX_AUSENCIA ? agora : sessao.clock + segundos * 1000 / velocidade
      if (atual.current === sessao) setEstado(sessao.estado)
    }
    sessao.sincronizando = sincronizar().finally(() => { sessao.sincronizando = null })
    return sessao.sincronizando
  }, [])

  const medirTempo = useCallback(sessao => {
    if (!sessao || sessao.conflito || sessao.sincronizando) return sessao?.sincronizando
    const agora = sessao.agora()
    const velocidade = sessao.slot === SLOT_ACELERADO ? sessao.estado.velocidade : 1
    const segundos = segundosDecorridos(agora, sessao.clock, velocidade)
    if (segundos < 1) return
    if (segundos > BLOCO_AUSENCIA) return retomar(sessao, velocidade)
    sessao.clock += segundos * 1000 / velocidade
    sessao.estado = avancar(sessao.estado, segundos)
    if (atual.current === sessao) setEstado(sessao.estado)
  }, [retomar])

  const publicarRegistro = useCallback(async sessao => {
    const sincronizando = medirTempo(sessao)
    if (sincronizando) await sincronizando
    const dados = {
      user_id: userId,
      slot: sessao.slot,
      schema_version: VERSAO_SAVE,
      revision: sessao.revision + 1,
      // O PostgreSQL resolve este valor na gravação, na mesma transação do estado.
      clock_at: 'now',
      state: { ...sessao.estado, avisosNivel: {}, erro: null, ausencia: null },
    }
    const tabela = supabase.from(TABELA_SAVES)
    const operacao = sessao.revision
      ? tabela.update(dados).eq('user_id', userId).eq('slot', sessao.slot).eq('revision', sessao.revision)
        .lte('schema_version', VERSAO_SAVE)
      : tabela.insert(dados)
    const { data, error } = await operacao.select(CAMPOS).maybeSingle()
    if (error && error.code !== '23505') {
      setStatus('erroSave')
      return false
    }
    if (!data) {
      sessao.conflito = true
      if (atual.current === sessao) setStatus('conflitoSave')
      return false
    }
    sessao.revision = data.revision
    setRegistros(anteriores => ({ ...anteriores, [sessao.slot]: data }))
    if (atual.current === sessao) setStatus(null)
    return true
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

  const abrir = async (id, reiniciar = false) => {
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
      const sessao = await restaurar(reiniciar ? null : data, agora)
      sessao.agora = relogio
      sessao.revision = data?.revision ?? sessao.revision
      sessao.slot = id
      if (id !== SLOT_ACELERADO) sessao.estado.velocidade = 1
      else if (!data || reiniciar) sessao.estado.velocidade = 12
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
    if (['qaBonus', 'avancar', 'velocidade', 'horario'].includes(tipo) && sessao.slot !== SLOT_ACELERADO) return
    const sincronizando = medirTempo(sessao)
    if (sincronizando) await sincronizando
    if (atual.current !== sessao || sessao.conflito) return
    aplicar({ tipo, id, segundos, extra: segundos })
    if (!['tela', 'local'].includes(tipo)) salvar()
  }

  // Apaga o save de um slot (começar do zero). O slot aberto não pode ser apagado.
  const apagar = async id => {
    if (!userId || atual.current?.slot === id) return false
    setStatus('carregando')
    const { error } = await supabase.from(TABELA_SAVES).delete().eq('user_id', userId).eq('slot', id)
    if (error) { setStatus('erroSave'); return false }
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
      if (document.visibilityState === 'hidden') salvar()
      else retomar(atual.current)
    }
    const voltarDoCache = evento => { if (evento.persisted) retomar(atual.current) }
    document.addEventListener('visibilitychange', mudarVisibilidade)
    window.addEventListener('pagehide', salvar)
    window.addEventListener('pageshow', voltarDoCache)
    return () => {
      clearInterval(intervalo)
      clearInterval(autosave)
      document.removeEventListener('visibilitychange', mudarVisibilidade)
      window.removeEventListener('pagehide', salvar)
      window.removeEventListener('pageshow', voltarDoCache)
      salvar()
    }
  }, [slot, medirTempo, retomar, salvar])

  return { estado, agir, abrir, apagar, sair, salvar, carregar, registros, status, slot, acelerada: slot === SLOT_ACELERADO }
}
