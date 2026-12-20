import { IDIOMAS_LOJA, prefixo as prefixoLoja } from '../src/i18n/idiomasLoja.js'
import { LOJA_FECHADA } from '../src/lib/storeHost.js'
// Rodar depois do prerender. Cloudflare Pages usa index.html como fallback da SPA.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const loja = resolve('dist-store')
const origem = 'https://store.illusionfight.com'
if (!existsSync(dist + '/ldi-store/sitemap.xml')) throw Error('Execute o prerender antes da loja')
rmSync(loja, { recursive: true, force: true })
mkdirSync(loja)
// og/loja: imagens de compartilhamento da loja (scripts/gerar-og-loja.py).
// O .txt é a chave do IndexNow, que precisa morar na raiz de cada host.
for (const nome of ['assets', 'fonts', 'og/loja', 'favicon-ldi.png', 'icon-if-192.png', 'icon-if-512.png', 'icon-if-maskable-192.png', 'icon-if-maskable-512.png', 'ldi9f4e2a7c8b1d6053e8a4f2c9d7b1e604.txt']) {
  if (existsSync(dist + '/' + nome)) cpSync(dist + '/' + nome, loja + '/' + nome, {
    recursive: true, filter: caminho => !caminho.endsWith('.map')
  })
}
const manifest = JSON.parse(readFileSync(dist + '/manifest.webmanifest','utf8'))
writeFileSync(loja + '/manifest.webmanifest', JSON.stringify({
  name:'LDI Store', short_name:'LDI Store', start_url:'/', scope:'/', display:'standalone',
  theme_color:manifest.theme_color, background_color:manifest.background_color, icons:manifest.icons
}))
writeFileSync(loja + '/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origem + '/sitemap.xml\n')
// Cabeçalhos de segurança da loja (docs/ldi-store/SEGURANCA.md): ninguém de fora
// pode pôr a loja num iframe (clickjacking no carrinho e no login), sem <base> ou
// plugins injetados, HTTPS obrigatório e sem acesso a câmera, microfone e local.
// A CSP completa (script-src etc.) fica para quando o back dedicado estiver no ar.
const SEGURANCA = [
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'X-Frame-Options: SAMEORIGIN',
  "Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  'Strict-Transport-Security: max-age=31536000',
  'Permissions-Policy: camera=(), microphone=(), geolocation=()',
]
writeFileSync(loja + '/_headers', '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n' + SEGURANCA.map(h => '  ' + h + '\n').join(''))
writeFileSync(loja + '/_redirects', 'https://ldi-store.pages.dev/* ' + origem + '/:splat 301\n')
// Loja fechada (LOJA_FECHADA, pedido do Isaias em 20/12/2026): o público vê a página
// "em breve" (StoreEmBreve). A inicial de cada idioma fica indexada, com o texto do
// em breve no HTML, dados estruturados e prévia caprichada (WhatsApp, redes). As
// outras páginas perdem o texto dos jogos, saem do índice (noindex, follow) e apontam
// o canonical para a inicial. O sitemap só lista as iniciais. Para reabrir: flag false.
const att = v => String(v).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
const txt = v => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const textosLoja = id => JSON.parse(readFileSync(resolve('src/i18n/store/' + id + '.json'), 'utf8')).store.fechada
const arteDe = id => ['en', 'pt', 'es', 'fr'].includes(id) ? id : 'en'
function paginaFechada(html, id, inicial) {
  const f = textosLoja(id)
  const casa = origem + prefixoLoja(id) + '/'
  const imagem = origem + '/og/loja/breve-' + arteDe(id) + '.jpg'
  const corpo = '<main data-seo-static><h1>' + txt(f.titulo) + '</h1><p>' + txt(f.texto) + '</p><ul>' +
    Object.values(f.pilares).map(p => '<li><b>' + txt(p.titulo) + '</b> ' + txt(p.texto) + '</li>').join('') + '</ul></main>'
  const dados = '<script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: 'LDI Store', url: casa, inLanguage: id, description: f.seo_resumo },
      { '@type': 'Organization', name: 'LDI', url: 'https://illusionfight.com', brand: { '@type': 'Brand', name: 'LDI Store' } },
    ],
  }).replaceAll('<', '\\u003c') + '</script>'
  let saida = html
    .replace(/<div id="ldi-rotate-lock"[\s\S]*?<\/script>/, '')
    .replaceAll(/<main data-seo-static[^>]*>[\s\S]*?<\/main>/g, '')
    .replaceAll(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, '<title>' + txt(f.seo_titulo) + '</title>')
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="' + (inicial ? 'index, follow' : 'noindex, follow') + '">')
    .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="' + att(f.seo_resumo) + '">')
    .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="' + att(f.seo_titulo) + '">')
    .replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="' + att(f.seo_resumo) + '">')
    .replace(/<meta property="og:image" [^>]*>/, '<meta property="og:image" content="' + imagem + '">')
    .replace(/<meta property="og:image:alt"[^>]*>/, '<meta property="og:image:alt" content="' + att(f.seo_titulo) + '">')
    .replace(/<meta name="twitter:title"[^>]*>/, '<meta name="twitter:title" content="' + att(f.seo_titulo) + '">')
    .replace(/<meta name="twitter:description"[^>]*>/, '<meta name="twitter:description" content="' + att(f.seo_resumo) + '">')
    .replace(/<meta name="twitter:image"[^>]*>/, '<meta name="twitter:image" content="' + imagem + '">')
    .replace(/<meta property="og:site_name"[^>]*>/, '<meta property="og:site_name" content="LDI Store">')
    .replaceAll(/href="(\/(?:pt|es))?\/ldi-store\//g, 'href="$1/')
  if (!inicial) saida = saida.replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="' + casa + '">')
  else saida = saida.replace('<div id="root"></div>', '<div id="root">' + corpo + '</div>').replace('</head>', dados + '</head>')
  return saida
}
for (const id of IDIOMAS_LOJA) {
  const prefixo = prefixoLoja(id)
  const fonte = dist + prefixo + '/ldi-store'
  const destino = loja + prefixo
  cpSync(fonte, destino, { recursive: true })
  // Toda página pré-renderizada da loja (home, jogos, busca, envie, creator…).
  const paginas = []
  const andar = pasta => {
    for (const nome of readdirSync(pasta)) {
      const caminho = pasta + '/' + nome
      if (statSync(caminho).isDirectory()) andar(caminho)
      else if (nome === 'index.html') paginas.push(caminho)
    }
  }
  andar(destino)
  for (const arquivo of paginas) {
    if (LOJA_FECHADA) { writeFileSync(arquivo, paginaFechada(readFileSync(arquivo, 'utf8'), id, arquivo === destino + '/index.html')); continue }
    if (!readFileSync(arquivo, 'utf8').includes('data-seo-static')) continue
    const html = readFileSync(arquivo, 'utf8')
      .replace(/<div id="ldi-rotate-lock"[\s\S]*?<\/script>/, '')
      .replace(/<meta property="og:site_name"[^>]*>/, '<meta property="og:site_name" content="LDI Store">')
      .replaceAll(/href="(\/(?:pt|es))?\/ldi-store\//g, 'href="$1/')
    writeFileSync(arquivo, html)
  }
  if (prefixo && !['/pt', '/es'].includes(prefixo)) rmSync(fonte, { recursive: true })
}

// Só no portal, após copiar a SPA. Evita passar pelo 404 do GitHub Pages
// nos links antigos e preserva os parâmetros e o fragmento de retorno.
const rotasAntigas = [
  '', 'buscar', 'desejos', 'carrinho', 'conta', 'login', 'cadastro', 'criador', 'central',
  'envie-seu-jogo', 'como-voce-recebe', 'launcher', 'painel-demo', 'creator', 'creators', 'creators/destaques',
  'termos', 'privacidade', 'contato',
]
const catalogo = readFileSync(resolve('src/pages/store/catalogo.js'), 'utf8')
for (const [, slug] of catalogo.matchAll(/\bslug:\s*['"]([a-z0-9-]+)['"]/g)) {
  rotasAntigas.push(slug, slug + '/demo')
}
for (const prefixo of ['', '/pt', '/es']) {
  for (const base of ['ldi-store', 'store']) {
    for (const rota of rotasAntigas) {
      const pasta = resolve(dist + prefixo, base, rota)
      const url = origem + prefixo + '/' + rota
      mkdirSync(pasta, { recursive: true })
      writeFileSync(pasta + '/index.html', `<!doctype html><meta charset="utf-8">
<link rel="canonical" href="${url}">
<script>location.replace("${url}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${url}"></noscript>`)
    }
  }
}
// Fechada: o sitemap só lista as iniciais (o em breve), com os idiomas alternativos.
if (LOJA_FECHADA) {
  const alternativos = IDIOMAS_LOJA.map(id => `<xhtml:link rel="alternate" hreflang="${id}" href="${origem}${prefixoLoja(id)}/"/>`).join('')
  const hoje = new Date().toISOString().slice(0, 10)
  writeFileSync(loja + '/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    IDIOMAS_LOJA.map(id => `<url><loc>${origem}${prefixoLoja(id)}/</loc><lastmod>${hoje}</lastmod>${alternativos}</url>`).join('\n') + '\n</urlset>\n')
}
