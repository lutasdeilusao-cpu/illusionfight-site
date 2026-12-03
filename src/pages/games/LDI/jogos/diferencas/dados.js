// Casos do jogo Alguém mexeu aqui. Pontos em % do quadro (x da largura, y e r
// da altura), medidos comparando os pixels do antes e do depois; `extra` são
// outros lugares que contam como a mesma diferença (o travesseiro saiu da cama
// E está no chão). Textos em games.ldi.jogos.diferencas.<caso>.
import antes from './arte/cubo47-antes.webp'
import depois from './arte/cubo47-depois.webp'

export const DIFERENCAS = {
  cubo47: {
    antes, depois, proporcao: 1672 / 941,
    pontos: [
      { x: 37.7, y: 24.5, r: 7 },                      // aviso vermelho na tela
      { x: 51.4, y: 55.3, r: 9 },                      // gaveta aberta
      { x: 33.9, y: 75.3, r: 10, extra: [{ x: 15.7, y: 54.5, r: 12 }] }, // travesseiro
      { x: 59, y: 24, r: 11 },                         // janela rachada
      { x: 77, y: 19.5, r: 5 },                        // um gancho a menos
    ],
    minimo: 4,
    erros: 5,
    flags: ['FARO_MEXERAM'],
  },
}
