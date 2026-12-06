// O rascunho pertence à aba. Só se reaplica sobre a revisão de origem ou
// sobre uma gravação da própria aba que estava em trânsito quando ela saiu.
export function recuperarRascunho(registro, rascunho, versao) {
  const dados = rascunho?.dados
  if (!dados || dados.schema_version !== versao) return registro
  const revisao = registro?.revision ?? 0
  const id = registro?.state?.idGravacao ?? null
  const mesmaOrigem = revisao === dados.revision - 1 && id === rascunho.idBase
  const envioAceito = revisao === dados.revision && id && id === rascunho.idEmTransito
  if (!mesmaOrigem && !envioAceito) return registro
  return { ...dados, revision: revisao }
}
