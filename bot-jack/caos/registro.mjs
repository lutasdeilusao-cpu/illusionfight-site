import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function criarSorteio(semente) {
  let estado = createHash('sha256').update(String(semente)).digest().readUInt32LE(0)
  function numero() {
    estado = (estado + 0x6d2b79f5) >>> 0
    let mistura = Math.imul(estado ^ (estado >>> 15), estado | 1)
    mistura ^= mistura + Math.imul(mistura ^ (mistura >>> 7), mistura | 61)
    return ((mistura ^ (mistura >>> 14)) >>> 0) / 4294967296
  }
  const inteiro = (min, max) => min + Math.floor(numero() * (max - min + 1))
  function peso(pesos) {
    const opcoes = Object.entries(pesos).filter(([, valor]) => valor > 0)
    let ponto = numero() * opcoes.reduce((total, [, valor]) => total + valor, 0)
    for (const [opcao, valor] of opcoes) {
      ponto -= valor
      if (ponto < 0) return opcao
    }
    return opcoes.at(-1)?.[0]
  }
  return { numero, inteiro, peso, escolher: lista => lista[inteiro(0, lista.length - 1)] }
}

export function normalizar(mensagem) {
  return String(mensagem).normalize('NFKC').toLowerCase()
    .replace(/https?:\/\/[^\s"'<>]+/g, valor => {
      try { const url = new URL(valor); return url.origin + url.pathname } catch { return valor }
    })
    .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/g, '<id>')
    .replace(/\b\d{4}-\d\d-\d\dt[\d:.]+z\b/g, '<hora>')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:ms|segundos?)\b/g, '<tempo>')
    .replace(/:\d+:\d+(?=\W|$)/g, ':<posição>')
    .replace(/\s+/g, ' ').trim()
}

export function assinatura({ categoria, mensagem, tela, triagem }) {
  const dados = [categoria, normalizar(mensagem), tela]
  if (triagem) dados.push(triagem)
  return createHash('sha256').update(JSON.stringify(dados)).digest('hex').slice(0, 20)
}

export function criarRegistro(pasta, config, exibir = console.log) {
  mkdirSync(pasta, { recursive: true })
  const jsonl = join(pasta, 'bugs.jsonl')
  const resumo = join(pasta, 'resumo.md')
  if (!existsSync(jsonl)) writeFileSync(jsonl, '')
  const bugs = readFileSync(jsonl, 'utf8').split('\n').filter(Boolean).map(linha => JSON.parse(linha))
  const vistos = new Set(bugs.map(bug => bug.id))
  const passos = []
  let situacao = 'Em execução'
  let pendente = Promise.resolve()

  const log = (mensagem, acao = false) => {
    const linha = `[${new Date().toISOString()}] ${mensagem}`
    if (acao) {
      passos.push(linha)
      if (passos.length > 15) passos.shift()
    }
    appendFileSync(join(pasta, 'log.txt'), linha + '\n')
    exibir(linha)
  }

  function atualizar() {
    const ruido = bugs.filter(bug => bug.triagem === 'ruido-provavel')
    const jogo = bugs.filter(bug => bug.triagem !== 'ruido-provavel')
    const linhas = [
      '# Bot de Caos · Jack Dream Beer', '',
      `Sessão **${config.sessao}** · semente \`${config.semente}\` · modo **${config.modo}**`, '',
      `${situacao} · ${jogo.length} bug(s) único(s) · ${ruido.length} caso(s) de ruído provável`, '',
    ]
    for (const [titulo, entradas] of [['Bugs do jogo', jogo], ['Ruído provável', ruido]]) {
      linhas.push(`## ${titulo}`, '')
      if (!entradas.length) linhas.push('Nenhum registro.', '')
      for (const bug of entradas) {
        const print = bug.print ? ` · [Print](${bug.print})` : ' · Print indisponível'
        linhas.push(`### ${bug.categoria} · ${bug.gravidade}`, '', bug.mensagem, '',
          `Tela **${bug.tela}** · entrada **${bug.entrada}** · ID \`${bug.id}\`${print}`, '',
          '#### Passos recentes', '', ...bug.passos.map(passo => `- ${passo}`), '',
          '#### Estado', '', '~~~json', JSON.stringify(bug.estado, null, 2), '~~~', '')
      }
    }
    writeFileSync(resumo + '.tmp', linhas.join('\n'))
    renameSync(resumo + '.tmp', resumo)
  }

  function anotar(dados, tirarPrint) {
    const id = assinatura(dados)
    if (vistos.has(id)) return pendente
    vistos.add(id)
    const passosDoBug = [...passos]
    const trabalho = pendente.then(async () => {
      const nome = id + '.png'
      let print = null
      if (tirarPrint) {
        try { await tirarPrint(join(pasta, nome)); print = nome } catch { /* A aba pode ter caído. */ }
      }
      const bug = { id, ...dados, passos: passosDoBug, print }
      appendFileSync(jsonl, JSON.stringify(bug) + '\n')
      bugs.push(bug)
      atualizar()
      log(`${bug.triagem === 'ruido-provavel' ? 'RUÍDO' : 'BUG'} ${id} [${bug.categoria}] ${bug.mensagem}`)
    })
    pendente = trabalho.catch(erro => {
      vistos.delete(id)
      log(`Falha ao escrever bug ${id} · ${erro.message}`)
    })
    return trabalho
  }

  atualizar()
  return {
    log, anotar, descarregar: () => pendente,
    async terminar(mensagem) {
      await pendente
      situacao = mensagem
      atualizar()
      log(mensagem)
    },
  }
}
