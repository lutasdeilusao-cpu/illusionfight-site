// Robô de precisão do Duelo de Ritmo (Lendas): joga cada nível apertando
// sempre num ponto fixo da faixa e confere se 100% dos toques viram acerto.
// Modos de tempo (fração da janela; + = adiantado, − = atrasado) e modos de
// tela (pela posição real da nota no DOM: entrando / saindo da faixa).
// Também confere: nota acertada some do DOM; nota visível na faixa = aceita.
// Uso: node scripts/qa/luta-precisao.mjs [niveis=1-8] [paralelo=4]
// Saída: scripts/qa/saida/luta-precisao.json + resumo no terminal.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'

const URL = process.env.QA_URL || 'http://localhost:5180/games/ldi/luta/pistas'
const [a, b] = (process.argv[2] || '1-8').split('-').map(Number)
const NIVEIS = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i)
const PARALELO = Number(process.argv[3] || 4)
const MODOS = process.env.QA_MODOS ? process.env.QA_MODOS.split(',') : ['t+0.85', 't+0.5', 't0', 't-0.5', 't-0.85', 'tela-entra', 'tela-sai']
const TELAS = Object.fromEntries(Object.entries({ cel: { width: 390, height: 844 }, pc: { width: 1100, height: 1000 } }).filter(([k]) => !process.env.QA_TELAS || process.env.QA_TELAS.split(',').includes(k)))

async function rodada(browser, tela, nivel, modo) {
  const ctx = await browser.newContext({ viewport: TELAS[tela] })
  const p = await ctx.newPage()
  const erros = []
  p.on('pageerror', e => erros.push(e.message))
  await p.goto(URL)
  await p.waitForFunction(() => window.__lp, null, { timeout: 20000 })
  const r = await p.evaluate(async ({ nivel, modo }) => {
    window.__lpLivre = true
    const m = await import('/src/pages/games/LDI/batalha/pistas.js')
    window.__lp.iniciar(nivel)
    await new Promise(r => setTimeout(r, 300))
    const jogo = window.__lp.estado.current
    jogo.inimigo = 1e9 // rival imortal: a luta vai até a última nota
    if (!window.__lpRounds) jogo.rounds = 1 // precisão: sem rounds, todas as notas da música
    jogo.vida = 1e9
    const amostra = []
    const teclas = jogo.ficha.teclas
    const toques = [], falhas = []
    const apertado = new Set()
    const caixa = el => el.getBoundingClientRect()
    function notaNoDom(n) {
      // a nota de menor distância do alvo na pista dela
      const pista = document.querySelectorAll('.lp-pista')[n.pista]
      const alvo = pista?.querySelector('.lp-alvo')
      const els = [...(pista?.querySelectorAll('.lp-nota') || [])]
      if (!alvo || !els.length) return null
      const ra = caixa(alvo)
      const esperado = m.posicaoDaNota(n.hora - window.__lp.tempoAtual(), n.voo)
      const curso = caixa(pista.querySelector('.lp-curso'))
      const yEsp = curso.top + curso.height * esperado / 100
      const el = els.sort((x, y) => Math.abs(caixa(x).top + caixa(x).height / 2 - yEsp) - Math.abs(caixa(y).top + caixa(y).height / 2 - yEsp))[0]
      const rn = caixa(el)
      return { el, topo: rn.top, base: rn.bottom, alvoTopo: ra.top, alvoBase: ra.bottom, dentro: rn.bottom > ra.top && rn.top < ra.bottom }
    }
    function apertar(n, motivo) {
      apertado.add(n.id)
      const intervalo = n.hora - window.__lp.tempoAtual()
      const dom = notaNoDom(n)
      const antes = jogo.acertos, errAntes = jogo.erros
      window.dispatchEvent(new KeyboardEvent('keydown', { key: teclas[n.pista].toLowerCase(), bubbles: true }))
      const acertou = jogo.acertos > antes && n.resolvida
      const t = { id: n.id, tipo: n.tipo, rajada: !!n.rajada, pista: n.pista, intervalo: +intervalo.toFixed(4), acertou, errou: jogo.erros > errAntes, dentroNaTela: dom?.dentro ?? null, motivo }
      toques.push(t)
      if (!acertou) falhas.push({ ...t, dom: dom && { topo: Math.round(dom.topo), base: Math.round(dom.base), alvoTopo: Math.round(dom.alvoTopo), alvoBase: Math.round(dom.alvoBase) } })
      // a nota acertada tem que sumir da tela no quadro seguinte
      if (acertou) requestAnimationFrame(() => requestAnimationFrame(() => {
        const ainda = [...document.querySelectorAll('.lp-pista')[n.pista].querySelectorAll('.lp-nota')].some(el => el === dom?.el && el.isConnected)
        if (ainda) falhas.push({ ...t, problema: 'nota acertada continuou na tela' })
      }))
    }
    const dim = () => window.__lp.dimensao.current
    await new Promise(fim => {
      function quadro() {
        if (!window.__lp.estado.current || jogo.resultado) return fim()
        if (jogo.cenaPoder || jogo.espera || jogo.escolhendo || jogo.anuncio) return requestAnimationFrame(quadro)
        const agora = window.__lp.tempoAtual()
        for (const n of jogo.notas) {
          if (n.resolvida || apertado.has(n.id)) continue
          const iv = n.hora - agora
          const adi = m.limiteAdiantado(n.voo, dim()), atr = m.limiteAtrasado(dim())
          if (!modo.startsWith('tela')) {
            const f = Number(modo.slice(1))
            const alvo = f >= 0 ? f * adi : f * atr
            if (iv <= alvo) apertar(n, `iv<=${alvo.toFixed(3)}`)
          } else if (iv < adi + 0.4 && !jogo.notas.some(o => o !== n && o.pista === n.pista && !o.resolvida && !apertado.has(o.id) && o.hora < n.hora)) {
            // na tela só vale a nota mais antiga da pista (a de baixo); as outras esperam a vez
            const dom = notaNoDom(n)
            if (amostra.length < 6 && n.id % 7 === 0) amostra.push({ id: n.id, iv: +iv.toFixed(3), dom: dom && { topo: Math.round(dom.topo), base: Math.round(dom.base), aT: Math.round(dom.alvoTopo), aB: Math.round(dom.alvoBase), dentro: dom.dentro } })
            if (!dom) continue
            if (modo === 'tela-entra' && dom.dentro) apertar(n, 'entrou na faixa')
            if (modo === 'tela-sai' && dom.dentro && dom.topo >= dom.alvoBase - 12) apertar(n, 'saindo da faixa')
          }
        }
        requestAnimationFrame(quadro)
      }
      requestAnimationFrame(quadro)
      setTimeout(fim, 120000)
    })
    const perdidas = jogo.notas.filter(n => !apertado.has(n.id)).length
    const acertadas = new Set(toques.filter(t => t.acertou).map(t => t.id))
    // erro que não veio de toque: nota que o jogo deu como perdida
    const errosSemToque = jogo.notas.filter(n => n.resolvida && !acertadas.has(n.id)).map(n => ({ id: n.id, tipo: n.tipo, rajada: !!n.rajada, pista: n.pista, hora: +n.hora.toFixed(3), apertada: apertado.has(n.id), toque: toques.find(t => t.id === n.id) }))
    return { resultado: jogo.resultado, acertos: jogo.acertos, erros: jogo.erros, notas: jogo.notas.length, toques: toques.length, perdidas, falhas, errosSemToque, amostra, fisico: { pista: Math.round(dim()?.width), curso: Math.round(dim()?.height) } }
  }, { nivel, modo })
  await ctx.close()
  return { tela, nivel, modo, ...r, errosJs: erros }
}

const abrir = () => chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
let browser = await abrir()
const fila = []
for (const tela of Object.keys(TELAS)) for (const nivel of NIVEIS) for (const modo of MODOS) fila.push({ tela, nivel, modo })
const saida = []
await Promise.all(Array.from({ length: PARALELO }, async () => {
  while (fila.length) {
    const j = fila.shift()
    let r = await rodada(browser, j.tela, j.nivel, j.modo).catch(e => ({ ...j, falhou: e.message }))
    // navegador caiu ou a página recarregou (servidor local): reabre e tenta a mesma rodada de novo
    if (r.falhou) {
      if (!browser.isConnected()) browser = await abrir()
      r = await rodada(browser, j.tela, j.nivel, j.modo).catch(e => ({ ...j, falhou: e.message }))
    }
    saida.push(r)
    const ok = !r.falhou && r.falhas?.length === 0 && r.erros === 0 && r.acertos === r.notas
    console.log(`${ok ? 'OK ' : 'XX '} ${j.tela} nível ${j.nivel} ${j.modo.padEnd(10)} acertos ${r.acertos}/${r.notas} erros ${r.erros} falhas ${r.falhas?.length ?? '-'} ${r.falhou || ''}`)
  }
}))
await browser.close()
mkdirSync('scripts/qa/saida', { recursive: true })
writeFileSync('scripts/qa/saida/luta-precisao.json', JSON.stringify(saida, null, 1))
const ruins = saida.filter(r => r.falhou || r.falhas?.length || r.erros || r.acertos !== r.notas)
console.log(`\n${saida.length - ruins.length}/${saida.length} rodadas 100%`)
