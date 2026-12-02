// Gera src/data/painel-novidades.json com o que entrou no produto nos últimos 30 dias (git log da main),
// pra aba Projeto do /admin mostrar "o que foi adicionado". Roda antes do vite build.
// Sem git (ou fora do repositório) mantém o arquivo que já existe.
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const destino = path.join(__dirname, '..', 'src', 'data', 'painel-novidades.json')
try {
  const log = execSync('git log --since="30 days ago" --no-merges --pretty=format:%cs%x09%s', { cwd: path.join(__dirname, '..'), encoding: 'utf8' })
  const itens = log.split('\n').filter(Boolean).map(l => {
    const [data, ...resto] = l.split('\t')
    const assunto = resto.join('\t')
    const versao = (assunto.match(/\+?\s*v(\d+\.\d+\.\d+)\s*$/) || [])[1] || null
    const texto = assunto.replace(/\s*\+?\s*v\d+\.\d+\.\d+\s*$/, '').trim()
    const bruto = (texto.match(/^([^:—]{2,30}):/) || [])[1] || null
    // "feat(gangues)" vira "Gangues"; docs/chore/test não são produto e saem da lista
    const conv = bruto?.match(/^(feat|fix|chore|docs|refactor|style|perf|test|build|ci)(?:\((.+)\))?$/i)
    const interno = conv && /^(chore|docs|test|build|ci)$/i.test(conv[1])
    const area = conv ? (conv[2] ? conv[2][0].toUpperCase() + conv[2].slice(1) : null) : bruto?.trim() || null
    return { data, area, texto: bruto ? texto.slice(bruto.length + 1).trim() : texto, versao, interno }
  }).filter(x => x.texto && !x.interno && !/^deploy\b/i.test(x.texto)).map(({ interno, ...x }) => x)
  fs.writeFileSync(destino, `${JSON.stringify(itens.slice(0, 150), null, 1)}\n`)
  console.log(`novidades: ${itens.length} itens`)
} catch (e) {
  if (!fs.existsSync(destino)) fs.writeFileSync(destino, '[]\n')
  console.log('novidades: git indisponível, mantido o arquivo atual')
}
