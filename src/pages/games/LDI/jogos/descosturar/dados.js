// Páginas do Descosturar. Quadros em ordem (o protagonista atravessa nessa
// ordem quando a página roda); `precisa`: elemento que tem que estar no quadro
// pra ele passar (o cartão na porta). Elementos: `bloqueia` = pega quem passar
// pelo quadro onde ele está (vigia, câmera); `fixo` = não dá pra recortar.
// `rastroMax`: recortes até o ICE te achar. Textos em games.ldi.jogos.descosturar.<caso>.
import p1 from './arte/painel-1.webp'
import p2 from './arte/painel-2.webp'
import p3 from './arte/painel-3.webp'
import p4 from './arte/painel-4.webp'
import vigia from './arte/vigia.webp'
import cartao from './arte/cartao.webp'
import cabo from './arte/cabo.webp'
import camera from './arte/camera.webp'
import ice from './arte/ice.webp'
import heroi from './arte/heroi.webp'

export const SPRITES = { vigia, cartao, cabo, camera, ice, heroi }

export const PAGINAS = {
  predio: {
    rastroMax: 4, flags: ['FIO_DESCOSTUROU'],
    quadros: [
      { id: 'q1', arte: p1 },
      { id: 'q2', arte: p2 },
      { id: 'q3', arte: p3, precisa: 'cartao' },
      { id: 'q4', arte: p4 },
    ],
    elementos: [
      { id: 'vigia', sprite: 'vigia', quadro: 'q1', bloqueia: true },
      { id: 'cartao', sprite: 'cartao', quadro: 'q2' },
      { id: 'camera', sprite: 'camera', quadro: 'q3', bloqueia: true },
      { id: 'cabo', sprite: 'cabo', quadro: 'q4' },
    ],
  },
}
