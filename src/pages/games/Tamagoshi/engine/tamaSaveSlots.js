import { supabase } from '../../../../lib/supabase'
import { migrarSaveTama, TAMA_SAVE_VERSION } from '../store/tamaProgress'
import { useTama2Store } from '../store/useTama2Store'
import { listarSavesTama, salvarTamaNaNuvem } from './tamaSavesCloud'

const CHAVE_VISITANTE = 'ldi_tama_v2'
const PREFERENCIAS = [
  'soundEnabled', 'volumeMusica', 'volumeEfeitos', 'somFundo',
  'notificationsEnabled', 'notificationsPrompted', 'estatisticasAtivas',
]
const listeners = new Set()
let sessao = { carregando: true, user: null, slot: null, status: 'local' }
let ativo = null

function publicar(alteracoes) {
  sessao = { ...sessao, ...alteracoes }
  listeners.forEach((listener) => listener())
}

export function inscreverSlotsTama(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function lerSessaoSlotsTama() {
  return sessao
}

function ler(chave) {
  const salvo = localStorage.getItem(chave)
  return salvo === null ? null : JSON.parse(salvo)
}

function gravar(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor))
}

function chaves(userId, slot) {
  const save = `${CHAVE_VISITANTE}:conta:${userId}:slot:${slot}`
  return { save, meta: `${save}:sync` }
}

function serializarProgresso(state) {
  const progresso = useTama2Store.persist.getOptions().partialize(state)
  for (const chave of ['screen', ...PREFERENCIAS]) delete progresso[chave]
  return progresso
}

function assinatura(valor) {
  return JSON.stringify(valor, (_, item) => (
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map((chave) => [chave, item[chave]]))
      : item
  ))
}

function trocarChave(chave, save, verificarEspaco = false) {
  const inicial = useTama2Store.getInitialState()
  const atual = useTama2Store.getState()
  const preferencias = Object.fromEntries(PREFERENCIAS.map((nome) => [nome, atual[nome]]))
  const migrado = save ? migrarSaveTama(save.state, save.version) : null
  const progresso = migrado ? serializarProgresso({ ...inicial, ...migrado }) : {}
  const proximo = { ...inicial, ...progresso, ...preferencias, screen: 'titulo' }
  if (verificarEspaco) {
    gravar(chave, { state: useTama2Store.persist.getOptions().partialize(proximo), version: TAMA_SAVE_VERSION })
  }
  useTama2Store.persist.setOptions({ name: chave })
  useTama2Store.setState(proximo, true)
}

function voltarAoVisitante() {
  if (!ativo) return
  const anterior = ativo
  let save = null
  try { save = ler(CHAVE_VISITANTE) } catch { /* storage indisponível */ }
  ativo = null
  try {
    trocarChave(CHAVE_VISITANTE, save)
  } finally {
    liberarSlot(anterior)
  }
}

function reservarSlot(chave) {
  if (!navigator.locks) return Promise.resolve(() => {})
  return new Promise((resolve, reject) => {
    navigator.locks.request(chave, { ifAvailable: true }, (lock) => {
      if (!lock) {
        resolve(null)
        return
      }
      return new Promise((liberar) => resolve(liberar))
    }).catch(reject)
  })
}

function liberarSlot(destino) {
  if (!destino) return
  if (destino.envio) void destino.envio.finally(destino.liberar)
  else destino.liberar()
}

export function iniciarSlotsTama() {
  let emUso = true
  let eventoRecebido = false
  function autenticar(user) {
    if (!emUso) return
    const mudouConta = user?.id !== sessao.user?.id
    if (mudouConta) voltarAoVisitante()
    publicar({
      carregando: false,
      user,
      ...(mudouConta ? { slot: null, status: 'local' } : {}),
    })
  }
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
    eventoRecebido = true
    autenticar(session?.user ?? null)
  })
  supabase.auth.getSession().then(({ data }) => {
    if (!eventoRecebido) autenticar(data.session?.user ?? null)
  }).catch(() => {
    if (!eventoRecebido) autenticar(null)
  })
  const aoVoltar = () => { void sincronizarSlotTama() }
  const timer = setInterval(aoVoltar, 60000)
  window.addEventListener('online', aoVoltar)
  window.addEventListener('pagehide', aoVoltar)
  document.addEventListener('visibilitychange', aoVoltar)
  return () => {
    emUso = false
    subscription.unsubscribe()
    clearInterval(timer)
    window.removeEventListener('online', aoVoltar)
    window.removeEventListener('pagehide', aoVoltar)
    document.removeEventListener('visibilitychange', aoVoltar)
    void sincronizarSlotTama()
    voltarAoVisitante()
    publicar({ carregando: true, user: null, slot: null, status: 'local' })
  }
}

export async function listarSlotsTama(userId) {
  let remotos = null
  try { remotos = await listarSavesTama(supabase, userId) } catch { /* mantém os rascunhos disponíveis */ }
  const slots = [1, 2, 3].map((slot) => {
    const local = ler(chaves(userId, slot).save)
    const remoto = remotos?.find((save) => save.slot === slot)
    return { slot, local, remoto, verificado: remotos !== null }
  })
  return { slots, semNuvem: remotos === null }
}

export function saveVisitanteTemPets() {
  try { return Boolean(ler(CHAVE_VISITANTE)?.state?.pets?.length) } catch { return false }
}

export async function selecionarSlotTama(userId, entrada, importar = false) {
  if (sessao.user?.id !== userId || ![1, 2, 3].includes(entrada.slot)) return false
  if (ativo?.slot === entrada.slot && ativo.userId === userId) return !importar
  const ch = chaves(userId, entrada.slot)
  const liberar = await reservarSlot(ch.save)
  if (!liberar) return false
  let abriu = false
  try {
    if (sessao.user?.id !== userId) return false
    const local = ler(ch.save)
    const meta = ler(ch.meta)
    const remoto = entrada.remoto
    if (!entrada.verificado && !local) return false
    if (remoto?.schemaVersion > TAMA_SAVE_VERSION || local?.version > TAMA_SAVE_VERSION) return false
    if (importar && (!entrada.verificado || local?.state?.pets?.length || remoto || !saveVisitanteTemPets())) return false

    const assinaturaLocal = local ? assinatura(serializarProgresso(local.state)) : null
    const temRascunho = Boolean(local && (!meta || meta.pendente || assinaturaLocal !== meta.base))
    const saveRemoto = remoto && { state: remoto.state, version: remoto.schemaVersion }
    const save = importar ? ler(CHAVE_VISITANTE) : (temRascunho ? local : (saveRemoto || local))
    const usarMetaLocal = !entrada.verificado || temRascunho || (meta && remoto && meta.revision > remoto.revision)
    const novaMeta = usarMetaLocal && meta ? meta : {
      revision: temRascunho ? 0 : (remoto?.revision ?? 0),
      base: remoto && !temRascunho ? assinatura(serializarProgresso(remoto.state)) : null,
      pendente: null,
    }
    gravar(ch.meta, novaMeta)
    const anterior = ativo
    void sincronizarSlotTama()
    trocarChave(ch.save, usarMetaLocal && !importar ? local : save, true)
    ativo = { ...ch, userId, slot: entrada.slot, sync: novaMeta, liberar, envio: null }
    abriu = true
    liberarSlot(anterior)
    publicar({ slot: entrada.slot, status: 'local' })
    void sincronizarSlotTama()
    return true
  } finally {
    if (!abriu) liberar()
  }
}

export function selecionarVisitanteTama() {
  void sincronizarSlotTama()
  voltarAoVisitante()
  publicar({ slot: null, status: 'local' })
}

export function sincronizarSlotTama() {
  const destino = ativo
  if (!destino || sessao.user?.id !== destino.userId || sessao.status === 'conflito') return
  if (destino.envio) return destino.envio
  destino.envio = sincronizar(destino).finally(() => { destino.envio = null })
  return destino.envio
}

async function sincronizar(destino) {
  try {
    const meta = destino.sync
    const state = serializarProgresso(useTama2Store.getState())
    const base = assinatura(state)
    if (!meta || (!meta.pendente && (base === meta.base || !state.pets?.length))) return
    const pendente = meta.pendente || { state, requestId: crypto.randomUUID() }
    gravar(destino.meta, { ...meta, pendente })
    destino.sync = { ...meta, pendente }
    const retorno = await salvarTamaNaNuvem(supabase, {
      userId: destino.userId,
      slot: destino.slot,
      revision: meta.revision,
      schemaVersion: TAMA_SAVE_VERSION,
      ...pendente,
    })
    if (retorno.status === 'conflito') {
      if (destino === ativo) publicar({ status: 'conflito' })
      return
    }
    destino.sync = { revision: retorno.save.revision, base: assinatura(pendente.state), pendente: null }
    gravar(destino.meta, destino.sync)
    if (destino === ativo) publicar({ status: 'sincronizado' })
  } catch {
    if (destino === ativo) publicar({ status: 'erro' })
  }
}

export function entrarSlotsTama(email, senha) {
  return supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })
}

export function sairSlotsTama() {
  return supabase.auth.signOut({ scope: 'local' })
}
