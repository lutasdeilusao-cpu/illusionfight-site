import { setTimeout as espera } from 'node:timers/promises'

export const BOTOES = 'button, [role="button"], summary, a[href], input, select, [data-jdb-movimento]'
export const ATALHOS = ['q', 'e', 'p', '1', '2', '3', '4', '5', '6']
export const PAD = { A: 0, B: 1, Start: 9, 'D-cima': 12, 'D-baixo': 13, 'D-esquerda': 14, 'D-direita': 15 }
const LINHAS = '.jdb-preview :is(button:not(:disabled), a[href], [data-jdb-movimento])'

async function gamepad(aba, botao) {
  const { page } = aba
  await page.evaluate(indice => window.__caosControle(indice, true), PAD[botao])
  try { await espera(85) } finally {
    await page.evaluate(indice => window.__caosControle(indice, false), PAD[botao])
  }
  await espera(40)
}

export async function gestoDeToque(aba, pontos, { segurar = 0, fim } = {}) {
  const enviar = (type, coordenadas = []) => aba.cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: coordenadas.map(({ x, y }, id) => ({ x, y, id, radiusX: 5, radiusY: 5, force: 1 })),
  })
  await enviar('touchStart', pontos)
  try {
    if (segurar) await espera(segurar)
    if (fim) {
      const [ponto] = pontos
      for (let passo = 1; passo <= 10; passo++) {
        await espera(20)
        await enviar('touchMove', [
          { x: ponto.x + (fim.x - ponto.x) * passo / 10, y: ponto.y + (fim.y - ponto.y) * passo / 10 },
          ...pontos.slice(1),
        ])
      }
    }
  } finally { await enviar('touchEnd') }
}

export async function pontoDoAlvo(alvo) {
  await alvo.scrollIntoViewIfNeeded({ timeout: 2000 })
  return alvo.evaluate(el => {
    const box = el.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight
    const l = Math.max(0, box.left), r = Math.min(vw, box.right)
    const t = Math.max(0, box.top), b = Math.min(vh, box.bottom)
    const x = Math.round((l + r) / 2), y = Math.round((t + b) / 2)
    const candidato = document.elementFromPoint(x, y)
    return {
      x, y, fora: r <= l || b <= t,
      bloqueado: !el.contains(candidato),
      sobre: candidato ? (candidato.closest('button,[role="dialog"]') ?? candidato).getAttribute('class') ||
        candidato.tagName.toLowerCase() : 'fora do documento',
    }
  })
}

async function ateFoco(aba, alvo, entrada) {
  const { page } = aba
  if (await alvo.evaluate(el => el === document.activeElement)) return true
  const passos = await alvo.evaluate((el, seletor) => {
    const lista = [...document.querySelectorAll(seletor)].filter(no => no.getClientRects().length)
    const index = lista.indexOf(el)
    if (index < 0) return null
    const atual = lista.indexOf(document.activeElement)
    const ida = atual < 0 ? index + 1 : (index - atual + lista.length) % lista.length
    const volta = atual < 0 ? ida : lista.length - ida
    return { passos: Math.min(ida, volta), volta: volta < ida }
  }, LINHAS)
  if (!passos || passos.passos > 34) return false
  for (let i = 0; i < passos.passos; i++) {
    if (entrada === 'controle') await gamepad(aba, passos.volta ? 'D-cima' : 'D-baixo')
    else await page.keyboard.press(passos.volta ? 'ArrowUp' : 'ArrowDown')
  }
  return alvo.evaluate(el => el === document.activeElement)
}

export async function acionar(aba, alvo, entrada, { ponto, tipo = 'normal', quantidade = 10 } = {}) {
  const { page } = aba
  if (entrada === 'teclado' || entrada === 'controle') {
    if (!await ateFoco(aba, alvo, entrada)) return false
    const apertar = entrada === 'teclado'
      ? () => page.keyboard.press(tipo === 'espaco' ? 'Space' : 'Enter')
      : () => gamepad(aba, 'A')
    for (let i = 0; i < (tipo === 'spam' ? quantidade : 1); i++) await apertar()
    return true
  }
  const local = ponto ?? await pontoDoAlvo(alvo)
  if (local.fora) return false
  const { x, y } = local
  if (entrada === 'toque') {
    if (tipo === 'normal') await page.touchscreen.tap(x, y)
    if (tipo === 'duplo') {
      await page.touchscreen.tap(x, y)
      await page.touchscreen.tap(x, y)
    }
    if (tipo === 'spam') for (let i = 0; i < quantidade; i++) await page.touchscreen.tap(x, y)
    if (tipo === 'longo') await gestoDeToque(aba, [local], { segurar: 700 })
  } else if (tipo === 'duplo') await page.mouse.dblclick(x, y)
  else if (tipo === 'spam') {
    for (let i = 0; i < quantidade; i++) await page.mouse.click(x, y, { clickCount: 1 })
  } else if (tipo === 'hover') await page.mouse.move(x, y, { steps: 5 })
  else if (tipo === 'longo') {
    await page.mouse.move(x, y)
    await page.mouse.down()
    try { await espera(700) } finally { await page.mouse.up() }
  } else await page.mouse.click(x, y)
  return true
}

export async function rolar(aba, entrada, direcao) {
  const centro = await aba.page.locator('.jdb-preview').boundingBox()
  if (!centro) return
  const vh = aba.page.viewportSize().height
  const x = Math.round(centro.x + centro.width * 0.5)
  if (entrada === 'toque') {
    const y = Math.round(vh * (direcao > 0 ? 0.72 : 0.34))
    await gestoDeToque(aba, [{ x, y }], { fim: { x, y: Math.round(y - direcao * vh * 0.3) } })
  } else if (entrada === 'mouse') {
    await aba.page.mouse.move(x, Math.round(vh * .55))
    await aba.page.mouse.wheel(0, direcao * 530)
  } else if (entrada === 'teclado') await aba.page.keyboard.press(direcao > 0 ? 'PageDown' : 'PageUp')
  else await gamepad(aba, direcao > 0 ? 'D-baixo' : 'D-cima')
}

export async function teclaOuControle(aba, entrada, comando) {
  if (entrada === 'teclado') await aba.page.keyboard.press(comando)
  else await gamepad(aba, comando)
}

export async function cliqueVazio(aba, entrada, longo = false) {
  const ponto = await aba.page.evaluate(seletor => {
    const jogo = document.querySelector('.jdb-preview')
    if (!jogo) return null
    const caixa = jogo.getBoundingClientRect()
    for (const coluna of [.12, .85, .5]) for (const linha of [.28, .47, .63, .15]) {
      const x = Math.round(caixa.x + caixa.width * coluna), y = Math.round(innerHeight * linha)
      const el = document.elementFromPoint(x, y)
      if (jogo.contains(el) && !el.closest(seletor)) return { x, y }
    }
    return null
  }, BOTOES)
  if (!ponto) return
  await acionar(aba, null, entrada, { ponto, tipo: longo ? 'longo' : 'normal' })
}
