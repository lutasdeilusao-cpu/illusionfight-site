// QA de caos do Lendas do LDI: um robô que joga como gente imprevisível.
// Cada passo sorteia um comportamento (ler normal, apressado, tocar em
// qualquer lugar, rolar, abrir/fechar menu e opções, desistir no meio de um
// jogo, voltar/avançar/recarregar o navegador, girar a tela, apertar tecla a
// esmo) e, depois de cada passo, confere se o jogo continua saudável.
//
// Uso (com `npm run dev` rodando):
//   node scripts/qa/lendas-caos.mjs [--minutos 10] [--semente 7] [--tela celular|desktop] [--veia 1-5] [--url http://localhost:5173]
// Saída: qa-caos/<data>/relatorio.md + prints de cada achado (pasta fora do git).
// Documentação: docs/Games/LDILendas/BOT_QA_CAOS.md
import { createRequire } from 'module'
import fs from 'fs'
import path from 'path'

const { chromium } = createRequire(import.meta.url)('playwright')
const arg = (n, p) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : p }
const MINUTOS = +arg('minutos', 10), SEMENTE = +arg('semente', Date.now() % 100000), TELA = arg('tela', 'celular')
const VEIA = arg('veia', null), URL = arg('url', 'http://localhost:5173')
const SAIDA = path.join('qa-caos', new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + `-s${SEMENTE}`)
fs.mkdirSync(SAIDA, { recursive: true })

// sorteio com semente: a mesma semente repete o mesmo caos (pra reproduzir um bug)
let estado = SEMENTE
const rnd = () => { estado = (estado * 1664525 + 1013904223) % 4294967296; return estado / 4294967296 }
const sorteia = lista => lista[Math.floor(rnd() * lista.length)]
const pesado = tabela => { const t = tabela.reduce((s, [, p]) => s + p, 0); let r = rnd() * t; for (const [v, p] of tabela) { if ((r -= p) <= 0) return v } return tabela[0][0] }

const TELAS = { celular: { width: 390, height: 844, isMobile: true, hasTouch: true }, desktop: { width: 1440, height: 900 } }
const navegador = await chromium.launch({ channel: process.env.QA_CHROME ? undefined : 'chrome', executablePath: process.env.QA_CHROME, args: ['--use-angle=swiftshader'] })
const ctx = await navegador.newContext({ viewport: { width: TELAS[TELA].width, height: TELAS[TELA].height }, isMobile: !!TELAS[TELA].isMobile, hasTouch: !!TELAS[TELA].hasTouch })
const p = await ctx.newPage()

const trilha = [], achados = [], vistos = new Set()
const erros = []
p.on('pageerror', e => erros.push(`pageerror: ${e.message}`))
p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_INTERNET|net::/.test(m.text())) erros.push(`console: ${m.text().slice(0, 300)}`) })

async function achado(tipo, detalhe) {
  const chave = `${tipo}:${detalhe}`.slice(0, 160)
  if (vistos.has(chave)) return
  vistos.add(chave)
  const n = achados.length + 1, print = `achado-${String(n).padStart(2, '0')}.png`
  await p.screenshot({ path: path.join(SAIDA, print) }).catch(() => {})
  achados.push({ n, tipo, detalhe, cena: await titulo(), print, trilha: trilha.slice(-15) })
  console.log(`⚠ [${tipo}] ${detalhe}`)
}
const titulo = () => p.locator('.ld-cena__titulo, .ldj__topo h2').first().textContent({ timeout: 300 }).catch(() => null)
const visivel = sel => p.locator(sel).first().isVisible().catch(() => false)
const clicar = async sel => { const l = p.locator(sel); const n = await l.count(); if (!n) return false; await l.nth(Math.floor(rnd() * n)).click({ timeout: 1200, force: true }).catch(() => {}); return true }

async function entrar() {
  await p.goto(`${URL}/games/ldi`, { waitUntil: 'domcontentloaded' })
  await p.evaluate(() => { localStorage.setItem('ldi-lendas-auto-vitoria', '1'); localStorage.setItem('ldi-lendas-tempo-quadro', '3') })
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500)
  for (let k = 0; k < 14 && !(await p.locator('[data-qa=nova-jornada]').count()); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(600) }
  await p.locator('[data-qa=nova-jornada]').first().click({ force: true }).catch(() => {}); await p.waitForTimeout(600)
  await p.keyboard.type(`Caos${SEMENTE}`); await p.keyboard.press('Enter'); await p.waitForTimeout(2000)
}

// ── comportamentos ──────────────────────────────────────────────
const VEIAS = { 1: /fio solto/i, 2: /arena/i, 3: /rastro/i, 4: /conversa/i, 5: /chiado/i }
const ACOES = {
  // lê e escolhe como gente normal (na Encruzilhada, a Veia pedida ou qualquer uma)
  async leitor() {
    if (await visivel('.ld-abrir-escolha')) await clicar('.ld-abrir-escolha')
    const esc = p.locator('.ld-escolha-overlay button.ld-escolha:not([disabled])'); const n = await esc.count()
    if (n) {
      const textos = await esc.allTextContents(); let i = Math.floor(rnd() * n)
      if (VEIA && textos.some(t => VEIAS[VEIA].test(t))) i = textos.findIndex(t => VEIAS[VEIA].test(t))
      await esc.nth(i).click({ force: true }).catch(() => {}); return `escolheu "${textos[i].trim().slice(0, 40)}"`
    }
    if (await visivel('.ld-decisao__ok')) { await clicar('.ld-decisao__ok'); return 'confirmou decisão' }
    await p.keyboard.press('Enter'); return 'Enter pra avançar'
  },
  // martela Enter/Espaço/clique várias vezes seguidas
  async apressado() { for (let k = 0; k < 8; k++) { await p.keyboard.press(sorteia(['Enter', ' ', 'Enter'])); await p.waitForTimeout(40) } return 'martelou Enter/Espaço 8x' },
  // toca em qualquer lugar da tela (texto, vazio, rodapé, canto)
  async tocador() {
    const { width, height } = p.viewportSize(); const x = Math.floor(rnd() * width), y = Math.floor(rnd() * height)
    if (TELA === 'celular') await p.touchscreen.tap(x, y).catch(() => {}); else await p.mouse.click(x, y).catch(() => {})
    return `tocou em ${x},${y}`
  },
  // rola pra cima e pra baixo
  async rolador() { const d = Math.floor((rnd() - 0.5) * 2400); await p.mouse.wheel(0, d).catch(() => {}); return `rolou ${d}px` },
  // abre e fecha menu, opções, diário; mexe em tudo
  async menu() {
    const passos = []
    await p.keyboard.press(sorteia(['m', 'Escape', 'Tab'])); passos.push('abriu menu/diário')
    await p.waitForTimeout(300)
    if (await visivel('.ld-pausa')) {
      const alvo = sorteia(['.ld-pausa .lk-botao', '.ld-pausa .lk-botao', '.ld-pausa__continuar'])
      if (!/sair/i.test(await p.locator(alvo).first().textContent().catch(() => ''))) { await clicar(alvo); passos.push('clicou num botão do menu') }
    }
    if (await visivel('.ld-opcoes')) { await clicar('.ld-opcoes button, .ld-opcoes input'); passos.push('mexeu nas opções') }
    for (let k = 0; k < 3; k++) { await p.keyboard.press('Escape'); await p.waitForTimeout(120) }
    return passos.join(' · ')
  },
  // dentro de um minijogo: entradas a esmo (tecla, toque nos elementos dele)
  async jogador() {
    if (!(await visivel('.ldj'))) return ACOES.leitor()
    for (let k = 0; k < 6; k++) {
      if (rnd() < 0.5) await p.keyboard.press(sorteia(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', '1', '2', '3']))
      else await clicar('.ldj button:not([disabled]), .ldj [role=button], .ldj [role=slider]')
      await p.waitForTimeout(120)
    }
    return 'mexeu a esmo no minijogo'
  },
  // desiste no meio: abre o menu e volta, ou tenta sair do jogo e voltar
  async desistente() {
    await p.keyboard.press('m'); await p.waitForTimeout(300)
    if (await visivel('[data-qa=sair]') && rnd() < 0.3) {
      await clicar('[data-qa=sair]'); await p.waitForTimeout(1200)
      for (let k = 0; k < 10 && !(await p.locator('.ld-cena__titulo').count()); k++) { await clicar('.ld-lobby .lk-botao--principal, [data-qa=continuar]'); await p.keyboard.press('Enter'); await p.waitForTimeout(500) }
      return 'saiu do jogo pelo menu e tentou voltar'
    }
    await p.keyboard.press('Escape'); return 'abriu o menu e desistiu'
  },
  // voltar / avançar / recarregar do navegador
  async navegador() {
    const a = sorteia(['back', 'forward', 'reload'])
    if (a === 'back') await p.goBack({ timeout: 4000 }).catch(() => {})
    if (a === 'forward') await p.goForward({ timeout: 4000 }).catch(() => {})
    if (a === 'reload') await p.reload({ timeout: 8000 }).catch(() => {})
    await p.waitForTimeout(1200)
    if (!(await p.locator('.ld-cena__titulo, .ldj, .ld-escolha-overlay').count())) await entrar()
    return `navegador: ${a}`
  },
  // gira/troca o tamanho da tela no meio
  async gira() {
    const s = p.viewportSize(); await p.setViewportSize({ width: s.height > s.width ? Math.min(s.height, 900) : TELAS[TELA].width, height: s.height > s.width ? s.width : TELAS[TELA].height })
    await p.waitForTimeout(400); return `tela ${p.viewportSize().width}x${p.viewportSize().height}`
  },
  // tecla aleatória (inclusive as que o jogo não usa)
  async teclas() { const t = sorteia(['a', 'z', 'q', 'F5', 'Home', 'End', 'PageDown', 'Backspace', 'Delete', '9', 'x', 'Shift']); await p.keyboard.press(t).catch(() => {}); return `apertou ${t}` },
}
const PESOS = [['leitor', 30], ['jogador', 14], ['apressado', 8], ['tocador', 12], ['rolador', 10], ['menu', 8], ['desistente', 5], ['navegador', 3], ['gira', 3], ['teclas', 7]]

// ── conferências depois de cada passo ───────────────────────────
let ultimaAssinatura = '', paradoDesde = Date.now()
async function conferir() {
  while (erros.length) await achado('erro', erros.shift())
  const s = await p.evaluate(() => {
    const vis = sel => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.opacity !== '0' })
    const overlays = ['.ld-pausa', '.ld-opcoes', '.ld-diario', '.ld-escolha-overlay', '.ldj-pista', '.ld-vs'].filter(sel => vis(sel).length)
    const chaves = [...document.querySelectorAll('body *')].filter(e => e.childElementCount === 0 && /games\.ldi\.[a-z_.]+/.test(e.textContent)).map(e => e.textContent.trim().slice(0, 60))
    return {
      largura: document.documentElement.scrollWidth, tela: innerWidth, overlays,
      chaves: chaves.slice(0, 3),
      assinatura: (document.querySelector('.ld-cena__titulo, .ldj__topo h2')?.textContent || '') + '|' + document.querySelectorAll('.ld-quadro').length + '|' + (document.querySelector('.ldj__dica')?.textContent || '').slice(0, 40) + '|' + scrollY,
      botoes: vis('button:not([disabled])').length,
      fim: !!document.querySelector('.ld-fim'),
    }
  }).catch(() => null)
  if (!s) return
  if (s.largura > s.tela + 2) await achado('rolagem-lateral', `página com ${s.largura}px numa tela de ${s.tela}px`)
  if (s.overlays.length > 1) await achado('sobreposicao', `abertas ao mesmo tempo: ${s.overlays.join(' + ')}`)
  if (s.chaves.length) await achado('texto-cru', `chave de tradução aparecendo: ${s.chaves.join(' | ')}`)
  if (!s.botoes && !s.fim) await achado('sem-saida', 'nenhum botão clicável na tela')
  if (s.assinatura !== ultimaAssinatura) { ultimaAssinatura = s.assinatura; paradoDesde = Date.now() }
  else if (Date.now() - paradoDesde > 45000) { await achado('travado', `nada mudou em 45 s (${s.assinatura.slice(0, 60)})`); paradoDesde = Date.now() }
  if (s.fim) { trilha.push('— chegou num final; nova jornada —'); await entrar() }
}

// ── laço ────────────────────────────────────────────────────────
console.log(`QA de caos · ${MINUTOS} min · semente ${SEMENTE} · ${TELA}${VEIA ? ` · Veia ${VEIA}` : ''}`)
await entrar()
const ate = Date.now() + MINUTOS * 60000
let passos = 0
while (Date.now() < ate) {
  const qual = pesado(PESOS)
  const o_que = await ACOES[qual]().catch(e => `falhou (${e.message.slice(0, 60)})`)
  trilha.push(`${qual}: ${o_que}`); passos++
  await p.waitForTimeout(150 + Math.floor(rnd() * 500))
  await conferir()
}

// ── relatório ───────────────────────────────────────────────────
const md = [`# QA de caos — Lendas do LDI`, '', `- Semente: **${SEMENTE}** (rodar de novo com \`--semente ${SEMENTE}\` repete o mesmo caos)`, `- Tela: ${TELA} · ${MINUTOS} min · ${passos} passos${VEIA ? ` · Veia ${VEIA}` : ''}`, `- Achados: **${achados.length}**`, '']
for (const a of achados) md.push(`## ${a.n}. [${a.tipo}] ${a.detalhe}`, '', `Cena: ${a.cena || '—'} · print: \`${a.print}\``, '', 'Últimos passos:', ...a.trilha.map(t => `- ${t}`), '')
fs.writeFileSync(path.join(SAIDA, 'relatorio.md'), md.join('\n'))
console.log(`\n${achados.length} achados em ${passos} passos → ${SAIDA}/relatorio.md`)
await navegador.close()
