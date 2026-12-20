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
for (const prefixo of ['', '/pt', '/es']) {
  const fonte = dist + prefixo + '/ldi-store'
  const destino = loja + prefixo
  cpSync(fonte, destino, { recursive: true })
  for (const rota of ['', '/machick-2']) {
    const arquivo = destino + rota + '/index.html'
    const html = readFileSync(arquivo, 'utf8')
      .replaceAll(/href="(\/(?:pt|es))?\/ldi-store\//g, 'href="$1/')
    writeFileSync(arquivo, html)
    const url = origem + prefixo + rota + '/'
    writeFileSync(fonte + rota + '/index.html', `<!doctype html><meta charset="utf-8"><link rel="canonical" href="${url}"><script>location.replace("${url}"+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url=${url}"></noscript><a href="${url}">LDI Store</a>`)
  }
}
