// Treinos do Aguentar: `batidas` = segundos dos impactos; fôlego gasto por
// segundo segurando (`gasto`) e recuperado solto (`recupera`); `vida` = impactos sem guarda que aguenta.
import fundo from './arte/academia.webp'
import saco from './arte/saco.webp'

export const FUNDO = fundo
export const SPRITES = { saco }

export const TREINOS = {
  saco: {
    vida: 3, gasto: 0.9, recupera: 0.45, flags: ['LONA_AGUENTOU'],
    batidas: [2.2, 3.6, 4.6, 6.2, 7.0, 7.8, 9.6, 10.6, 11.3, 12.0, 13.8, 14.6, 15.2, 16.8, 17.4, 18.0, 18.6],
  },
}
