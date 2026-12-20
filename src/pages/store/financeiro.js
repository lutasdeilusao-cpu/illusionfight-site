// Dinheiro da LDI Store: para onde vai cada centavo de cada venda.
// As mesmas regras do banco (store_processar, migration 077) servem para
// detalhar os pedidos reais e para a SIMULAÇÃO do beta, que mostra vendas
// brasileiras (Stripe, Pix e cartão) e estrangeiras (Creem, com o imposto de
// cada país) enquanto a loja não vende de verdade.
// Fontes conferidas em 20/12/2026 (ver FONTES). Taxas mudam: confira antes de
// cobrar e atualize aqui e em store_tarifas.

export const FONTES = [
  { id: 'creem', url: 'https://creem.io/pricing' },
  { id: 'creem_split', url: 'https://www.creem.io/blog/honest-payment-fee-breakdown-creem-vs-stripe-paddle-ls' },
  { id: 'stripe', url: 'https://stripe.com/br/payments/pricing' },
  { id: 'stripe_connect', url: 'https://stripe.com/br/connect/pricing' },
  { id: 'iva_ue', url: 'https://europa.eu/youreurope/business/taxation/vat/vat-rules-rates/index_en.htm' },
]

export const TARIFAS = {
  // Creem: 3,9% + US$ 0,40 por venda; +2% quando divide o dinheiro com um estúdio.
  // Saque: 1% ou US$ 7, o que for maior. O imposto vem por cima do preço (a Creem recolhe).
  creem: { percentual: 0.039, fixo: 40, split: 0.02, saque: 0.01, saqueMinimo: 700 },
  // Stripe Brasil: cartão nacional 3,99% + R$ 0,39; Pix 1,19%.
  stripe_cartao: { percentual: 0.0399, fixo: 39 },
  stripe_pix: { percentual: 0.0119, fixo: 0 },
  // Stripe Connect (repasse ao estúdio): 0,25% + R$ 0,67 por repasse; R$ 6 por conta ativa no mês.
  stripe_repasse: { percentual: 0.0025, fixo: 67, contaMes: 600 },
}

// Imposto sobre consumo por país do comprador (alíquota padrão).
// UE: tabela oficial da Comissão Europeia. BR: ESTIMATIVA (Simples Nacional,
// anexo III, faixa inicial de 6%), a confirmar com o contador antes de vender.
// US: estado sem imposto sobre download (ex.: Califórnia) na simulação.
export const IMPOSTOS = {
  BR: 0.06, DE: 0.19, FR: 0.2, PT: 0.23, ES: 0.21, IT: 0.22, NL: 0.21, PL: 0.23, SE: 0.25,
  IE: 0.23, FI: 0.255, BE: 0.21, AT: 0.2, DK: 0.25, GB: 0.2, JP: 0.1, MX: 0.16, CA: 0.05, US: 0,
}

export const DIAS_PARA_SACAR = 15
const ZONA = 'America/Sao_Paulo'
const fmtDia = new Intl.DateTimeFormat('sv-SE', { timeZone: ZONA })
const fmtHora = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', hourCycle: 'h23' })
export const diaDe = (data) => fmtDia.format(new Date(data))
export const horaDe = (data) => Number(fmtHora.format(new Date(data))) % 24
export const hojeBrasilia = () => diaDe(Date.now())

/**
 * Divide uma venda. Mesma conta do banco para a Creem; para o Stripe no Brasil
 * o preço já inclui o imposto (estimado) e a taxa incide sobre o valor pago.
 * Retorna centavos inteiros que sempre fecham: bruto = imposto + taxa + ldi + creator + parceiro.
 */
export function dividir({ provedor = 'creem', meio = 'cartao', preco, pais, parceiro = true, comissao = 10, creatorPct = 0 }) {
  const aliquota = IMPOSTOS[pais] ?? 0
  let bruto, imposto, base, taxas
  if (provedor === 'stripe') {
    const t = meio === 'pix' ? TARIFAS.stripe_pix : TARIFAS.stripe_cartao
    bruto = preco
    imposto = Math.round(bruto * aliquota)
    base = bruto - imposto
    taxas = [{ k: 'percentual', pct: t.percentual, v: Math.round(bruto * t.percentual) }]
    if (t.fixo) taxas.push({ k: 'fixa', v: t.fixo })
  } else {
    const t = TARIFAS.creem
    imposto = Math.round(preco * aliquota)
    bruto = preco + imposto
    base = preco
    taxas = [{ k: 'percentual', pct: t.percentual, v: Math.ceil(base * t.percentual) }, { k: 'fixa', v: t.fixo }]
    if (parceiro) taxas.push({ k: 'split', pct: t.split, v: Math.round(base * t.split) })
  }
  const taxa = taxas.reduce((s, x) => s + x.v, 0)
  return { bruto, imposto, aliquota, taxas, taxa, ...repartir(Math.max(0, base - taxa), parceiro, comissao, creatorPct) }
}

// Divisão do líquido: LDI x estúdio, e o creator tirando a mesma % de cada lado (arredonda para baixo).
function repartir(liquido, parceiro, comissao, pct) {
  const parte = parceiro ? Math.round(liquido * (100 - comissao) / 100) : 0
  const cDev = pct ? Math.floor(parte * pct / 100) : 0
  const cLdi = pct ? Math.floor((liquido - parte) * pct / 100) : 0
  return { liquido, ldi: liquido - parte - cLdi, parceiro: parte - cDev, creator: cDev + cLdi, cDev, cLdi, creatorPct: pct || 0, comissao }
}

/** Converte uma linha de store_pedidos para o formato do extrato. */
export function deBanco(p, ctx = {}) {
  const comissao = ctx.comissaoDe?.(p.parceiro_id) ?? 10
  const temParceiro = Boolean(p.parceiro_id)
  const base = p.bruto_centavos - (p.imposto_centavos || 0)
  const liquido = Math.max(0, base - (p.taxa_centavos || 0))
  const t = TARIFAS.creem
  let taxas = [{ k: 'percentual', pct: t.percentual, v: Math.ceil(base * t.percentual) }, { k: 'fixa', v: t.fixo }]
  if (temParceiro) taxas.push({ k: 'split', pct: t.split, v: Math.round(base * t.split) })
  if (taxas.reduce((s, x) => s + x.v, 0) !== p.taxa_centavos) taxas = [{ k: 'total', v: p.taxa_centavos || 0 }]
  const creator = p.creator_centavos || 0
  const parteOriginal = temParceiro ? Math.round(liquido * (100 - comissao) / 100) : 0
  let cDev = creator ? parteOriginal - (p.parceiro_centavos || 0) : 0
  if (cDev < 0 || cDev > creator) cDev = liquido ? Math.round(creator * parteOriginal / liquido) : 0
  return {
    id: p.id, criado_em: p.criado_em, jogo_slug: p.jogo_slug, jogo: ctx.nomeDe?.(p.jogo_slug) || p.jogo_slug,
    parceiro_id: p.parceiro_id || null, estudio: ctx.estudioDe?.(p.parceiro_id) || '', moeda: p.moeda, pais: p.pais || '',
    provedor: 'creem', meio: 'cartao', status: p.status, modo: p.modo || 'teste',
    bruto: p.bruto_centavos, imposto: p.imposto_centavos || 0, aliquota: base ? (p.imposto_centavos || 0) / base : 0,
    taxas, taxa: p.taxa_centavos || 0, liquido, ldi: p.ldi_centavos || 0, parceiro: p.parceiro_centavos || 0,
    creator, cDev, cLdi: creator - cDev, creatorPct: p.creator_percentual || 0, comissao,
    afiliado_id: p.afiliado_id || null, creatorNome: ctx.creatorDe?.(p.afiliado_id) || '',
  }
}

// ── Simulação ──────────────────────────────────────────────────────
// Gerador com semente: a mesma conta vê sempre as mesmas vendas simuladas.
function sorteador(texto) {
  let h = 1779033703 ^ texto.length
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 3432918353), h = (h << 13) | (h >>> 19)
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}
const sortearDe = (r, pesos) => {
  let x = r() * pesos.reduce((s, [, p]) => s + p, 0)
  for (const [v, p] of pesos) if ((x -= p) < 0) return v
  return pesos[0][0]
}
const poisson = (r, media) => { let k = 0, p = Math.exp(-media), s = p; const u = r(); while (u > s && k < 40) { k++; p *= media / k; s += p } return k }

const PAISES = [['BR', 40], ['US', 14], ['DE', 8], ['FR', 6], ['PT', 6], ['ES', 5], ['IT', 4], ['GB', 4], ['NL', 3], ['PL', 2], ['SE', 2], ['JP', 2], ['MX', 2], ['FI', 1], ['IE', 1]]
// Mais vendas no começo da noite de Brasília (o que vale para a simulação, não é dado real).
const HORAS = Array.from({ length: 24 }, (_, h) => [h, h < 7 ? 1 : h < 12 ? 3 : h < 18 ? 5 : h < 23 ? 9 : 4])
export const CREATORS_SIMULADOS = ['Canal Pixel Raro', 'Joga Junto', 'Indie da Semana', 'Rafa Speedrun']

/** Preço em reais para a simulação: o regional do catálogo ou ~3x o preço em dólar terminando em ,90. */
export const precoBrl = (jogo) => jogo.brl || Math.max(990, Math.round((jogo.usd || 1499) * 3 / 100) * 100 - 10)

/** Jogo no formato da simulação. regionais = precosRegionais do catálogo local, quando houver. */
export function paraSimular({ slug, nome, estudio, parceiro_id, comissao, creatorPct, preco, moeda, regionais = {} }) {
  const usd = regionais.USD || (moeda === 'USD' ? preco : 0) || 0
  const brl = regionais.BRL || (moeda === 'BRL' ? preco : 0) || 0
  return { slug, nome: nome || slug, estudio, parceiro_id, comissao, creatorPct, usd: usd || (brl ? Math.round(brl / 3) : 1499), brl }
}

/**
 * Vendas simuladas de `dias` dias até hoje (inclusive), por jogo.
 * jogos: [{ slug, nome, estudio, parceiro_id, usd, brl, comissao, creatorPct }]
 * chanceCreator: parte das vendas que veio de link de creator (1 = todas, para a área do creator).
 */
export function simular(jogos, dias, semente = 'ldi', { chanceCreator = 0.28, volume = 1 } = {}) {
  const vendas = []
  const fim = Date.parse(hojeBrasilia())
  const agora = Date.now()
  jogos.forEach((j, n) => {
    const r = sorteador(semente + j.slug)
    const peso = 0.25 + r() * 1.6
    const tendencia = r() * 1.4 - 0.5
    for (let i = 0; i < dias; i++) {
      const dia = new Date(fim - (dias - 1 - i) * 86400000).toISOString().slice(0, 10)
      const media = volume * peso * (1 + tendencia * (i / dias)) * (1 + 0.3 * Math.sin((i + n) / 4)) * (new Date(dia).getUTCDay() % 6 === 0 ? 1.4 : 1)
      for (let k = poisson(r, Math.max(0.05, media)); k > 0; k--) {
        const pais = sortearDe(r, PAISES)
        const provedor = pais === 'BR' ? 'stripe' : 'creem'
        const meio = provedor === 'stripe' && r() < 0.65 ? 'pix' : 'cartao'
        const viaCreator = j.creatorPct !== 0 && r() < chanceCreator
        const creatorPct = viaCreator ? j.creatorPct || 10 : 0
        const hora = String(sortearDe(r, HORAS)).padStart(2, '0')
        const minuto = String(Math.floor(r() * 60)).padStart(2, '0')
        const criado_em = `${dia}T${hora}:${minuto}:00-03:00`
        if (Date.parse(criado_em) > agora) continue // nada de venda no futuro (hoje só até a hora atual)
        const partes = dividir({ provedor, meio, pais, preco: provedor === 'stripe' ? precoBrl(j) : j.usd || 1499, parceiro: Boolean(j.parceiro_id), comissao: j.comissao ?? 10, creatorPct })
        vendas.push({
          id: `sim-${j.slug}-${i}-${k}`, criado_em, jogo_slug: j.slug, jogo: j.nome,
          parceiro_id: j.parceiro_id || null, estudio: j.estudio || '', moeda: provedor === 'stripe' ? 'BRL' : 'USD', pais, provedor, meio,
          status: r() < 0.03 ? 'reembolsado' : 'pago', modo: 'simulacao', ...partes,
          creatorNome: viaCreator ? CREATORS_SIMULADOS[Math.floor(r() * CREATORS_SIMULADOS.length)] : '', simulada: true,
        })
      }
    }
  })
  return vendas.sort((a, b) => b.criado_em.localeCompare(a.criado_em))
}

// ── Somas e agrupamentos ───────────────────────────────────────────
const CAMPOS = ['bruto', 'imposto', 'taxa', 'liquido', 'ldi', 'parceiro', 'creator', 'cDev', 'cLdi']
export const zerado = () => ({ vendas: 0, reembolsos: 0, viaCreator: 0, ...Object.fromEntries(CAMPOS.map(c => [c, 0])) })
export function somarEm(total, v) {
  if (v.status !== 'pago') { total.reembolsos++; return total }
  total.vendas++
  if (v.creator) total.viaCreator++
  for (const c of CAMPOS) total[c] += v[c] || 0
  return total
}
export const somar = (vendas) => vendas.reduce(somarEm, zerado())

/** Agrupa por uma chave (função). Cada grupo traz os totais e a primeira venda (para nome/estúdio). */
export function agrupar(vendas, chave) {
  const mapa = new Map()
  for (const v of vendas) {
    const k = chave(v)
    if (!mapa.has(k)) mapa.set(k, { chave: k, exemplo: v, ...zerado() })
    somarEm(mapa.get(k), v)
  }
  return [...mapa.values()]
}

/** Janela de `dias` terminando hoje (Brasília). desloc=1 é a janela anterior, para a tendência. */
export function janela(dias, desloc = 0) {
  const fim = Date.parse(hojeBrasilia()) - desloc * dias * 86400000
  return { de: new Date(fim - (dias - 1) * 86400000).toISOString().slice(0, 10), ate: new Date(fim).toISOString().slice(0, 10) }
}
export const naJanela = (v, j) => { const d = diaDe(v.criado_em); return d >= j.de && d <= j.ate }

export function porDia(vendas, dias) {
  const { de } = janela(dias)
  const lista = Array.from({ length: dias }, (_, i) => ({ dia: new Date(Date.parse(de) + i * 86400000).toISOString().slice(0, 10), ...zerado() }))
  const mapa = new Map(lista.map(d => [d.dia, d]))
  vendas.forEach(v => { const d = mapa.get(diaDe(v.criado_em)); if (d) somarEm(d, v) })
  return lista
}
export function porHora(vendas) {
  const horas = Array.from({ length: 24 }, (_, h) => ({ hora: h, ...zerado() }))
  vendas.forEach(v => somarEm(horas[horaDe(v.criado_em)], v))
  return horas
}
export const variacao = (agora, antes) => (antes ? (agora - antes) / antes : agora ? 1 : 0)

/** Data em que o dinheiro da venda fica disponível para saque. */
export const disponivelEm = (v) => new Date(Date.parse(v.criado_em) + DIAS_PARA_SACAR * 86400000)

/** Taxa estimada para sacar `valor` (centavos) no provedor. */
export function taxaSaque(valor, moeda) {
  if (!valor) return 0
  if (moeda === 'BRL') return Math.round(valor * TARIFAS.stripe_repasse.percentual) + TARIFAS.stripe_repasse.fixo
  return Math.max(TARIFAS.creem.saqueMinimo, Math.round(valor * TARIFAS.creem.saque))
}

/** Planilha CSV (separada por ;) com uma linha por venda, valores em unidades da moeda. */
export function paraCsv(vendas, colunas) {
  const celula = (x) => { const s = String(x ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [colunas.map(c => celula(c.titulo)).join(';'), ...vendas.map(v => colunas.map(c => celula(c.valor(v))).join(';'))].join('\n')
}
