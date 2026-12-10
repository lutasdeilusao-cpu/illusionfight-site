// Progresso de quem joga SEM CONTA (convidado). Antes o convidado jogava só
// em memória e perdia tudo — inclusive ao criar conta, que começava do zero.
// Funil de 10/12/2026 (vaga no LinkedIn): ~45 pessoas jogaram minutos sem
// conta e quase ninguém criou conta, porque criar conta não salvava nada.
//
// Agora: o estado do convidado fica no localStorage (sobrevive a recarregar),
// e ao entrar numa conta com vaga de save ele vira uma gangue na nuvem
// (gangues_saves + gangues_fichas) — ver GanguesSaveSelect.
import { supabase } from '../../../../lib/supabase'
import { hydrateGanguesTemplateSheet } from '../data/ganguesCharacters.js'
import { salvarProgressoHistoria, criarSave } from './ganguesStoryProgress.js'

const CHAVE = 'ldi-gangues-convidado:v1'
const CAMPOS_CORPO = ['gangName', 'storyProgress', 'cenaProgresso', 'grana', 'rep', 'campaignClears', 'eventCharacterIds', 'inventario', 'equipamentos']
const CAMPOS_FICHA = ['sheet_name', 'attributes', 'elemental', 'combat_path', 'loadout_version', 'xp_total', 'character_template_id']

export function lerConvidado() {
  try {
    const snap = JSON.parse(localStorage.getItem(CHAVE) || 'null')
    return snap?.fichas?.length ? snap : null
  } catch { return null }
}

export function apagarConvidado() {
  try { localStorage.removeItem(CHAVE) } catch { /* sem storage */ }
}

function fotografar(estado) {
  const corpo = Object.fromEntries(CAMPOS_CORPO.map(k => [k, estado[k]]))
  const fichas = estado.roster.map(m => ({ id: m.id, ...Object.fromEntries(CAMPOS_FICHA.map(k => [k, m[k]])) }))
  return { v: 1, corpo, fichas, party: estado.activeParty.map(m => m.id), em: new Date().toISOString() }
}

/** Liga a gravação automática: só grava convidado (sem _userId) que já tem elenco. */
export function ligarGravacaoConvidado(store) {
  if (typeof window === 'undefined') return
  let timer = null
  const gravar = () => {
    timer = null
    const s = store.getState()
    if (s._userId || !s.roster.length) return
    try { localStorage.setItem(CHAVE, JSON.stringify(fotografar(s))) } catch { /* cheio/sem storage */ }
  }
  store.subscribe(() => { if (!timer) timer = setTimeout(gravar, 1000) })
  window.addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); gravar() } })
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) { clearTimeout(timer); gravar() } })
}

const hidratar = (f) => {
  const tid = f.character_template_id || f.attributes?.character_template_id
  return tid ? hydrateGanguesTemplateSheet({ ...f, character_type: 'template', character_template_id: Number(tid) }) : f
}

/** Convidado voltou (recarregou a página): devolve a gangue dele pro store. */
export function restaurarConvidado(store) {
  const snap = lerConvidado()
  const s = store.getState()
  if (!snap || s._userId || s.roster.length) return false
  const roster = snap.fichas.map(hidratar)
  const party = roster.filter(m => snap.party?.includes(m.id))
  store.setState({ ...snap.corpo, roster, activeParty: party.length ? party : roster.slice(0, 3), sheet: roster[0] })
  return true
}

/** Vira save na nuvem. `saveId` opcional (reaproveita um save vazio). Devolve o id ou null.
 *  Uma migração por vez: a tela pode montar 2× seguidas (StrictMode, remontagem)
 *  e as duas leriam o mesmo rascunho antes dele ser apagado — viravam 2 saves. */
let migrando = null
export function migrarConvidado(userId, saveId = null) {
  if (!migrando) migrando = migrar(userId, saveId).finally(() => { migrando = null })
  return migrando
}

async function migrar(userId, saveId) {
  const snap = lerConvidado()
  if (!snap || !userId) return null
  const id = saveId || await criarSave(userId)
  if (!id) return null
  const fichas = snap.fichas.map(f => ({ user_id: userId, save_id: id, ...Object.fromEntries(CAMPOS_FICHA.map(k => [k, f[k] ?? null])) }))
  const { error } = await supabase.from('gangues_fichas').insert(fichas)
  if (error) { console.error('[GANGUES] Falha ao migrar fichas do convidado:', error.message); return null }
  const ok = await salvarProgressoHistoria(id, snap.corpo)
  if (!ok) return null
  apagarConvidado()
  return id
}
