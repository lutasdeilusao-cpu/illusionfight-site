// Casos do Seguir o rastro. Nós em % do mapa (x da largura, y da altura),
// sempre em cima das ruas desenhadas. Cada trilha liga dois nós e leva a
// `pista` (o que ficou no chão perto daquela saída): na certa, algo do
// suspeito; nas erradas, coisa de outra gente. Os becos (b1…) são finais sem
// saída (texto em games.ldi.jogos.rastro.<caso>.beco.<id>). No destino não tem
// marca: `entradas` são os lugares por onde ele PODERIA ter entrado (só uma
// `certa`), tocados no escuro até a certa acender.
import mapa from './arte/bairro-mapa.webp'
import pe from './arte/molhada.webp'
import marcador from './arte/marcador.webp'
import cafe from './arte/pista-cafe.webp'
import agua from './arte/pista-agua.webp'
import cordao from './arte/pista-cordao.webp'
import meia from './arte/pista-meia.webp'
import tampa from './arte/pista-tampa.webp'
import gotas from './arte/pista-gotas.webp'
import lata from './arte/pista-lata.webp'
import chiclete from './arte/pista-chiclete.webp'
import guarda from './arte/pista-guarda.webp'
import sacola from './arte/pista-sacola.webp'
import bituca from './arte/pista-bituca.webp'
import embrulho from './arte/pista-embrulho.webp'

const P = (id, arte) => ({ id, arte })

export const RASTROS = {
  // 1.faro.1: o dono do cubo 47 fugindo pelo bairro (mapa 3:1, becos pra todo lado)
  beco: {
    mapa, pe, marcador,
    proporcao: 2172 / 724,
    inicio: 'p', destino: 'd',
    nos: [
      { id: 'p', x: 11, y: 46 }, { id: 'j1', x: 26, y: 48 }, { id: 'j2', x: 37, y: 56 }, { id: 'j3', x: 45.5, y: 57 },
      { id: 'j4', x: 45, y: 34 }, { id: 'j5', x: 55.5, y: 26 }, { id: 'j6', x: 70, y: 36 }, { id: 'j7', x: 71, y: 63.5 }, { id: 'd', x: 77, y: 61 },
      { id: 'b1', x: 49.5, y: 84 }, { id: 'b2', x: 5.5, y: 82 }, { id: 'b3', x: 51.5, y: 67 }, { id: 'b4', x: 6.3, y: 22 }, { id: 'b5', x: 60.2, y: 11 },
      { id: 'b6', x: 37, y: 21 }, { id: 'b7', x: 31.5, y: 69 }, { id: 'b8', x: 28.5, y: 23 }, { id: 'b9', x: 86.5, y: 38 },
    ],
    trilhas: [
      { de: 'p', para: 'j1', certa: true, pista: P('cafe', cafe) },
      { de: 'p', para: 'b4', pista: P('guarda', guarda) },
      { de: 'p', para: 'b2', pista: P('sacola', sacola) },
      { de: 'j1', para: 'j2', certa: true, pista: P('agua', agua) },
      { de: 'j1', para: 'b8', pista: P('bituca', bituca) },
      { de: 'j2', para: 'j3', certa: true, pista: P('cordao', cordao) },
      { de: 'j2', para: 'b7', pista: P('lata', lata) },
      { de: 'j3', para: 'j4', certa: true, pista: P('tampa', tampa) },
      { de: 'j3', para: 'b3', pista: P('sacola', sacola) },
      { de: 'j3', para: 'b1', pista: P('embrulho', embrulho) },
      { de: 'j4', para: 'j5', certa: true, pista: P('gotas', gotas) },
      { de: 'j4', para: 'b6', pista: P('chiclete', chiclete) },
      { de: 'j5', para: 'j6', certa: true, pista: P('meia', meia) },
      { de: 'j5', para: 'b5', pista: P('guarda', guarda) },
      { de: 'j6', para: 'j7', certa: true, pista: P('agua', agua) },
      { de: 'j6', para: 'b9', pista: P('bituca', bituca) },
      { de: 'j7', para: 'd', certa: true, pista: P('cafe', cafe) },
    ],
    entradas: [
      { id: 'servico', x: 80.2, y: 56, w: 3.4, certa: true },
      { id: 'janela', x: 79.3, y: 83.7, w: 3.5 },
      { id: 'bueiro', x: 69.5, y: 35, w: 3 },
      { id: 'aco', x: 94.3, y: 26, w: 2.6 },
    ],
    frio: 3, // erros (trilha errada ou trilha que secou) até o rastro esfriar
    seca: 14, // segundos até as pegadas de um cruzamento secarem
    flags: ['FARO_ACHOU_PORTA'],
    flagsFalha: ['FARO_ATRASADO'], // perdeu: chega tarde (1.faro.2b), cubo revirado, uma prova a menos no mural
  },
}
