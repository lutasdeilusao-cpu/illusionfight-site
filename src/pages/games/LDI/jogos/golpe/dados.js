// Lutas do Ler o golpe: a `sequencia` de poses que o adversário mostra, o
// prazo pra responder (s), quanto encurta por rodada e o mínimo de acertos.
import soco from './arte/storm-soco.webp'
import chute from './arte/storm-chute.webp'
import finta from './arte/storm-finta.webp'

import kaeda_soco from './arte/kaeda-soco.webp'
import kaeda_chute from './arte/kaeda-chute.webp'
import kaeda_finta from './arte/kaeda-finta.webp'
import null_soco from './arte/null-soco.webp'
import null_chute from './arte/null-chute.webp'
import null_finta from './arte/null-finta.webp'
import chefe_soco from './arte/chefe-soco.webp'
import chefe_chute from './arte/chefe-chute.webp'
import chefe_finta from './arte/chefe-finta.webp'
import vigia_soco from './arte/vigia-soco.webp'
import vigia_chute from './arte/vigia-chute.webp'
import vigia_finta from './arte/vigia-finta.webp'
export const POSES = { soco, chute, finta }

export const LUTAS = {
  storm: {
    prazo: 2.6, encurta: 0.15, prazoMin: 1.1, erros: 3, minimo: 7, flags: ['LONA_LEU_STORM'],
    sequencia: ['soco', 'soco', 'chute', 'finta', 'soco', 'chute', 'chute', 'finta', 'soco', 'finta'],
  },
  // Ato II da Lona: a Kaeda testa sem aviso. Finta demais: quem se mexe primeiro apanha.
  kaeda: {
    poses: { soco: kaeda_soco, chute: kaeda_chute, finta: kaeda_finta },
    prazo: 2.2, encurta: 0.12, prazoMin: 1.0, erros: 3, minimo: 8, flags: ['LONA_LEU_KAEDA'],
    sequencia: ['finta', 'soco', 'finta', 'chute', 'soco', 'finta', 'finta', 'chute', 'soco', 'finta', 'chute'],
  },
  // Ato II: a Rainha do Mercado. Pesada e rápida, quase nunca finta — mas quando finta é no fim.
  chefe: {
    poses: { soco: chefe_soco, chute: chefe_chute, finta: chefe_finta },
    prazo: 1.9, encurta: 0.1, prazoMin: 0.9, erros: 3, minimo: 9, flags: ['LONA_PASSAGEM'],
    sequencia: ['soco', 'soco', 'chute', 'soco', 'chute', 'chute', 'soco', 'soco', 'chute', 'finta', 'soco', 'finta'],
  },
  // Ato III: o vigia da cabine. Curto e rápido: tem que apagar antes do rádio.
  vigia: {
    poses: { soco: vigia_soco, chute: vigia_chute, finta: vigia_finta },
    prazo: 1.5, encurta: 0.1, prazoMin: 0.9, erros: 2, minimo: 5, flags: ['LONA_APAGOU'],
    sequencia: ['chute', 'soco', 'finta', 'soco', 'chute', 'soco'],
  },
  // Ato IV: o NULL_ENTITY no telão do Mestre. Longo, acelera até o limite, mente muito.
  null: {
    poses: { soco: null_soco, chute: null_chute, finta: null_finta },
    prazo: 1.8, encurta: 0.08, prazoMin: 0.75, erros: 4, minimo: 12, flags: ['LONA_LEU_NULL'],
    sequencia: ['soco', 'finta', 'chute', 'finta', 'soco', 'soco', 'finta', 'chute', 'finta', 'soco', 'chute', 'finta', 'chute', 'soco', 'finta', 'soco'],
  },
}
