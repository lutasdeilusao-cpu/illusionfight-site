// As três lutas usam a mesma faixa para comparar a leitura das pistas.
// Cada entrada marca batida, pista (da esquerda para a direita) e, nas defesas, "d".
import { INIMIGOS } from './campanha'

export const MUSICA = INIMIGOS[1].musica
export const BATIDA = 60 / INIMIGOS[1].bpm
export const PRIMEIRA_NOTA = MUSICA.entrada / MUSICA.velocidade
export const VOO = 1.65
export const TOLERANCIA = 0.08
export const CENTRO_ALVO = 86
export const MEIA_FAIXA = CENTRO_ALVO * TOLERANCIA / VOO
export const VIDA = 100
export const FIM_DA_FAIXA = PRIMEIRA_NOTA + 48 * BATIDA

export const DUELOS = [
  { inimigo: 9, pistas: 2, vida: 192, dano: 16, teclas: ['F', 'J'], frases: [
    [[0, 0], [1, 1], [3, 1, 'd'], [4, 0], [5, 1], [7, 0, 'd']],
    [[0, 1], [1, 0], [2, 1], [3, 0, 'd'], [5, 0], [6, 1], [7, 1, 'd']],
  ] },
  { inimigo: 2, pistas: 3, vida: 216, dano: 18, teclas: ['F', 'J', 'K'], frases: [
    [[0, 0], [1, 1], [2, 2], [3, 0, 'd'], [4, 2], [5.5, 1], [7, 2, 'd']],
    [[0, 2], [1, 0], [2, 1, 'd'], [3, 2], [4, 1], [5.5, 0], [6.5, 1], [7.5, 2, 'd']],
  ] },
  { inimigo: 5, pistas: 4, vida: 240, dano: 20, teclas: ['D', 'F', 'J', 'K'], frases: [
    [[0, 0], [1, 2], [1.5, 3], [2.5, 1, 'd'], [4, 3], [5, 1], [6, 0], [7, 2, 'd']],
    [[0, 3], [0.5, 2], [1.5, 1], [2.5, 0, 'd'], [3.5, 2], [4, 3], [5, 1, 'd'], [6, 0], [7, 3, 'd']],
  ] },
]

export function criarNotas(duelo) {
  return Array.from({ length: 6 }, (_, bloco) =>
    duelo.frases[bloco < 2 ? 0 : 1].map(([batida, pista, tipo], i) => ({
      id: bloco * 10 + i,
      hora: PRIMEIRA_NOTA + (bloco * 8 + batida) * BATIDA,
      pista,
      defesa: tipo === 'd',
    })),
  ).flat()
}
