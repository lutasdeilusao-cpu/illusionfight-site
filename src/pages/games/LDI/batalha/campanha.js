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

// Rivais próprios de cada Veia (id 10+): nome e cara deles; a música (`faixa`) e a
// arena vêm emprestadas de um duelo da lista. A dificuldade é do degrau (`nivel`
// na escolha; `degrau` = o da história, usado no laboratório), nunca do rival: quem vem cedo na Veia é fácil, quem vem tarde é difícil.
export const ELENCO_VEIA = {
  10: { faixa: 1, arena: 9, degrau: 1 }, // Faro: Zelador do Cartório
  11: { faixa: 2, arena: 2, degrau: 2 }, // Faro: Vera
  12: { faixa: 3, arena: 4, degrau: 4 }, // Faro: Gerente da Arena Leste
  13: { faixa: 5, arena: 2, degrau: 5 }, // Faro: o Vigia
  14: { faixa: 7, arena: 7, degrau: 7 }, // Faro: Sentinela do Cofre
  15: { faixa: 3, arena: 4, degrau: 1 }, // Faro: Navalha
  16: { faixa: 2, arena: 2, degrau: 1 }, // Fio: Patch
  17: { faixa: 4, arena: 2, degrau: 2 }, // Fio: Prensa
  18: { faixa: 6, arena: 7, degrau: 4 }, // Fio: Recuperador
  19: { faixa: 6, arena: 7, degrau: 5 }, // Fio: Drone de Ronda
  20: { faixa: 1, arena: 1, degrau: 1 }, // Lona: Pupilo do Mestre
  21: { faixa: 6, arena: 4, degrau: 3 }, // Lona: Brutamontes da Penha
  22: { faixa: 3, arena: 1, degrau: 3 }, // Lona: Parceira de Córner
  23: { faixa: 5, arena: 4, degrau: 6 }, // Lona: Rainha do Mercado
  24: { faixa: 7, arena: 7, degrau: 7 }, // Lona: ICE da Cabine
  25: { faixa: 2, arena: 2, degrau: 1 }, // Caô: Palito
  26: { faixa: 3, arena: 2, degrau: 2 }, // Caô: Agulha
  27: { faixa: 4, arena: 2, degrau: 4 }, // Caô: Mascate
  28: { faixa: 4, arena: 4, degrau: 5 }, // Caô: Fiscal da Escada
  29: { faixa: 5, arena: 4, degrau: 6 }, // Caô: Cobrador de Kronos
  30: { faixa: 7, arena: 7, degrau: 7 }, // Caô: Arremate
  31: { faixa: 2, arena: 2, degrau: 2 }, // Estática: Válvula Fria
  32: { faixa: 4, arena: 4, degrau: 4 }, // Estática: Rádio Três
  33: { faixa: 5, arena: 7, degrau: 5 }, // Estática: Portadora
  34: { faixa: 7, arena: 7, degrau: 7 }, // Estática: Corta-Sinal
}

export const INIMIGOS = Object.entries(MUSICAS).map(([id, musica]) => ({
  id: Number(id),
  musica: { ...musica, velocidade: VELOCIDADE },
  bpm: musica.bpm * VELOCIDADE,
}))
