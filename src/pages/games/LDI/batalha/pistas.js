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
// Janela de toque pela TELA (Isaias, 09/12/2026: "acertei e deu errado"; gameplay gravado mostrou
// toques 0,16–0,39 s antes da hora em luta lenta). A nota desce em linha reta até o centro do alvo
// (ALVO_Y, onde fica o perfeito) e vale enquanto a bolinha encosta no alvo desenhado (meia altura
// MEIA_FAIXA + raio da nota), em qualquer velocidade e tamanho de tela.
export const ALVO_Y = CENTRO_ALVO - MEIA_FAIXA
const JANELA_MINIMA = TOLERANCIA + FOLGA_ADIANTADA
const ADIANTADO_MINIMO = 0.3
function raioNaPista(curso, extra = 0) {
  if (!curso?.height) return 4.5
  return (Math.min(DIAMETRO_NOTA, curso.width * 0.76) / 2 + MARGEM_CONTATO + extra) / curso.height * 100
}
export function limiteAdiantado(voo = VOO, curso) {
  // + folga a favor do jogador: o gameplay gravado mostrou o toque natural ~0,24 s antes,
  // inclusive na rajada (rápida) e nos acordes. Nunca menos que 0,3 s.
  return Math.max(ADIANTADO_MINIMO, (MEIA_FAIXA + raioNaPista(curso)) * voo / ALVO_Y + 0.06)
}
// Atrasado: 2 quadros a mais, o que o olho vê ainda encostando na faixa vale
export function limiteAtrasado(curso, voo = VOO) {
  return Math.max(JANELA_MINIMA, (MEIA_FAIXA + raioNaPista(curso, 8)) * voo / ALVO_Y)
}

export function notaNoTempo(intervalo, adiantado = TOLERANCIA + FOLGA_ADIANTADA, atrasado = limiteAtrasado()) {
  return intervalo >= -atrasado && intervalo <= adiantado
}

export function faseDaNota(intervalo, adiantado, atrasado) {
  const distancia = Math.abs(intervalo)
  if (distancia <= PERFEITO) return 'verde'
  if (notaNoTempo(intervalo, adiantado, atrasado)) return 'amarelo'
  // Acender = já pode apertar (Isaias, 08/12/2026: "se acendeu tá indicando que eu já posso
  // apertar"). Antes a pista acendia vermelho ~0,06 s antes da janela e o toque era recusado.
  if (intervalo > 0) return undefined
  if (distancia <= ALERTA) return 'vermelho'
  return undefined
}

export const VOO_RAJADA = 0.88

// A velocidade muda a aproximação. Dentro da faixa, a posição continua
// correspondendo à mesma janela de toque em todos os níveis.
export function posicaoDaNota(intervalo, voo) {
  return ALVO_Y * (1 - intervalo / voo)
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

// Cada round dura ~24 s no Bot de Treino até ~46 s no último (tempo é um dos 3 eixos
// de dificuldade, com a velocidade — voo — e o número de pistas).
// segundos mínimos entre uma nota e a próxima, do Bot de Treino ao último duelo
// (no celular ainda multiplica pela FOLGA_CELULAR do PistasLab)
const ESPACO_MINIMO = [0.9, 0.7, 0.6, 0.55, 0.5, 0.46, 0.42, 0.4, 0.38]
const SEGUNDOS_ROUND = [24, 30, 32, 34, 36, 38, 40, 43, 46]

export const DUELOS = ETAPAS.map(({ musica: faixa, compassos = COMPASSOS, ...ficha }, indice) => {
  const { musica, bpm } = INIMIGOS.find(i => i.id === (faixa ?? ficha.inimigo))
  const batida = 60 / bpm
  const primeira = musica.entrada / musica.velocidade
  const velocidade = ficha.pistas === 2 ? 'lenta' : ficha.pistas === 3 ? 'media' : 'rapida'
  const compassosRound = Math.max(3, Math.min(12, Math.round(SEGUNDOS_ROUND[indice] / (8 * batida))))
  // notas juntas (estilo acorde): duplas a partir do 4º duelo, triplas nos de 4 pistas
  const acordes = indice >= 3 ? (ficha.pistas >= 4 ? 3 : 2) : 0
  return { ...ficha, etapa: indice, musica, batida, primeira, velocidade, compassos, compassosRound, acordes, teclas: BOTOES[ficha.pistas], fim: primeira + compassosRound * 8 * batida }
})

// gerador fixo: a mesma luta e o mesmo round dão sempre a mesma sequência (dá pra decorar)
function sementeDe(...n) {
  let x = n.reduce((h, v) => Math.imul(h ^ (v + 0x9e37), 2654435761) >>> 0, 0x2545f491)
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296 }
}

// Sequência de um round. Round 1 = as frases da ficha (o último compasso de cada
// bloco de 4 é uma variação). Rounds 2 e 3 mantêm o ritmo das frases (2 inverte a
// ordem delas, 3 troca golpes) mas as pistas vêm da semente do round: nunca repetem o round 1. Rodadas de rajada e
// acordes entram em batidas fixas. Tudo determinístico.
export function criarNotas(duelo, round = 1, { folga = 1 } = {}) {
  const P = duelo.pistas
  const rnd = sementeDe(duelo.etapa ?? duelo.inimigo, round, P)
  const total = duelo.compassosRound ?? duelo.compassos
  const pista = p => round === 2 ? P - 1 - p : round === 3 ? (p + 1) % P : p
  const tipoDe = (t, i) => round === 3 && t !== 'd' ? (i % 3 === 1 ? (t === 'c' ? undefined : 'c') : t) : t
  const ordem = round === 2 ? [1, 0] : [0, 1]
  const notas = []
  for (let bloco = 0; bloco < total; bloco++) {
    let frase = duelo.frases[ordem[bloco < Math.min(2, total - 1) ? 0 : 1]]
    if (round > 1 || bloco % 4 === 3) { // rounds 2 e 3 (e a variação do round 1): mesmo ritmo, pistas sorteadas pela semente do round, sem repetir a anterior
      let ant = -1
      frase = frase.map(([b, p, t]) => { let q = Math.floor(rnd() * P); if (q === ant) q = (q + 1) % P; ant = q; return [b, q, t] })
    } else frase = frase.map(([b, p, t], i) => [b, pista(p), tipoDe(t, i)])
    frase.forEach(([batida, p, tipo], i) => notas.push({ id: bloco * 32 + i, batida: bloco * 8 + batida, pista: p, tipo }))
  }
  // rajadas do rival: as batidas da ficha, repetidas a cada 48 batidas se o round for mais longo
  const fimBatidas = total * 8
  const rajadas = []
  for (let base = 0; base < fimBatidas; base += 48) for (const r of duelo.rajadas) if (base + r + 2 < fimBatidas) rajadas.push(base + r)
  let lista = notas.filter(n => !rajadas.some(inicio => n.batida >= inicio - 0.5 && n.batida < inicio + 3))
  // acordes: na cabeça dos compassos ímpares, a nota ganha parceira(s) em outra pista
  if (duelo.acordes) {
    const extras = []
    for (const n of lista) {
      const bloco = Math.floor(n.batida / 8)
      if (n.batida !== bloco * 8 || bloco % 2 === 0) continue
      const tam = duelo.acordes === 3 && bloco % 4 === 3 ? 3 : 2
      const livres = Array.from({ length: P }, (_, q) => q).filter(q => q !== n.pista)
      n.acorde = `a${bloco}`
      for (let k = 1; k < tam; k++) {
        const q = livres.splice(Math.floor(rnd() * livres.length), 1)[0]
        extras.push({ ...n, id: n.id + 16 + k, pista: q })
      }
    }
    lista = lista.concat(extras)
  }
  lista = lista.map(n => ({ ...n, defesa: n.tipo === 'd', tipo: n.tipo === 'd' ? 'defesa' : n.tipo === 'c' ? 'chute' : 'soco', voo: duelo.voo }))
  // os 3 golpes da rajada vêm a cada meia batida; se isso ficar mais apertado que o espaço mínimo, a cada batida
  const passoRajada = duelo.batida * 0.5 >= (ESPACO_MINIMO[duelo.etapa] ?? 0.4) * folga ? 0.5 : 1
  rajadas.forEach((inicio, rodada) => {
    for (let passo = 0; passo < 3; passo++) {
      lista.push({ id: 1000 + rodada * 3 + passo, passo, batida: inicio + passo * passoRajada, pista: (rodada + passo + round) % P, defesa: true, tipo: 'defesa', rajada: true, voo: VOO_RAJADA })
    }
  })
  lista.sort((a, b) => a.batida - b.batida || a.pista - b.pista)
  // espaçamento mínimo entre notas (acorde conta como uma só), rajada inclusive
  const minimo = (ESPACO_MINIMO[duelo.etapa] ?? 0.4) * folga
  const ficou = []
  let ultima = -Infinity
  for (const n of lista) {
    const hora = n.batida * duelo.batida
    const mesmaVez = ficou.length && ficou.at(-1).batida === n.batida
    if (mesmaVez || hora - ultima >= minimo - 1e-6) {
      if (mesmaVez && !ficou.at(-1).acorde && !n.acorde) continue // duas notas na mesma batida só valem como acorde
      ficou.push(n)
      ultima = hora
    }
  }
  // nota escondida atrás de nota: a rajada voa mais rápido e pode passar por cima de
  // outra nota da mesma pista. Se duas notas da mesma pista chegam a ficar a menos de
  // 12% da pista uma da outra na tela, a nota comum sai (a rajada fica).
  const visivel = ficou.filter(n => n.rajada)
  for (const n of ficou.filter(x => !x.rajada)) if (!visualmenteLivre(n, visivel, duelo.batida)) n.fora = true
  return ficou.filter(n => !n.fora).map(n => ({ ...n, round, hora: duelo.primeira + n.batida * duelo.batida }))
}

export const SEPARACAO_TELA = 0.12

// true se a nota n nunca fica a menos de SEPARACAO_TELA de outra da mesma pista na tela
export function visualmenteLivre(n, outras, batida = 1) {
  const hn = n.hora ?? n.batida * batida
  for (const o of outras) {
    if (o === n || o.pista !== n.pista) continue
    const ho = o.hora ?? o.batida * batida
    const t0 = Math.max(hn - n.voo, ho - o.voo), t1 = Math.min(hn, ho)
    if (t0 > t1) continue
    // diferença de posição é linear em t: basta olhar as pontas
    const d = t => (hn - t) / n.voo - (ho - t) / o.voo
    const a = d(t0), b = d(t1)
    if (Math.sign(a) !== Math.sign(b) || Math.min(Math.abs(a), Math.abs(b)) < SEPARACAO_TELA) return false
  }
  return true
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
