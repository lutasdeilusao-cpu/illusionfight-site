// Prints de TODOS os minijogos do LDI Lendas na versão WEB DESKTOP (a bíblia).
// Abre um Google Chrome DE VERDADE (com janela, não headless) em Full HD 1920x1080.
//
// Uso:  scripts/qa/lendas-minijogos-prints.sh [pasta-saida]
//   ou: node scripts/qa/lendas-minijogos-prints.mjs [pasta-saida] [url-base]
//
// Na rota real do jogo (/games/ldi/game) o desktop mostra os minijogos numa
// coluna de 760 px (regra `html:has(... .ld-page) { --app-w: 760px }`).
// O lab (/games/ldi/jogos) força 480 (modo celular), então aplicamos a mesma
// coluna de 760 que o jogo real usa no desktop.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ts = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
const OUT = resolve(process.argv[2] || `scripts/qa/saida/minijogos-web-${ts}`)
const BASE = (process.argv[3] || process.env.LDI_WEB_URL || 'http://localhost:5199').replace(/\/$/, '')
const LAB = `${BASE}/games/ldi/jogos`
const DESKTOP_CSS = 'html,html.ldi-jogo{--app-w:760px !important}'
mkdirSync(OUT, { recursive: true })

if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
  process.env.DISPLAY = ':1'
  process.env.XAUTHORITY ||= `/run/user/${process.getuid()}/gdm/Xauthority`
}

const browser = await chromium.launch({
  channel: 'chrome', headless: false,
  args: ['--window-size=1920,1080', '--window-position=0,0', '--force-device-scale-factor=1'],
})
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false })
const page = await ctx.newPage()

async function abrirLab () {
  await page.goto(LAB, { waitUntil: 'networkidle', timeout: 120000 })
  await page.addStyleTag({ content: DESKTOP_CSS })
  await page.waitForSelector('.ld-lab__lista .lk-botao', { timeout: 60000 })
  await page.waitForTimeout(800)
}

await abrirLab()
const n = await page.locator('.ld-lab__lista .lk-botao').count()
const vp = await page.evaluate(() => [innerWidth, innerHeight, getComputedStyle(document.documentElement).getPropertyValue('--app-w')])
console.log(`casos ${n} | janela ${vp[0]}x${vp[1]} | coluna ${vp[2].trim()} | saída ${OUT}`)
if (vp[0] < 1900) { console.error('ERRO: janela não está em desktop Full HD'); process.exit(2) }

const indice = []
for (let i = 0; i < n; i++) {
  if (i) await abrirLab()
  const bt = page.locator('.ld-lab__lista .lk-botao').nth(i)
  const nome = (await bt.innerText()).replace(/\s+/g, ' ').trim()
  const base = `${OUT}/${String(i).padStart(2, '0')}-${nome.replace(/[^\wÀ-ú]+/g, '_').slice(0, 50)}`
  try {
    await bt.click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${base}-1-entrada.png` })
    // tenta começar (COMEÇAR / JOGAR) pra ter o print jogando
    const comecar = page.locator('.ldj button, .ldj .lk-botao').filter({ hasText: /COME[CÇ]AR|JOGAR|INICIAR/i }).first()
    if (await comecar.count()) { await comecar.click().catch(() => {}); await page.waitForTimeout(1500) }
    await page.screenshot({ path: `${base}-2-jogando.png` })
    indice.push(`${i}\t${nome}\tok`); console.log(`[${i + 1}/${n}] ${nome}`)
  } catch (e) {
    indice.push(`${i}\t${nome}\tERRO ${e.message.split('\n')[0]}`); console.log(`[${i + 1}/${n}] ${nome} ERRO ${e.message.split('\n')[0]}`)
  }
}
writeFileSync(`${OUT}/indice.tsv`, indice.join('\n') + '\n')
await browser.close()
console.log(`FIM\nPASTA ${OUT}`)
