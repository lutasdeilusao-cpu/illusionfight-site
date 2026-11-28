// Sonda 1 do bot do Gangues: login -> fundar -> recrutar -> modes -> Pista.
// Uso: node bot-gangues/sonda.mjs   (dev server em :5173)
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const env = Object.fromEntries(fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split('\n').filter(l => l.includes('=') && !l.startsWith('#')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const BASE = 'http://localhost:5173'
const OUT = path.resolve('bot-gangues/out/' + new Date().toISOString().replace(/[:.]/g, '-'))
fs.mkdirSync(OUT, { recursive: true })

const log = []
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); log.push(l) }
let n = 0
const shot = async (page, nome) => { await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}_${nome}.png` }); note('print ' + nome) }

const browser = await chromium.launch({ channel: 'chrome', headless: !process.env.VER, slowMo: process.env.VER ? 120 : 0, args: ['--window-size=460,900'] })
const ctx = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 1, hasTouch: false })
const page = await ctx.newPage()
page.on('console', m => { if (m.type() === 'error') note('CONSOLE ERROR: ' + m.text().slice(0, 300)) })
page.on('pageerror', e => note('PAGE ERROR: ' + e.message.slice(0, 300)))

const fase = () => page.evaluate(() => {
  const s = window.__ganguesStore?.getState?.()
  return s ? { gang: s.gangName, roster: s.roster?.length, keys: Object.keys(s).length } : null
})
const clicarSe = async (sel, t = 1500) => { const el = page.locator(sel).first(); try { await el.waitFor({ state: 'visible', timeout: t }); await el.click(); return true } catch { return false } }
const pularDialogos = async () => { for (let i = 0; i < 10; i++) { const b = page.locator('.gang-dlg-skip:visible').first(); if (!(await b.count())) break; await b.click().catch(() => {}); await page.waitForTimeout(400) } }

try {
  await page.goto(BASE + '/login')
  await page.evaluate(() => localStorage.setItem('ldi-gangues-controle', 'teclado'))
  await page.fill('input[type="email"]', env.BOT_QA_EMAIL)
  await page.fill('input[type="password"]', env.BOT_QA_PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForTimeout(3000)
  note('pós-login url ' + page.url())

  await page.goto(BASE + '/games/ldi-gangues')
  await page.waitForTimeout(5000)
  await shot(page, 'entrada')
  note('store ' + JSON.stringify(await fase()))

  if (await clicarSe('.gang-saves__spray--primary', 4000)) { note('fundar nova gangue'); await page.waitForTimeout(1500) }
  await shot(page, 'pos_saves')
  await pularDialogos()
  if (await page.locator('#gang-nome-input').count()) {
    await page.fill('#gang-nome-input', 'Bonde do Bot')
    await page.click('.gang-naming-spray')
    note('gangue nomeada'); await page.waitForTimeout(1500)
  }
  await shot(page, 'pos_naming')
  if (await clicarSe('.gang-onboarding-spray', 4000)) note('foi pro recrutamento')
  await page.waitForTimeout(1500); await pularDialogos(); await shot(page, 'create')

  for (let k = 0; k < 2; k++) {
    // card central do carrossel
    const central = page.locator('.gang-recruit [class*="card"]').filter({ hasNot: page.locator('[disabled]') })
    note('cards visiveis: ' + await central.count())
    await page.locator('.gang-fighter-card--current').first().click({ timeout: 3000 }).catch(e => note('sem card central: ' + e.message.split('\n')[0]))
    await page.waitForTimeout(800); await shot(page, 'ficha_' + k)
    await clicarSe('.gang-sheet-modal__select', 2000) ? note('marcado ' + k) : note('FALHA marcar ' + k)
    await clicarSe('.gang-sheet-modal__close', 1500)
    await clicarSe('.gang-recruit__arrow--right', 1500)
    await page.waitForTimeout(600)
  }
  await shot(page, 'recrutados')
  if (await clicarSe('.gang-recruit__confirm', 2000)) note('recrutamento confirmado')
  await page.waitForTimeout(2000); await pularDialogos(); await shot(page, 'modes')
  await clicarSe('.gang-modes-dif-btn--facil', 2000)
  if (await clicarSe('.gang-modes-card--historia', 3000)) note('história')
  await page.waitForTimeout(2000); await pularDialogos(); await shot(page, 'mapa')
  await page.locator('button.gang-world__region-label', { hasText: /Pista/i }).first().click({ timeout: 4000 }).catch(e => note('sem região Pista: ' + e.message.split('\n')[0]))
  await page.waitForTimeout(800)
  await clicarSe('.gang-world__pergunta-acoes button:not(.is-nao)', 2000)
  await page.waitForTimeout(3000); await shot(page, 'pista_chegada')
  await pularDialogos(); await page.waitForTimeout(800)
  for (let i = 0; i < 6; i++) { if (!(await clicarSe('.gang-tip-next', 800))) break }
  await shot(page, 'pista_livre')
  note('estado ' + JSON.stringify(await page.evaluate(() => { const s = window.__ganguesStore?.getState?.(); return s && { gang: s.gangName, roster: s.roster?.map(r => r.nome || r.templateId), pos: s.cenaProgresso?.pista?.posicao } })))
} catch (e) {
  note('EXCEÇÃO: ' + e.message.split('\n')[0]); await shot(page, 'excecao')
} finally {
  fs.writeFileSync(OUT + '/log.txt', log.join('\n'))
  console.log('saída em ' + OUT)
  await browser.close()
}
