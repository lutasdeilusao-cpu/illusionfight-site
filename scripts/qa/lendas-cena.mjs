// Teste pontual do Lendas: abre o jogo direto numa cena (atalho só no dev) e tira print.
// Uso: node scripts/qa/lendas-cena.mjs --cena 1.faro.2 [--veia faro] [--tela celular|desktop] [--url http://localhost:5173] [--print saida.png]
// No navegador também dá pra usar à mão: /games/ldi/game?cena=<id>&veia=<veia>, e no console window.__ldIrPara('<id>').
import { chromium } from 'playwright'
const arg = (n, p) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : p }
const URL = arg('url', 'http://localhost:5173'), TELA = arg('tela', 'celular')
const b = await chromium.launch({ channel: 'chrome', headless: true })
const p = await b.newPage({ viewport: TELA === 'desktop' ? { width: 1366, height: 768 } : { width: 390, height: 844 }, hasTouch: TELA !== 'desktop' })
const erros = []; p.on('pageerror', e => erros.push(e.message))
await p.goto(`${URL}/games/ldi/game?cena=${arg('cena', '1.1')}&veia=${arg('veia', 'faro')}`, { waitUntil: 'networkidle' })
await p.waitForTimeout(3000)
console.log((await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200)); if (erros.length) console.log('ERROS:', erros)
await p.screenshot({ path: arg('print', 'cena.png') })
await b.close()
