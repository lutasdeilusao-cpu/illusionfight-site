// Fases do Telhados. `obstaculos`: { t: segundo em que chega no protagonista,
// tipo: caixa | vao (pular) | varal (rolar) }; `velocidade`: % da cena por
// segundo; `folego`: erros que aguenta. Ritmo marcado em tempos de 0,6 s.
import fundo from './arte/telhados-fundo.webp'
import correr from './arte/correr.webp'
import pular from './arte/pular.webp'
import rolar from './arte/rolar.webp'
import varal from './arte/varal.webp'
import caixa from './arte/caixa.webp'
import vao from './arte/vao.webp'

export const FUNDO = fundo
export const SPRITES = { correr, pular, rolar, varal, caixa, vao }

const b = n => +(1.8 + n * 0.6).toFixed(2) // tempo n do compasso
export const FASES = {
  perseguicao: {
    velocidade: 32, folego: 3, duracao: 26, flags: ['LONA_ALCANCOU'],
    obstaculos: [
      { t: b(2), tipo: 'caixa' }, { t: b(5), tipo: 'varal' }, { t: b(8), tipo: 'vao' }, { t: b(10), tipo: 'caixa' },
      { t: b(12), tipo: 'varal' }, { t: b(14), tipo: 'vao' }, { t: b(16), tipo: 'varal' }, { t: b(17), tipo: 'caixa' },
      { t: b(19), tipo: 'vao' }, { t: b(21), tipo: 'varal' }, { t: b(22), tipo: 'caixa' }, { t: b(24), tipo: 'vao' },
      { t: b(26), tipo: 'varal' }, { t: b(27), tipo: 'caixa' }, { t: b(29), tipo: 'varal' }, { t: b(30), tipo: 'vao' },
      { t: b(32), tipo: 'caixa' }, { t: b(33), tipo: 'varal' }, { t: b(35), tipo: 'vao' }, { t: b(36), tipo: 'caixa' },
    ],
  },
}
