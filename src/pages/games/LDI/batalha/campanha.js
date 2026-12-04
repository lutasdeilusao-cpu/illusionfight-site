// Faixas e marcações de tempo dos duelos de campanha.
import { SITE_CDN } from '../../../../lib/siteCdn'
const luta01 = `${SITE_CDN}/musica/ldi/luta-01.mp3`
const luta02 = `${SITE_CDN}/musica/ldi/luta-02.mp3`
const luta03 = `${SITE_CDN}/musica/ldi/luta-03.mp3`
const luta04 = `${SITE_CDN}/musica/ldi/luta-04.mp3`
const luta05 = `${SITE_CDN}/musica/ldi/luta-05.mp3`
const luta06 = `${SITE_CDN}/musica/ldi/luta-06.mp3`
const luta07 = `${SITE_CDN}/musica/ldi/luta-07.mp3`
const luta08 = `${SITE_CDN}/musica/ldi/luta-08.mp3`
// (a 02 e a 04 batem em 154 e 141; a luta anda na metade, senão as notas grudam)
// Toda música toca um pouco acelerada (VELOCIDADE); o bpm da luta acompanha.
const VELOCIDADE = 1.08
const MUSICAS = {
  // a 01 bate a 100, mas o golpe segue o pulso de 50 (um a cada 1,2 s, na caixa), medido na versão equalizada
  1: { url: luta01, bpm: 49.999, entrada: 6.024 },
  2: { url: luta02, bpm: 154.414 / 2, entrada: 2.855 },
  3: { url: luta03, bpm: 97.996, entrada: 6.201 },
  4: { url: luta04, bpm: 141.325 / 2, entrada: 9.201 },
  5: { url: luta05, bpm: 119.895, entrada: 9.867 },
  6: { url: luta06, bpm: 111.999, entrada: 10.166 },
  7: { url: luta07, bpm: 110.65, entrada: 5.755 },
  8: { url: luta08, bpm: 99.998, entrada: 8.598 },
}

export const TUTORIAL = { id: 9 }

export const INIMIGOS = Object.entries(MUSICAS).map(([id, musica]) => ({
  id: Number(id),
  musica: { ...musica, velocidade: VELOCIDADE },
  bpm: musica.bpm * VELOCIDADE,
}))
