// Regras do Super Trunfo com faixas (decisão do Isaias, 08/12/2026).
// Funções puras, sem tela.
//
// Turno: cada jogador escolhe 1 carta da mão. A carta enfrenta 3 desafios
// (rounds). Em cada round cada um escolhe 1 atributo da carta; atributo
// usado fica gasto no turno. O valor sai sorteado dentro da faixa do
// atributo (roleta) e o desafio diz quem vence. Quem vence mais rounds leva
// o turno; turno empatado vai pro pedra-papel-tesoura até alguém ganhar.

// ── Desafios: sempre 1 número contra 1 número ──────────────────────────────
// Todo desafio é 1 número contra 1 número. `alvo` só nos que usam.
//  maior / menor          · número maior (menor) vence
//  alvo                   · mais perto do alvo vence
//  estouro                · maior sem passar do alvo; os dois passaram: o menor vence
//  faixa                  · dentro de [alvo, alvo+20] vence; os dois (ou nenhum): mais perto do meio
//  longe                  · mais longe de 50 vence
//  digitos / digitos_menor· maior (menor) soma dos dígitos; empate: maior (menor) número
//  unidade                · maior último dígito; empate: maior número
//  par / impar            · número par (ímpar) vence; os dois iguais: maior número
//  espelho                · número de trás pra frente maior vence (47 vira 74)
export const DESAFIOS = ['maior', 'menor', 'alvo', 'estouro', 'faixa', 'longe', 'digitos', 'digitos_menor', 'unidade', 'par', 'impar', 'espelho']

function sortear(lista) { return lista[Math.floor(Math.random() * lista.length)] }

export function embaralhar(lista) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function alvoDo(tipo) {
  const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  if (tipo === 'alvo') return entre(10, 90)
  if (tipo === 'estouro') return entre(45, 90)
  if (tipo === 'faixa') return entre(10, 70)
  return null
}

/** 3 desafios diferentes por turno, sorteados de todos. Par e ímpar nunca
 *  juntos; no máximo um dos "de alvo" (alvo, estouro, faixa) por turno. */
export function sortearDesafios() {
  const escolhidos = []
  for (const tipo of embaralhar(DESAFIOS)) {
    if (escolhidos.length === 3) break
    if ((tipo === 'par' && escolhidos.includes('impar')) || (tipo === 'impar' && escolhidos.includes('par'))) continue
    const deAlvo = t => ['alvo', 'estouro', 'faixa'].includes(t)
    if (deAlvo(tipo) && escolhidos.some(deAlvo)) continue
    escolhidos.push(tipo)
  }
  return escolhidos.map(tipo => ({ tipo, alvo: alvoDo(tipo) }))
}

const somaDigitos = v => Math.floor(v / 10) + (v % 10)
const espelho = v => (v % 10) * 10 + Math.floor(v / 10)

// Pontuação do valor no desafio: maior pontuação vence. Desempates
// embutidos (×100 + número) pra reduzir empate de verdade.
function nota(d, v) {
  switch (d.tipo) {
    case 'maior': return v
    case 'menor': return -v
    case 'alvo': return -Math.abs(v - d.alvo)
    case 'estouro': return v <= d.alvo ? 1000 + v : -v
    case 'faixa': return (v >= d.alvo && v <= d.alvo + 20 ? 1000 : 0) - Math.abs(v - (d.alvo + 10))
    case 'longe': return Math.abs(v - 50)
    case 'digitos': return somaDigitos(v) * 100 + v
    case 'digitos_menor': return -(somaDigitos(v) * 100 + v)
    case 'unidade': return (v % 10) * 100 + v
    case 'par': return (v % 2 === 0 ? 1000 : 0) + v
    case 'impar': return (v % 2 === 1 ? 1000 : 0) + v
    case 'espelho': return espelho(v) * 100 + v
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
export function novaPartida(cartas, turnos = TURNOS_PADRAO, decks = null) {
  if (decks) {
    return {
      turnos, turno: 1, placar: [0, 0],
      jogadores: decks.map(mao => ({ mao, pilha: [] })),
    }
  }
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

export function desafiosDaMesa(mesa) {
  if (mesa.modificador === 'menor') return Array.from({ length: 3 }, () => ({ tipo: 'menor' }))
  if (mesa.modificador === 'maior') return Array.from({ length: 3 }, () => ({ tipo: 'maior' }))
  const desafios = sortearDesafios()
  if (!mesa.modificador || mesa.modificador === 'faixa_dobrada') return desafios
  return [{ tipo: mesa.modificador, alvo: alvoDo(mesa.modificador) }, ...desafios.slice(1)]
}

export function decidirBlefe(rival, carta, desafios, depoisDeAumento = false, acaso = Math.random()) {
  const plano = melhorPlano(carta, desafios, [])
  const chanceMedia = plano.nota / desafios.length
  const perfil = { jack: [0.7, 0.18], nina: [0.02, 0.39], kronos: [0.53, 0.12] }
  const [frequencia, recuo] = perfil[rival] ?? [0.21, 0.27]
  if (depoisDeAumento) return chanceMedia < recuo + acaso * 0.17 ? 'correr' : 'pagar'
  const impulso = frequencia + (chanceMedia - 0.5) * (rival === 'nina' ? 0.25 : 0.6)
  return acaso < impulso ? 'aumentar' : 'pagar'
}

export const CONFIG_TORRES = {
  torre_rua: { teto: 45, tamanho: 3, taxa: 35 },
  torre_gala: { teto: 70, tamanho: 5, taxa: 70 },
  torre_kronos: { teto: null, tamanho: 5, taxa: 120 },
}

export const MODIFICADORES_KRONOS = ['menor', 'faixa_dobrada', 'espelho', 'faixa', 'longe', 'digitos', 'impar', 'estouro', 'alvo', 'maior']
export const MODIFICADORES_REPLAY = ['padrao', 'menor', 'maior', 'faixa_dobrada', 'par', 'impar', 'espelho', 'alvo', 'estouro']

export function chaveCopa(chave, nivelDif, rng = Math.random) {
  if (chave.length === 1) return [chave]
  const duelos = [[null, chave[0]], [chave[1], chave[2]], [chave[3], chave[4]], [chave[5], chave[6]]]
  const vence = ([a, b]) => rng() < (nivelDif ? 0.35 : 0.5) ? a : b
  const semi = [[null, vence(duelos[1])], [vence(duelos[2]), vence(duelos[3])]]
  return [duelos, semi, [[null, vence(semi[1])]]]
}

export function progressoConquista(save, id, platina = 0) {
  const p = save.progresso
  const valores = {
    primeira_partida: save.partidasJogadas,
    vitorias_10: save.vitorias,
    vitorias_50: save.vitorias,
    vitorias_100: save.vitorias,
    primeira_carta: save.cartasIds.length,
    cartas_50: save.cartasIds.length,
    album_100: save.cartasIds.length,
    pagina_completa: Object.keys(p.album).length,
    andares_20: Object.values(p.torres).reduce((soma, torre) => soma + torre.recorde, 0),
    primeira_aposta: Math.max(p.contadores.primeira_aposta || 0, Number(save.carteira.extrato.some(e => e.tipo === 'aposta'))),
    primeiro_pack: Math.max(p.contadores.primeiro_pack || 0, Number(save.carteira.extrato.some(e => e.tipo === 'compra_pack'))),
    primeiro_trofeu: Object.keys(p.trofeus).length,
    trofeus_5: Object.keys(p.trofeus).length,
    trofeus_10: Object.keys(p.trofeus).length,
    platina,
  }
  return valores[id] ?? (id.startsWith('torre_') ? Number(!!p.trofeus[id]) : p.contadores[id] || 0)
}

export function classificacaoCopa(vitorias, total, venceu) {
  if (venceu && vitorias === total) return { lugar: 1, pontos: 10, parte: 0.6 }
  if (vitorias + 1 === total) return { lugar: 2, pontos: 6, parte: 0.25 }
  if (vitorias + 2 === total) return { lugar: 3, pontos: 3, parte: 0.075 }
  return { lugar: 5, pontos: 1, parte: 0 }
}

export function deckTematico(cartas, tamanho, cartaDestaque, dificil = false) {
  const referencia = cartas.find(c => c.id === cartaDestaque)
  const afinidade = c => c.elementos.filter(e => referencia?.elementos.includes(e)).length
  const pool = [...cartas].filter(c => c !== referencia)
  pool.sort((a, b) => afinidade(b) - afinidade(a) || (dificil ? b.nivel - a.nivel : a.id - b.id))
  const resultado = referencia ? [referencia] : []
  for (let i = 0; resultado.length < tamanho && i < pool.length; i++) resultado.push(pool[i])
  return resultado
}
