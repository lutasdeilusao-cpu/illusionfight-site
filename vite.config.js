import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, normalize } from 'node:path'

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
  }, {
    name: 'webshard-docs',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'docs/webshard/especiais/HALLOWEEN_ROTEIRO_OFICIAL.md',
        source: readFileSync(new URL('./docs/WEBSHARD/Especiais/HALLOWEEN_ROTEIRO_OFICIAL.md', import.meta.url), 'utf8'),
      })
      this.emitFile({
        type: 'asset',
        fileName: 'docs/webshard/LDI_GUIA_DE_PRODUCAO.md',
        source: readFileSync(new URL('./docs/WEBSHARD/LDI_GUIA_DE_PRODUCAO.md', import.meta.url), 'utf8'),
      })
    },
  }],
  build: {
    sourcemap: true,
  },
  // O servidor de desenvolvimento não vigia o que não é código-fonte: a pasta do
  // deploy (milhares de arquivos do site compilado), o build e o grafo do graphify.
  // Vigiar a pasta do deploy segurava arquivos que o git do deploy precisa apagar.
  server: {
    watch: { ignored: ['**/.gh-pages-worktree/**', '**/dist/**', '**/graphify-out/**'] },
  },
})
