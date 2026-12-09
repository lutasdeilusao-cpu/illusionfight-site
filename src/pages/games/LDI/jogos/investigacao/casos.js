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
import vArm1 from './arte/vestiario-armario1-aberto.webp'
import vArm2 from './arte/vestiario-armario2-aberto.webp'
import vArm3 from './arte/vestiario-armario3-aberto.webp'
import vRalo from './arte/vestiario-ralo-aberto.webp'
import fundoCartorio from './arte/cartorio-fundo.webp'
import cPasta from './arte/cartorio-pasta.webp'
import cFoto from './arte/cartorio-foto_metade.webp'
import cDigitais from './arte/cartorio-digitais.webp'
import cCarimbo from './arte/cartorio-carimbo.webp'
import cLeitor from './arte/cartorio-leitor.webp'
import cOculos from './arte/cartorio-oculos.webp'

import ab_sala from './arte/abrigo-sala.webp'
import ab_corredor from './arte/abrigo-corredor.webp'
import ab_quarto from './arte/abrigo-quarto.webp'
import ab_deposito from './arte/abrigo-deposito.webp'
import ab_pegada from './arte/abrigo-pegada.webp'
import ab_alfinete from './arte/abrigo-alfinete.webp'
import ab_pastel from './arte/abrigo-pastel.webp'
import ab_rastreador from './arte/abrigo-rastreador.webp'
import ab_caneca from './arte/abrigo-caneca.webp'
import ab_cigarro from './arte/abrigo-cigarro.webp'
import ab_fechadura from './arte/abrigo-fechadura.webp'
import ab_chaveiro from './arte/abrigo-chaveiro.webp'
import ab_bilhete from './arte/abrigo-bilhete.webp'
import ab_sobretudo from './arte/abrigo-sobretudo.webp'
import ab_cabo from './arte/abrigo-cabo.webp'
import ab_tenis from './arte/abrigo-tenis.webp'
import le_recepcao from './arte/leste-recepcao.webp'
import le_corredor from './arte/leste-corredor.webp'
import le_escritorio from './arte/leste-escritorio.webp'
import le_seguranca from './arte/leste-seguranca.webp'
import le_ingresso from './arte/leste-ingresso.webp'
import le_cartao from './arte/leste-cartao.webp'
import le_copo from './arte/leste-copo.webp'
import le_caderno from './arte/leste-caderno.webp'
import le_lente from './arte/leste-lente.webp'
import le_envelope from './arte/leste-envelope.webp'
import le_pendrive from './arte/leste-pendrive.webp'
import le_foto_aperto from './arte/leste-foto_aperto.webp'
import le_luva from './arte/leste-luva.webp'
import le_chave_vermelha from './arte/leste-chave_vermelha.webp'
import le_pager from './arte/leste-pager.webp'
import le_caneca_sol from './arte/leste-caneca_sol.webp'
import de_patio from './arte/deposito-patio.webp'
import de_galpao from './arte/deposito-galpao.webp'
import de_servidores from './arte/deposito-servidores.webp'
import de_pegada_barro from './arte/deposito-pegada_barro.webp'
import de_cadeado from './arte/deposito-cadeado.webp'
import de_etiqueta from './arte/deposito-etiqueta.webp'
import de_botao_sobretudo from './arte/deposito-botao_sobretudo.webp'
import de_cigarro_pixel from './arte/deposito-cigarro_pixel.webp'
import de_pe_de_cabra from './arte/deposito-pe_de_cabra.webp'
import de_lamina from './arte/deposito-lamina.webp'
import de_prancheta from './arte/deposito-prancheta.webp'
import de_drone from './arte/deposito-drone.webp'
import de_cubo from './arte/deposito-cubo.webp'
import de_foto_metade from './arte/deposito-foto_metade.webp'
import de_botao_emergencia from './arte/deposito-botao_emergencia.webp'
import mu_fundo from './arte/mural.webp'
import c47_banheiro from './arte/cubo47-banheiro.webp'
import v_chuveiros from './arte/vestiario-chuveiros.webp'
import c_arquivo from './arte/cartorio-arquivo.webp'
import ab_poco from './arte/abrigo-poco.webp'
import de_pilhas from './arte/deposito-pilhas.webp'
import mu_polaroid from './arte/mural-polaroid.webp'
import mu_mapa from './arte/mural-mapa.webp'
import mu_log from './arte/mural-log.webp'
import mu_chave from './arte/mural-chave.webp'
import mu_cracha from './arte/mural-cracha.webp'
import mu_carretel from './arte/mural-carretel.webp'
import esc_cubo47_fundo_cama from './arte/cubo47-fundo-cama-aberto.webp'
import esc_cubo47_fundo_gaveta from './arte/cubo47-fundo-gaveta-aberto.webp'
import esc_cartorio_fundo_gaveta from './arte/cartorio-fundo-gaveta-aberto.webp'
import esc_cartorio_fundo_arquivo from './arte/cartorio-fundo-arquivo-aberto.webp'
import esc_abrigo_sala_almofada from './arte/abrigo-sala-almofada-aberto.webp'
import esc_abrigo_quarto_cama from './arte/abrigo-quarto-cama-aberto.webp'
import esc_abrigo_quarto_gaveta from './arte/abrigo-quarto-gaveta-aberto.webp'
import esc_abrigo_quarto_armario from './arte/abrigo-quarto-armario-aberto.webp'
import esc_abrigo_deposito_caixote from './arte/abrigo-deposito-caixote-aberto.webp'
import esc_leste_escritorio_cofre from './arte/leste-escritorio-cofre-aberto.webp'
import esc_leste_escritorio_arquivo from './arte/leste-escritorio-arquivo-aberto.webp'
import esc_leste_seguranca_gaveta from './arte/leste-seguranca-gaveta-aberto.webp'
import esc_leste_corredor_armario from './arte/leste-corredor-armario-aberto.webp'
import esc_leste_recepcao_balcao from './arte/leste-recepcao-balcao-aberto.webp'
import esc_deposito_patio_conteiner from './arte/deposito-patio-conteiner-aberto.webp'
import esc_deposito_galpao_caixote from './arte/deposito-galpao-caixote-aberto.webp'
import esc_deposito_servidores_rack from './arte/deposito-servidores-rack-aberto.webp'

export const CASOS = {
  cubo47: {
    inicio: 'quarto',
    comodos: {
      quarto: {
        fundo: fundoCubo47, proporcao: 16 / 9,
        objetos: [
          { id: 'tenis', arte: tenis, x: 11.5, y: 70.0, w: 7, dentro: 'cama' },
          { id: 'quadro', arte: quadro, x: 70, y: 28, w: 5.2, item: 'foto_rasgada' },
          { id: 'cracha', arte: cracha, x: 50.5, y: 46.0, w: 3.0, item: 'cracha_leste', dentro: 'gaveta' },
          { id: 'calendario', arte: calendario, x: 79, y: 42, w: 4.2 },
        ],
        esconderijos: [
          { id: 'gaveta', x: 42, y: 40, w: 16, h: 26, aberto: esc_cubo47_fundo_gaveta, ax: 42, ay: 40, aw: 16 },
          { id: 'cama', acao: 'levantar', x: 0, y: 40, w: 30, h: 60, aberto: esc_cubo47_fundo_cama, ax: 0, ay: 40, aw: 30 },
        ],
        portas: [{ para: 'banheiro', x: 89.5, y: 50, chega: 1 }],
      },
      banheiro: {
        fundo: c47_banheiro, proporcao: 2,
        objetos: [
          { id: 'caneca', arte: caneca, x: 15.5, y: 51, w: 3.4, semFlag: 'FARO_ATRASADO' }, // chegou atrasado: levaram o café
          { id: 'display', arte: display, x: 76, y: 27, w: 4.6 },
        ],
        portas: [{ para: 'quarto', x: 93, y: 58, chega: 0.9 }],
      },
    },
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
    inicio: 'vestiario',
    comodos: {
     vestiario: {
    fundo: fundoVestiario,
    proporcao: 2172 / 724,
    objetos: [
      { id: 'visor', arte: vVisor, x: 42.5, y: 42.5, w: 4.2 },
      { id: 'lata', arte: vLata, x: 13.3, y: 72, w: 1.8, dentro: 'armario3' },
      { id: 'cracha_vigia', arte: vCracha, x: 9.6, y: 40, w: 2.2, dentro: 'armario2' },
      { id: 'bilhete', arte: vBilhete, x: 69.0, y: 81.5, w: 2.5, dentro: 'ralo' },
    ],
    // armário 1 vazio de propósito; os outros guardam pista
    esconderijos: [
      { id: 'armario1', x: 2.6, y: 6, w: 4.6, h: 84, aberto: vArm1, ax: 2.39, ay: 0, aw: 5.16 },
      { id: 'armario2', x: 7.5, y: 8, w: 3.9, h: 80, aberto: vArm2, ax: 7.37, ay: 0, aw: 4.33 },
      { id: 'armario3', x: 11.6, y: 10, w: 3.5, h: 76, aberto: vArm3, ax: 11.51, ay: 0, aw: 3.87 },
      { id: 'ralo', acao: 'levantar', x: 66.5, y: 80, w: 9, h: 10, aberto: vRalo, ax: 63.35, ay: 71.96, aw: 12.43 },
    ],
    portas: [{ para: 'chuveiros', x: 76, y: 52, chega: 0 }],
     },
     chuveiros: {
        fundo: v_chuveiros, proporcao: 2,
        objetos: [
          { id: 'moletom', arte: vMoletom, x: 35, y: 39, w: 5.4 },
          { id: 'chave', arte: vChave, x: 52, y: 65, w: 4.5 },
        ],
        portas: [{ para: 'vestiario', x: 5, y: 62, chega: 0.75 }],
     },
    },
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
    inicio: 'sala',
    comodos: {
     sala: {
    fundo: fundoCartorio,
    proporcao: 1774 / 887,
    objetos: [
      { id: 'pasta', arte: cPasta, x: 40, y: 49, w: 7 },
      { id: 'carimbo', arte: cCarimbo, x: 54, y: 51, w: 5 },
      { id: 'oculos', arte: cOculos, x: 23.5, y: 69.5, w: 3.8, dentro: 'gaveta' },
      { id: 'foto_metade', arte: cFoto, x: 4.4, y: 33.5, w: 2.6, dentro: 'arquivo' },
    ],
    esconderijos: [
      { id: 'arquivo', x: 0, y: 26, w: 12, h: 20, aberto: esc_cartorio_fundo_arquivo, ax: 0, ay: 26, aw: 12 },
      { id: 'gaveta', x: 19, y: 60, w: 14, h: 35, aberto: esc_cartorio_fundo_gaveta, ax: 19, ay: 60, aw: 14 },
    ],
    portas: [{ para: 'arquivo', x: 50, y: 44, chega: 0.4 }],
     },
     // arquivo dos fundos: sala ALTA, a câmera começa no chão e sobe até a passarela
     arquivo: {
        fundo: c_arquivo, proporcao: 1448 / 1086, alto: 1.7, inicioY: 1,
        objetos: [
          { id: 'leitor', arte: cLeitor, x: 37, y: 68, w: 5.2 },
          { id: 'digitais', arte: cDigitais, x: 66, y: 24, w: 7.5 },
        ],
        portas: [{ para: 'sala', x: 7, y: 56, chega: 0.5 }],
     },
    },
    deducoes: [
      { pistas: ['digitais', 'leitor'], flag: 'FARO_INVASAO' },
      { pistas: ['carimbo', 'pasta'], flag: 'FARO_PRAZO' },
      { pistas: ['foto_metade', 'oculos'], flag: 'FARO_DELEGADA_SABE' },
    ],
    minimo: 2,
    erros: 3,
  },
  // Ato II do Faro: o abrigo da Kaeda invadido. Vários cômodos ligados por
  // portas; `chega` = de que lado (0–1) a câmera abre quando você entra.
  abrigo: {
    inicio: 'sala',
    comodos: {
      sala: {
        fundo: ab_sala, proporcao: 2, inicio: 0.3,
        objetos: [
          { id: 'pegada', arte: ab_pegada, x: 28, y: 76, w: 5.2 },
          { id: 'rastreador', arte: ab_rastreador, x: 11.4, y: 79.0, w: 3.2, dentro: 'almofada' },
          { id: 'caneca', arte: ab_caneca, x: 58, y: 53, w: 2.8 },
          { id: 'pastel', arte: ab_pastel, x: 51, y: 54, w: 3.0 },
        ],
        esconderijos: [
          { id: 'almofada', acao: 'levantar', x: 0, y: 58, w: 26, h: 42, aberto: esc_abrigo_sala_almofada, ax: 0, ay: 58, aw: 26 },
        ],
        portas: [{ para: 'corredor', x: 93, y: 62, chega: 0 }, { para: 'poco', x: 11.5, y: 28, chega: 0.5 }],
      },
      // poço da escada: sala ALTA, sobe até o alçapão da rua
      poco: {
        fundo: ab_poco, proporcao: 1448 / 1086, alto: 1.7, inicioY: 1,
        objetos: [
          { id: 'alfinete', arte: ab_alfinete, x: 64, y: 34, w: 6 },
        ],
        portas: [{ para: 'sala', x: 50, y: 86, giro: 180, chega: 0.1 }],
      },
      corredor: {
        fundo: ab_corredor, proporcao: 2,
        objetos: [
          { id: 'sobretudo', arte: ab_sobretudo, x: 78, y: 38, w: 4 },
          { id: 'tenis', arte: ab_tenis, x: 62, y: 80, w: 5 },
        ],
        portas: [
          { para: 'sala', x: 11, y: 56, chega: 1 },
          { para: 'quarto', x: 56.5, y: 56, chega: 0 },
          { para: 'deposito', x: 91.5, y: 54, chega: 0 },
        ],
      },
      quarto: {
        fundo: ab_quarto, proporcao: 2,
        objetos: [
          { id: 'bilhete', arte: ab_bilhete, x: 50.0, y: 56.0, w: 3.2, dentro: 'cama' },
          { id: 'cigarro', arte: ab_cigarro, x: 69.2, y: 60.0, w: 2.8, dentro: 'gaveta' },
        ],
        esconderijos: [
          { id: 'armario', x: 19, y: 16, w: 17, h: 62, aberto: esc_abrigo_quarto_armario, ax: 19, ay: 16, aw: 17 },
          { id: 'cama', acao: 'levantar', x: 35, y: 40, w: 31, h: 32, aberto: esc_abrigo_quarto_cama, ax: 35, ay: 40, aw: 34 },
          { id: 'gaveta', x: 66, y: 52, w: 14, h: 32, aberto: esc_abrigo_quarto_gaveta, ax: 66, ay: 52, aw: 14 },
        ],
        portas: [{ para: 'corredor', x: 11, y: 54, chega: 0.5 }],
      },
      deposito: {
        fundo: ab_deposito, proporcao: 2,
        objetos: [
          { id: 'fechadura', arte: ab_fechadura, x: 92, y: 45, w: 4 },
          { id: 'chaveiro', arte: ab_chaveiro, x: 32.5, y: 54.5, w: 2.6, dentro: 'caixote' },
          { id: 'cabo', arte: ab_cabo, x: 64, y: 62, w: 5 },
        ],
        esconderijos: [
          { id: 'caixote', x: 19, y: 40, w: 33, h: 32, aberto: esc_abrigo_deposito_caixote, ax: 19, ay: 40, aw: 33 },
        ],
        portas: [{ para: 'corredor', x: 10, y: 56, chega: 1 }],
      },
    },
    deducoes: [
      { pistas: ['rastreador', 'bilhete'], flag: 'FARO_RASTREADOR' },
      { pistas: ['caneca', 'sobretudo'], flag: 'FARO_VERA' },
      { pistas: ['fechadura', 'tenis'], flag: 'FARO_SAIDA' },
      { pistas: ['cabo', 'chaveiro'], flag: 'FARO_COPIA' },
    ],
    minimo: 2,
    erros: 4,
  },
  // Ato III do Faro: os escritórios atrás da arquibancada da Arena Leste
  leste: {
    inicio: 'recepcao',
    comodos: {
      recepcao: {
        fundo: le_recepcao, proporcao: 2, inicio: 0.2,
        objetos: [
          { id: 'ingresso', arte: le_ingresso, x: 68.5, y: 64.0, w: 3.0, dentro: 'balcao' },
          { id: 'cartao', arte: le_cartao, x: 10, y: 78, w: 4 },
          { id: 'copo', arte: le_copo, x: 63, y: 48.2, w: 2.2 },
        ],
        esconderijos: [
          { id: 'balcao', x: 30, y: 52, w: 52, h: 32, aberto: esc_leste_recepcao_balcao, ax: 30, ay: 52, aw: 52 },
        ],
        portas: [{ para: 'corredor', x: 92, y: 54, chega: 0 }],
      },
      corredor: {
        fundo: le_corredor, proporcao: 2,
        objetos: [
          { id: 'lente', arte: le_lente, x: 27, y: 82, w: 4 },
          { id: 'chave_vermelha', arte: le_chave_vermelha, x: 26.2, y: 56.0, w: 2.2, dentro: 'armario' },
          { id: 'pendrive', arte: le_pendrive, x: 34, y: 62, w: 3 },
        ],
        esconderijos: [
          { id: 'armario', x: 17, y: 34, w: 13, h: 44, aberto: esc_leste_corredor_armario, ax: 17, ay: 34, aw: 13 },
        ],
        portas: [
          { para: 'recepcao', x: 9.5, y: 56, chega: 1 },
          { para: 'escritorio', x: 56, y: 58, chega: 0 },
          { para: 'seguranca', x: 91.5, y: 58, chega: 0 },
        ],
      },
      escritorio: {
        fundo: le_escritorio, proporcao: 2,
        objetos: [
          { id: 'envelope', arte: le_envelope, x: 20.0, y: 33.0, w: 5, dentro: 'cofre' },
          { id: 'caderno', arte: le_caderno, x: 63.5, y: 55.0, w: 3.4 },
          { id: 'foto_aperto', arte: le_foto_aperto, x: 36.3, y: 52.0, w: 2.8, dentro: 'arquivo' },
          { id: 'caneca_sol', arte: le_caneca_sol, x: 73, y: 58, w: 3 },
        ],
        esconderijos: [
          { id: 'arquivo', x: 33, y: 36, w: 9, h: 36, aberto: esc_leste_escritorio_arquivo, ax: 33, ay: 36, aw: 9 },
          { id: 'cofre', x: 16, y: 16, w: 13, h: 34, aberto: esc_leste_escritorio_cofre, ax: 16, ay: 16, aw: 13 },
        ],
        portas: [{ para: 'corredor', x: 9.5, y: 56, chega: 0.5 }],
      },
      seguranca: {
        fundo: le_seguranca, proporcao: 2,
        objetos: [
          { id: 'luva', arte: le_luva, x: 38.0, y: 52.5, w: 4.0 },
          { id: 'pager', arte: le_pager, x: 83.8, y: 66.2, w: 2.6, dentro: 'gaveta' },
        ],
        esconderijos: [
          { id: 'gaveta', x: 82, y: 56, w: 12, h: 32, aberto: esc_leste_seguranca_gaveta, ax: 82, ay: 56, aw: 12 },
        ],
        portas: [{ para: 'corredor', x: 6.5, y: 56, chega: 1 }],
      },
    },
    deducoes: [
      { pistas: ['ingresso', 'luva'], flag: 'FARO_REPROGRAMADA' },
      { pistas: ['caderno', 'envelope'], flag: 'FARO_PROPINA' },
      { pistas: ['foto_aperto', 'caneca_sol'], flag: 'FARO_SOL' },
      { pistas: ['pager', 'pendrive'], flag: 'FARO_DEPOSITO' },
    ],
    minimo: 2,
    erros: 4,
  },
  // Ato III do Faro: o Depósito da Coleta, do pátio até o cofre dos servidores
  deposito: {
    inicio: 'patio',
    comodos: {
      patio: {
        fundo: de_patio, proporcao: 2, inicio: 0.2,
        objetos: [
          { id: 'pegada_barro', arte: de_pegada_barro, x: 40, y: 76, w: 6 },
          { id: 'cadeado', arte: de_cadeado, x: 6, y: 44, w: 5 },
          { id: 'botao_sobretudo', arte: de_botao_sobretudo, x: 62, y: 72, w: 1.8 },
          { id: 'cigarro_pixel', arte: de_cigarro_pixel, x: 28.5, y: 36.2, w: 2.6, dentro: 'conteiner' },
        ],
        esconderijos: [
          { id: 'conteiner', x: 22, y: 26, w: 18, h: 32, aberto: esc_deposito_patio_conteiner, ax: 22, ay: 26, aw: 18 },
        ],
        portas: [{ para: 'galpao', x: 86, y: 54, chega: 0 }],
      },
      galpao: {
        fundo: de_galpao, proporcao: 1870 / 841,
        objetos: [
          { id: 'pe_de_cabra', arte: de_pe_de_cabra, x: 52, y: 74, w: 5 },
          { id: 'prancheta', arte: de_prancheta, x: 30.0, y: 57.5, w: 2.6, dentro: 'caixote' },
        ],
        esconderijos: [
          { id: 'caixote', x: 18, y: 52, w: 19, h: 26, aberto: esc_deposito_galpao_caixote, ax: 18, ay: 52, aw: 19 },
        ],
        portas: [
          { para: 'patio', x: 7.5, y: 56, chega: 1 },
          { para: 'servidores', x: 93, y: 56, chega: 0 },
          { para: 'pilhas', x: 68, y: 58, chega: 0.5 },
        ],
      },
      // pilhas de caixas: sala ALTA, passarela lá em cima
      pilhas: {
        fundo: de_pilhas, proporcao: 1448 / 1086, alto: 1.7, inicioY: 1,
        objetos: [
          { id: 'etiqueta', arte: de_etiqueta, x: 44, y: 23.5, w: 5.7 },
          { id: 'drone', arte: de_drone, x: 70, y: 81, w: 8 },
        ],
        portas: [{ para: 'galpao', x: 60, y: 68, chega: 0.65 }],
      },
      servidores: {
        fundo: de_servidores, proporcao: 2172 / 724,
        objetos: [
          { id: 'lamina', arte: de_lamina, x: 38.2, y: 54.0, w: 3.2, dentro: 'rack' },
          { id: 'cubo', arte: de_cubo, x: 58.5, y: 74.0, w: 2.6 },
          { id: 'foto_metade', arte: de_foto_metade, x: 72.0, y: 79.0, w: 2.8 },
          { id: 'botao_emergencia', arte: de_botao_emergencia, x: 47.2, y: 46.0, w: 2.6 },
        ],
        esconderijos: [
          { id: 'rack', x: 26, y: 28, w: 16, h: 52, aberto: esc_deposito_servidores_rack, ax: 26, ay: 28, aw: 16 },
        ],
        portas: [{ para: 'galpao', x: 5.5, y: 56, chega: 1 }],
      },
    },
    deducoes: [
      { pistas: ['cubo', 'etiqueta'], flag: 'FARO_ECOS' },
      { pistas: ['foto_metade', 'prancheta'], flag: 'FARO_ROSTO' },
      { pistas: ['pe_de_cabra', 'cadeado'], flag: 'FARO_ARROMBOU' },
    ],
    minimo: 2,
    erros: 4,
  },
  // Ato IV do Faro: o mural final. Pra fechar o caso precisa ligar as 4 provas
  mural: {
    fundo: mu_fundo,
    proporcao: 1672 / 941,
    objetos: [
          { id: 'polaroid', arte: mu_polaroid, x: 27, y: 15.5, w: 8.5 },
          { id: 'mapa', arte: mu_mapa, x: 40, y: 31, w: 10 },
          { id: 'log', arte: mu_log, x: 53, y: 21.0, w: 7.5 },
          { id: 'chave', arte: mu_chave, x: 65, y: 30, w: 7 },
          { id: 'cracha', arte: mu_cracha, x: 80, y: 14.5, w: 7.2 },
          { id: 'envelope', arte: le_envelope, x: 26, y: 40, w: 7.5 },
          { id: 'cubo', arte: de_cubo, x: 79, y: 39, w: 6.0, semFlag: 'FARO_ATRASADO' }, // perdeu o rastro: sem a prova do cubo 47
          { id: 'carretel', arte: mu_carretel, x: 22, y: 57, w: 5 },
    ],
    deducoes: [
      { pistas: ['polaroid', 'cracha'], flag: 'FARO_PROVA_ROSTO' },
      { pistas: ['log', 'mapa'], flag: 'FARO_PROVA_ROTA' },
      { pistas: ['envelope', 'chave'], flag: 'FARO_PROVA_DINHEIRO' },
      { pistas: ['cubo', 'log'], flag: 'FARO_PROVA_GENTE' },
    ],
    minimo: 3,
    erros: 3,
  },
}
