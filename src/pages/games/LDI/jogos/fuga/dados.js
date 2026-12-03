// Níveis do Andar sem rastro. `mapa`: # parede, P início, S saída, . chão.
// `rota`: as casas por onde o ICE passa, em ordem (volta ao começo); ele olha
// na direção do próximo passo, até `visao` casas.
import heroi from '../descosturar/arte/heroi.webp'
import ice from '../descosturar/arte/ice.webp'

export const SPRITES = { heroi, ice }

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
}
