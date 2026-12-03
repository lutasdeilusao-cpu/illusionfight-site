// Níveis do Andar sem rastro. `mapa`: # parede, P início, S saída, . chão.
// `rota`: as casas por onde o ICE passa, em ordem (volta ao começo); ele olha
// na direção do próximo passo, até `visao` casas.
import heroi from '../descosturar/arte/heroi.webp'
import ice from '../descosturar/arte/ice.webp'
import chave from '../descosturar/arte/cartao.webp'

export const SPRITES = { heroi, ice, chave }

export const FUGAS = {
  servidor: {
    visao: 2, flags: ['FIO_SEM_RASTRO'],
    mapa: [
      'P.......',
      '######.#',
      '........',
      '.###.###',
      '........',
      '#######.',
      '.......S',
    ],
    rota: [[2, 7], [2, 6], [2, 5], [2, 4], [2, 3], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6]],
  },
  // Ato II do Fio: o depósito do Mascate (3 ICE; o cartão K abre as portas D). Solução testada por busca: 54 turnos
  mascate: {
    visao: 2, flags: ['FIO_BACKUP'],
    mapa: [
      'P..#.......',
      '##.#.#####.',
      '...........',
      '...........',
      '#####.####.',
      'K....#.....',
      '####.#.###D',
      '...........',
      '...........',
      '.#########D',
      '.........DS',
    ],
    rotas: [
      [[2,1],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[2,9],[2,8],[2,7],[2,6],[2,5],[2,4],[2,3],[2,2]],
      [[3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[3,6],[3,7],[3,8],[3,9],[3,8],[3,7],[3,6],[3,5],[3,4],[3,3],[3,2],[3,1]],
      [[1,10],[2,10],[3,10],[4,10],[5,10],[4,10],[3,10],[2,10]],
    ],
  },
  // Ato III do Fio: os anéis do cofre da Yohualticit (4 ICE, vista 3). Solução testada por busca: 33 turnos
  cofre: {
    visao: 3, flags: ['FIO_COFRE'],
    mapa: [
      'P............',
      '.###########.',
      '.#K........#.',
      '.#.#######.#.',
      '.#.#.....#.#.',
      '.#.#.###.#.#.',
      '...D.#S#.D...',
      '.#.#.#D#.#.#.',
      '.#.#.....#.#.',
      '.#.#######.#.',
      '.#.........#.',
      '.###########.',
      '.............',
    ],
    rotas: [
      [[10,10],[10,9],[10,8],[10,7],[10,6],[10,5],[10,4],[10,3],[10,2],[9,2],[8,2],[7,2],[6,2],[5,2],[4,2],[3,2],[2,2],[2,3],[2,4],[2,5],[2,6],[2,7],[2,8],[2,9],[2,10],[3,10],[4,10],[5,10],[6,10],[7,10],[8,10],[9,10]],
      [[8,4],[8,5],[8,6],[8,7],[8,8],[8,7],[8,6],[8,5]],
      [[4,4],[4,5],[4,6],[4,7],[4,8],[4,7],[4,6],[4,5]],
      [[4,4],[5,4],[6,4],[7,4],[8,4],[7,4],[6,4],[5,4]],
    ],
  },
}
