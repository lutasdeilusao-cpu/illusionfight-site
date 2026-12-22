// Restaura, dentro de dist/preview-privado/paginas/{novo,antigo}/NN.png, as
// páginas individuais da página privada de comparação
// (src/pages/preview/WebtoonCompare.jsx, rota
// /preview-privado/webtoon-00-comparar) depois do build.
//
// Por quê: essas imagens NUNCA ficaram em src/assets nem em public/ (o total
// passa de 80MB — grande demais pro histórico do git principal). Foram
// coladas manualmente dentro de dist/ e publicadas direto com
// `gh-pages -d dist`, sem passar pelo `npm run deploy` normal. Isso quebrou
// em set/2026: alguém (inclusive este agente) rodou `npm run deploy` de novo
// pra outra coisa qualquer do site; o hook `predeploy` roda `npm run build`,
// o Vite limpa `dist/` inteiro (emptyOutDir padrão), e como essas imagens
// não fazem parte do build normal, elas somem — a página privada quebra
// silenciosamente (ícone de imagem quebrada) sem nenhum erro de build. Foi
// exatamente o que aconteceu: Isaias reportou a página funcionando com o
// sócio e quebrada no dia seguinte, sem nenhuma mudança relacionada a ela.
//
// A cópia definitiva sobrevive no HISTÓRICO do branch gh-pages (nunca
// reescrito/squashado, cada deploy só soma um commit novo) — o commit fixo
// abaixo é onde as 69 páginas (32 do remake + 37 da versão antiga, já
// recortadas da imagem unificada original) foram publicadas uma vez. Este
// script busca esse branch e reextrai os arquivos de lá. Roda na preparação
// do deploy manual (AGENTS.md, passo 3), logo depois do `npm run build`.
//
// Quando a comparação acabar (Isaias: "depois vamos destruir ela"), apagar:
// este script, a menção a ele no passo 3 do AGENTS.md, e
// src/pages/preview/WebtoonCompare.jsx (+ .css).
const fs = require('fs')
const path = require('path')

const TOTAL_PAGINAS = { novo: 32, antigo: 37 }
const ROOT = path.join(__dirname, '..')
const DEST_BASE = path.join(ROOT, 'dist', 'preview-privado', 'paginas')


// Desde a limpeza do histórico (22/12/2026) o commit fixo do gh-pages não existe mais:
// as páginas ficam só na máquina, em .local/preview-privado/paginas (fora do git).
const ORIGEM = path.join(ROOT, '.local', 'preview-privado', 'paginas')
if (!fs.existsSync(ORIGEM)) {
  console.warn('[preview-privado] AVISO: ' + ORIGEM + ' não existe nesta máquina — pulando restauração das páginas da comparação privada.')
  process.exit(0)
}

let restauradas = 0
let falhas = 0
for (const [versao, total] of Object.entries(TOTAL_PAGINAS)) {
  const destDir = path.join(DEST_BASE, versao)
  fs.mkdirSync(destDir, { recursive: true })
  for (let n = 1; n <= total; n++) {
    const nome = `${String(n).padStart(2, '0')}.png`
    const destino = path.join(destDir, nome)
    try {
      const buf = fs.readFileSync(path.join(ORIGEM, versao, nome))
      fs.writeFileSync(destino, buf)
      restauradas++
    } catch (e) {
      falhas++
      console.warn(`[preview-privado] AVISO: não deu pra restaurar paginas/${versao}/${nome} — ${e.message}`)
    }
  }
}

console.log(`[preview-privado] ${restauradas} página(s) restaurada(s)${falhas ? `, ${falhas} falha(s)` : ''}.`)
if (falhas) {
  console.warn('[preview-privado] alguma página não foi restaurada — a comparação privada pode ficar incompleta, mas o deploy do site principal segue normalmente.')
}
