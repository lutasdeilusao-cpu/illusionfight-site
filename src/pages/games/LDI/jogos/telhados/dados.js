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

import fundoMercado from './arte/fundo-mercado.webp'
import fundoArena from './arte/fundo-arena.webp'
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
  // Ato II da Lona: o moleque das apostas por cima da feira (lona, zinco, varal de lâmpada)
  mercado: {
    fundo: fundoMercado, chaoBaixo: true, velocidade: 34, folego: 3, duracao: 22, flags: ['LONA_MERCADO'],
    obstaculos: [{ t: b(2), tipo: 'caixa' }, { t: b(4), tipo: 'caixa' }, { t: b(6), tipo: 'varal' }, { t: b(7.5), tipo: 'vao' }, { t: b(9), tipo: 'varal' }, { t: b(10), tipo: 'caixa' }, { t: b(12), tipo: 'vao' }, { t: b(13), tipo: 'varal' }, { t: b(14.5), tipo: 'caixa' }, { t: b(16), tipo: 'varal' }, { t: b(17), tipo: 'varal' }, { t: b(19), tipo: 'vao' }, { t: b(20), tipo: 'caixa' }, { t: b(21.5), tipo: 'varal' }, { t: b(23), tipo: 'caixa' }, { t: b(24), tipo: 'vao' }, { t: b(26), tipo: 'varal' }, { t: b(27), tipo: 'caixa' }, { t: b(28), tipo: 'varal' }, { t: b(30), tipo: 'vao' }],
  },
  // Ato III: o teto da Arena Leste até a cabine da coleta. Mais rápido, mais denso.
  arena: {
    fundo: fundoArena, chaoBaixo: true, velocidade: 38, folego: 3, duracao: 22, flags: ['LONA_ARENA'],
    obstaculos: [{ t: b(2), tipo: 'vao' }, { t: b(3.5), tipo: 'varal' }, { t: b(5), tipo: 'caixa' }, { t: b(6), tipo: 'vao' }, { t: b(7.5), tipo: 'varal' }, { t: b(8.5), tipo: 'caixa' }, { t: b(10), tipo: 'varal' }, { t: b(11), tipo: 'vao' }, { t: b(12), tipo: 'caixa' }, { t: b(13.5), tipo: 'varal' }, { t: b(14.5), tipo: 'varal' }, { t: b(16), tipo: 'vao' }, { t: b(17), tipo: 'caixa' }, { t: b(18), tipo: 'varal' }, { t: b(19.5), tipo: 'vao' }, { t: b(20.5), tipo: 'caixa' }, { t: b(21.5), tipo: 'varal' }, { t: b(23), tipo: 'vao' }, { t: b(24), tipo: 'caixa' }, { t: b(25), tipo: 'varal' }, { t: b(26), tipo: 'vao' }, { t: b(27.5), tipo: 'caixa' }, { t: b(28.5), tipo: 'varal' }, { t: b(30), tipo: 'vao' }],
  },
}
