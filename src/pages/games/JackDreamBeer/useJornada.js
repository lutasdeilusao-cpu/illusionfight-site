import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { VERSAO_SAVE, avancar, migrarEstadoJack, novaPartida, reduzir, restaurarPercurso } from './engine.js'
import { comparar } from './Vigia'

const TABELA = 'jack_dream_beer_saves'
const CAMPOS = 'slot,revision,schema_version,clock_at,state'
export const SLOT_ACELERADO = 4

export function restaurar(registro, agora = Date.now()) {
  if (!registro) return { estado: reduzir(novaPartida(), { tipo: 'comecar' }), clock: agora, revision: 0 }
  const salvo = migrarEstadoJack(registro.state, registro.schema_version)
  const tela = salvo.batalha ? 'batalha' : salvo.resultado ? 'resultado'
    : ['intro', 'producao'].includes(salvo.tela) ? salvo.tela : salvo.concluidas?.ilha ? 'final' : 'mapa'
  const estado = restaurarPercurso({ ...novaPartida(), ...salvo, erro: null, tela })
  const segundos = Math.max(0, Math.floor((agora - Date.parse(registro.clock_at)) / 1000))
  const avancado = avancar(estado, segundos)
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
    const { data, error } = await supabase.from(TABELA).select(CAMPOS).eq('user_id', userId)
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

  const medirTempo = useCallback(() => {
    const sessao = atual.current
    if (!sessao) return
    const agora = Date.now()
    const velocidade = sessao.slot === SLOT_ACELERADO ? sessao.estado.velocidade : 1
    const segundos = Math.floor(Math.max(0, agora - sessao.clock) * velocidade / 1000)
    if (segundos < 1) return
    if (segundos > 28800) sessao.clock = agora
    else sessao.clock += segundos * 1000 / velocidade
    aplicar({ tipo: 'avancar', segundos })
  }, [aplicar])

  const publicarRegistro = useCallback(async sessao => {
    const dados = {
      user_id: userId,
      slot: sessao.slot,
      schema_version: VERSAO_SAVE,
      revision: sessao.revision + 1,
      clock_at: new Date(sessao.clock).toISOString(),
      state: { ...sessao.estado, erro: null, ausencia: null },
    }
    const tabela = supabase.from(TABELA)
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
  }, [userId])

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
      const { data, error } = await supabase.from(TABELA).select(CAMPOS).eq('user_id', userId).eq('slot', id).maybeSingle()
      if (error) throw error
      if (data?.schema_version > VERSAO_SAVE) throw new Error('Versão de save incompatível')
      const sessao = restaurar(reiniciar ? null : data)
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

  const agir = (tipo, id, segundos) => {
    if (!atual.current || atual.current.conflito) return
    if (['qaBonus', 'avancar', 'velocidade', 'horario'].includes(tipo) && atual.current.slot !== SLOT_ACELERADO) return
    medirTempo()
    aplicar({ tipo, id, segundos, extra: segundos })
    if (!['tela', 'local'].includes(tipo)) salvar()
  }

  const sair = async () => {
    medirTempo()
    if (!atual.current?.conflito && !(await salvar())) return
    atual.current = null
    setEstado(novaPartida())
    setSlot(null)
    carregar()
  }

  useEffect(() => {
    if (slot === null) return
    const atualizar = () => {
      if (!atual.current?.conflito) medirTempo()
    }
    const intervalo = setInterval(atualizar, 250)
    const autosave = setInterval(salvar, 5000)
    const ocultar = () => {
      atualizar()
      if (document.visibilityState === 'hidden') salvar()
    }
    const fechar = () => { atualizar(); salvar() }
    document.addEventListener('visibilitychange', ocultar)
    window.addEventListener('pagehide', fechar)
    return () => {
      clearInterval(intervalo)
      clearInterval(autosave)
      document.removeEventListener('visibilitychange', ocultar)
      window.removeEventListener('pagehide', fechar)
      fechar()
    }
  }, [slot, medirTempo, salvar])

  return { estado, agir, abrir, sair, salvar, carregar, registros, status, slot, acelerada: slot === SLOT_ACELERADO }
}
