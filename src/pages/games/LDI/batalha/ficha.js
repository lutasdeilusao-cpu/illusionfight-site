// Ficha de um duelo: o rival (cara, nome, música) + o degrau (pistas, velocidade, vida, golpes).
// Rival novo das Veias (id 10+) pega a música do duelo `faixa` do ELENCO_VEIA.
import { ELENCO_VEIA } from './campanha'
import { DUELOS } from './pistas'

export function fichaRival(id, nivel) {
  const rival = { ...DUELOS.find(i => i.inimigo === (ELENCO_VEIA[id]?.faixa ?? id)), inimigo: id }
  const molde = nivel ? DUELOS.find(i => i.inimigo === nivel) : null
  return molde ? { ...molde, inimigo: id, musica: rival.musica, batida: rival.batida, primeira: rival.primeira, fim: rival.primeira + molde.compassosRound * 8 * rival.batida } : rival
}

// laboratório do admin: os 9 duelos e depois cada rival das Veias, no degrau dele
export const LISTA_ADMIN = [...DUELOS, ...Object.entries(ELENCO_VEIA).map(([id, r]) => fichaRival(Number(id), r.degrau))]
