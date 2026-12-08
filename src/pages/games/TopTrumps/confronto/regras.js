// Regras do Confronto de cartas (protótipo). Funções puras, sem tela:
// a tela e o simulador usam as mesmas.
//
// Turno: 3 rounds com objetivos sorteados (os 2 primeiros revelados, o 3º
// oculto). Cada jogador usa uma carta da mão nos 3 rounds; atributo usado
// fica gasto até o fim do turno. Round empatado vai pro desempate elemental.
// Quem vence mais rounds leva o turno; 1 a 1 com empate, vence quem ganhou
// primeiro; 3 empates acumulam o valor pro turno seguinte.

export const ELEMENTOS = ['fogo', 'terra', 'luz', 'agua', 'ar', 'trevas']

// Ciclo: cada elemento vence os 2 seguintes, perde pros 2 anteriores e
// empata com o oposto (Fogo×Água, Terra×Ar, Luz×Trevas). Carta sem elemento
// joga 'neutro', que empata com todos.
export function vantagemElemental(a, b) {
  if (a === b || a === 'neutro' || b === 'neutro') return 0
  const i = ELEMENTOS.indexOf(a), j = ELEMENTOS.indexOf(b)
  const d = (j - i + 6) % 6
  if (d === 1 || d === 2) return 1
  if (d === 4 || d === 5) return -1
  return 0
}

export function elementosDaCarta(carta) {
  return carta.elementos?.length ? carta.elementos : ['neutro']
}

export const OBJETIVOS = ['maior_soma', 'menor_soma', 'precisao', 'equilibrio', 'contraste', 'confronto']

function sortear(lista) { return lista[Math.floor(Math.random() * lista.length)] }

export function embaralhar(lista) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Alvo da Precisão: múltiplo de 5 na faixa central das somas que as cartas
// realmente fazem (medida nas 30 cartas: com 2 atributos metade das somas
// fica entre 94 e 125; com 3, entre 146 e 182).
const FAIXA_ALVO = { 2: [90, 130], 3: [140, 185] }
function alvoPrecisao(n) {
  const [min, max] = FAIXA_ALVO[n]
  return Math.round((min + Math.random() * (max - min)) / 5) * 5
}

// Três objetivos sempre diferentes entre si no mesmo turno.
// Distribuição de atributos por round no turno. 3-3-3 vale peso 1; as com
// um round de 2 valem peso 2 cada (3-3-3 sai em ~1 de cada 7 turnos).
const DISTRIBUICOES = [[3, 3, 3], [2, 3, 3], [2, 3, 3], [3, 2, 3], [3, 2, 3], [3, 3, 2], [3, 3, 2]]

export function sortearObjetivos() {
  const qtd = sortear(DISTRIBUICOES)
  return embaralhar(OBJETIVOS).slice(0, 3).map((tipo, i) => {
    const n = qtd[i]
    return {
      tipo, n,
      alvo: tipo === 'precisao' ? alvoPrecisao(n) : null,
      sentidos: tipo === 'confronto' ? sortearSentidos(n) : null,
    }
  })
}

// Confronto: cada posição tem um sentido ('maior' ou 'menor' vence), sempre
// misturado — nunca todas iguais.
function sortearSentidos(n) {
  let s
  do { s = Array.from({ length: n }, () => (Math.random() < 0.5 ? 'maior' : 'menor')) }
  while (new Set(s).size < 2)
  return s
}

// Valor de uma escolha segundo o objetivo (maior = melhor, exceto onde
// `comparar` inverte). Confronto não tem valor único: compara posição a posição.
function medida(obj, valores) {
  const soma = valores.reduce((s, v) => s + v, 0)
  const amp = Math.max(...valores) - Math.min(...valores)
  switch (obj.tipo) {
    case 'maior_soma': return soma
    case 'menor_soma': return -soma
    case 'precisao': return -Math.abs(soma - obj.alvo)
    case 'equilibrio': return -amp
    case 'contraste': return amp
    default: return 0
  }
}

/** 1 = A vence, -1 = B vence, 0 = empate. `a`/`b` são listas de valores
 *  (no Confronto, na ordem escolhida). */
export function resolverObjetivo(obj, a, b) {
  if (obj.tipo === 'confronto') {
    let va = 0, vb = 0
    a.forEach((x, i) => {
      const d = obj.sentidos[i] === 'menor' ? b[i] - x : x - b[i]
      if (d > 0) va++; else if (d < 0) vb++
    })
    return Math.sign(va - vb)
  }
  const d = medida(obj, a) - medida(obj, b)
  return Math.abs(d) <= MARGEM_EMPATE ? 0 : Math.sign(d)
}

// Com valores sorteados, empate exato quase não acontece: diferença até 2
// conta como empate técnico e vai pro desempate elemental.
export const MARGEM_EMPATE = 2

/** Turno já decidido? (2 vitórias, ou 1 vitória + 1 empate nos 2 primeiros) */
export function turnoDecidido(resultados) {
  const va = resultados.filter(r => r === 1).length, vb = resultados.filter(r => r === -1).length
  if (va >= 2 || vb >= 2) return true
  return resultados.length === 2 && va + vb === 1
}

/** Vencedor do turno a partir dos resultados dos 3 rounds (1/-1/0). */
export function vencedorDoTurno(resultados) {
  const va = resultados.filter(r => r === 1).length
  const vb = resultados.filter(r => r === -1).length
  if (va !== vb) return Math.sign(va - vb)
  if (va === 0) return 0
  return resultados.find(r => r !== 0)
}

function combinacoes(lista, n) {
  if (n === 0) return [[]]
  return lista.flatMap((x, i) => combinacoes(lista.slice(i + 1), n - 1).map(c => [x, ...c]))
}

// ── IA ────────────────────────────────────────────────────────────────────
// Escolhe os atributos que dão a melhor medida no objetivo, poupando os
// atributos mais altos quando dá empate de medida.
export function iaEscolherAtributos(carta, obj, gastos) {
  const livres = Object.keys(carta.atributos).filter(k => !gastos.includes(k))
  if (obj.tipo === 'confronto') return iaConfronto(carta, obj, livres)
  const combos = combinacoes(livres, obj.n)
  let melhor = null, nota = -Infinity
  for (const c of combos) {
    const vals = c.map(k => carta.atributos[k])
    const soma = vals.reduce((s, v) => s + v, 0)
    const n = medida(obj, vals) * 1000 - soma + Math.random() * 300
    if (n > nota) { nota = n; melhor = c }
  }
  return melhor
}

// Confronto: nas posições "maior" vai um atributo alto, nas "menor" um baixo.
// Prefere valores fortes nos extremos mas não gasta sempre o melhor de todos.
function iaConfronto(carta, obj, livres) {
  const ord = [...livres].sort((x, y) => carta.atributos[y] - carta.atributos[x])
  const altos = ord.slice(0, Math.max(2, Math.ceil(ord.length / 2)))
  const baixos = [...ord].reverse()
  const usados = new Set()
  return obj.sentidos.map(s => {
    const fonte = s === 'maior' ? altos : baixos
    const livresAqui = fonte.filter(k => !usados.has(k))
    const k = livresAqui[Math.random() < 0.7 ? 0 : Math.min(1, livresAqui.length - 1)] ?? ord.find(x => !usados.has(x))
    usados.add(k)
    return k
  })
}

// Escolhe a carta da mão que melhor resolve os 2 objetivos revelados.
// O alvo da Precisão só aparece no round: aqui a IA usa um alvo médio.
export function iaEscolherCarta(mao, objetivosReais) {
  const objetivos = objetivosReais.map(o => (o.alvo ? { ...o, alvo: 55 * o.n } : o))
  let melhor = mao[0], nota = -Infinity
  for (const carta of mao) {
    const g1 = iaEscolherAtributos(carta, objetivos[0], [])
    const g2 = iaEscolherAtributos(carta, objetivos[1], g1)
    const vals1 = g1.map(k => carta.atributos[k]), vals2 = g2.map(k => carta.atributos[k])
    const n = notaNormal(objetivos[0], vals1) + notaNormal(objetivos[1], vals2) + Math.random() * 0.3
    if (n > nota) { nota = n; melhor = carta }
  }
  return melhor
}

// Nota de 0 a 1 de quão boa é uma escolha num objetivo.
function notaNormal(obj, vals) {
  const soma = vals.reduce((s, v) => s + v, 0), n = vals.length
  const amp = Math.max(...vals) - Math.min(...vals)
  switch (obj.tipo) {
    case 'confronto': return obj.sentidos.reduce((s, d, i) => s + (d === 'maior' ? vals[i] : 100 - vals[i]), 0) / (100 * n)
    case 'maior_soma': return soma / (100 * n)
    case 'menor_soma': return 1 - soma / (100 * n)
    case 'precisao': return 1 - Math.abs(soma - obj.alvo) / (100 * n)
    case 'equilibrio': return 1 - amp / 100
    case 'contraste': return amp / 100
    default: return 0
  }
}

export function iaEscolherElemento(carta) { return sortear(elementosDaCarta(carta)) }

// ── Partida ────────────────────────────────────────────────────────────────
export const TURNOS_PADRAO = 5

/** Monta os baralhos: cada jogador recebe `turnos + 4` cartas sorteadas do
 *  catálogo (5 na mão, o resto na pilha de compra). */
export function novaPartida(cartas, turnos = TURNOS_PADRAO) {
  const tam = turnos + 4
  const pa = embaralhar(cartas).slice(0, tam)
  const pb = embaralhar(cartas).slice(0, tam)
  return {
    turnos, turno: 1, acumulado: 1, placar: [0, 0], prorrogacao: false,
    jogadores: [
      { mao: pa.slice(0, 5), pilha: pa.slice(5), descarte: [] },
      { mao: pb.slice(0, 5), pilha: pb.slice(5), descarte: [] },
    ],
  }
}

// ── Faixas (decisão 08/12/2026) ──────────────────────────────────────────
// Cada atributo é { min, max } entre 1 e 99; o valor sai na hora, depois
// da escolha, e é revelado na roleta.
export function rolar(faixa) {
  return faixa.min + Math.floor(Math.random() * (faixa.max - faixa.min + 1))
}

/** Cópia da carta com cada atributo na média da faixa: é o que a IA enxerga. */
export function cartaMedia(carta) {
  const atributos = {}
  for (const [k, f] of Object.entries(carta.atributos)) atributos[k] = Math.round((f.min + f.max) / 2)
  return { ...carta, atributos }
}
