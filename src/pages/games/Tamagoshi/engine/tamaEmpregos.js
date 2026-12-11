// Regras dos empregos (OverlayEmprego/TamaJogo.ConcluirSessaoEmprego da Unity), em módulo PURO.
// Pagamento: 1ª sessão do dia 40 + 10% da nota; extras 20 + 5% (RoundJs = Math.round). Sai por creditarTrabalho (Lote 2).
import trabalhoJson from '../conteudo/compartilhado/trabalho.json'
import { atualizarDia, diaEconomia } from './tamaEconomiaTrabalho'
import { creditarTrabalho } from '../store/tamaSaveV5'

export const EMPREGOS = trabalhoJson.empregos // ordem = bit da máscara empregosUsados/empregosConcluidos
export const PAGAMENTO = trabalhoJson.pagamento
const MASCARA = (1 << EMPREGOS.length) - 1
export const FEITOS_EMPREGO = [
  'entregador_3_comidas_dia', 'garcom_5_sem_derrubar', 'diarista_tudo_no_tempo',
  'servente_sem_derrubar', 'lavajato_3_carros', 'repositor_3_seguidos', 'panfleteiro_10_mascote',
]

export const indiceEmprego = (id) => EMPREGOS.indexOf(id)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const roundJs = (x) => Math.floor(x + 0.5)

/** Emprego já escolhido hoje, ou '' (o dia vira com atualizarDia, que zera `emprego`). */
export function empregoDoDia(trabalho, dia) {
  return trabalho.dia === dia && indiceEmprego(trabalho.emprego) >= 0 ? trabalho.emprego : ''
}

/** Ids que o jogador pode escolher hoje (rotação semanal: usados saem; ao usar os 7, zera). */
export function empregosDisponiveis(trabalho, dia) {
  const atual = empregoDoDia(trabalho, dia)
  if (atual) return [atual]
  let usados = trabalho.empregosUsados & MASCARA
  if (usados === MASCARA) usados = 0
  return EMPREGOS.filter((_, i) => (usados & (1 << i)) === 0)
}

export const primeiroTurnoPendente = (trabalho, dia) => !(trabalho.dia === dia && trabalho.primeiraSessaoPaga)

/** estado = { moedas, trabalho, progressoTrabalho, estatisticas }. Devolve novo estado ou null. */
export function escolherEmprego(estado, id, dia) {
  if (!empregosDisponiveis(estado.trabalho, dia).includes(id)) return null
  if (empregoDoDia(estado.trabalho, dia)) return empregoDoDia(estado.trabalho, dia) === id ? estado : null
  const n = atualizarDia(estado, dia)
  return {
    ...n,
    trabalho: { ...n.trabalho, emprego: id, empregosUsados: n.trabalho.empregosUsados | (1 << indiceEmprego(id)) },
  }
}

/** Fecha uma sessão: paga, marca o emprego concluído e o feito. { ok:false } se não era o emprego do dia. */
export function concluirSessaoEmprego(estado, id, desempenho, feito, dia) {
  if (!id || empregoDoDia(estado.trabalho, dia) !== id) return { ok: false }
  const base = atualizarDia(estado, dia)
  const primeira = !base.trabalho.primeiraSessaoPaga
  const nota = clamp(Math.round(Number(desempenho) || 0), 0, PAGAMENTO.desempenhoMax)
  const bonus = roundJs(nota * (primeira ? PAGAMENTO.bonusPrimeira : PAGAMENTO.bonusExtra))
  const pagamento = (primeira ? PAGAMENTO.primeiraSessao : PAGAMENTO.sessaoExtra) + bonus
  const trabalho = creditarTrabalho(base.trabalho, pagamento, id)
  if (!trabalho) return { ok: false }
  const i = indiceEmprego(id)
  const estatisticas = { ...base.estatisticas }
  if (feito && feito === FEITOS_EMPREGO[i] && !estatisticas[feito]) estatisticas[feito] = 1
  return {
    ok: true,
    resultado: { ok: true, moedasTrabalho: pagamento, bonus, primeiraDoDia: primeira },
    estado: {
      moedas: base.moedas,
      trabalho: { ...trabalho, primeiraSessaoPaga: true },
      progressoTrabalho: { ...base.progressoTrabalho, empregosConcluidos: (base.progressoTrabalho.empregosConcluidos | (1 << i)) },
      estatisticas,
    },
  }
}

export { diaEconomia }
