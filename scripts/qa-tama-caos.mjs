import { chromium } from 'playwright'

const BASE_URL = process.env.TAMA_QA_URL || 'https://illusionfight.com/games/tamagoshi'

async function runSuite(label, viewport, hasTouch, browser) {
  const context = browser.contexts()[0] || (await browser.newContext({ viewport, hasTouch }))
  const page = await context.newPage()
  await page.setViewportSize(viewport)

  const errors = []
  const brokenImages = []

  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console.error] ${msg.text()}`)
  })
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().includes('/assets/')) {
      brokenImages.push(`${res.status()} ${res.url()}`)
    }
  })

  // Mock de Gamepad virtual para testar HTML5 Gamepad API
  await page.addInitScript(() => {
    window.__MOCK_PAD__ = {
      id: 'Xbox Chaos QA Controller',
      index: 0,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
    }
    navigator.getGamepads = () => [window.__MOCK_PAD__]
  })

  const pressGamepad = async (btnIndex) => {
    await page.evaluate((idx) => {
      window.__MOCK_PAD__.buttons[idx] = { pressed: true, value: 1 }
    }, btnIndex)
    await page.waitForTimeout(80)
    await page.evaluate((idx) => {
      window.__MOCK_PAD__.buttons[idx] = { pressed: false, value: 0 }
    }, btnIndex)
    await page.waitForTimeout(80)
  }

  console.log(`\n=== [${label}] Abrindo ${BASE_URL} (${viewport.width}x${viewport.height}, touch=${hasTouch}) ===`)
  // Limpa storage para testar fluxo completo desde a Tela Inicial
  await page.goto(BASE_URL, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.removeItem('ldi_tama_v2'))
  await page.reload({ waitUntil: 'networkidle' })

  // Verifica se caiu em login/SoAdmin ou carregou o jogo
  const hasT2 = await page.locator('.t2-root').count()
  if (!hasT2) {
    console.log(`[${label}] Rota protegida por SoAdmin sem sessão — injetando bypass apenas se necessário ou checando texto:`, await page.title())
    await browser.close()
    return { label, skipped: true, errors, brokenImages }
  }

  // 1. TELA INICIAL — Teste de Teclado + Gamepad + Mouse/Touch
  const titleVisible = await page.locator('.t2-titulo').isVisible()
  if (!titleVisible) errors.push(`[${label}] Tela inicial (.t2-titulo) não apareceu`)

  // Teclado: navegar e abrir Opções -> fechar com Esc
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('h')
  await page.waitForTimeout(150)
  if (!(await page.locator('.t2-qa-panel').isVisible())) {
    errors.push(`[${label}] Tecla H não abriu Opções na Tela Inicial`)
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  // Verifica se Esc fechou o modal!
  if (await page.locator('.t2-qa-panel').isVisible()) {
    errors.push(`[${label}] BUG: Tecla Escape não fechou o modal de Opções na Tela Inicial!`)
    await page.locator('.t2-qa-close').click()
  }

  // Entrar em Novo Jogo via Mouse/Touch
  const btnNovo = page.locator('.t2-menu-btn.is-primary')
  await btnNovo.click()
  await page.waitForSelector('.t2-selecao', { timeout: 5000 })

  // 2. SELEÇÃO — Caos: adotar 3 pets, tentar 4º (bloqueado), desmarcar 1, adotar outro
  const cards = page.locator('.t2-pet-card')
  const cardCount = await cards.count()
  if (cardCount !== 10) errors.push(`[${label}] Esperado 10 bichinhos na seleção, veio ${cardCount}`)

  // Adota 3 pets rapidamente na mesma tela (multi-seleção)
  await cards.nth(0).click()
  await cards.nth(3).click()
  await cards.nth(7).click()
  // Tenta clicar no 4º (deve estar desabilitado)
  const quartoDisabled = await cards.nth(5).isDisabled()
  if (!quartoDisabled) errors.push(`[${label}] BUG: 4º pet não foi bloqueado quando 3 já estão selecionados!`)
  // Desmarca 1 e seleciona outro (caos de troca)
  await cards.nth(3).click()
  await cards.nth(9).click()
  // Entra no santuário
  await page.locator('.t2-sel-bottom-cta .t2-btn-primary').click()
  await page.waitForSelector('.t2-santuario', { timeout: 5000 })

  // 3. SANTUÁRIO — Caos com 3 pets + Mouse + Touch + Teclado + Gamepad
  const tabsCount = await page.locator('.t2-pet-tab:not(.is-add)').count()
  if (tabsCount !== 3) errors.push(`[${label}] Esperado 3 abas de pets, veio ${tabsCount}`)

  // Spam de ações no dock (Mouse/Touch)
  const dockBtns = page.locator('.t2-action-btn')
  for (let i = 0; i < 6; i++) {
    await dockBtns.nth(i).click()
    await page.waitForTimeout(80)
  }

  // Carinho + Duplo clique (cócegas) no pet central
  const centerPet = page.locator('.t2-stage-slot.is-center .t2-sprite-wrap')
  await centerPet.click()
  await centerPet.dblclick()

  // Teclado: trocar pets (1, 2, 3), carinho (C), falar (T), navegar setas + Enter
  await page.keyboard.press('1')
  await page.keyboard.press('2')
  await page.keyboard.press('3')
  await page.keyboard.press('c')
  await page.keyboard.press('t')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')

  // Gamepad: D-Pad direita (15), A (0), X carinho (2), Y falar (3), LB (4), RB (5), Start (9)
  await pressGamepad(15)
  await pressGamepad(0)
  await pressGamepad(2)
  await pressGamepad(3)
  await pressGamepad(4)
  await pressGamepad(5)
  await pressGamepad(9) // abre Opções
  await page.waitForTimeout(150)

  if (!(await page.locator('.t2-qa-panel').isVisible())) {
    errors.push(`[${label}] Gamepad Start (btn 9) não abriu Opções`)
  } else {
    // Testa aba Modo Acelerado: 300x + Drenar + Conversa + Encher Tudo
    await page.locator('.t2-opt-tab').nth(1).click()
    await page.locator('.t2-qa-btn', { hasText: '300x' }).click()
    await page.locator('.t2-qa-btn', { hasText: 'Drenar' }).click()
    await page.locator('.t2-qa-btn', { hasText: 'Conversa' }).click()
    await page.locator('.t2-qa-btn', { hasText: 'Encher' }).click()
    // Testa fechar com B (btn 1) no Gamepad
    await pressGamepad(1)
    await page.waitForTimeout(150)
    if (await page.locator('.t2-qa-panel').isVisible()) {
      errors.push(`[${label}] BUG: Gamepad B (btn 1) não fechou o modal de Opções!`)
      await page.locator('.t2-qa-close').click()
    }
  }

  // Checa overflow horizontal (layout quebrado no mobile/desktop)
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (overflowX > 4) {
    errors.push(`[${label}] BUG DE LAYOUT: Overflow horizontal de ${overflowX}px`)
  }

  // Checa se todas as imagens carregaram
  const badImgs = await page.evaluate(() =>
    Array.from(document.images)
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.src)
  )
  if (badImgs.length) errors.push(`[${label}] Imagens quebradas: ${badImgs.join(', ')}`)

  await page.screenshot({ path: `/tmp/tama_qa_${label.toLowerCase()}.png`, fullPage: false })
  await page.close()
  return { label, skipped: false, errors, brokenImages, overflowX }
}

async function main() {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
  const resDesktop = await runSuite('DESKTOP', { width: 1280, height: 800 }, false, browser)
  const resMobile = await runSuite('MOBILE', { width: 390, height: 844 }, true, browser)
  await browser.close()

  console.log('\n================ RELATÓRIO QA CAOS LDI TAMA ================')
  for (const r of [resDesktop, resMobile]) {
    console.log(`[${r.label}] skipped=${r.skipped} | overflowX=${r.overflowX ?? 'n/a'} | errors=${r.errors.length}`)
    for (const e of r.errors) console.log('  ❌', e)
    for (const b of r.brokenImages) console.log('  🖼️', b)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
