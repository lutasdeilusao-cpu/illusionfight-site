/**
 * ldi-jogos — serve as builds WebGL (Unity) dos jogos LDI a partir do bucket R2.
 * Contrato: /mnt/project-files/ldi-web/CONTRATO.md e docs/agentes/JOGOS_WEB.md.
 *
 * Rotas:
 *   GET /<jogo>/<variante>/atual.json
 *       → público: {versao, loader, data, framework, wasm, compressao}
 *   GET /<exp>/<assinatura>/<jogo>/<variante>/<versao>/<arquivo...>
 *       → arquivo da build. Só com assinatura válida e antes de <exp>.
 *         <exp> = Unix em segundos; <assinatura> = HMAC-SHA256(segredo,
 *         `${jogo}/${variante}/${exp}`) em base64url (sem "=").
 *         Quem assina é a Edge Function `jogo-build` do Supabase.
 *   HEAD ...   → mesmos cabeçalhos, sem corpo
 *   OPTIONS *  → preflight CORS
 *
 * Chaves no R2: <jogo>/<variante>/<versao>/Build/... e <jogo>/<variante>/atual.json
 *
 * Arquivos .br/.gz saem com Content-Encoding br/gzip e o Content-Type do
 * arquivo de verdade (sem a extensão de compressão). O corpo vai como está no
 * R2 (encodeBody: 'manual'): quem descomprime é o navegador, a Cloudflare não
 * mexe de novo.
 *
 * Bindings (wrangler.toml / dashboard):
 *   BUCKET               R2 bucket `ldi-jogos`
 *   JOGOS_HMAC_SEGREDO   secret (o mesmo valor do secret de mesmo nome no Supabase)
 *   PERMITIR_LOCALHOST   variável "1" libera o CORS de http://localhost:5173 (dev)
 */

const JOGOS = new Set(['tama', 'lendas'])
const VARIANTES = new Set(['gratis', 'premium'])
const ORIGENS_PRODUCAO = ['https://illusionfight.com']
const ORIGEM_DEV = 'http://localhost:5173'

const TIPOS = {
  wasm: 'application/wasm',
  js: 'application/javascript',
  mjs: 'application/javascript',
  json: 'application/json; charset=utf-8',
  data: 'application/octet-stream',
  unityweb: 'application/octet-stream',
  symbols: 'application/octet-stream',
  bundle: 'application/octet-stream',
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
  webm: 'video/webm',
  txt: 'text/plain; charset=utf-8',
}

const COMPRESSAO = { br: 'br', gz: 'gzip' }

const SEGMENTO_SEGURO = /^[A-Za-z0-9._-]+$/

function origensPermitidas(env) {
  return env.PERMITIR_LOCALHOST === '1' ? [...ORIGENS_PRODUCAO, ORIGEM_DEV] : ORIGENS_PRODUCAO
}

function cabecalhosCors(request, env) {
  const h = new Headers()
  const origem = request.headers.get('Origin')
  if (origem && origensPermitidas(env).includes(origem)) {
    h.set('Access-Control-Allow-Origin', origem)
    h.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
    h.set('Access-Control-Allow-Headers', 'Content-Type, Range, If-None-Match')
    h.set('Access-Control-Expose-Headers', 'Content-Length, Content-Encoding, ETag')
    h.set('Access-Control-Max-Age', '86400')
  }
  h.set('Vary', 'Origin')
  return h
}

function resposta(texto, status, cors) {
  const h = new Headers(cors)
  h.set('Content-Type', 'text/plain; charset=utf-8')
  h.set('Cache-Control', 'no-store')
  return new Response(texto, { status, headers: h })
}

function base64url(bytes) {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Comparação em tempo constante (não vaza por tempo quantos caracteres batem).
function iguais(a, b) {
  if (a.length !== b.length) return false
  let dif = 0
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return dif === 0
}

async function assinar(segredo, mensagem) {
  const chave = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  return base64url(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(mensagem)))
}

// "Build/tama.wasm.br" → { tipo: 'application/wasm', encoding: 'br' }
function tipoDoArquivo(nome) {
  const partes = nome.toLowerCase().split('/').pop().split('.')
  let encoding = null
  if (partes.length > 2 && COMPRESSAO[partes[partes.length - 1]]) encoding = COMPRESSAO[partes.pop()]
  const ext = partes.length > 1 ? partes[partes.length - 1] : ''
  return { tipo: TIPOS[ext] || 'application/octet-stream', encoding }
}

async function servirObjeto(request, env, chave, cacheControl, cors) {
  const objeto = await env.BUCKET.get(chave, { onlyIf: request.headers })
  if (objeto === null) return resposta('Não encontrado', 404, cors)

  const h = new Headers(cors)
  const { tipo, encoding } = tipoDoArquivo(chave)
  h.set('Content-Type', tipo)
  if (encoding) h.set('Content-Encoding', encoding)
  h.set('Cache-Control', cacheControl)
  h.set('ETag', objeto.httpEtag)
  h.set('X-Content-Type-Options', 'nosniff')

  // onlyIf não bateu (If-None-Match igual): o R2 devolve o objeto sem corpo.
  if (!('body' in objeto) || objeto.body == null) return new Response(null, { status: 304, headers: h })

  h.set('Content-Length', String(objeto.size))
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers: h, encodeBody: 'manual' })
  return new Response(objeto.body, { status: 200, headers: h, encodeBody: 'manual' })
}

export default {
  async fetch(request, env) {
    const cors = cabecalhosCors(request, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'GET' && request.method !== 'HEAD') return resposta('Método não permitido', 405, cors)

    const url = new URL(request.url)
    let partes
    try {
      partes = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
    } catch {
      return resposta('Caminho inválido', 400, cors)
    }
    if (partes.some(p => !SEGMENTO_SEGURO.test(p) || p === '.' || p === '..')) return resposta('Caminho inválido', 400, cors)

    // ── Público: /<jogo>/<variante>/atual.json ─────────────────────
    if (partes.length === 3 && partes[2] === 'atual.json') {
      const [jogo, variante] = partes
      if (!JOGOS.has(jogo) || !VARIANTES.has(variante)) return resposta('Não encontrado', 404, cors)
      // Curto: trocar de versão é só regravar este arquivo.
      return servirObjeto(request, env, `${jogo}/${variante}/atual.json`, 'public, max-age=60', cors)
    }

    // ── Assinado: /<exp>/<assinatura>/<jogo>/<variante>/<versao>/<arquivo...>
    if (partes.length < 6) return resposta('Não encontrado', 404, cors)
    const [exp, assinatura, jogo, variante, versao, ...arquivo] = partes
    if (!JOGOS.has(jogo) || !VARIANTES.has(variante)) return resposta('Não encontrado', 404, cors)
    if (!/^\d{9,12}$/.test(exp)) return resposta('Link inválido', 403, cors)
    if (Number(exp) * 1000 < Date.now()) return resposta('Link expirado', 403, cors)
    if (!env.JOGOS_HMAC_SEGREDO) return resposta('Worker sem segredo configurado', 500, cors)

    const esperada = await assinar(env.JOGOS_HMAC_SEGREDO, `${jogo}/${variante}/${exp}`)
    if (!iguais(esperada, assinatura)) return resposta('Assinatura inválida', 403, cors)

    // Pasta da versão nunca muda depois de publicada: cache imutável. "private"
    // porque o link é pessoal (assinado); o navegador guarda, CDN compartilhada não.
    const chave = `${jogo}/${variante}/${versao}/${arquivo.join('/')}`
    return servirObjeto(request, env, chave, 'private, max-age=31536000, immutable', cors)
  },
}
