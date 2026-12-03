// Casos do Seguir o rastro. Nós em % do mapa (x da largura, y da altura);
// trilhas ligam dois nós; só as `certa` têm pegada molhada. Os becos (b1…)
// são finais sem saída (texto em games.ldi.jogos.rastro.<caso>.beco.<id>).
import mapaBeco from './arte/beco-mapa.webp'
import molhada from './arte/molhada.webp'
import seca from './arte/seca.webp'
import marcador from './arte/marcador.webp'

export const RASTROS = {
  beco: {
    mapa: mapaBeco, molhada, seca, marcador,
    proporcao: 1774 / 887,
    inicio: 'p', destino: 'd',
    nos: [
      { id: 'p', x: 11, y: 50 }, { id: 'j1', x: 51, y: 51 }, { id: 'j2', x: 61, y: 63 }, { id: 'j3', x: 83, y: 53 }, { id: 'd', x: 94, y: 43 },
      { id: 'b1', x: 55, y: 9 }, { id: 'b2', x: 33, y: 23 }, { id: 'b3', x: 12, y: 80 }, { id: 'b4', x: 63, y: 92 }, { id: 'b5', x: 98, y: 63 },
    ],
    trilhas: [
      { de: 'p', para: 'j1', certa: true }, { de: 'p', para: 'b3' },
      { de: 'j1', para: 'j2', certa: true }, { de: 'j1', para: 'b1' }, { de: 'j1', para: 'b2' },
      { de: 'j2', para: 'j3', certa: true }, { de: 'j2', para: 'b4' },
      { de: 'j3', para: 'd', certa: true }, { de: 'j3', para: 'b5' },
    ],
    erros: 2,
    flags: ['FARO_ACHOU_PORTA'],
  },
}
