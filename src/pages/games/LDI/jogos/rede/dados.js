// Níveis da Rede. Placas em ordem de linha; `tipo`: reto, curva, t, cruz,
// nucleo (de onde sai a energia) ou porta (onde ela tem que chegar); `rot` é o
// giro inicial (0–3, de 90 em 90°); `fixa` não gira. null = buraco.
// Lados de cada tipo com rot 0: 0 cima, 1 direita, 2 baixo, 3 esquerda.
import fundo from './arte/rede-fundo.webp'
import reto from './arte/reto.webp'
import curva from './arte/curva.webp'
import t from './arte/t.webp'
import cruz from './arte/cruz.webp'
import nucleo from './arte/nucleo.webp'
import porta from './arte/porta.webp'

export const FUNDO = fundo
export const TILES = { reto, curva, t, cruz, nucleo, porta }
export const TIPOS = { reto: [0, 2], curva: [0, 1], t: [0, 1, 2], cruz: [0, 1, 2, 3], nucleo: [2], porta: [0] }

const N = { tipo: null } // buraco no tabuleiro
export const REDES = {
  energia: {
    linhas: 4, colunas: 4, girosMax: 14, flags: ['FIO_ENERGIA'],
    placas: [
      { tipo: 'nucleo', fixa: true }, { tipo: 'curva', rot: 2 }, { tipo: 'reto', rot: 0 }, { tipo: 'curva', rot: 1 },
      { tipo: 'curva', rot: 1 }, { tipo: 't', rot: 2 }, N, { tipo: 'reto', rot: 1 },
      { tipo: 'reto', rot: 1 }, { tipo: 'curva', rot: 0 }, { tipo: 'cruz' }, { tipo: 'curva', rot: 3 },
      { tipo: 'curva', rot: 2 }, { tipo: 'reto', rot: 0 }, { tipo: 'curva', rot: 1 }, { tipo: 'porta', fixa: true, rot: 0 },
    ],
  },
  // Ato II do Fio: o furo no arquivo do MDI pra provar valor pra Kaeda (mínimo 17 giros)
  mdi: {
    linhas: 5, colunas: 5, girosMax: 24, flags: ['FIO_FURO_MDI'],
    placas: [
      { tipo: 'nucleo', fixa: true }, { tipo: 'reto', rot: 1 }, { tipo: 'curva', rot: 3 }, N, { tipo: 'curva', rot: 2 },
      { tipo: 'reto', rot: 0 }, { tipo: 'curva', rot: 2 }, { tipo: 't', rot: 2 }, { tipo: 'curva', rot: 3 }, { tipo: 't', rot: 0 },
      { tipo: 'reto', rot: 1 }, { tipo: 'curva', rot: 0 }, { tipo: 'curva', rot: 3 }, { tipo: 'curva', rot: 2 }, { tipo: 'curva', rot: 1 },
      { tipo: 'curva', rot: 2 }, { tipo: 'curva', rot: 2 }, { tipo: 'reto', rot: 3 }, { tipo: 'curva', rot: 3 }, { tipo: 'curva', rot: 0 },
      { tipo: 'reto', rot: 2 }, N, { tipo: 'curva', rot: 3 }, { tipo: 'curva', rot: 0 }, { tipo: 'porta', fixa: true, rot: 0 },
    ],
  },
  // Ato III do Fio: apagar as câmeras do andar da Yohualticit (mínimo 21 giros)
  cameras: {
    linhas: 6, colunas: 6, girosMax: 30, flags: ['FIO_CAMERAS'],
    placas: [
      { tipo: 'nucleo', fixa: true }, { tipo: 'curva', rot: 1 }, { tipo: 'curva', rot: 2 }, { tipo: 'curva', rot: 1 }, { tipo: 'reto', rot: 2 }, { tipo: 'reto', rot: 3 },
      { tipo: 'reto', rot: 1 }, { tipo: 'curva', rot: 1 }, { tipo: 'reto', rot: 1 }, { tipo: 'reto', rot: 2 }, { tipo: 'curva', rot: 1 }, { tipo: 't', rot: 2 },
      { tipo: 'reto', rot: 1 }, { tipo: 'curva', rot: 0 }, { tipo: 'curva', rot: 2 }, N, { tipo: 'curva', rot: 1 }, { tipo: 't', rot: 3 },
      { tipo: 'curva', rot: 0 }, { tipo: 't', rot: 2 }, { tipo: 'reto', rot: 3 }, { tipo: 'curva', rot: 3 }, { tipo: 'curva', rot: 0 }, { tipo: 't', rot: 0 },
      { tipo: 'curva', rot: 2 }, { tipo: 'reto', rot: 1 }, { tipo: 'reto', rot: 1 }, N, { tipo: 't', rot: 2 }, { tipo: 'curva', rot: 3 },
      N, { tipo: 'curva', rot: 2 }, { tipo: 't', rot: 3 }, { tipo: 'curva', rot: 0 }, { tipo: 'reto', rot: 0 }, { tipo: 'porta', fixa: true, rot: 0 },
    ],
  },
}
