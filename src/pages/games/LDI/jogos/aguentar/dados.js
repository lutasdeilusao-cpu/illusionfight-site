// Treinos do Aguentar: `batidas` = segundos dos impactos; fôlego gasto por
// segundo segurando (`gasto`) e recuperado solto (`recupera`); `vida` = impactos sem guarda que aguenta.
import fundo from './arte/academia.webp'
import saco from './arte/saco.webp'

import fundoBeco from './arte/fundo-beco.webp'
import fundoCabine from './arte/fundo-cabine.webp'
import brutamontes from './arte/brutamontes.webp'
import ice from '../descosturar/arte/ice.webp'
export const FUNDO = fundo
export const SPRITES = { saco }

export const TREINOS = {
  saco: {
    vida: 3, gasto: 0.9, recupera: 0.45, flags: ['LONA_AGUENTOU'],
    batidas: [2.2, 3.6, 4.6, 6.2, 7.0, 7.8, 9.6, 10.6, 11.3, 12.0, 13.8, 14.6, 15.2, 16.8, 17.4, 18.0, 18.6],
  },
  // Ato II da Lona: três brutamontes da carga tentando te tirar do giz, em empurrões de dois
  rua: {
    fundo: fundoBeco, sprite: brutamontes, vida: 3, gasto: 0.9, recupera: 0.45, flags: ['LONA_GIZ'],
    batidas: [2.0, 2.5, 4.2, 4.7, 6.4, 7.6, 8.1, 9.8, 10.3, 10.8, 12.6, 13.4, 14.2, 15.8, 16.3, 17.9, 18.4, 18.9],
  },
  // Ato III: segurar a porta da cabine enquanto a Kaeda copia. O ICE acelera; quem levanta a guarda cedo demais fica sem fôlego (simulado: timing bom passa, guarda adiantada não).
  cabine: {
    fundo: fundoCabine, sprite: ice, vida: 3, gasto: 0.85, recupera: 0.5, flags: ['LONA_PORTA'],
    batidas: [2.0, 3.5, 5.0, 6.2, 7.4, 8.4, 9.4, 10.2, 11.0, 11.8, 12.5, 13.2, 13.9, 14.5, 15.1, 15.7, 16.3, 16.9, 17.5, 18.1, 18.7, 19.3, 19.9, 20.5],
  },
}
