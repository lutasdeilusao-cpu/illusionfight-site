import { IDIOMAS_LOJA, prefixo as prefixoLoja } from '../src/i18n/idiomasLoja.js'
// Rodar depois do prerender. Cloudflare Pages usa index.html como fallback da SPA.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const loja = resolve('dist-store')
const origem = 'https://store.illusionfight.com'
if (!existsSync(dist + '/ldi-store/sitemap.xml')) throw Error('Execute o prerender antes da loja')
rmSync(loja, { recursive: true, force: true })
mkdirSync(loja)
for (const nome of ['assets', 'fonts', 'favicon-ldi.png', 'icon-if-192.png', 'icon-if-512.png', 'icon-if-maskable-192.png', 'icon-if-maskable-512.png']) {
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
writeFileSync(loja + '/_headers', '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n')
writeFileSync(loja + '/_redirects', 'https://ldi-store.pages.dev/* ' + origem + '/:splat 301\n')
for (const prefixo of IDIOMAS_LOJA.map(prefixoLoja)) {
  const fonte = dist + prefixo + '/ldi-store'
  const destino = loja + prefixo
  cpSync(fonte, destino, { recursive: true })
  for (const rota of ['', '/machick-2']) {
    const arquivo = destino + rota + '/index.html'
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
  'envie-seu-jogo', 'como-voce-recebe', 'launcher', 'painel-demo', 'creators', 'creators/destaques',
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
