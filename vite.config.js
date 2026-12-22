import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, normalize } from 'node:path'
import { SITE_CDN } from './src/lib/siteCdn.js'

// Mídia dos jogos e do site (imagem e áudio com hash) é servida pelo R2, fora do pacote do
// GitHub Pages: o build aponta essas URLs pro SITE_CDN e o scripts/site-r2.py sobe os arquivos
// de dist/assets pro R2 (site/assets/) e os apaga do dist. Só vale no build; o dev serve local.
const MIDIA_R2 = /\.(webp|png|jpe?g|gif|avif|mp3|ogg|wav|m4a)$/i

export default defineConfig({
  base: '/',
  plugins: [react(), {
    // DEV: serve a arte do Tama já convertida pelo tama-sync (~/.cache/tama-sync/art); produção usa o R2.
    name: 'tama-art-dev',
    apply: 'serve',
    configureServer(server) {
      const raiz = join(homedir(), '.cache', 'tama-sync', 'art')
      server.middlewares.use('/__tama-art/', (req, res, next) => {
        const arq = normalize(join(raiz, decodeURIComponent((req.url || '').split('?')[0])))
        if (!arq.startsWith(raiz) || !existsSync(arq)) return next()
        res.setHeader('Content-Type', 'image/webp')
        res.end(readFileSync(arq))
      })
    },
  }],
  build: {
    sourcemap: true,
  },
  experimental: {
    renderBuiltUrl(arquivo) {
      if (MIDIA_R2.test(arquivo)) return `${SITE_CDN}/${arquivo}`
    },
  },
  // O servidor de desenvolvimento não vigia o que não é código-fonte: a pasta do
  // deploy (milhares de arquivos do site compilado), o build e o grafo do graphify.
  // Vigiar a pasta do deploy segurava arquivos que o git do deploy precisa apagar.
  server: {
    watch: { ignored: ['**/.gh-pages-worktree/**', '**/dist/**', '**/graphify-out/**'] },
  },
})
