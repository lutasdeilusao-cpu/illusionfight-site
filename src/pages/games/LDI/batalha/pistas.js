// As três lutas usam a mesma faixa para comparar a leitura das pistas.
// Cada entrada marca batida, pista (da esquerda para a direita) e o tipo opcional: "d" defende, "c" é chute.
import { INIMIGOS } from './campanha'

export const MUSICA = INIMIGOS[1].musica
export const BATIDA = 60 / INIMIGOS[1].bpm
export const PRIMEIRA_NOTA = MUSICA.entrada / MUSICA.velocidade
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

// Intervalo positivo significa que a nota ainda está chegando.
export function notaNoTempo(intervalo, adiantado = TOLERANCIA + FOLGA_ADIANTADA) {
  return intervalo >= -TOLERANCIA && intervalo <= adiantado
}

export function faseDaNota(intervalo, adiantado) {
  const distancia = Math.abs(intervalo)
  if (distancia <= PERFEITO) return 'verde'
  if (notaNoTempo(intervalo, adiantado)) return 'amarelo'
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
export const FIM_DA_FAIXA = PRIMEIRA_NOTA + 48 * BATIDA

export const DUELOS = [
  { inimigo: 9, pistas: 2, voo: 1.90, velocidade: 'lenta', rajadas: [12, 28, 44], vida: 192, dano: 16, teclas: ['F', 'J'], frases: [
    [[0, 0], [1, 1], [3, 1, 'd'], [4, 0], [5, 1, 'c'], [7, 0, 'd']],
    [[0, 1], [1, 0], [2, 1], [3, 0, 'd'], [5, 0], [6, 1, 'c'], [7, 1, 'd']],
  ] },
  { inimigo: 2, pistas: 3, voo: 1.52, velocidade: 'media', rajadas: [11, 27, 43], vida: 216, dano: 18, teclas: ['F', 'J', 'K'], frases: [
    [[0, 0], [1, 1], [2, 2], [3, 0, 'd'], [4, 2], [5.5, 1, 'c'], [7, 2, 'd']],
    [[0, 2], [1, 0], [2, 1, 'd'], [3, 2], [4, 1], [5.5, 0], [6.5, 1, 'c'], [7.5, 2, 'd']],
  ] },
  { inimigo: 5, pistas: 4, voo: 1.23, velocidade: 'rapida', rajadas: [10, 25, 40], vida: 240, dano: 20, teclas: ['D', 'F', 'J', 'K'], frases: [
    [[0, 0], [1, 2], [1.5, 3], [2.5, 1, 'd'], [4, 3], [5, 1, 'c'], [6, 0], [7, 2, 'd']],
    [[0, 3], [0.5, 2], [1.5, 1], [2.5, 0, 'd'], [3.5, 2], [4, 3], [5, 1, 'd'], [6, 0, 'c'], [7, 3, 'd']],
  ] },
]

export function criarNotas(duelo) {
  const notas = Array.from({ length: 6 }, (_, bloco) =>
    duelo.frases[bloco < 2 ? 0 : 1].map(([batida, pista, tipo], i) => ({
      id: bloco * 10 + i,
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
    .map(n => ({ ...n, hora: PRIMEIRA_NOTA + n.batida * BATIDA }))
}

// Abre espaço para as notas voltarem do topo, em batidas inteiras para manter
// cada nota sincronizada à música e preservar a ordem do trecho.
export function reabrirPista(notas, tempo) {
  const pendentes = notas.filter(n => !n.resolvida)
  if (!pendentes.length) return null
  const espera = Math.max(0, ...pendentes.map(n => tempo + n.voo + 0.12 - n.hora))
  const atraso = Math.ceil(espera / BATIDA) * BATIDA
  for (const nota of pendentes) nota.hora += atraso
  return {
    atraso,
    primeira: pendentes[0].hora,
    entrada: Math.min(...pendentes.map(n => n.hora - n.voo)),
  }
}

export function cargaInimiga(rajadas, tempo) {
  let inicio = PRIMEIRA_NOTA
  for (const { hora } of rajadas) {
    if (tempo < hora) return Math.max(0, (tempo - inicio) / (hora - inicio) * 100)
    if (tempo < hora + BATIDA + TOLERANCIA) return 100
    inicio = hora + 2 * BATIDA
  }
  return 0
}
