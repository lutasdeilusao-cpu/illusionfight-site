// Robô que joga como gente no Duelo de Ritmo: 3 rounds com vida normal, solta o
// poder (U = Impulso, I = Barreira, alternando) quando a barra enche, aperta
// acorde junto e erra de propósito 1 nota em cada N. Confere que nenhuma tecla
// apertada na hora certa é ignorada, em qualquer round, depois de qualquer poder.
// Uso: node scripts/qa/luta-jogador.mjs [niveis=0-8] ; env QA_ERRA=7 (1 erro a cada 7 notas)
import { chromium } from 'playwright'
const URL = process.env.QA_URL || 'http://localhost:5180/games/ldi/luta/pistas?livre'
const [a, b] = (process.argv[2] || '0-8').split('-').map(Number)
const ERRA = Number(process.env.QA_ERRA || 7)
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
let ruins = 0
for (let nivel = a; nivel <= (b ?? a); nivel++) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errosJs = []
  p.on('pageerror', e => errosJs.push(e.message))
  await p.goto(URL)
  await p.waitForFunction(() => window.__lp)
  const r = await p.evaluate(async ({ nivel, ERRA }) => {
    window.__lpLivre = true
    window.__lp.iniciar(nivel)
    await new Promise(r => setTimeout(r, 300))
    const jogo = window.__lp.estado.current
    const teclas = jogo.ficha.teclas
    const aperta = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k.toLowerCase(), bubbles: true }))
    const feitas = new Set(), ignoradas = [], poderes = [], porRound = {}
    let conta = 0, poder = 0
    await new Promise(fim => {
      function q() {
        if (jogo.resultado) return fim()
        if (jogo.anuncio || jogo.cenaPoder || jogo.escolhendo) return requestAnimationFrame(q)
        const ag = window.__lp.tempoAtual()
        if (jogo.carga >= 100 && ag >= jogo.reentradaAte) {
          const tipo = poder++ % 2 ? 'I' : 'U'
          poderes.push({ round: jogo.round, t: +ag.toFixed(2), tipo })
          aperta(tipo)
          return requestAnimationFrame(q)
        }
        // notas que chegam agora (acorde = todas juntas no mesmo quadro)
        const agora = jogo.notas.filter(n => !n.resolvida && !feitas.has(jogo.round + ":" + n.id) && n.hora - ag <= 0)
        for (const n of agora) {
          feitas.add(jogo.round + ":" + n.id)
          const pr = porRound[jogo.round] ||= { notas: 0, acertos: 0, erradasDePropósito: 0 }
          pr.notas++
          if (++conta % ERRA === 0 && !n.acorde) { pr.erradasDePropósito++; continue }
          const antes = jogo.acertos
          aperta(teclas[n.pista])
          if (jogo.acertos > antes) pr.acertos++
          else if (!jogo.resultado && window.__lp.tempoAtual() >= ag) ignoradas.push({ round: jogo.round, id: n.id, pista: n.pista, t: +ag.toFixed(3), rajada: !!n.rajada, acorde: n.acorde, reentradaAte: jogo.reentradaAte, aviso: jogo.aviso?.chave })
        }
        requestAnimationFrame(q)
      }
      requestAnimationFrame(q)
      setTimeout(fim, 240000)
    })
    return { resultado: jogo.resultado, rounds: jogo.relatorio, placar: jogo.placar, nRounds: jogo.rounds, porRound, poderes, ignoradas: ignoradas.slice(0, 10), nIgnoradas: ignoradas.length, vida: jogo.vida }
  }, { nivel, ERRA })
  await p.close()
  const ok = !r.nIgnoradas && !errosJs.length && Object.keys(r.porRound).length >= 2
  if (!ok) ruins++
  console.log(`${ok ? 'OK ' : 'XX '} nível ${nivel} ${r.resultado} rounds ${Object.keys(r.porRound).length} poderes ${r.poderes.length} ignoradas ${r.nIgnoradas} ${errosJs.join(' | ')}`)
  if (!ok) console.log(JSON.stringify({ relatorio: r.rounds, placar: r.placar, nRounds: r.nRounds, vida: r.vida, porRound: r.porRound, poderes: r.poderes, ignoradas: r.ignoradas }))
}
await browser.close()
console.log(ruins ? `\n${ruins} nível(is) com problema` : '\ntodos os níveis OK')
