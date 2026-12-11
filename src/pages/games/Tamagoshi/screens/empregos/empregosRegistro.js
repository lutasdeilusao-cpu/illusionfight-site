// Registro dos empregos jogáveis do web (EmpregosRegistro.cs da Unity). UM arquivo por emprego, carregado sob demanda.
// Para ligar um emprego novo: crie EmpregoXxx.jsx (contrato em docs/agentes/TAMA_UNIFICACAO.md, seção Empregos)
// e acrescente UMA linha abaixo. Ids fora daqui aparecem na lista como "Em breve".
export const EMPREGOS_REGISTRO = {
  entregador: () => import('./EmpregoEntregador'),
  garcom: () => import('./EmpregoGarcom'),
  diarista: () => import('./EmpregoDiarista'),
  servente: () => import('./EmpregoServente'),
  lavajato: () => import('./EmpregoLavajato'),
  repositor: () => import('./EmpregoRepositor'),
  panfleteiro: () => import('./EmpregoPanfleteiro'),
}

export const empregoImplementado = (id) => Object.prototype.hasOwnProperty.call(EMPREGOS_REGISTRO, id)
export const carregarEmprego = (id) => (empregoImplementado(id) ? EMPREGOS_REGISTRO[id]() : Promise.reject(new Error(`emprego ${id}`)))
