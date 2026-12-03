import { getGanguesEquip } from '../data/ganguesEquip.js'
import { supabase, atualizarSaindo } from '../../../../lib/supabase'

/** Lista os saves (gangues) do usuário logado, mais antigo primeiro (Save 1, Save 2...). */
export async function listarSaves(userId) {
  if (!userId) return []
  const { data, error } = await supabase
    .from('gangues_saves')
    .select('id, gang_name, story_progress, rep, criada_em, atualizada_em')
    .eq('user_id', userId)
    .order('criada_em', { ascending: true })
  if (error) { console.error('[GANGUES] Falha ao listar saves:', error.message); return [] }
  return data || []
}

/** Cria um novo save (gangue) vazio pro usuário logado. Retorna o id criado. */
export async function criarSave(userId) {
  if (!userId) return null
  const { data, error } = await supabase.from('gangues_saves').insert({ user_id: userId }).select('id').single()
  if (error) { console.error('[GANGUES] Falha ao criar save:', error.message); return null }
  return data.id
}

/** Apaga um save inteiro — o elenco vinculado (gangues_fichas.save_id) cai junto via CASCADE. */
export async function excluirSave(saveId) {
  if (!saveId) return false
  const { error } = await supabase.from('gangues_saves').delete().eq('id', saveId)
  if (error) { console.error('[GANGUES] Falha ao excluir save:', error.message); return false }
  return true
}

/** Carrega o progresso do modo história de UM save específico. */
export async function carregarProgressoHistoria(saveId) {
  if (!saveId) return null
  const { data, error } = await supabase
    .from('gangues_saves')
    .select('gang_name, story_progress, cena_progresso, grana, rep, campaign_clears, event_character_ids, inventario, equipamentos')
    .eq('id', saveId)
    .maybeSingle()
  if (error || !data) return null
  return {
    gangName: data.gang_name || '',
    storyProgress: data.story_progress || {},
    cenaProgresso: data.cena_progresso || {},
    grana: data.grana || 0,
    rep: data.rep || 0,
    campaignClears: data.campaign_clears || 0,
    eventCharacterIds: data.event_character_ids || [],
    inventario: data.inventario || {},
    // Peça que saiu do catálogo (o 101–120 antigo) some do save.
    equipamentos: Array.isArray(data.equipamentos) ? data.equipamentos.filter(eq => getGanguesEquip(eq?.itemId)) : [],
  }
}

const corpoDoSave = ({ gangName, storyProgress, cenaProgresso, grana, rep, campaignClears, eventCharacterIds, inventario, equipamentos }) => ({
  gang_name: gangName || '',
  story_progress: storyProgress || {},
  cena_progresso: cenaProgresso || {},
  grana: grana || 0,
  rep: rep || 0,
  campaign_clears: campaignClears || 0,
  event_character_ids: eventCharacterIds || [],
  inventario: inventario || {},
  equipamentos: Array.isArray(equipamentos) ? equipamentos : [],
  atualizada_em: new Date().toISOString(),
})

/** Salva (update) o progresso do save aberto no momento.
 *  `saindo` = a página está fechando: manda síncrono com keepalive. */
export async function salvarProgressoHistoria(saveId, progresso, saindo = false) {
  if (!saveId) return false
  if (saindo) return atualizarSaindo('gangues_saves', saveId, corpoDoSave(progresso))
  const { error } = await supabase
    .from('gangues_saves')
    .update(corpoDoSave(progresso))
    .eq('id', saveId)
  if (error) { console.error('[GANGUES] Falha ao salvar progresso:', error.message); return false }
  return true
}
