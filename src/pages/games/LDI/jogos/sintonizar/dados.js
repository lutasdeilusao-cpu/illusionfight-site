// Casos do Sintonizar. Antenas e alvo em % do mapa (x da largura, y da
// altura); `freq` (0–100) é onde o chiado vira voz naquela antena; `largura` =
// quão longe do ponto ainda chega sinal; `raio` = quão perto do cruzamento o
// toque no mapa precisa cair (em % da largura).
import mapa from './arte/mapa.webp'
import dial from './arte/dial.webp'
import antena from './arte/antena.webp'
import voz from './arte/voz.webp'

export const ARTE = { dial, antena, voz }

export const SINTONIAS = {
  // Ato I da Estática: o menino que chora no chiado, com as duas antenas da torre e do morro
  menino: {
    mapa, proporcao: 1774 / 887, largura: 11, raio: 6, tentativas: 3, inicio: 50, flags: ['EST_MENINO'],
    antenas: [{ x: 81, y: 17, freq: 66 }, { x: 8, y: 58, freq: 27 }],
    alvo: { x: 47, y: 74 },
  },
  // Ato III: pra onde vão os ecos coletados no dia 12 (três antenas, sinal mais estreito)
  coleta: {
    mapa, proporcao: 1774 / 887, largura: 8, raio: 5, tentativas: 3, inicio: 50, flags: ['EST_COLETA'],
    antenas: [{ x: 81, y: 17, freq: 18 }, { x: 8, y: 58, freq: 83 }, { x: 93, y: 80, freq: 41 }],
    alvo: { x: 24, y: 90 },
  },
}
