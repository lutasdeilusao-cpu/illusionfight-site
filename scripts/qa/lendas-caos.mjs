// QA de caos do Lendas do LDI: um robô que joga como gente imprevisível.
// Cada passo sorteia um comportamento (ler normal, apressado, tocar em
// qualquer lugar, rolar, abrir/fechar menu e opções, desistir no meio de um
// jogo, voltar/avançar/recarregar o navegador, girar a tela, apertar tecla a
// esmo) e, depois de cada passo, confere se o jogo continua saudável.
//
// Uso (com `npm run dev` rodando):
//   node scripts/qa/lendas-caos.mjs [--minutos 10] [--semente 7] [--tela celular|desktop] [--entrada toque|teclado|controle] [--veia 1-5] [--url http://localhost:5173]
// --auto 0: desliga a vitória automática e joga as lutas (duelo de pistas) de verdade.
// --entrada teclado: joga só com teclas. --entrada controle: liga um controle
// virtual (API de gamepad do navegador) e joga só com os botões dele.
// Saída: qa-caos/<data>/relatorio.md + prints de cada achado (pasta fora do git).
// Documentação: docs/Games/LDILendas/BOT_QA_CAOS.md
import { createRequire } from 'module'
import fs from 'fs'
import path from 'path'

const { chromium } = createRequire(import.meta.url)('playwright')
const arg = (n, p) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : p }
const MINUTOS = +arg('minutos', 10), SEMENTE = +arg('semente', Date.now() % 100000), TELA = arg('tela', 'celular')
const VEIA = arg('veia', null), URL = arg('url', 'http://localhost:5173'), ENTRADA = arg('entrada', 'toque'), AUTO = arg('auto', '1')
const SAIDA = path.join('qa-caos', new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + `-${TELA}-${ENTRADA}${AUTO === '1' ? '' : '-luta'}-s${SEMENTE}`)
fs.mkdirSync(SAIDA, { recursive: true })

// sorteio com semente: a mesma semente repete o mesmo caos (pra reproduzir um bug)
let estado = SEMENTE
const rnd = () => { estado = (estado * 1664525 + 1013904223) % 4294967296; return estado / 4294967296 }
const sorteia = lista => lista[Math.floor(rnd() * lista.length)]
const pesado = tabela => { const t = tabela.reduce((s, [, p]) => s + p, 0); let r = rnd() * t; for (const [v, p] of tabela) { if ((r -= p) <= 0) return v } return tabela[0][0] }

const TELAS = { celular: { width: 390, height: 844, isMobile: true, hasTouch: true }, desktop: { width: 1440, height: 900 } }
// navegador com perfil próprio (pasta do QA): limpezas que fecham os navegadores
// temporários do Playwright (como a do bot do Gangues) não derrubam a rodada
const PERFIL = path.join('qa-caos', '.perfil', `${TELA}-${ENTRADA}`)
fs.rmSync(PERFIL, { recursive: true, force: true })
const ctx = await chromium.launchPersistentContext(PERFIL, { channel: process.env.QA_CHROME ? undefined : 'chrome', executablePath: process.env.QA_CHROME, args: ['--use-angle=swiftshader'], viewport: { width: TELAS[TELA].width, height: TELAS[TELA].height }, isMobile: !!TELAS[TELA].isMobile, hasTouch: !!TELAS[TELA].hasTouch })
const navegador = { close: () => ctx.close() }
// controle virtual: um gamepad de mentira na API do navegador; o robô aperta os botões dele
if (ENTRADA === 'controle') await ctx.addInitScript(() => {
  const pad = { id: 'Xbox Wireless Controller (QA)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }
  navigator.getGamepads = () => [pad, null, null, null]
  window.__padApertar = (i, sim) => { pad.buttons[i] = { pressed: sim, touched: sim, value: sim ? 1 : 0 }; pad.timestamp = performance.now() }
  window.addEventListener('load', () => window.dispatchEvent(new Event('gamepadconnected')))
})
const p = ctx.pages()[0] || await ctx.newPage()
// botões do controle padrão: A 0, B 1, X 2, Y 3, Start 9, direcional 12–15
const PAD = { A: 0, B: 1, X: 2, Y: 3, START: 9, CIMA: 12, BAIXO: 13, ESQ: 14, DIR: 15 }
const botao = async b => { await p.evaluate(i => window.__padApertar?.(i, true), PAD[b]); await p.waitForTimeout(90); await p.evaluate(i => window.__padApertar?.(i, false), PAD[b]); await p.waitForTimeout(90) }

const trilha = [], achados = [], vistos = new Set(), cenas = new Set()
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
  gravar()
}
function gravar(passos = '…') {
  const md = [`# QA de caos — Lendas do LDI`, '', `- Semente: **${SEMENTE}** (rodar de novo com \`--semente ${SEMENTE}\` repete o mesmo caos)`, `- Tela: ${TELA} · entrada: ${ENTRADA} · vitória automática ${AUTO === '1' ? 'ligada' : 'desligada'} · ${MINUTOS} min · ${passos} passos${VEIA ? ` · Veia ${VEIA}` : ''}`, `- Achados: **${achados.length}**`, `- Cenas e jogos por onde passou (${cenas.size}): ${[...cenas].join(' · ')}`, '']
  for (const a of achados) md.push(`## ${a.n}. [${a.tipo}] ${a.detalhe}`, '', `Cena: ${a.cena || '—'} · print: \`${a.print}\``, '', 'Últimos passos:', ...a.trilha.map(t => `- ${t}`), '')
  md.push('## Últimos 25 passos da rodada', '', ...trilha.slice(-25).map(t => `- ${t}`), '')
  fs.writeFileSync(path.join(SAIDA, 'relatorio.md'), md.join('\n'))
}
const titulo = () => p.locator('.ld-cena__titulo, .ldj__topo h2').first().textContent({ timeout: 300 }).catch(() => null)
const visivel = sel => p.locator(sel).first().isVisible().catch(() => false)
const clicar = async sel => { const l = p.locator(sel); const n = await l.count(); if (!n) return false; await l.nth(Math.floor(rnd() * n)).click({ timeout: 1200, force: true }).catch(() => {}); return true }

async function entrar() {
  await p.goto(`${URL}/games/ldi`, { waitUntil: 'domcontentloaded' })
  await p.evaluate(a => { localStorage.setItem('ldi-lendas-auto-vitoria', a); localStorage.setItem('ldi-lendas-tempo-quadro', '3') }, AUTO)
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500)
  for (let k = 0; k < 14 && !(await p.locator('[data-qa=nova-jornada]').count()); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(600) }
  await p.locator('[data-qa=nova-jornada]').first().click({ force: true }).catch(() => {}); await p.waitForTimeout(600)
  await nome()
}
// tela de nome (nova jornada): escreve e entra
async function nome() {
  const campo = p.locator('.ld-lobby input, .ld-page input[type=text], input[maxlength]').first()
  if (await campo.isVisible().catch(() => false)) { await campo.fill(`Caos${SEMENTE}`).catch(() => {}); await p.keyboard.press('Enter'); await p.waitForTimeout(2000); return true }
  return false
}

// ── comportamentos ──────────────────────────────────────────────
const VEIAS = { 1: /fio solto/i, 2: /arena/i, 3: /rastro/i, 4: /conversa/i, 5: /chiado/i }
const ACOES = {
  // lê e escolhe como gente normal (na Encruzilhada, a Veia pedida ou qualquer uma)
  async leitor() {
    if (await nome()) return 'escreveu o nome e entrou'
        // janela de confirmação (decisão sem volta) vem antes de tudo: confirma ou pensa de novo
    if (await visivel('.ld-decisao')) { const ok = rnd() < 0.8; await clicar(ok ? '.ld-decisao__ok' : '.ld-decisao .lk-botao--papel'); return ok ? 'confirmou a decisão' : 'pensou de novo' }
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
  // vira a tela e desvira (como gente girando o celular sem querer)
  async gira() {
    const s = p.viewportSize(); await p.setViewportSize({ width: s.height, height: s.width }); await p.waitForTimeout(900)
    await p.setViewportSize({ width: TELAS[TELA].width, height: TELAS[TELA].height }); await p.waitForTimeout(500)
    return `virou a tela pra ${s.height}x${s.width} e desvirou`
  },
  // tecla aleatória (inclusive as que o jogo não usa)
  async teclas() { const t = sorteia(['a', 'z', 'q', 'F5', 'Home', 'End', 'PageDown', 'Backspace', 'Delete', '9', 'x', 'Shift']); await p.keyboard.press(t).catch(() => {}); return `apertou ${t}` },
}
// teclado: só teclas (setas, Enter, Espaço, números, Tab, M, Esc)
const TECLADO = {
  async leitor() {
    if (await nome()) return 'escreveu o nome e entrou'
    const n = await p.locator('.ld-escolha-overlay button.ld-escolha:not([disabled])').count()
    if (n && rnd() < 0.5) { const k = String(1 + Math.floor(rnd() * n)); await p.keyboard.press(k); return `apertou ${k} na escolha` }
    for (let k = 0; k < 1 + Math.floor(rnd() * 3); k++) await p.keyboard.press(sorteia(['ArrowDown', 'ArrowUp', 'ArrowDown']))
    await p.keyboard.press('Enter'); return 'setas + Enter'
  },
  async jogador() { for (let k = 0; k < 8; k++) { await p.keyboard.press(sorteia(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', '1', '2', '3'])); await p.waitForTimeout(110) } return 'jogou com setas/Espaço/Enter' },
  apressado: () => ACOES.apressado(), teclas: () => ACOES.teclas(), gira: () => ACOES.gira(), navegador: () => ACOES.navegador(),
  async menu() { await p.keyboard.press(sorteia(['m', 'Tab', 'Escape'])); await p.waitForTimeout(250); for (let k = 0; k < 3; k++) await p.keyboard.press(sorteia(['ArrowDown', 'ArrowUp'])); if (rnd() < 0.5) await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); return 'menu só no teclado' },
  async rolador() { await p.keyboard.press(sorteia(['PageDown', 'PageUp', 'End', 'Home'])); return 'rolou pelo teclado' },
}
// controle: só os botões do controle virtual
const CONTROLE = {
  async leitor() {
    if (await nome()) return 'escreveu o nome e entrou'
    for (let k = 0; k < Math.floor(rnd() * 3); k++) await botao(sorteia(['BAIXO', 'CIMA', 'BAIXO']))
    await botao('A'); return 'direcional + A'
  },
  async jogador() { for (let k = 0; k < 8; k++) { await botao(sorteia(['CIMA', 'BAIXO', 'ESQ', 'DIR', 'A', 'A', 'B'])); await p.waitForTimeout(60) } return 'jogou com o direcional e A/B' },
  async apressado() { for (let k = 0; k < 8; k++) await botao('A'); return 'martelou A 8x' },
  async menu() { await botao(sorteia(['START', 'Y'])); await p.waitForTimeout(250); for (let k = 0; k < 3; k++) await botao(sorteia(['BAIXO', 'CIMA'])); if (rnd() < 0.5) await botao('A'); await botao('B'); return 'menu só no controle' },
  async teclas() { const b = sorteia(['X', 'Y', 'B', 'START']); await botao(b); return `apertou ${b} do controle` },
  gira: () => ACOES.gira(), navegador: () => ACOES.navegador(),
}
// duelo de pistas: toca as pistas no jeito da rodada e fecha o resultado
async function duelo() {
  if (!(await visivel('.lp-page'))) return null
  // menu do duelo (antes de lutar): aperta "Lutar"
  if (await visivel('.lp-menu')) {
    if (ENTRADA === 'controle') await botao('A'); else if (ENTRADA === 'teclado') { await p.locator('.lp-menu .lp-primario').first().focus().catch(() => {}); await p.keyboard.press('Enter') } else await clicar('.lp-menu .lp-primario')
    await p.waitForTimeout(1200); return 'apertou Lutar no duelo'
  }
  // toque de verdade no centro de um elemento (no celular, tap; no desktop, clique)
  const tocarEm = async sel => { const b = await p.locator(sel).first().boundingBox().catch(() => null); if (!b) return false; if (TELA === 'celular') await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); return true }
  if (await visivel('.lp-resultado')) {
    const placar = (await p.locator('.lp-resultado').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60)
    if (ENTRADA === 'controle') await botao('A'); else if (ENTRADA === 'teclado') { await p.locator('.lp-resultado button').first().focus().catch(() => {}); await p.keyboard.press('Enter') } else await tocarEm('.lp-resultado button')
    await p.waitForTimeout(800); return `fechou o resultado do duelo (${placar})`
  }
  // joga: na maioria das vezes acerta a pista que tem nota na faixa; às vezes erra de propósito
  const PADS = { 2: [2, 1], 3: [2, 0, 1], 4: [2, 0, 3, 1] }, TECLAS = { 2: ['F', 'J'], 3: ['F', 'J', 'K'], 4: ['D', 'F', 'J', 'K'] }
  const t0 = Date.now()
  while (Date.now() - t0 < 75000 && !(await p.locator('.lp-resultado').count())) {
    const { n, certa } = await p.evaluate(() => { const b = [...document.querySelectorAll('.lp-pista')]; return { n: b.length, certa: b.findIndex(x => x.querySelector('.lp-nota--valida')) } })
    if (!n) break
    const pista = certa >= 0 && rnd() < 0.88 ? certa : (certa < 0 && rnd() < 0.85 ? -1 : Math.floor(rnd() * n))
    if (pista < 0) { await p.waitForTimeout(40); continue }
    if (ENTRADA === 'controle') { const i = PADS[n][pista]; await p.evaluate(k => window.__padApertar?.(k, true), i); await p.waitForTimeout(70); await p.evaluate(k => window.__padApertar?.(k, false), i) }
    else if (ENTRADA === 'teclado') await p.keyboard.press(TECLAS[n][pista])
    else await tocarEm(`.lp-pista >> nth=${pista}`)
    await p.waitForTimeout(110)
  }
  return 'jogou o duelo'
}
const MODO = ENTRADA === 'teclado' ? TECLADO : ENTRADA === 'controle' ? CONTROLE : ACOES
const PESOS = (ENTRADA === 'toque'
  ? [['leitor', 30], ['jogador', 14], ['apressado', 8], ['tocador', 12], ['rolador', 10], ['menu', 8], ['desistente', 5], ['navegador', 3], ['gira', 3], ['teclas', 7]]
  : [['leitor', 38], ['jogador', 22], ['apressado', 8], ['menu', 10], ['teclas', 8], ['navegador', 3], ['gira', 2], ...(ENTRADA === 'teclado' ? [['rolador', 9]] : [])])
  .filter(([a]) => MODO[a])

// ── conferências depois de cada passo ───────────────────────────
// fotografia do que está na tela agora
const fotoTela = () => p.evaluate(() => {
  const vis = sel => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && Number(c.opacity) > 0.9 })
  const trava = document.querySelector('#ldi-rotate-lock')
  return {
    largura: document.documentElement.scrollWidth, tela: innerWidth,
    overlays: ['.ld-pausa', '.ld-opcoes', '.ld-diario', '.ld-escolha-overlay', '.ldj-pista'].filter(sel => vis(sel).length),
    chaves: [...document.querySelectorAll('body *')].filter(e => e.childElementCount === 0 && /games\.ldi\.[a-z_.]+/.test(e.textContent)).map(e => e.textContent.trim().slice(0, 60)).slice(0, 3),
    // o que conta como "andou": cena, quadros, dica do minijogo, rolagem e o estado do minijogo (peça girada, placar)
    assinatura: (document.querySelector('.ld-cena__titulo, .ldj__topo h2')?.textContent || '') + '|' + document.querySelectorAll('.ld-quadro').length + '|' + (document.querySelector('.ldj__dica')?.textContent || '').slice(0, 40) + '|' + scrollY + '|' + (document.querySelector('.ldj__placar')?.textContent || '') + '|' + [...document.querySelectorAll('.ldj [style]')].map(e => e.getAttribute('style')).join('').length + '|' + [...document.querySelectorAll('.lp-page progress')].map(e => e.value).join('/') + '|' + [...document.querySelectorAll('.lp-nota')].map(e => e.getAttribute('style')).join('').slice(0, 80),
    botoes: vis('button:not([disabled])').length,
    // telas que esperam um toque sem botão (capa do capítulo, VS da luta) ou a trava de girar
    esperaToque: !!document.querySelector('.ld-capitulo, .ld-vs, .ld-titulo'),
    deitado: !!trava && getComputedStyle(trava).display !== 'none',
    fim: !!document.querySelector('.ld-fim'),
    dueloVazio: !!document.querySelector('.lp-trilhos') && !document.querySelector('.lp-nota') && !document.querySelector('.lp-resultado, .lp-menu'),
    // teclado/controle: painel aberto precisa ter um botão selecionado (senão o jogador não sai do lugar)
    semFoco: (() => { const abertos = [...document.querySelectorAll('.ld-decisao, .ld-bolso-overlay, .ld-pausa, .ld-opcoes, .ld-diario, .ld-escolha-overlay, .ldj-pista')].filter(e => getComputedStyle(e).visibility !== 'hidden'); return abertos.length && !abertos.some(e => e.contains(document.activeElement)) ? abertos[0].className.split(' ')[0] : null })(),
  }
}).catch(() => null)

let ultimaAssinatura = '', paradoDesde = Date.now()
async function conferir() {
  while (erros.length) await achado('erro', erros.shift())
  if (!p.url().includes('/games/ldi')) { trilha.push(`— saiu do Lendas (${p.url()}); voltando —`); await entrar(); return }
  const s = await fotoTela()
  if (!s || s.deitado) return
  const tt = s.assinatura.split('|')[0]; if (tt) cenas.add(tt)
  // problema de verdade não some sozinho: anota só se continuar igual 1,5 s depois
  const confirmado = async teste => { await p.waitForTimeout(1500); const d = await fotoTela(); return d && !d.deitado && teste(d) }
  if (s.largura > s.tela + 2 && await confirmado(d => d.largura > d.tela + 2)) await achado('rolagem-lateral', `página com ${s.largura}px numa tela de ${s.tela}px`)
  if (s.overlays.length > 1 && await confirmado(d => d.overlays.length > 1)) await achado('sobreposicao', `abertas ao mesmo tempo: ${s.overlays.join(' + ')}`)
  if (s.chaves.length) await achado('texto-cru', `chave de tradução aparecendo: ${s.chaves.join(' | ')}`)
  if (!s.botoes && !s.fim && !s.esperaToque && await confirmado(d => !d.botoes && !d.fim && !d.esperaToque)) await achado('sem-saida', 'nenhum botão clicável na tela')
  if (ENTRADA !== 'toque' && s.semFoco && await confirmado(d => d.semFoco)) await achado('sem-foco', `painel aberto sem nada selecionado no ${ENTRADA}: ${s.semFoco}`)
  if (s.assinatura !== ultimaAssinatura) { ultimaAssinatura = s.assinatura; paradoDesde = Date.now() }
  else if (Date.now() - paradoDesde > 45000 && s.dueloVazio) { await achado('duelo-sem-notas', `pistas vazias por 45 s sem resultado (${s.assinatura.split('|')[0]})`); paradoDesde = Date.now() }
  else if (Date.now() - paradoDesde > 45000 && !s.esperaToque) { await achado('travado', `nada mudou em 45 s (${s.assinatura.slice(0, 60)})`); paradoDesde = Date.now() }
  if (s.fim) { trilha.push('— chegou num final; nova jornada —'); await entrar() }
}

// ── laço ────────────────────────────────────────────────────────
console.log(`QA de caos · ${MINUTOS} min · semente ${SEMENTE} · ${TELA} · ${ENTRADA} · vitória automática ${AUTO === '1' ? 'ligada' : 'desligada'}${VEIA ? ` · Veia ${VEIA}` : ''}`)
await entrar()
const ate = Date.now() + MINUTOS * 60000
let passos = 0
while (Date.now() < ate) {
  const qual = pesado(PESOS)
  // nenhuma ação passa de 20 s (se o navegador enroscar, o passo é anotado e a rodada segue)
  const limite = ms => new Promise(r => setTimeout(() => r('passo enroscou (20 s)'), ms))
  const o_que = await Promise.race([(async () => (await duelo().catch(() => null)) || await MODO[qual]())(), limite(20000)]).catch(e => `falhou (${e.message.slice(0, 60)})`)
  trilha.push(`${qual}: ${o_que}`); passos++
  await p.waitForTimeout(150 + Math.floor(rnd() * 500))
  await Promise.race([conferir().catch(e => trilha.push(`conferência falhou: ${e.message.slice(0, 60)}`)), limite(30000)])
}

// ── relatório ───────────────────────────────────────────────────
gravar(passos)
console.log(`\n${achados.length} achados em ${passos} passos, ${cenas.size} cenas → ${SAIDA}/relatorio.md`)
await navegador.close()
