import { DESKTOP, MOVEL } from './navegador.mjs'

export async function redeLenta(aba, executar) {
  const enviar = opcoes => aba.cdp.send('Network.emulateNetworkConditions', opcoes)
  await enviar({ offline: false, latency: 950, downloadThroughput: 45_000, uploadThroughput: 20_000, connectionType: 'cellular3g' })
  try { await executar() } finally {
    await enviar({ offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {})
  }
}

export async function abaNoFundo(aba, esperar) {
  const auxiliar = await aba.context.newPage()
  let emulada = false
  let congelada = false
  try {
    await auxiliar.bringToFront()
    emulada = await aba.page.evaluate(() => {
      if (document.hidden) return false
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
      return true
    })
    try {
      await aba.cdp.send('Page.setWebLifecycleState', { state: 'frozen' })
      congelada = true
    } catch { /* A mudança de visibilidade acima já exercita a gravação. */ }
    await esperar()
  } finally {
    if (congelada) await aba.cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {})
    await auxiliar.close().catch(() => {})
    if (!aba.page.isClosed()) {
      await aba.page.bringToFront()
      if (emulada) await aba.page.evaluate(() => {
        delete document.visibilityState
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
      })
    }
  }
}

export async function deslocarRelogio(aba, ms) {
  await aba.page.evaluate(deslocamento => {
    window.__caosRelogio(deslocamento)
    document.dispatchEvent(new Event('visibilitychange'))
  }, ms)
}

export async function alterarTela(aba, tipo, executar) {
  const { page, cdp, movel } = aba
  const original = page.viewportSize()
  try {
    if (tipo === 'zoom') await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.35 })
    else if (tipo === 'girar') {
      const { width, height } = movel ? MOVEL : DESKTOP
      await page.setViewportSize({ width: height, height: width })
    } else {
      await page.setViewportSize(movel ? { width: 320, height: 680 } : { width: 960, height: 700 })
    }
    await executar()
  } finally {
    if (tipo === 'zoom') await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 }).catch(() => {})
    else await page.setViewportSize(original).catch(() => {})
  }
}

// Celular fraco: CPU 6x mais lenta e rede 3G ao mesmo tempo (luta animando + save gravando)
export async function celularLento(aba, executar) {
  await aba.cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  try { await redeLenta(aba, executar) } finally {
    await aba.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {})
  }
}
