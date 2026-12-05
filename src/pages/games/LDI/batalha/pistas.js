// Cada ficha mantém o ID do adversário que já aparece nas cenas do Lendas.
// Cada entrada marca batida, pista (da esquerda para a direita) e o tipo opcional: "d" defende, "c" é chute.
import { INIMIGOS } from './campanha'

export const VOO = 1.65
export const TOLERANCIA = 0.112
const FOLGA_ADIANTADA = 0.045
export const DIAMETRO_NOTA = 39
const MARGEM_CONTATO = 6
export const PERFEITO = 0.038
export const ALERTA = 0.22
export const CENTRO_ALVO = 100 / (1 + TOLERANCIA / VOO)
export const MEIA_FAIXA = CENTRO_ALVO * TOLERANCIA / VOO
export function limiteAdiantado(voo, curso) {
  if (!curso?.height) return TOLERANCIA + FOLGA_ADIANTADA
  const raio = Math.min(DIAMETRO_NOTA, curso.width * 0.76) / 2
  const folga = (raio + MARGEM_CONTATO) / curso.height * 100
  return TOLERANCIA + Math.max(FOLGA_ADIANTADA, (voo - TOLERANCIA) * folga / (CENTRO_ALVO - MEIA_FAIXA))
}

// Atrasado: vale enquanto qualquer pedaço da nota ainda toca a faixa
// (o centro já passou do fim da faixa, mas a borda de cima ainda está dentro).
export function limiteAtrasado(curso) {
  if (!curso?.height) return TOLERANCIA + FOLGA_ADIANTADA
  const raio = Math.min(DIAMETRO_NOTA, curso.width * 0.76) / 2
  // folga de 2 quadros a mais: o que o olho vê encostando na faixa ainda vale
  const folga = (raio + MARGEM_CONTATO + 8) / curso.height * 100
  return TOLERANCIA + Math.max(FOLGA_ADIANTADA, folga * VOO / CENTRO_ALVO)
}

// Intervalo positivo significa que a nota ainda está chegando.
export function notaNoTempo(intervalo, adiantado = TOLERANCIA + FOLGA_ADIANTADA, atrasado = limiteAtrasado()) {
  return intervalo >= -atrasado && intervalo <= adiantado
}

export function faseDaNota(intervalo, adiantado, atrasado) {
  const distancia = Math.abs(intervalo)
  if (distancia <= PERFEITO) return 'verde'
  if (notaNoTempo(intervalo, adiantado, atrasado)) return 'amarelo'
  const alerta = intervalo > 0 ? Math.max(ALERTA, adiantado + 0.06) : ALERTA
  if (distancia <= alerta) return 'vermelho'
  return undefined
}

export const VOO_RAJADA = 0.88

// A velocidade muda a aproximação. Dentro da faixa, a posição continua
// correspondendo à mesma janela de toque em todos os níveis.
export function posicaoDaNota(intervalo, voo) {
  if (intervalo <= TOLERANCIA) return CENTRO_ALVO * (1 - intervalo / VOO)
  return (CENTRO_ALVO - MEIA_FAIXA) * (voo - intervalo) / (voo - TOLERANCIA)
}

export const VIDA = 100
const COMPASSOS = 6
// teclas vizinhas no QWERTY, uma por dedo da mão direita (começa no H)
const BOTOES = { 2: ['H', 'J'], 3: ['H', 'J', 'K'], 4: ['H', 'J', 'K', 'L'] }

const ETAPAS = [
  {
    inimigo: 9, musica: 1, pistas: 2, voo: 2.65, compassos: 2, vida: 60, dano: 6, rajadas: [],
    frases: [
      [[0, 0], [2, 1], [4, 0, 'd'], [6, 0]],
      [[0, 1], [2, 0], [4, 1, 'd'], [6, 1, 'c']],
    ],
  },
  {
    inimigo: 1, pistas: 2, voo: 2.33, vida: 120, dano: 8, rajadas: [],
    frases: [
      [[0, 0], [1.5, 1], [3, 0, 'd'], [4, 1], [6, 0, 'c']],
      [[0, 1], [1.5, 0], [3, 1, 'd'], [5, 0], [6.5, 1]],
    ],
  },
  {
    inimigo: 2, pistas: 2, voo: 2.04, vida: 144, dano: 10, rajadas: [20, 36],
    frases: [
      [[0, 0], [1, 1], [3, 1, 'd'], [4, 0], [5, 1, 'c'], [7, 0, 'd']],
      [[0, 1], [1, 0], [2, 1], [3, 0, 'd'], [5, 0], [6, 1, 'c'], [7, 1, 'd']],
    ],
  },
  {
    inimigo: 3, pistas: 3, voo: 1.87, vida: 168, dano: 12, rajadas: [20, 36],
    frases: [
      [[0, 0], [1, 1], [2, 2, 'c'], [3, 0, 'd'], [4, 2], [5.5, 1, 'c'], [7, 2, 'd']],
      [[0, 2, 'c'], [1, 0], [2, 1, 'd'], [3, 2], [4, 1, 'c'], [5.5, 0], [6.5, 1], [7.5, 2, 'd']],
    ],
  },
  {
    inimigo: 4, pistas: 3, voo: 1.70, vida: 192, dano: 13, rajadas: [12, 28, 44],
    frases: [
      [[0, 1], [0.5, 2], [1, 0], [1.5, 2], [2.5, 0], [3, 1, 'd'], [4, 0], [5, 1, 'c'], [6, 2], [6.5, 1], [7, 0, 'd']],
      [[0, 2], [0.5, 0], [1, 1], [1.5, 0], [2, 1], [2.5, 2, 'd'], [4, 1], [4.5, 2], [5, 0], [6, 2, 'c'], [7, 1, 'd']],
    ],
  },
  {
    inimigo: 5, pistas: 3, voo: 1.54, vida: 216, dano: 15, rajadas: [11, 27, 43],
    frases: [
      [[0, 0], [0.5, 2], [1.5, 1, 'c'], [2.5, 2, 'd'], [4, 1], [5, 0], [5.5, 2, 'c'], [7, 1, 'd']],
      [[0, 2], [0.5, 0], [1.5, 1], [2.5, 0, 'd'], [4, 2, 'c'], [4.5, 1], [5.5, 0], [7, 2, 'd']],
    ],
  },
  {
    inimigo: 6, pistas: 4, voo: 1.40, vida: 240, dano: 17, rajadas: [10, 26, 42],
    frases: [
      [[0, 0], [1, 2], [1.5, 3], [2.5, 1, 'd'], [4, 3], [5, 1, 'c'], [6, 0], [7, 2, 'd']],
      [[0, 3], [0.5, 2], [1.5, 1], [2.5, 0, 'd'], [3.5, 2], [4, 3], [5, 1, 'd'], [6, 0, 'c'], [7, 3, 'd']],
    ],
  },
  {
    inimigo: 7, pistas: 4, voo: 1.27, vida: 264, dano: 19, rajadas: [10, 24, 38],
    frases: [
      [[0, 0], [0.5, 2], [1.5, 1], [2, 3, 'd'], [3, 1, 'c'], [4, 0], [4.5, 3], [5.5, 2], [6.5, 1, 'd'], [7, 0]],
      [[0, 2], [0.5, 1], [1, 3], [2.5, 0, 'd'], [3, 3], [4, 1], [4.5, 2, 'c'], [5.5, 0], [6, 3], [7, 2, 'd']],
    ],
  },
  {
    inimigo: 8, pistas: 4, voo: 1.13, vida: 300, dano: 21, rajadas: [9, 19, 29, 39],
    frases: [
      [[0, 1], [0.5, 3], [1, 0], [2, 2, 'd'], [3, 3], [3.5, 1, 'c'], [4.5, 0], [5, 2], [5.5, 1], [6, 3, 'd'], [7, 0], [7.5, 2]],
      [[0, 3], [0.5, 0], [1, 2], [1.5, 1], [2.5, 3, 'd'], [3, 2, 'c'], [4, 0], [4.5, 3], [5, 1], [6, 2, 'd'], [7, 3], [7.5, 0]],
    ],
  },
]

export const DUELOS = ETAPAS.map(({ musica: faixa, compassos = COMPASSOS, ...ficha }) => {
  const { musica, bpm } = INIMIGOS.find(i => i.id === (faixa ?? ficha.inimigo))
  const batida = 60 / bpm
  const primeira = musica.entrada / musica.velocidade
  const velocidade = ficha.pistas === 2 ? 'lenta' : ficha.pistas === 3 ? 'media' : 'rapida'
  return { ...ficha, musica, batida, primeira, velocidade, compassos, teclas: BOTOES[ficha.pistas], fim: primeira + compassos * 8 * batida }
})

export function criarNotas(duelo) {
  const notas = Array.from({ length: duelo.compassos }, (_, bloco) =>
    duelo.frases[bloco < Math.min(2, duelo.compassos - 1) ? 0 : 1].map(([batida, pista, tipo], i) => ({
      id: bloco * 16 + i,
      batida: bloco * 8 + batida,
      pista,
      defesa: tipo === 'd',
      tipo: tipo === 'd' ? 'defesa' : tipo === 'c' ? 'chute' : 'soco',
      voo: duelo.voo,
    })),
  ).flat().filter(n => !duelo.rajadas.some(inicio => n.batida >= inicio && n.batida < inicio + 2))

  duelo.rajadas.forEach((inicio, rodada) => {
    for (let passo = 0; passo < 3; passo++) {
      notas.push({
        id: 100 + rodada * 3 + passo,
        batida: inicio + passo * 0.5,
        pista: (rodada + passo) % duelo.pistas,
        defesa: true,
        tipo: 'defesa',
        rajada: true,
        voo: VOO_RAJADA,
      })
    }
  })
  return notas.sort((a, b) => a.batida - b.batida)
    .map(n => ({ ...n, hora: duelo.primeira + n.batida * duelo.batida }))
}

// Abre espaço para as notas voltarem do topo, em batidas inteiras para manter
// cada nota sincronizada à música e preservar a ordem do trecho.
export function reabrirPista(notas, tempo, batida) {
  const pendentes = notas.filter(n => !n.resolvida)
  if (!pendentes.length) return null
  const espera = Math.max(0, ...pendentes.map(n => tempo + n.voo + 0.12 - n.hora))
  const atraso = Math.ceil(espera / batida) * batida
  for (const nota of pendentes) nota.hora += atraso
  return {
    atraso,
    primeira: pendentes[0].hora,
    entrada: Math.min(...pendentes.map(n => n.hora - n.voo)),
  }
}

export function cargaInimiga(rajadas, tempo, duelo) {
  let inicio = duelo.primeira
  for (const { hora } of rajadas) {
    if (tempo < hora) return Math.max(0, (tempo - inicio) / (hora - inicio) * 100)
    if (tempo < hora + duelo.batida + TOLERANCIA) return 100
    inicio = hora + 2 * duelo.batida
  }
  return 0
}
