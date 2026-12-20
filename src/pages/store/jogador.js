// Camada de jogo da LDI Store: quem compra ganha XP, sobe de nível e libera
// conquistas por curtir, ver trailer, explorar gêneros, jogar demo e comprar.
// Pedido do Isaias (20/12): "a experiência de estar na loja é quase um jogo".
// Hoje o progresso fica no aparelho (localStorage). Com conta, a ideia é
// espelhar numa tabela própria (ver LOJA_LDI.md, "Camada de jogo").
import { useEffect, useState } from 'react'

const CHAVE = 'ldi-store-jogador'

// XP que cada ação dá. Ações que se repetem muito só contam uma vez por jogo
// ou gênero (ver `unico`), para ninguém farmar XP abrindo e fechando página.
const XP = {
  visita: { xp: 2, unico: 'jogo' },
  trailer: { xp: 5, unico: 'jogo' },
  desejo_add: { xp: 10, unico: 'jogo' },
  carrinho_add: { xp: 5, unico: 'jogo' },
  jogar: { xp: 15, unico: 'jogo' },
  compartilhar: { xp: 10, unico: 'jogo' },
  filtro: { xp: 3, unico: 'genero' },
  submissao: { xp: 50 },
}
export const XP_POR_COMPRA = 100

// Limiares de nível. Depois do último, cada nível pede +800 XP.
const LIMIARES = [0, 40, 120, 250, 450, 700, 1000, 1400, 1900, 2500]
export const TITULOS = ['novato', 'curioso', 'explorador', 'cacador', 'colecionador', 'curador', 'mecenas', 'lenda']

export const CONQUISTAS = [
  { id: 'primeiro_desejo', ico: 'coracao', xp: 20, teste: (s) => (s.cont.desejo_add || 0) >= 1 },
  { id: 'cinefilo', ico: 'play', xp: 30, teste: (s) => (s.cont.trailer || 0) >= 3 },
  { id: 'explorador', ico: 'lupa', xp: 30, teste: (s) => (s.generos || []).length >= 3 },
  { id: 'demo', ico: 'controle', xp: 30, teste: (s) => (s.cont.jogar || 0) >= 1 },
  { id: 'demo_5min', ico: 'relogio', xp: 40, teste: (s) => Math.max(0, ...Object.values(s.demoSeg || {})) >= 300 },
  { id: 'missoes3', ico: 'check', xp: 60, teste: (s) => (s.missoes || []).length >= 3 },
  { id: 'curador', ico: 'coracao', xp: 50, teste: (s) => (s.cont.desejo_add || 0) >= 5 },
  { id: 'primeira_compra', ico: 'carrinho', xp: 100, teste: (s) => s.biblioteca.length >= 1 },
  { id: 'apoiador', ico: 'escudo', xp: 50, teste: (s) => s.biblioteca.some(b => b.indie) },
  { id: 'colecionador', ico: 'check', xp: 150, teste: (s) => s.biblioteca.length >= 3 },
  { id: 'divulgador', ico: 'compartilhar', xp: 20, teste: (s) => (s.cont.compartilhar || 0) >= 1 },
  { id: 'viajante', ico: 'casa', xp: 20, teste: (s) => (s.cont.visita || 0) >= 5 },
]

// Missões: objetivos na loja que NUNCA pedem gastar dinheiro (pedido do
// Isaias: obrigar a pessoa a comprar para avançar seria sacanagem).
const maxDemo = (s) => Math.max(0, ...Object.values(s.demoSeg || {}))
export const MISSAO_COMPARAR = { id: 'comparar', ico: 'lupa', xp: 20, meta: 1, progresso: s => s.cont.comparar || 0 }
export const MISSOES = [
  MISSAO_COMPARAR,
  { id: 'lista', ico: 'coracao', xp: 40, meta: 3, progresso: (s) => s.cont.desejo_add || 0 },
  { id: 'demo5', ico: 'controle', xp: 60, meta: 5, progresso: (s) => Math.floor(maxDemo(s) / 60) },
  { id: 'trailers', ico: 'play', xp: 30, meta: 3, progresso: (s) => s.cont.trailer || 0 },
  { id: 'generos', ico: 'lupa', xp: 30, meta: 3, progresso: (s) => (s.generos || []).length },
  { id: 'visitas', ico: 'casa', xp: 25, meta: 5, progresso: (s) => s.cont.visita || 0 },
  { id: 'compartilhe', ico: 'compartilhar', xp: 25, meta: 1, progresso: (s) => s.cont.compartilhar || 0 },
  { id: 'favoritos', ico: 'mais', xp: 20, meta: 3, progresso: (s) => (s.favoritos || []).length },
]

// Missões de HOJE: 3 por dia, sorteadas pela data (todo mundo vê as mesmas),
// renovam à meia-noite. Também nunca pedem dinheiro.
export const MISSOES_DIARIAS = [
  { id: 'd_visitas', ico: 'casa', xp: 15, meta: 3, progresso: (h) => h.cont.visita || 0 },
  { id: 'd_trailer', ico: 'play', xp: 10, meta: 1, progresso: (h) => h.cont.trailer || 0 },
  { id: 'd_desejo', ico: 'coracao', xp: 10, meta: 1, progresso: (h) => h.cont.desejo_add || 0 },
  { id: 'd_demo', ico: 'controle', xp: 20, meta: 2, progresso: (h) => Math.floor((h.demoSeg || 0) / 60) },
  { id: 'd_genero', ico: 'lupa', xp: 10, meta: 1, progresso: (h) => h.cont.filtro || 0 },
]
const hojeStr = () => new Date().toLocaleDateString('sv-SE') // AAAA-MM-DD no fuso do aparelho
export function missoesDeHoje() {
  const d = Math.floor(new Date(`${hojeStr()}T00:00:00`).getTime() / 86400000)
  const n = MISSOES_DIARIAS.length
  return [0, 1, 2].map(k => MISSOES_DIARIAS[(d + k * 2) % n])
}
const HOJE_VAZIO = () => ({ dia: hojeStr(), cont: {}, vistos: {}, demoSeg: 0, feitas: [], cupomPontosHoje: 0 })
export const hojeDe = (s) => (s.hoje?.dia === hojeStr() ? s.hoje : HOJE_VAZIO())

const VAZIO = () => ({ xp: 0, cont: {}, vistos: {}, generos: [], conquistas: [], missoes: [], biblioteca: [], demoSeg: {}, favoritos: [], hoje: null, cupomPontos: 0 })
let estado = null
const ouvintesEstado = new Set()
const ouvintesFeito = new Set()

function ler() {
  if (estado) return estado
  try { estado = { ...VAZIO(), ...JSON.parse(localStorage.getItem(CHAVE) || '{}') } } catch { estado = VAZIO() }
  return estado
}
function gravar(novo) {
  estado = novo
  try { localStorage.setItem(CHAVE, JSON.stringify(novo)) } catch { /* sem storage */ }
  ouvintesEstado.forEach(fn => fn(novo))
}
const avisarFeito = (f) => ouvintesFeito.forEach(fn => fn(f))

export function nivelDe(xp) {
  let n = 0
  while (n + 1 < LIMIARES.length && xp >= LIMIARES[n + 1]) n++
  let base = LIMIARES[n], prox = LIMIARES[n + 1]
  if (prox == null) {
    const extra = Math.floor((xp - base) / 800)
    n += extra; base += extra * 800; prox = base + 800
  }
  return { nivel: n + 1, base, prox, falta: prox - xp, pct: Math.min(100, Math.round(((xp - base) / (prox - base)) * 100)), titulo: TITULOS[Math.min(n, TITULOS.length - 1)] }
}

// Cupom acumulável (modelo do Isaias, 20/12): cada missão/conquista soma
// 0,5% de cupom; só pode usar a partir de 5% e o teto é 10%. Trava diária
// de 2 pontos (1%/dia): ninguém fecha o cupom num dia só — 5% pede no
// mínimo 5 dias de visita e 10% pede 10 dias. É o gancho de retorno:
// "jogo novo, assista ao trailer, avance seu cupom".
export const CUPOM_PONTO_PCT = 0.5
export const CUPOM_MIN_PONTOS = 10 // 5%
export const CUPOM_MAX_PONTOS = 20 // 10%
export const CUPOM_TETO_DIA = 2 // pontos por dia = 1%/dia
export const cupomPctDe = (pontos) => Math.min(CUPOM_MAX_PONTOS, Math.max(0, pontos || 0)) * CUPOM_PONTO_PCT
// Retorna false quando a trava do dia segura o ponto: nesse caso o feito
// NÃO é consumido e volta a valer amanhã (nada de queimar conquista única).
function avancarCupom(s, feito) {
  s.cupomPontos = Math.min(CUPOM_MAX_PONTOS, s.cupomPontos || 0)
  if (s.cupomPontos >= CUPOM_MAX_PONTOS) return true
  if ((s.hoje?.cupomPontosHoje || 0) >= CUPOM_TETO_DIA) { feito.cupomTravaDia = true; return false }
  s.cupomPontos += 1
  if (s.hoje) s.hoje.cupomPontosHoje = (s.hoje.cupomPontosHoje || 0) + 1
  feito.cupomAvanco = CUPOM_PONTO_PCT
  feito.cupomPct = cupomPctDe(s.cupomPontos)
  return true
}

// Confere conquistas novas depois de cada mudança e soma o XP delas.
function conferirConquistas(s, feitos) {
  const h = s.hoje
  if (h) {
    for (const m of missoesDeHoje()) {
      if (h.feitas.includes(m.id) || m.progresso(h) < m.meta) continue
      const f = { tipo: 'missao', id: m.id, xp: m.xp, ico: m.ico }
      if (!avancarCupom(s, f)) continue
      h.feitas = [...h.feitas, m.id]
      s.xp += m.xp
      feitos.push(f)
    }
  }
  for (const m of MISSOES) {
    if (s.missoes.some(x => x.id === m.id) || m.progresso(s) < m.meta) continue
    const f = { tipo: 'missao', id: m.id, xp: m.xp, ico: m.ico }
    if (!avancarCupom(s, f)) continue
    s.missoes = [...s.missoes, { id: m.id, em: new Date().toISOString() }]
    s.xp += m.xp
    feitos.push(f)
  }
  for (const c of CONQUISTAS) {
    if (s.conquistas.some(x => x.id === c.id) || !c.teste(s)) continue
    const f = { tipo: 'conquista', id: c.id, xp: c.xp, ico: c.ico }
    if (!avancarCupom(s, f)) continue
    s.conquistas = [...s.conquistas, { id: c.id, em: new Date().toISOString() }]
    s.xp += c.xp
    feitos.push(f)
  }
}

function aplicar(mudar) {
  const antes = ler()
  const s = { ...antes, cont: { ...antes.cont }, vistos: { ...antes.vistos }, generos: [...antes.generos], biblioteca: [...antes.biblioteca], missoes: [...(antes.missoes || [])], demoSeg: { ...(antes.demoSeg || {}) }, favoritos: [...(antes.favoritos || [])] }
  { const h = hojeDe(antes); s.hoje = { ...h, cont: { ...h.cont }, vistos: { ...h.vistos }, feitas: [...h.feitas] } }
  const feitos = []
  mudar(s, feitos)
  conferirConquistas(s, feitos)
  const nAntes = nivelDe(antes.xp).nivel, nDepois = nivelDe(s.xp).nivel
  if (nDepois > nAntes) feitos.push({ tipo: 'nivel', nivel: nDepois })
  gravar(s)
  feitos.forEach(avisarFeito)
  return feitos
}

/** Chamado por registrarEvento: transforma ações de compra em XP. */
export function ganharXp(evento, { jogo = null, params = {} } = {}) {
  const regra = XP[evento]
  if (!regra || typeof window === 'undefined') return
  const chaves = !regra.unico ? [null]
    : regra.unico === 'jogo' ? (jogo ? [jogo] : [])
      : String(params?.genero || '').split(',').map(g => g.trim()).filter(Boolean)
  if (!chaves.length) return
  aplicar((s, feitos) => {
    // Hoje: conta uma vez por jogo ou gênero no dia, para as missões diárias.
    for (const chave of chaves) {
      const k = `${evento}:${chave || ''}`
      if (s.hoje.vistos[k]) continue
      s.hoje.vistos[k] = 1
      s.hoje.cont[evento] = (s.hoje.cont[evento] || 0) + 1
    }
    let ganho = 0
    for (const chave of chaves) {
      if (chave) {
        const k = `${evento}:${chave}`
        if (s.vistos[k]) continue
        s.vistos[k] = 1
        if (regra.unico === 'genero' && !s.generos.includes(chave)) s.generos.push(chave)
      }
      s.cont[evento] = (s.cont[evento] || 0) + 1
      ganho += regra.xp
    }
    if (!ganho) return
    s.xp += ganho
    feitos.push({ tipo: 'xp', xp: ganho, evento })
  })
}

/** Compra (simulada na prévia): jogos vão para a biblioteca e rendem XP. */
export function registrarComparacao() {
  if (!ler().cont.comparar) aplicar(s => { s.cont.comparar = 1 })
}

export function registrarCompra(jogos, cupom = null, recibo = null) {
  return aplicar((s, feitos) => {
    if (recibo) s.recibosDemo = [recibo, ...(s.recibosDemo || [])].slice(0, 30)
    if (cupom?.desconto && cupom.id === 'acumulo') s.cupomPontos = 0
    else if (cupom?.desconto && !cupom.permanente) {
      s.cuponsUsados = { ...s.cuponsUsados, [cupom.id]: cupom.dia }
    }
    const novos = jogos.filter(j => !s.biblioteca.some(b => b.slug === j.slug))
    novos.forEach(j => s.biblioteca.push({ slug: j.slug, em: new Date().toISOString(), indie: j.origem !== 'ldi' }))
    if (novos.length) {
      s.xp += novos.length * XP_POR_COMPRA
      feitos.push({ tipo: 'xp', xp: novos.length * XP_POR_COMPRA, evento: 'compra' })
    }
  })
}

/** Tempo jogado numa demo no navegador (contado pela página da demo). */
export function somarTempoDemo(slug, segundos) {
  if (!slug || !(segundos > 0)) return
  aplicar((s) => { s.demoSeg[slug] = (s.demoSeg[slug] || 0) + segundos; s.hoje.demoSeg += segundos })
}

/** Gêneros favoritos que a pessoa marca na conta: base das novidades para ela. */
export function alternarFavorito(genero) {
  aplicar((s) => { s.favoritos = s.favoritos.includes(genero) ? s.favoritos.filter(g => g !== genero) : [...s.favoritos, genero] })
}

/** Gêneros das demos que a pessoa jogou: base para recomendar. */
export const jogosJogados = (s) => Object.keys(s.vistos || {}).filter(k => k.startsWith('jogar:')).map(k => k.slice(6))

export function zerarJogador() { gravar(VAZIO()) }

export function useJogador() {
  const [s, setS] = useState(() => (typeof window === 'undefined' ? VAZIO() : ler()))
  useEffect(() => { ouvintesEstado.add(setS); return () => { ouvintesEstado.delete(setS) } }, [])
  return s
}

/** Escuta XP, conquista e nível novos (para os efeitos na tela). */
export function useFeitos(fn) {
  useEffect(() => { ouvintesFeito.add(fn); return () => { ouvintesFeito.delete(fn) } }, [fn])
}

// Apenas para a simulação local. Valores em centavos, sempre sobre o
// subtotal já reduzido por ofertas e pacotes. O relógio só afeta cupons.
const HORA = 3600000
// Modelo do Isaias (20/12): toda ação do jogador (XP, missão, conquista)
// aponta para ganhar cupom; o cupom só vale em jogo que o dev autorizou
// (aceitaCupons) e o desconto é dividido proporcionalmente — dev arca com
// 90% e loja com 10%, ou seja, a divisão 90/10 do líquido vale sobre o
// valor já com desconto. Um cupom por compra, teto por cupom.
export const CUPONS = [
  { id: 'acumulo', teto: 1000 },
]
const fuso = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function horaLoja(instante) {
  const [dia, hora] = fuso.format(instante).split(' ')
  const [h, m] = hora.split(':').map(Number)
  return { dia, hora, minutos: h * 60 + m }
}

export function calcularCupons(jogador, conta, agora, escolha = 'auto') {
  const { dia, hora } = horaLoja(agora)
  const total = conta?.total || 0
  const base = conta ? (conta.totalElegivelCupons ?? total) : 0
  const pontos = Math.min(CUPOM_MAX_PONTOS, Math.max(0, jogador.cupomPontos || 0))
  const pct = cupomPctDe(pontos)
  const cupons = CUPONS.map(c => {
    const estado = pontos < CUPOM_MIN_PONTOS ? 'acumulando'
      : !conta ? 'livre' : base <= 0 ? 'sem_jogo_autorizado' : 'livre'
    const valor = Math.min(c.teto, Math.round(base * pct / 100))
    const desconto = estado === 'livre' ? Math.min(base, valor) : 0
    return { ...c, pct, pontos, estado, desconto, faltam: 0, dia, ate: null }
  })
  const disponiveis = cupons.filter(c => c.estado === 'livre')
  const melhor = disponiveis[0]
  const ativo = escolha === 'auto' ? melhor : disponiveis.find(c => c.id === escolha)
  return { cupons, disponiveis, melhor, ativo, hora, agora, total: total - (ativo?.desconto || 0), cupomPontos: pontos, cupomPct: pct }
}
