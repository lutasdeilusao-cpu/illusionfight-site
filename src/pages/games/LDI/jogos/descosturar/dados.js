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

import ferro1 from './arte/ferro-1.webp'
import ferro2 from './arte/ferro-2.webp'
import ferro3 from './arte/ferro-3.webp'
import ferro4 from './arte/ferro-4.webp'
import ferro5 from './arte/ferro-5.webp'
import ferro6 from './arte/ferro-6.webp'
import yohu1 from './arte/yohu-1.webp'
import yohu2 from './arte/yohu-2.webp'
import yohu3 from './arte/yohu-3.webp'
import yohu4 from './arte/yohu-4.webp'
import yohu5 from './arte/yohu-5.webp'
import yohu6 from './arte/yohu-6.webp'
import null1 from './arte/null-1.webp'
import null2 from './arte/null-2.webp'
import null3 from './arte/null-3.webp'
import null4 from './arte/null-4.webp'
import null5 from './arte/null-5.webp'
import null6 from './arte/null-6.webp'
import s_cao from './arte/spr-cao.webp'
import s_prensa from './arte/spr-prensa.webp'
import s_alavanca from './arte/spr-alavanca.webp'
import s_chave from './arte/spr-chave.webp'
import s_sucata from './arte/spr-sucata.webp'
import s_seguranca from './arte/spr-seguranca.webp'
import s_alarme from './arte/spr-alarme.webp'
import s_drone from './arte/spr-drone.webp'
import s_olho from './arte/spr-olho.webp'
import s_linha from './arte/spr-linha.webp'
import s_exploit from './arte/spr-exploit.webp'
import s_espelho from './arte/spr-espelho.webp'

export const SPRITES = { vigia, cartao, cabo, camera, ice, heroi, cao: s_cao, prensa: s_prensa, alavanca: s_alavanca, chave: s_chave, sucata: s_sucata, seguranca: s_seguranca, alarme: s_alarme, drone: s_drone, olho: s_olho, linha: s_linha, exploit: s_exploit, espelho: s_espelho }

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
  // Ato II do Fio: o fundo do ferro-velho. A prensa (fixa) só passa desligada pela alavanca.
  ferro: {
    rastroMax: 4, flags: ['FIO_METADE'],
    quadros: [
      { id: 'q1', arte: ferro1 },
      { id: 'q2', arte: ferro2 },
      { id: 'q3', arte: ferro3 },
      { id: 'q4', arte: ferro4, precisa: 'chave' },
      { id: 'q5', arte: ferro5 },
      { id: 'q6', arte: ferro6 },
    ],
    elementos: [
      { id: 'alavanca', sprite: 'alavanca', quadro: 'q1', desliga: ['prensa'] },
      { id: 'cao', sprite: 'cao', quadro: 'q2', bloqueia: true },
      { id: 'chave', sprite: 'chave', quadro: 'q3' },
      { id: 'prensa', sprite: 'prensa', quadro: 'q5', bloqueia: true, fixo: true },
      { id: 'sucata', sprite: 'sucata', quadro: 'q6' },
    ],
  },
  // Ato III do Fio: o andar da coleta na Yohualticit. Segurança e câmera não saem: desliga.
  yohu: {
    rastroMax: 5, flags: ['FIO_ANDAR'],
    quadros: [
      { id: 'q1', arte: yohu1 },
      { id: 'q2', arte: yohu2, precisa: 'cracha' },
      { id: 'q3', arte: yohu3 },
      { id: 'q4', arte: yohu4 },
      { id: 'q5', arte: yohu5 },
      { id: 'q6', arte: yohu6 },
    ],
    elementos: [
      { id: 'seguranca', sprite: 'seguranca', quadro: 'q1', bloqueia: true, fixo: true },
      { id: 'camera', sprite: 'camera', quadro: 'q3', bloqueia: true, fixo: true },
      { id: 'alarme', sprite: 'alarme', quadro: 'q4', desliga: ['seguranca'] },
      { id: 'drone', sprite: 'drone', quadro: 'q4', bloqueia: true },
      { id: 'cracha', sprite: 'cartao', quadro: 'q5' },
      { id: 'curto', sprite: 'cabo', quadro: 'q6', desliga: ['camera'] },
    ],
  },
  // Ato IV do Fio: dentro do NULL_ENTITY. Olhos presos cegam com linha de código; o exploit vai pro núcleo.
  null: {
    rastroMax: 6, flags: ['FIO_REESCREVEU'],
    quadros: [
      { id: 'q1', arte: null1 },
      { id: 'q2', arte: null2 },
      { id: 'q3', arte: null3 },
      { id: 'q4', arte: null4 },
      { id: 'q5', arte: null5 },
      { id: 'q6', arte: null6, precisa: 'exploit' },
    ],
    elementos: [
      { id: 'exploit', sprite: 'exploit', quadro: 'q1' },
      { id: 'olho1', sprite: 'olho', quadro: 'q2', bloqueia: true, fixo: true },
      { id: 'linha_b', sprite: 'linha', quadro: 'q2', desliga: ['olho2'] },
      { id: 'olho3', sprite: 'olho', quadro: 'q3', bloqueia: true },
      { id: 'linha_a', sprite: 'linha', quadro: 'q4', desliga: ['olho1'] },
      { id: 'olho2', sprite: 'olho', quadro: 'q5', bloqueia: true, fixo: true },
      { id: 'espelho', sprite: 'espelho', quadro: 'q6', bloqueia: true },
    ],
  },
}
