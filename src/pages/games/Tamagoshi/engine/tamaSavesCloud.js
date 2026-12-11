const TABELA = 'tama2_saves'

function lerSave(linha) {
  if (!linha) return null
  return {
    slot: linha.slot,
    revision: linha.revision,
    schemaVersion: linha.schema_version,
    updatedAt: linha.updated_at,
    state: linha.state,
  }
}

export async function listarSavesTama(client, userId) {
  if (!userId) throw new TypeError('A conta é obrigatória para listar saves.')
  const { data, error } = await client
    .from(TABELA)
    .select('slot, revision, schema_version, updated_at, state')
    .eq('user_id', userId)
    .order('slot')
  if (error) throw error
  return data.map(lerSave)
}

export async function salvarTamaNaNuvem(client, { userId, slot, revision, schemaVersion, state, requestId }) {
  if (!userId || !requestId) throw new TypeError('A conta e o identificador da gravação são obrigatórios.')
  const { data, error } = await client.rpc('salvar_tama2', {
    p_user_id: userId,
    p_slot: slot,
    p_revision: revision,
    p_schema_version: schemaVersion,
    p_state: state,
    p_request_id: requestId,
  })
  if (error) throw error
  return { status: data.status, save: lerSave(data.save) }
}
