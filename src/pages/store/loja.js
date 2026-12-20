// Peças comuns da LDI Store: YouTube, preço, textos por idioma, lista de desejos,
// eventos (visitas e cliques) e o catálogo (local + jogos publicados no Supabase).
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { supabase } from '../../lib/supabase'
import { CATALOGO_LOCAL, PACOTES } from './catalogo'
import { ganharXp } from './jogador'

export { BASE_LOJA as ROTA_LOJA } from '../../lib/storeHost'

// ── YouTube ─────────────────────────────────────────────────────
// O parceiro cola o link que quiser (watch, youtu.be, shorts, embed, live, com
// tempo ou playlist); a loja guarda só o id de 11 caracteres.
const ID_YT = /^[A-Za-z0-9_-]{11}$/
export function idDoYoutube(entrada) {
  const texto = String(entrada || '').trim()
  if (!texto) return null
  if (ID_YT.test(texto)) return texto
  let url
  try { url = new URL(texto.startsWith('http') ? texto : `https://${texto}`) } catch { return null }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '')
  let id = null
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v')
    if (!id) {
      const [, tipo, valor] = url.pathname.split('/')
      if (['embed', 'shorts', 'live', 'v'].includes(tipo)) id = valor
    }
  }
  return id && ID_YT.test(id) ? id : null
}
export const capaDoYoutube = (id) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
export const embedDoYoutube = (id, autoplay = true) =>
  `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1${autoplay ? '&autoplay=1' : ''}`

// ── Preço ───────────────────────────────────────────────────────
export const MOEDA_LOCAL = { pt: 'BRL', en: 'USD', es: 'EUR', fr: 'EUR', ja: 'USD', ko: 'USD', 'zh-Hans': 'USD', 'zh-Hant': 'USD' }
// A escolha acompanha o pedido durante a sessão, inclusive após recarregar.
const chaveMoeda = locale => 'ldi-store-moeda-' + locale
export function moedaDaLoja(locale) {
  try {
    const salva = sessionStorage.getItem(chaveMoeda(locale))
    if (Object.values(MOEDA_LOCAL).includes(salva)) return salva
  } catch { /* sessão privada */ }
  return MOEDA_LOCAL[locale] || 'USD'
}
export function salvarMoeda(locale, moeda) {
  try { sessionStorage.setItem(chaveMoeda(locale), moeda) } catch { /* sessão privada */ }
}

export function precoExibido(jogo, locale, moeda = moedaDaLoja(locale), agora = Date.now()) {
  const regional = jogo.precosRegionais?.[moeda] != null
  const cheio = regional ? jogo.precosRegionais[moeda] : jogo.preco
  const codigo = regional ? moeda : jogo.moeda
  const desconto = descontoAtivo(jogo, agora)
  const final = precoFinal({ ...jogo, preco: cheio, moeda: codigo }, agora)
  return { moeda: codigo, cheio, final, desconto, tipo: jogo.simularLancamento ? 'lancamento' : null }
}

const LOCALE_NUM = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }
export function formatarPreco(centavos, locale = 'pt', moeda = 'BRL') {
  return new Intl.NumberFormat(LOCALE_NUM[locale] || locale, { style: 'currency', currency: moeda }).format((centavos || 0) / (['JPY', 'KRW'].includes(moeda) ? 1 : 100))
}
/** Desconto que vale agora (some sozinho quando a oferta passa de `promoAte`). */
export function descontoAtivo(jogo, agora = Date.now()) {
  const d = Math.max(0, Math.min(90, jogo.desconto || 0))
  if (!d) return 0
  if (jogo.promoAte && Date.parse(jogo.promoAte) <= agora) return 0
  return d
}
/** Preço que o jogador paga (com desconto). null = sem preço ainda; 0 = grátis. */
export function precoFinal(jogo, agora = Date.now()) {
  if (jogo.preco == null) return null
  const desconto = descontoAtivo(jogo, agora)
  const fixo = jogo.ofertasRegionais?.[jogo.moeda || 'BRL']
  if (desconto && fixo != null) return fixo
  return Math.round(jogo.preco * (100 - desconto) / 100)
}
/** Quanto economiza (centavos) com o desconto de agora. */
export const economia = (jogo) => (jogo.preco > 0 ? jogo.preco - precoFinal(jogo) : 0)
/** Pode ir pro carrinho: tem preço acima de zero e não está só "em breve". */
export const vendavel = (jogo) => jogo.preco > 0 && (jogo.situacao !== 'em_breve' || (jogo.simularLancamento && compraSimulada()))

/** Tempo até o fim da oferta, para o relógio da página ({ d, h, m } ou null). */
export function tempoAte(iso, agora = Date.now()) {
  if (!iso) return null
  const ms = Date.parse(iso) - agora
  if (!(ms > 0)) return null
  const m = Math.floor(ms / 60000)
  return { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60), m: m % 60 }
}

// ── Pacotes ("compre junto") ────────────────────────────────────
export const pacoteDe = (slug) => PACOTES.find(p => p.jogos.includes(slug)) || null
/** Preço do pacote: soma dos preços de agora, menos o desconto extra do pacote. */
export function precoDoPacote(pacote, jogos) {
  const itens = pacote.jogos.map(s => jogos.find(j => j.slug === s)).filter(Boolean)
  const soma = itens.reduce((t, j) => t + (precoFinal(j) || 0), 0)
  const cheio = itens.reduce((t, j) => t + (j.preco || 0), 0)
  return { itens, soma, total: Math.round(soma * (100 - pacote.desconto) / 100), cheio }
}

// ── Textos do jogo ──────────────────────────────────────────────
// ── Demo no navegador ───────────────────────────────────────────
// A demo WebGL de um parceiro é código de terceiros: ela NUNCA roda no domínio do
// portal. Fica no R2, servida pelo Worker num domínio só dela (sem cookies nem
// login do portal), e abre num iframe com sandbox. Ver LOJA_LDI.md, "Demo no navegador".
export const ORIGEM_DEMOS = import.meta.env.VITE_STORE_DEMOS_ORIGEM || 'https://demos.illusionfight.com'
export function urlDaDemo(jogo) {
  if (!jogo.demo) return null
  if (jogo.demo.rota) return jogo.demo.rota
  if (jogo.demo.r2 && /^[a-z0-9][a-z0-9-]{1,60}$/.test(jogo.demo.r2)) return `${ORIGEM_DEMOS}/${jogo.demo.r2}/index.html`
  return null
}

export const textoDoJogo = (jogo, locale) => jogo.textos?.[locale] || jogo.textos?.en || jogo.textos?.pt || {}
export const nomeDoJogo = (jogo, locale) => jogo.nomes?.[locale] || jogo.nome
export const logoDoJogo = (jogo, locale) => (jogo.logo ? jogo.logo[locale] || jogo.logo.en || jogo.logo.pt : null)
export const capaDoJogo = (jogo) => jogo.capa || (jogo.youtube ? capaDoYoutube(idDoYoutube(jogo.youtube)) : null)

// ── Clipe de 15 s da vitrine ────────────────────────────────────
// Todo jogo da boutique manda um vídeo de 15 segundos feito para tocar mudo no
// banner da entrada (regras na página "Envie seu jogo"). O do parceiro é um
// arquivo no R2 (`clipe.src`); enquanto não existe, toca 15 s do trailer do
// YouTube a partir de `clipe.inicio`.
export const DURACAO_CLIPE = 15
export function clipeDoJogo(jogo) {
  if (jogo.clipe?.src) return { tipo: 'video', src: jogo.clipe.src }
  const id = idDoYoutube(jogo.clipe?.youtube || jogo.youtube)
  return id ? { tipo: 'youtube', id, inicio: jogo.clipe?.inicio ?? 20 } : null
}
export const embedDoClipe = (id, inicio, comSom = false) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=${comSom ? 0 : 1}&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&start=${inicio}&end=${inicio + DURACAO_CLIPE}`

// ── Modo demonstração (só no dev) ───────────────────────────────
// Os painéis de criador e da central abrem com dados de mentira em
// `?demo` só no `npm run dev`, para revisar a tela sem conta nem banco.
export function emModoDemo() {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).has('demo')
}

// As simulações antigas ficam restritas ao ambiente local com ?demo.
export const LOJA_BETA = false
export const compraSimulada = emModoDemo

// Telemetria desativada. Sem identificador persistente nem escrita pública.
export function definirUsuarioDaLoja() {}
export function registrarEvento(evento, dados = {}) {
  if (import.meta.env.DEV) console.log('[LDI Store] evento', evento)
  // Ações da loja alimentam XP/missões/cupom acumulável (jogador.js).
  ganharXp(evento, dados)
}

// ── Lista de desejos ────────────────────────────────────────────
// Fica no aparelho na hora (rápido, funciona sem conta). Com conta, espelha
// em store_desejos para aparecer em qualquer aparelho e no painel.
const CHAVE_DESEJOS = 'ldi-store-desejos'
const ouvintes = new Set()
let desejosCache = null
function lerDesejos() {
  if (desejosCache) return desejosCache
  try { desejosCache = JSON.parse(localStorage.getItem(CHAVE_DESEJOS) || '[]').filter(s => typeof s === 'string') }
  catch { desejosCache = [] }
  return desejosCache
}
function gravarDesejos(lista) {
  desejosCache = [...new Set(lista)]
  try { localStorage.setItem(CHAVE_DESEJOS, JSON.stringify(desejosCache)) } catch { /* sem storage */ }
  ouvintes.forEach(fn => fn())
}
const assinar = (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn) }

export function useDesejos(userId) {
  const lista = useSyncExternalStore(assinar, lerDesejos, () => [])
  useEffect(() => {
    if (!userId || import.meta.env.DEV) return
    let ativo = true
    supabase.from('store_desejos').select('jogo_slug').eq('user_id', userId).then(({ data, error }) => {
      if (!ativo || error || !data) return
      const daConta = data.map(r => r.jogo_slug)
      const soAqui = lerDesejos().filter(s => !daConta.includes(s))
      if (soAqui.length) supabase.from('store_desejos').upsert(soAqui.map(jogo_slug => ({ user_id: userId, jogo_slug })))
      gravarDesejos([...daConta, ...lerDesejos()])
    })
    return () => { ativo = false }
  }, [userId])

  return useMemo(() => ({
    lista,
    tem: (slug) => lista.includes(slug),
    alternar: (slug, origem) => {
      const tinha = lerDesejos().includes(slug)
      gravarDesejos(tinha ? lerDesejos().filter(s => s !== slug) : [slug, ...lerDesejos()])
      registrarEvento(tinha ? 'desejo_remove' : 'desejo_add', { jogo: slug, origem })
      if (userId && !import.meta.env.DEV) {
        const q = supabase.from('store_desejos')
        ;(tinha ? q.delete().eq('user_id', userId).eq('jogo_slug', slug) : q.upsert({ user_id: userId, jogo_slug: slug }))
          .then(({ error }) => { if (error) console.warn('[LDI Store] lista de desejos', error.message) })
      }
      return !tinha
    },
  }), [lista, userId])
}

// ── Carrinho ────────────────────────────────────────────────────
// Também no aparelho (rápido, sem conta). O pagamento entra pelo Creem.
const CHAVE_CARRINHO = 'ldi-store-carrinho'
const ouvintesCarrinho = new Set()
let carrinhoCache = null
function lerCarrinho() {
  if (carrinhoCache) return carrinhoCache
  try { carrinhoCache = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) || '[]').filter(s => typeof s === 'string') }
  catch { carrinhoCache = [] }
  return carrinhoCache
}
function gravarCarrinho(lista) {
  carrinhoCache = [...new Set(lista)]
  try { localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinhoCache)) } catch { /* sem storage */ }
  ouvintesCarrinho.forEach(fn => fn())
}
const assinarCarrinho = (fn) => { ouvintesCarrinho.add(fn); return () => ouvintesCarrinho.delete(fn) }

export function useCarrinho() {
  const lista = useSyncExternalStore(assinarCarrinho, lerCarrinho, () => [])
  return useMemo(() => ({
    lista,
    tem: (slug) => lista.includes(slug),
    por: (slugs, origem) => {
      const novos = slugs.filter(s => !lerCarrinho().includes(s))
      if (!novos.length) return
      gravarCarrinho([...lerCarrinho(), ...novos])
      novos.forEach(s => registrarEvento('carrinho_add', { jogo: s, origem }))
    },
    tirar: (slug) => gravarCarrinho(lerCarrinho().filter(s => s !== slug)),
    limpar: () => gravarCarrinho([]),
  }), [lista])
}

/** Conta do carrinho: itens, subtotal, descontos de oferta e de pacote, total. */
export function contaDoCarrinho(slugs, jogos, preferida = 'BRL') {
  const produtos = [...new Set(slugs)].map(s => jogos.find(j => j.slug === s)).filter(j => j && vendavel(j))
  // Um único total por pedido. Jogos de exemplo só têm tabela em reais.
  const moeda = produtos.some(j => j.oferta?.currency === 'USD') ? 'USD'
    : produtos.length && produtos.every(j => j.precosRegionais?.[preferida] != null) ? preferida : 'BRL'
  const itens = produtos.map(j => j.precosRegionais ? { ...j, preco: j.precosRegionais[moeda], moeda } : j)
  const cheio = itens.reduce((t, j) => t + (j.preco || 0), 0)
  const comOferta = itens.reduce((t, j) => t + (precoFinal(j) || 0), 0)
  const pacotes = PACOTES.filter(p => p.jogos.every(s => itens.some(j => j.slug === s)))
  const descPacotes = pacotes.reduce((t, p) => {
    const { soma, total } = precoDoPacote(p, itens)
    return t + soma - total
  }, 0)
  const total = comOferta - descPacotes
  // Cupom de cliente só vale em jogo que o dev autorizou (aceitaCupons).
  // Jogos da própria LDI já nascem autorizados; parceiro precisa optar no painel.
  const elegiveis = itens.filter(j => j.aceitaCupons === true || (j.aceitaCupons == null && j.origem === 'ldi'))
  const somaElegivel = elegiveis.reduce((t, j) => t + (precoFinal(j) || 0), 0)
  const totalElegivelCupons = comOferta > 0 ? Math.round(total * somaElegivel / comOferta) : 0
  return { itens, moeda, cheio, ofertas: cheio - comOferta, pacotes, descPacotes, total, totalElegivelCupons, jogosComCupom: elegiveis.map(j => j.slug) }
}

// ── Catálogo ────────────────────────────────────────────────────
// Local na hora; os jogos publicados dos parceiros chegam do banco em seguida.
let remotoCache = null
function deLinha(linha) {
  const d = linha.dados || {}
  return {
    ...d,
    slug: linha.slug,
    origem: 'parceiro',
    oferta: linha.creem_product_id && linha.moeda === "USD" && linha.preco_centavos > 0 ? {price: linha.preco_centavos, currency: linha.moeda} : null,
    preco: linha.preco_centavos,
    desconto: linha.desconto_pct,
    moeda: linha.moeda,
    destaque: linha.destaque,
    youtube: idDoYoutube(d.youtube),
  }
}
export function useCatalogo() {
  const { t, locale } = useLanguage()
  const textos = t('store.catalogo')
  const [remotos, setRemotos] = useState(remotoCache || [])
  useEffect(() => {
    if (remotoCache) return
    let ativo = true
    supabase.from('store_jogos').select('slug, preco_centavos, desconto_pct, moeda, destaque, dados, creem_product_id')
      .eq('status', 'publicado').order('publicado_em', { ascending: false }).limit(200)
      .then(({ data, error }) => {
        if (error) { console.warn('[LDI Store] catálogo do banco', error.message); return }
        remotoCache = (data || []).map(deLinha)
        if (ativo) setRemotos(remotoCache)
      })
    return () => { ativo = false }
  }, [])
  return useMemo(() => {
    const locais = new Set(CATALOGO_LOCAL.map(j => j.slug))
    const porSlug = new Map(remotos.map(j => [j.slug, j.oferta]))
    return [
      ...CATALOGO_LOCAL.map(j => ({ ...j, textos: { [locale]: textos[j.slug] }, oferta: porSlug.get(j.slug) })),
      ...remotos.filter(j => !locais.has(j.slug)),
    ].map(j => j.oferta ? {
      ...j, preco: j.oferta.price, moeda: j.oferta.currency, situacao: 'disponivel',
      precosRegionais: null, ofertasRegionais: null, simularLancamento: false,
      desconto: 0, promoAte: null, aceitaCupons: false,
    } : j)
  }, [remotos, textos, locale])
}
export const jogoPorSlug = (jogos, slug) => jogos.find(j => j.slug === slug) || null

// ── Filtros e ordem ─────────────────────────────────────────────
export const FILTROS_VAZIOS = { busca: '', generos: [], preco: '', plataformas: [], modos: [], ptbr: false, demo: false, ordem: 'relevancia' }
export const FAIXAS_PRECO = ['gratis', 'ate20', 'ate30', 'ate40', 'promocao']
export const ORDENS = ['relevancia', 'lancamento', 'menor_preco', 'maior_preco', 'nome', 'desconto']

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function filtrar(jogos, f, locale) {
  const termo = semAcento(f.busca).trim()
  const lista = jogos.filter(j => {
    if (termo) {
      const tx = textoDoJogo(j, locale)
      const alvo = semAcento([nomeDoJogo(j, locale), j.nome, j.estudio, tx.tagline, ...(j.generos || [])].join(' '))
      if (!termo.split(/\s+/).every(p => alvo.includes(p))) return false
    }
    if (f.generos.length && !f.generos.some(g => j.generos?.includes(g))) return false
    if (f.plataformas.length && !f.plataformas.some(p => j.plataformas?.includes(p))) return false
    if (f.modos.length && !f.modos.some(m => j.modos?.includes(m))) return false
    if (f.demo && !urlDaDemo(j)) return false
    if (f.ptbr && !j.idiomas?.includes('pt')) return false
    const p = precoFinal(j)
    if (f.preco === 'gratis' && p !== 0) return false
    if (f.preco === 'ate20' && (p == null || p > 2000)) return false
    if (f.preco === 'ate30' && (p == null || p > 3000)) return false
    if (f.preco === 'ate40' && (p == null || p > 4000)) return false
    if (f.preco === 'promocao' && !descontoAtivo(j)) return false
    return true
  })
  const preco = (j) => precoFinal(j) ?? Number.MAX_SAFE_INTEGER
  const ordens = {
    relevancia: (a, b) => (b.origem === 'ldi') - (a.origem === 'ldi') || (b.destaque === true) - (a.destaque === true),
    lancamento: (a, b) => String(b.lancamento || '').localeCompare(String(a.lancamento || '')),
    menor_preco: (a, b) => preco(a) - preco(b),
    maior_preco: (a, b) => (precoFinal(b) ?? -1) - (precoFinal(a) ?? -1),
    nome: (a, b) => nomeDoJogo(a, locale).localeCompare(nomeDoJogo(b, locale)),
    desconto: (a, b) => descontoAtivo(b) - descontoAtivo(a),
  }
  return [...lista].sort(ordens[f.ordem] || ordens.relevancia)
}

export const filtrosAtivos = (f) =>
  f.generos.length + f.plataformas.length + f.modos.length + (f.preco ? 1 : 0) + (f.ptbr ? 1 : 0) + (f.demo ? 1 : 0)

// Miniatura leve de uma arte: a Steam tem 600x338 para cada captura 1920x1080;
// o Unsplash aceita largura menor. Outras artes ficam como estão.
export function miniDaArte(src) {
  if (!src) return src
  if (src.includes('.1920x1080.jpg')) return src.replace('.1920x1080.jpg', '.600x338.jpg')
  if (src.includes('images.unsplash.com')) return src.replace(/w=\d+/, 'w=640')
  return src
}
