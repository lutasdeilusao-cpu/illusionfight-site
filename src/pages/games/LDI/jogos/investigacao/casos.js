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
import fundoVestiario from './arte/vestiario-fundo.webp'
import vVisor from './arte/vestiario-visor.webp'
import vChave from './arte/vestiario-chave.webp'
import vLata from './arte/vestiario-lata.webp'
import vMoletom from './arte/vestiario-moletom.webp'
import vCracha from './arte/vestiario-cracha_vigia.webp'
import vBilhete from './arte/vestiario-bilhete.webp'
import fundoCartorio from './arte/cartorio-fundo.webp'
import cPasta from './arte/cartorio-pasta.webp'
import cFoto from './arte/cartorio-foto_metade.webp'
import cDigitais from './arte/cartorio-digitais.webp'
import cCarimbo from './arte/cartorio-carimbo.webp'
import cLeitor from './arte/cartorio-leitor.webp'
import cOculos from './arte/cartorio-oculos.webp'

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
  // Vestiário da Arena Leste: panorama 3:1, arrasta de ponta a ponta
  vestiario: {
    fundo: fundoVestiario,
    proporcao: 2172 / 724,
    objetos: [
      { id: 'moletom', arte: vMoletom, x: 27.5, y: 24, w: 3.6 },
      { id: 'chave', arte: vChave, x: 21, y: 80, w: 3 },
      { id: 'visor', arte: vVisor, x: 42, y: 48, w: 5 },
      { id: 'lata', arte: vLata, x: 67, y: 66, w: 2.6 },
      { id: 'cracha_vigia', arte: vCracha, x: 56.5, y: 29, w: 3 },
      { id: 'bilhete', arte: vBilhete, x: 73, y: 76, w: 3.6 },
    ],
    deducoes: [
      { pistas: ['cracha_vigia', 'chave'], flag: 'FARO_VIGIA' },
      { pistas: ['visor', 'moletom'], flag: 'FARO_LEVADO' },
      { pistas: ['bilhete', 'lata'], flag: 'FARO_RECADO' },
    ],
    minimo: 2,
    erros: 3,
  },
  // A gaveta do 47 no Cartório Fantasma: panorama 2:1
  cartorio: {
    fundo: fundoCartorio,
    proporcao: 1774 / 887,
    objetos: [
      { id: 'pasta', arte: cPasta, x: 40, y: 49, w: 7 },
      { id: 'carimbo', arte: cCarimbo, x: 54, y: 51, w: 5 },
      { id: 'oculos', arte: cOculos, x: 46, y: 57.5, w: 5 },
      { id: 'digitais', arte: cDigitais, x: 84.5, y: 57, w: 5 },
      { id: 'leitor', arte: cLeitor, x: 24.8, y: 33, w: 3.5 },
      { id: 'foto_metade', arte: cFoto, x: 88, y: 45, w: 3.6 },
    ],
    deducoes: [
      { pistas: ['digitais', 'leitor'], flag: 'FARO_INVASAO' },
      { pistas: ['carimbo', 'pasta'], flag: 'FARO_PRAZO' },
      { pistas: ['foto_metade', 'oculos'], flag: 'FARO_DELEGADA_SABE' },
    ],
    minimo: 2,
    erros: 3,
  },
}
