// Lutas do Ler o golpe: a `sequencia` de poses que o adversário mostra, o
// prazo pra responder (s), quanto encurta por rodada e o mínimo de acertos.
import soco from './arte/storm-soco.webp'
import chute from './arte/storm-chute.webp'
import finta from './arte/storm-finta.webp'

export const POSES = { soco, chute, finta }

export const LUTAS = {
  storm: {
    prazo: 2.6, encurta: 0.15, prazoMin: 1.1, erros: 3, minimo: 7, flags: ['LONA_LEU_STORM'],
    sequencia: ['soco', 'soco', 'chute', 'finta', 'soco', 'chute', 'chute', 'finta', 'soco', 'finta'],
  },
}
