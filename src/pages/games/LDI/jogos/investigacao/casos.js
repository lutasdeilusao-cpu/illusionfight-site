// Casos do jogo de investigação do Faro (Investigacao.jsx).
// Cada caso: fundo (ilustração do cômodo) + objetos recortados (fundo
// transparente) por cima, em % do fundo (x, y = canto de cima à esquerda;
// w = largura). Clicar num objeto dá a pista; algumas dão item pro bolso.
// No quadro de pistas o jogador liga duas pistas; o par certo vira dedução
// (grava a flag). Textos em games.ldi.jogos.investigacao.<caso>.*
import fundoCubo47 from './arte/cubo47-fundo.webp'
import tenis from './arte/cubo47-tenis.webp'
import quadro from './arte/cubo47-quadro.webp'
import caneca from './arte/cubo47-caneca.webp'
import cracha from './arte/cubo47-cracha.webp'
import calendario from './arte/cubo47-calendario.webp'
import display from './arte/cubo47-display.webp'

export const CASOS = {
  cubo47: {
    fundo: fundoCubo47,
    proporcao: 16 / 9,
    objetos: [
      { id: 'tenis', arte: tenis, x: 35, y: 74, w: 7 },
      { id: 'quadro', arte: quadro, x: 70, y: 28, w: 6, item: 'foto_rasgada' },
      { id: 'caneca', arte: caneca, x: 45, y: 34.5, w: 3.4 },
      { id: 'cracha', arte: cracha, x: 78.5, y: 18.5, w: 3.6, item: 'cracha_leste' },
      { id: 'calendario', arte: calendario, x: 79, y: 42, w: 5 },
      { id: 'display', arte: display, x: 31, y: 35.5, w: 4.6 },
    ],
    deducoes: [
      { pistas: ['caneca', 'display'], flag: 'FARO_FUGIU' },
      { pistas: ['tenis', 'quadro'], flag: 'FARO_TERNO' },
      { pistas: ['calendario', 'cracha'], flag: 'FARO_DIA12' },
    ],
    // o caso fecha bem com pelo menos 2 deduções; 3 ligações erradas = o caso esfria
    minimo: 2,
    erros: 3,
  },
}
