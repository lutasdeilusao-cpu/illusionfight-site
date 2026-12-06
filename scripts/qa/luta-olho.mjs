// Robô que joga SÓ PELO OLHO: não lê a hora das notas, olha a tela a cada quadro e
// aperta a tecla da pista quando o centro da bolinha está dentro da moldura (como
// gente). Confere se a bolinha apertada sumiu; se não sumiu, a tecla "falhou".
// QA_CPU=4: deixa o processador 4x mais lento (PC engasgando)
// Uso: node scripts/qa/luta-olho.mjs <nível> [larguraxaltura] ; QA_PONTO=0.5 (0 = topo da moldura, 1 = base)
import { chromium } from 'playwright'
const nivel = Number(process.argv[2] || 3)
const [W, H] = (process.argv[3] || '1366x768').split('x').map(Number)
const PONTO = Number(process.env.QA_PONTO ?? 0.5)
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: W, height: H } })
if (process.env.QA_CPU) { const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.QA_CPU) }) }
await p.goto(process.env.QA_URL || 'http://localhost:5180/games/ldi/luta/pistas?livre'); await p.waitForFunction(() => window.__lp)
const r = await p.evaluate(async ({ nivel, PONTO }) => {
  window.__lpLivre = true; window.__lp.iniciar(nivel); await new Promise(r => setTimeout(r, 300))
  const jogo = () => window.__lp.estado.current
  const teclas = jogo().ficha.teclas
  const aperta = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k.toLowerCase(), bubbles: true }))
  const apertadas = new WeakSet(), falhas = [], log = []
  let total = 0, ultimoQ = performance.now(), maiorBuraco = 0, quadros = 0, t0 = performance.now()
  await new Promise(fim => {
    function q() {
      const agoraQ = performance.now(); maiorBuraco = Math.max(maiorBuraco, agoraQ - ultimoQ); ultimoQ = agoraQ; quadros++
      const j = jogo()
      if (!j || j.resultado) return fim()
      if (j.anuncio || j.cenaPoder || j.escolhendo) return requestAnimationFrame(q)
      if (j.carga >= 100) aperta('U')
      document.querySelectorAll('.lp-pista').forEach((pista, i) => {
        const alvo = pista.querySelector('.lp-alvo')?.getBoundingClientRect(); if (!alvo) return
        const linha = alvo.top + alvo.height * PONTO
        for (const el of pista.querySelectorAll('.lp-nota')) {
          if (apertadas.has(el)) continue
          const r = el.getBoundingClientRect(), c = (r.top + r.bottom) / 2
          if (c >= linha && c <= alvo.bottom + 4) {
            apertadas.add(el); total++
            const t = window.__lp.tempoAtual(), raj = el.classList.contains('lp-nota--rajada')
            const perto = j.notas.filter(n => !n.resolvida && n.pista === i).map(n => ({ id: n.id, dt: +(t - n.hora).toFixed(3), raj: !!n.rajada }))
            const errosAntes = j.erros
            aperta(teclas[i])
            if (j.erros > errosAntes) falhas.push({ tipo: 'ERRO', round: j.round, pista: i, t: +t.toFixed(3), rajada: raj, centro: Math.round(c - alvo.top), moldura: Math.round(alvo.height), naPista: perto, aviso: j.aviso?.chave })
            requestAnimationFrame(() => requestAnimationFrame(() => {
              if (el.isConnected && !el.classList.contains('lp-nota--acertou')) {
                const ainda = document.contains(el)
                if (ainda) falhas.push({ round: j.round, pista: i, t: +t.toFixed(3), rajada: raj, naPista: perto, aviso: jogo().aviso?.chave })
              }
            }))
          }
        }
      })
      requestAnimationFrame(q)
    }
    requestAnimationFrame(q)
    setTimeout(fim, 200000)
  })
  return { fps: Math.round(quadros / ((performance.now() - t0) / 1000)), maiorBuraco: Math.round(maiorBuraco), resultado: jogo()?.resultado, total, falhas: falhas.slice(0, 12), nFalhas: falhas.length, acertos: jogo()?.acertos, erros: jogo()?.erros }
}, { nivel, PONTO })
console.log(`nível ${nivel} ${W}x${H} ponto ${PONTO} cpu ${process.env.QA_CPU || 1}x: ${r.fps} fps, maior travada ${r.maiorBuraco} ms | ${r.resultado} | apertou ${r.total} | acertos ${r.acertos} erros ${r.erros} | FALHAS ${r.nFalhas}`)
for (const f of r.falhas) console.log(' ', JSON.stringify(f))
await b.close()
