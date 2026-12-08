// Regras do Super Trunfo com faixas (decisão do Isaias, 08/12/2026).
// Funções puras, sem tela.
//
// Turno: cada jogador escolhe 1 carta da mão. A carta enfrenta 3 desafios
// (rounds). Em cada round cada um escolhe 1 atributo da carta; atributo
// usado fica gasto no turno. O valor sai sorteado dentro da faixa do
// atributo (roleta) e o desafio diz quem vence. Quem vence mais rounds leva
// o turno; turno empatado vai pro pedra-papel-tesoura até alguém ganhar.

// ── Desafios: sempre 1 número contra 1 número ──────────────────────────────
export const DESAFIOS = ['maior', 'menor', 'alvo', 'digitos', 'longe']

function sortear(lista) { return lista[Math.floor(Math.random() * lista.length)] }

export function embaralhar(lista) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 3 desafios por turno: sempre um Maior e um Menor, o 3º sorteado entre os
 *  outros, em ordem aleatória. Alvo é número entre 10 e 90. */
export function sortearDesafios() {
  const terceiro = sortear(['alvo', 'digitos', 'longe'])
  return embaralhar(['maior', 'menor', terceiro]).map(tipo => ({
    tipo,
    alvo: tipo === 'alvo' ? 10 + Math.floor(Math.random() * 81) : null,
  }))
}

const somaDigitos = v => Math.floor(v / 10) + (v % 10)

// Pontuação do valor no desafio: maior pontuação vence.
function nota(d, v) {
  switch (d.tipo) {
    case 'maior': return v
    case 'menor': return -v
    case 'alvo': return -Math.abs(v - d.alvo)
    case 'digitos': return somaDigitos(v) * 100 + v // dígitos iguais: maior número desempata
    case 'longe': return Math.abs(v - 50)
    default: return 0
  }
}

/** 1 = A vence, -1 = B vence, 0 = empate. */
export function resolverDesafio(d, a, b) { return Math.sign(nota(d, a) - nota(d, b)) }

/** Vencedor do turno pelos rounds (1/-1/0); 0 = empate → pedra-papel-tesoura. */
export function vencedorDoTurno(res) {
  const va = res.filter(r => r === 1).length, vb = res.filter(r => r === -1).length
  return Math.sign(va - vb)
}

/** Já dá pra saber o vencedor do turno sem jogar o resto? */
export function turnoDecidido(res) {
  const va = res.filter(r => r === 1).length, vb = res.filter(r => r === -1).length
  return Math.abs(va - vb) > 3 - res.length
}

// ── Faixas ─────────────────────────────────────────────────────────────────
export function rolar(f) { return f.min + Math.floor(Math.random() * (f.max - f.min + 1)) }

// Chance de A vencer B no desafio, calculada exata sobre as duas faixas
// (no máximo 99×99 combinações).
export function chance(d, fa, fb) {
  let v = 0, total = 0
  for (let a = fa.min; a <= fa.max; a++) for (let b = fb.min; b <= fb.max; b++) {
    const r = resolverDesafio(d, a, b); v += r === 1 ? 1 : r === 0 ? 0.5 : 0; total++
  }
  return v / total
}

// Valor esperado da pontuação do atributo no desafio, contra um rival médio.
const RIVAL = { min: 20, max: 80 }
function valorEsperado(d, f) { return chance(d, f, RIVAL) }

// ── IA ─────────────────────────────────────────────────────────────────────
// Planeja os rounds que faltam: testa todas as ordens de atributos e escolhe
// a que soma mais chance. Com 9 atributos e 3 rounds são 504 ordens.
function melhorPlano(carta, desafios, gastos) {
  const livres = Object.keys(carta.atributos).filter(k => !gastos.includes(k))
  const cache = {}
  const ve = (i, k) => (cache[i + k] ??= valorEsperado(desafios[i], carta.atributos[k]))
  let melhor = null, top = -1
  const rec = (i, usados, soma) => {
    if (i === desafios.length) { if (soma > top) { top = soma; melhor = usados } return }
    for (const k of livres) if (!usados.includes(k)) rec(i + 1, [...usados, k], soma + ve(i, k))
  }
  rec(0, [], 0)
  return { plano: melhor, nota: top }
}

/** Atributo da IA no round `i` (desafios restantes a partir de i). */
export function iaEscolherAtributo(carta, desafios, i, gastos) {
  return melhorPlano(carta, desafios.slice(i), gastos).plano[0]
}

/** Carta da mão com o melhor plano pros 3 desafios (com um pouco de acaso). */
export function iaEscolherCarta(mao, desafios) {
  let melhor = mao[0], top = -Infinity
  for (const c of mao) {
    const n = melhorPlano(c, desafios, []).nota + Math.random() * 0.15
    if (n > top) { top = n; melhor = c }
  }
  return melhor
}

// ── Pedra-papel-tesoura ───────────────────────────────────────────────────
export const PPT = ['pedra', 'papel', 'tesoura']
export function pptIA() { return sortear(PPT) }
/** 1 = A vence, -1 = B vence, 0 = empate (joga de novo). */
export function resolverPPT(a, b) {
  if (a === b) return 0
  return (a === 'pedra' && b === 'tesoura') || (a === 'papel' && b === 'pedra') || (a === 'tesoura' && b === 'papel') ? 1 : -1
}

// ── Partida ────────────────────────────────────────────────────────────────
export const TURNOS_PADRAO = 5

/** Cada jogador recebe `turnos + 4` cartas: 5 na mão, o resto pra comprar. */
export function novaPartida(cartas, turnos = TURNOS_PADRAO) {
  const tam = turnos + 4
  const pa = embaralhar(cartas).slice(0, tam)
  const pb = embaralhar(cartas).slice(0, tam)
  return {
    turnos, turno: 1, placar: [0, 0],
    jogadores: [
      { mao: pa.slice(0, 5), pilha: pa.slice(5) },
      { mao: pb.slice(0, 5), pilha: pb.slice(5) },
    ],
  }
}
