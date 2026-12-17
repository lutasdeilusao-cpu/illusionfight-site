import { chromium } from 'playwright'

const BASE_URL = process.env.TAMA_QA_URL || 'https://illusionfight.com/games/tamagoshi'
const USER_DATA = '/home/ldi/webshard_refs/perfil_cdp'

async function runSuite(label, viewport, context) {
  const page = await context.newPage()
  await page.setViewportSize(viewport)

  const errors = []
  const brokenAssets = []

  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text()
      if (!txt.includes('404')) errors.push(`[console.error] ${txt}`)
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 400 && (res.url().includes('tama-') || res.url().includes('cenario-') || res.url().includes('titulo-tama'))) {
      brokenAssets.push(`${res.status()} ${res.url()}`)
    }
  })

  // Gamepad virtual para testar controle junto com Mouse/Touch/Teclado
  await page.addInitScript(() => {
    window.__MOCK_PAD__ = {
      id: 'Human Chaos Gamepad',
      index: 0,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
    }
    navigator.getGamepads = () => [window.__MOCK_PAD__]
  })

  const pressGamepad = async (btn) => {
    await page.evaluate((i) => { window.__MOCK_PAD__.buttons[i] = { pressed: true, value: 1 } }, btn)
    await page.waitForTimeout(70)
    await page.evaluate((i) => { window.__MOCK_PAD__.buttons[i] = { pressed: false, value: 0 } }, btn)
    await page.waitForTimeout(70)
  }

  console.log(`\n=== [${label}] ${viewport.width}x${viewport.height} ===`)
  await page.goto(BASE_URL, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.removeItem('ldi_tama_v2'))
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(600)

  if (!(await page.locator('.t2-root').count())) {
    errors.push(`[${label}] Não carregou .t2-root (possível redirecionamento SoAdmin)`)
    await page.close()
    return { label, errors, brokenAssets }
  }

  // 1. TELA INICIAL: caos de teclas + abrir/fechar opções + print
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('h')
  await page.waitForTimeout(150)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  if (await page.locator('.t2-qa-panel').isVisible()) {
    errors.push(`[${label}] Esc não fechou Opções na Tela Inicial`)
  }
  await page.locator('.t2-menu-btn.is-primary').click()
  await page.waitForSelector('.t2-selecao', { timeout: 5000 })

  // 2. SELEÇÃO: clicar em vários, desmarcar, tentar 4º, entrar com 3 pets (incluindo Yawaru e Alion)
  const cards = page.locator('.t2-pet-card')
  await cards.nth(6).click() // Yawaru
  await cards.nth(7).click() // Alion
  await cards.nth(9).click() // Popystar
  if (!(await cards.nth(0).isDisabled())) {
    errors.push(`[${label}] 4º pet não bloqueou quando 3 já estavam selecionados`)
  }
  await page.locator('.t2-sel-bottom-cta .t2-btn-primary').click()
  await page.waitForSelector('.t2-santuario', { timeout: 5000 })

  // 3. SANTUÁRIO — Comportamento caótico humano nas 3 ATIVIDADES INTERATIVAS
  // 3a) Alimentar: abrir, cancelar com Esc, abrir de novo e completar com 3 mordidas (Espaço/A)
  await page.locator('.t2-action-btn').nth(0).click()
  await page.waitForSelector('.t2-ativ-overlay', { timeout: 3000 })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  if (await page.locator('.t2-ativ-overlay').isVisible()) {
    errors.push(`[${label}] Esc não cancelou atividade Alimentar`)
  }
  await page.locator('.t2-action-btn').nth(0).click()
  await page.waitForSelector('.t2-ativ-overlay', { timeout: 3000 })
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Space')
    await page.waitForTimeout(180)
  }
  await page.waitForTimeout(700)
  if (await page.locator('.t2-ativ-overlay').isVisible()) {
    errors.push(`[${label}] Atividade Alimentar não concluiu após 4 mordidas`)
    await page.keyboard.press('Escape')
  }

  // 3b) Banho: abrir e esfregar/completar via Gamepad A (btn 0)
  await page.locator('.t2-action-btn').nth(2).click()
  await page.waitForSelector('.t2-ativ-overlay', { timeout: 3000 })
  for (let i = 0; i < 9; i++) {
    await pressGamepad(0)
  }
  await page.waitForTimeout(700)
  if (await page.locator('.t2-ativ-overlay').isVisible()) {
    errors.push(`[${label}] Atividade Banho não concluiu via Gamepad A`)
    await pressGamepad(1)
  }

  // 3c) Brincar: abrir e rebater bolinha 5x clicando no botão da bolinha
  await page.locator('.t2-action-btn').nth(1).click()
  await page.waitForSelector('.t2-ativ-overlay', { timeout: 3000 })
  for (let i = 0; i < 5; i++) {
    const ball = page.locator('.t2-bounce-ball')
    if (await ball.isVisible()) await ball.click().catch(() => page.keyboard.press('Space'))
    await page.waitForTimeout(150)
  }
  await page.waitForTimeout(700)
  if (await page.locator('.t2-ativ-overlay').isVisible()) {
    errors.push(`[${label}] Atividade Brincar não concluiu após 5 rebatidas`)
    await page.keyboard.press('Escape')
  }

  // 4. RAGE CLICKING & TROCA DE PETS & PERSISTÊNCIA
  const centerPet = page.locator('.t2-stage-slot.is-center .t2-sprite-wrap')
  for (let i = 0; i < 5; i++) await centerPet.click()
  await centerPet.dblclick()
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  await page.keyboard.press('3')
  await pressGamepad(4) // LB
  await pressGamepad(5) // RB

  // Abre Opções via Gamepad Start, testa 300x + Noite + Conversa + fecha com B
  await pressGamepad(9)
  await page.waitForTimeout(150)
  await page.locator('.t2-opt-tab').nth(1).click()
  await page.locator('.t2-qa-btn', { hasText: '300x' }).click()
  await page.locator('.t2-qa-btn', { hasText: 'Conversa' }).click()
  await pressGamepad(1)
  await page.waitForTimeout(200)

  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (overflowX > 4) errors.push(`[${label}] Overflow horizontal: ${overflowX}px`)

  await page.screenshot({ path: `/tmp/tama_qa431_${label.toLowerCase()}.png`, fullPage: false })

  // Testa persistência (F5 e voltar pro jogo)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  const persistedTabs = await page.locator('.t2-pet-tab:not(.is-add)').count()
  if (persistedTabs !== 3) {
    errors.push(`[${label}] Persistência falhou após reload (esperado 3 pets, veio ${persistedTabs})`)
  }

  await page.close()
  return { label, errors, brokenAssets, overflowX }
}

async function main() {
  const context = await chromium.launchPersistentContext(USER_DATA, {
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    viewport: { width: 1280, height: 800 },
  })
  try {
    const rDesk = await runSuite('DESKTOP', { width: 1280, height: 800 }, context)
    const rMob = await runSuite('MOBILE', { width: 390, height: 844 }, context)
    console.log('\n================ RELATÓRIO QA CAOS HUMANO (v4.3.1) ================')
    for (const r of [rDesk, rMob]) {
      console.log(`[${r.label}] overflowX=${r.overflowX ?? 'n/a'} | errors=${r.errors.length} | brokenAssets=${r.brokenAssets.length}`)
      for (const e of r.errors) console.log('  ❌', e)
      for (const b of r.brokenAssets) console.log('  🖼️', b)
    }
  } finally {
    await context.close()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
