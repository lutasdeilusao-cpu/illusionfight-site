// Walkthrough do Lendas do LDI: um robô que joga UMA Veia do começo ao fim,
// devagar e bem jogado (lê no tempo do jogo, pensa antes de escolher, resolve
// os minijogos e luta os duelos de verdade, com calma), e grava a partida em
// vídeo vertical 1080×1920 COM o som do jogo. Usa o que a QA aprendeu: os
// robôs de caminho de cada Veia (escolhas e soluções) e o robô de caos (telas
// que esperam toque, duelo, batalha facilitada).
//
// Uso (com `npm run dev` rodando; os atalhos de resposta só existem no dev):
//   node scripts/qa/lendas-walkthrough.mjs --veia faro|fio|lona|cao|est [--final <final>] [--tempo 5] [--sem-gravar] [--entrada toque|mouse|teclado|controle] [--tela celular|tablet|desktop] [--url http://localhost:5173]
// --entrada: toque (padrão, como sempre) · mouse (cliques reais, sem touch) · teclado (SÓ teclas: setas/Enter/Espaço/H J K L U I) ·
//   controle (gamepad virtual da API do navegador, sem mouse nem teclado). Em teclado/controle, tela ou jogo que não
//   dá pra jogar só com a entrada vira `SEM_ENTRADA <entrada>: <onde>` no log (bug do jogo) e o robô só clica como último recurso.
// --tela: celular 390x844 com touch · tablet 820x1180 com touch · desktop 1366x768 sem touch (padrão: 432x768 com touch, como sempre)
// Finais: faro bom|ruim · fio reescrever|lutar · lona campeao|depe · cao bom|vender|golpe · est bom|ruim
// Saída: ../PRODUCAO_CONTEUDO/walkthrough-lendas/videos/<data>-<veia>-<final>/walkthrough.mp4,
//   capitulos.txt (minuto de cada cena, jogo e luta, pra cortar os vídeos curtos) e log.txt.
// Ao vivo enquanto grava: http://localhost:5198
// Documentação: ../PRODUCAO_CONTEUDO/walkthrough-lendas/LEIAME.md
import { createRequire } from 'module'
import { spawn, execSync } from 'child_process'
import fs from 'fs'
import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'

const { chromium } = createRequire(import.meta.url)('playwright')
const AQUI = path.dirname(fileURLToPath(import.meta.url))
const arg = (n, p) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : p }
const VEIA = arg('veia', 'faro')
const FINAIS = { faro: 'bom', fio: 'reescrever', lona: 'campeao', cao: 'bom', est: 'bom' }
if (!FINAIS[VEIA]) { console.error('--veia faro|fio|lona|cao|est'); process.exit(1) }
const FINAL = arg('final', FINAIS[VEIA]), TEMPO = arg('tempo', '5'), URL = arg('url', 'http://localhost:5173')
const GRAVAR = !process.argv.includes('--sem-gravar'), MAX_MIN = +arg('max-min', 150)
const ENTRADA = arg('entrada', 'toque'), FORMATO = arg('tela', null)
if (!['toque', 'mouse', 'teclado', 'controle'].includes(ENTRADA)) { console.error('--entrada toque|mouse|teclado|controle'); process.exit(1) }
const FORMATOS = { celular: { width: 390, height: 844, touch: true }, tablet: { width: 820, height: 1180, touch: true }, desktop: { width: 1366, height: 768, touch: false } }
if (FORMATO && !FORMATOS[FORMATO]) { console.error('--tela celular|tablet|desktop'); process.exit(1) }
const VP = FORMATO ? FORMATOS[FORMATO] : { width: 432, height: 768, touch: true } // sem --tela: o 432x768 de sempre
const SEM_MOUSE = ENTRADA === 'teclado' || ENTRADA === 'controle' // nada de toque/clique: só foco e botões
// vídeos vão direto pra produção de conteúdo (fora do repo público)
const SAIDA = path.join(AQUI, '..', '..', '..', 'PRODUCAO_CONTEUDO', 'walkthrough-lendas', 'videos', `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}-${VEIA}-${FINAL}`)
fs.mkdirSync(SAIDA, { recursive: true })
const NOMES = { faro: 'Faro', fio: 'Fio', lona: 'Lona', cao: 'Caô', est: 'Rádio' }

// ---------- o que cada Veia escolhe (dos robôs de caminho da QA) ----------
const ENCRUZILHADA = { fio: /fio solto/i, lona: /arena/i, faro: /rastro/i, cao: /conversa/i, est: /chiado/i }
const PREFERE = {
  faro: [/Ler os logs|Ler o registro|Ler o log/, /crachá da Arena/, /Me põe/, /rastro|Investigar|Mostrar|Vasculhar|gaveta|pegadas|Montar|Lutar|Entrar na arena/i],
  fio: [FINAL === 'lutar' ? /do jeito normal/ : /reescrever/i, /Entrar no depósito/, /Puxar|Descosturar|Religar|Atravessar|Abrir o furo|Descer|Entrar no|Lutar|Acordar/i],
  lona: [FINAL === 'depe' ? /barulho da arena/ : /barulho da arena/, /Três brigas/, /Ler|Correr|Segurar|Apagar|Estudar|Lutar|Ficar|Aceitar|Ir até|Entrar|Levar/i],
  cao: [FINAL === 'vender' ? /Vender/ : /golpe/, /Pegar|Conversar|Fazer o rolo|Conquistar|Enrolar|Lutar|Ir no|Entrar|Responder|Abrir|Pedir|Guardar|Trocar|Chegar|Me leva|Quem sabe/i],
  est: [/Pegar|Conversar|Separar|Sintonizar|Triangular|Subir|Lutar|Ir no|Entrar|Responder|Acordar|Abrir|Pedir|Guardar|Chegar|Me leva|Quem sabe/i],
}
const RUIM = FINAL === 'ruim' || (VEIA === 'lona' && FINAL === 'depe')

// ---------- soluções que a QA conferiu ----------
const CORTES = { 'O Prédio da Coleta': [[0, 'Vigia', 'm'], [1, 'Cartão de acesso', 2], [2, 'Câmera', 'm']],
  'O Fundo do Ferro-Velho': [[1, 'Cão-robô', 'm'], [0, 'Alavanca', 4], [2, 'Chave-mestra corrompida', 3]],
  'O Andar da Coleta': [[3, 'Alarme de incêndio', 0], [3, 'Drone', 'm'], [4, 'Crachá clonado', 1], [5, 'Curto-circuito', 2]],
  'Dentro do NULL_ENTITY': [[0, 'Exploit inteiro', 5], [1, 'Linha de código', 4], [3, 'Linha de código', 1], [2, 'Olho solto', 'm'], [5, 'Espelho', 'm']] }
const FUGA = { 'Andar Sem Rastro': 'servidor', 'O Depósito do Mascate': 'mascate', 'Os Anéis do Cofre': 'cofre' }
const PASSOS = JSON.parse(fs.readFileSync(path.join(AQUI, 'walkthrough', 'fuga_passos.json'), 'utf8'))
const ROLO = { ingresso: ['fruta:0', 'eletronica:0', 'tenis:0', 'cambista:1'], vinil: ['cambista:0', 'eletronica:1', 'jogos:1', 'tenis:1', 'joias:0'], uniforme: ['eletronica:0', 'joias:0', 'fruta:0', 'fruta:1', 'jogos:0', 'eletronica:1', 'jogos:1', 'tenis:2'] }
const TOM = { verdade: 'Verdade', elogio: 'Elogio', piada: 'Piada', ameaca: 'Ameaça', proposta: 'Proposta' }
const RASTRO_BOAS = ['cafe', 'agua', 'cordao', 'meia', 'tampa', 'gotas']
const GOLPE = { soco: 'ArrowUp', chute: 'ArrowDown', finta: 'ArrowRight' }

// ---------- navegador: janela minimizada e fora da tela (nunca na frente), com som numa saída só dele ----------
const SINK = 'ldi-walkthrough'
if (GRAVAR) {
  try { execSync(`pw-cli ls Node | grep -q 'node.name = "${SINK}"'`, { shell: '/bin/bash' }) } catch {
    execSync(`pw-cli create-node adapter '{ factory.name=support.null-audio-sink node.name=${SINK} node.description=${SINK} media.class=Audio/Sink object.linger=true audio.position=[FL FR] }'`)
  }
}
// tela virtual (Xvfb): o Chrome roda com janela de verdade (tem som e não engasga),
// mas num monitor invisível; nunca aparece nem rouba o foco da tela do Isaias
const TELA = process.env.WK_TELA || ':' + (90 + Math.floor(Math.random() * 9)) // WK_TELA=:97 → dá pra ver pelo VNC
const xvfb = spawn('nice', ['-n', '19', 'Xvfb', TELA, '-screen', '0', '1440x1300x24', '-nolisten', 'tcp'], { stdio: 'ignore' })
process.on('exit', () => { try { xvfb.kill() } catch {} })
await new Promise(ok => setTimeout(ok, 1500))
const PERFIL = path.join('gameplay-lendas', '.perfil', VEIA)
fs.rmSync(PERFIL, { recursive: true, force: true })
const ctx = await chromium.launchPersistentContext(PERFIL, {
  channel: 'chrome', headless: false, viewport: { width: VP.width, height: VP.height }, hasTouch: VP.touch && ENTRADA === 'toque',
  args: ['--window-position=0,0', '--autoplay-policy=no-user-gesture-required',
    '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--use-angle=swiftshader'],
  env: { ...process.env, DISPLAY: TELA, PULSE_SINK: SINK },
})
// controle virtual: um gamepad de mentira na API do navegador (mesma técnica do lendas-caos.mjs); o robô aperta os botões dele
if (ENTRADA === 'controle') await ctx.addInitScript(() => {
  const pad = { id: 'Xbox Wireless Controller (QA)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }
  navigator.getGamepads = () => [pad, null, null, null]
  window.__padApertar = (i, sim) => { pad.buttons[i] = { pressed: sim, touched: sim, value: sim ? 1 : 0 }; pad.timestamp = performance.now() }
  window.addEventListener('load', () => window.dispatchEvent(new Event('gamepadconnected')))
})
await ctx.addInitScript(([e]) => { window.__wkEntrada = e }, [ENTRADA])
await ctx.addInitScript({ path: path.join(AQUI, 'walkthrough', 'pagina.js') })
await ctx.addInitScript(([tempo]) => { localStorage.setItem('ldi-lendas-auto-vitoria', '0'); localStorage.setItem('ldi-lendas-tempo-quadro', tempo) }, [TEMPO])
const p = ctx.pages()[0] || await ctx.newPage()
const erros = []
p.on('pageerror', e => erros.push(e.message))

// ---------- gravação: tela (screencast) + som (saída do robô) num ffmpeg só ----------
let ultimoFrame = null, ffmpeg = null, T0 = Date.now(), quadros = 0, relogio = null
const clientes = new Set()
http.createServer((req, res) => {
  if (req.url === '/stream') { res.writeHead(200, { 'Content-Type': 'multipart/x-mixed-replace; boundary=f' }); clientes.add(res); req.on('close', () => clientes.delete(res)); return }
  res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<body style="margin:0;background:#111;display:flex;justify-content:center"><img src="/stream" style="height:100vh">')
}).listen(+(process.env.WK_PORTA || 5198))
const cdp = await ctx.newCDPSession(p)
cdp.on('Page.screencastFrame', f => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  ultimoFrame = Buffer.from(f.data, 'base64')
  for (const r of clientes) r.write(`--f\r\nContent-Type: image/jpeg\r\nContent-Length: ${ultimoFrame.length}\r\n\r\n`), r.write(ultimoFrame), r.write('\r\n')
})
// sem gravar não transmite: ver pelo VNC do monitor virtual (DISPLAY=:99), que não pesa no Chrome
if (GRAVAR) await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92 })
const relogioTxt = () => { const t = Math.round((Date.now() - T0) / 1000); return `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
const log = fs.createWriteStream(path.join(SAIDA, 'log.txt')), capitulos = fs.createWriteStream(path.join(SAIDA, 'capitulos.txt'))
const nota = m => { const l = `[${relogioTxt()}] ${m}`; console.log(l); log.write(l + '\n') }
const capitulo = m => { ONDE = m; capitulos.write(`${relogioTxt()}  ${m}\n`); nota('▶ ' + m) }

async function comecarGravacao() {
  if (!GRAVAR) return
  ffmpeg = spawn('ionice', ['-c3', 'nice', '-n', '19', 'ffmpeg', '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
    '-thread_queue_size', '4096', '-f', 'pulse', '-i', `${SINK}.monitor`,
    '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', '21', '-b:v', '0', '-pix_fmt', 'yuv420p', '-threads', '2',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(SAIDA, 'walkthrough.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] })
  ffmpeg.stdin.on('error', () => {})
  // se o robô cair, fecha o vídeo direito (não deixa ffmpeg órfão gravando)
  const fecharVideo = () => { try { clearInterval(relogio); ffmpeg.stdin.end() } catch {} }
  process.on('exit', fecharVideo)
  for (const sinal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sinal, () => { fecharVideo(); try { ffmpeg.kill('SIGINT') } catch {}; setTimeout(() => process.exit(1), 3000) })
  process.on('uncaughtException', e => { console.error(e); fecharVideo(); setTimeout(() => process.exit(1), 4000) })
  process.on('unhandledRejection', e => { console.error(e); fecharVideo(); setTimeout(() => process.exit(1), 4000) })
  T0 = Date.now()
  relogio = setInterval(() => { if (!ultimoFrame) return; const devia = Math.floor((Date.now() - T0) / (1000 / 30)); while (quadros < devia) { ffmpeg.stdin.write(ultimoFrame); quadros++ } }, 15)
}
async function pararGravacao() {
  if (!ffmpeg) return
  clearInterval(relogio)
  await new Promise(ok => { ffmpeg.on('close', ok); ffmpeg.stdin.end() })
}

// ---------- mãos do robô: devagar, com o toque marcado na tela ----------
// toque/mouse: toca no elemento. teclado/controle: NUNCA toca; anda pelo foco (setas/direcional) e
// confirma com Enter/A; nos cenários de lupa (Panorama) leva a lupa até o objeto e confirma.
const espera = ms => p.waitForTimeout(ms)
const tem = async sel => (await p.locator(sel).filter({ visible: true }).count()) > 0
let ONDE = 'início' // jogo/cena em andamento, pro log de SEM_ENTRADA
const avisados = new Set()
const semEntrada = onde => { const m = `${ONDE}: ${onde}`; if (avisados.has(m)) return; avisados.add(m); nota(`  SEM_ENTRADA ${ENTRADA}: ${m}`) }
const ultimoRecurso = onde => nota(`  ULTIMO_RECURSO clique/tecla fora da entrada (${ENTRADA}): ${ONDE}: ${onde}`)
const VPW = VP.width, VPH = VP.height
const PADN = { ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15, Enter: 0, Escape: 1 }
const padBtn = async (i, ms = 110, folga = 70) => { await p.evaluate(k => window.__padApertar?.(k, true), i); await espera(ms); await p.evaluate(k => window.__padApertar?.(k, false), i); await espera(folga) }
// uma tecla da partida: no controle vira o botão equivalente (sem botão → último recurso no teclado, marcado no log)
async function tecla(k, pausa = 120) {
  if (ENTRADA === 'controle') {
    const kk = k === 'Space' ? ' ' : k
    if (PADN[kk] !== undefined) await padBtn(PADN[kk], pausa < 100 ? 70 : 110, pausa < 100 ? 30 : 70)
    else { semEntrada(`tecla "${kk === ' ' ? 'Espaço' : kk}" sem botão no controle`); ultimoRecurso(`teclado "${kk}"`); await p.keyboard.press(k) }
  } else await p.keyboard.press(k)
  await espera(pausa)
}
const confirmar = (pausa = 400) => tecla('Enter', pausa) // Enter / botão A
const dirTecla = d => tecla(d, 150)
const descr = l => l.evaluate(el => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`).catch(() => '?')

// leva o foco até o elemento só com as setas/direcional (cada seta tentada uma vez por posição, sem rodar em círculo)
async function focar(l, max = 60) {
  const lupaBaixo = !(await l.evaluate(el => !!el.closest('.ldj-pano__cena')).catch(() => false))
  if (lupaBaixo) await l.evaluate((el, via) => window.__wkLupaBaixo(via), ENTRADA).catch(() => {})
  const tentadas = new Map()
  for (let k = 0; k < max; k++) {
    const r = await l.evaluate(el => window.__wkFoco(el)).catch(() => null)
    if (!r) return false
    if (r.ok) return true
    const t = tentadas.get(r.sig) || new Set(); tentadas.set(r.sig, t)
    const d = r.dirs.find(x => !t.has(x)); if (!d) return false
    t.add(d); await dirTecla(d)
  }
  return false
}
// lupa do Panorama: leva até o elemento e confirma (Enter / A)
let ultimaLupa = ''
async function lupaClique(l, rx = 0.5, ry = 0.5) {
  for (let k = 0; k < 3; k++) {
    const r = await l.evaluate((el, [via, rx, ry]) => { const c = window.__wkEmCena(el, rx, ry); return c ? window.__wkLupaPara(c.x, c.y, via) : { ok: false, motivo: 'fora-da-cena' } }, [ENTRADA, rx, ry]).catch(() => ({ ok: false, motivo: 'erro' }))
    if (r.ok) { await espera(150); await confirmar(150); return true }
    ultimaLupa = JSON.stringify(r)
    if (r.motivo === 'sem-lupa') { await dirTecla('ArrowUp'); await espera(250); continue } // dos botões, ↑ devolve a lupa
    return false
  }
  return false
}
async function semMouse(l, pausa) {
  const nome = await descr(l)
  const naCena = await l.evaluate(el => !!el.closest('.ldj-pano__cena')).catch(() => false)
  let ok = naCena ? await lupaClique(l) : (await focar(l)) && (await confirmar(150), true)
  // sem foco possível: um Enter/A às cegas (às vezes o jogo já trata) e vê se o botão sumiu
  if (!ok && !naCena) { await confirmar(500); ok = !(await l.isVisible().catch(() => false)); if (ok) semEntrada(`${nome} só respondeu a Enter/A às cegas (sem foco nele)`) }
  if (!ok) {
    semEntrada(`não deu pra chegar em ${nome} só com ${ENTRADA === 'teclado' ? 'o teclado' : 'o controle'}${ultimaLupa ? ' (lupa: ' + ultimaLupa + ')' : ''}`)
    await p.screenshot({ path: path.join(SAIDA, `sem-entrada-${Date.now()}.png`) }).catch(() => {})
    ultimoRecurso(`clique em ${nome}`); await l.evaluate(el => window.__wkTocar(el, true), null, { timeout: 3000 }).catch(() => {})
  }
  await espera(pausa); return true
}
// ponto (x%,y%) de um elemento: toque = clique sintético; mouse = clique real; teclado/controle = lupa
async function clicarPonto(sel, x, y, onde) {
  if (SEM_MOUSE) { if (!(await lupaClique(p.locator(sel).first(), x / 100, y / 100))) semEntrada(`lupa não chegou em ${onde}`); return }
  if (ENTRADA === 'mouse') {
    const c = await p.evaluate(([sel, x, y]) => {
      const el = document.querySelector(sel), rolo = document.querySelector('.ldj-pano__rolo')
      let r = el.getBoundingClientRect(); if (rolo) rolo.scrollLeft += r.left + r.width * x / 100 - innerWidth / 2; r = el.getBoundingClientRect()
      return { cx: Math.min(Math.max(r.left + r.width * x / 100, 8), innerWidth - 8), cy: Math.min(Math.max(r.top + r.height * y / 100, 8), innerHeight - 8) }
    }, [sel, x, y])
    await p.mouse.move(c.cx, c.cy, { steps: 4 }); await p.mouse.click(c.cx, c.cy); return
  }
  await p.evaluate(([sel, x, y]) => {
    const el = document.querySelector(sel); const r = el.getBoundingClientRect()
    const cx = r.left + r.width * x / 100, cy = r.top + r.height * y / 100
    window.__wkMarcar(Math.min(Math.max(cx, 10), innerWidth - 10), Math.min(Math.max(cy, 10), innerHeight - 10))
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: cx, clientY: cy }))
  }, [sel, x, y])
}
// objeto dentro de um cenário panorâmico (esconderijo, pista, porta, pegada)
async function tocarObj(l, pausa) {
  if (SEM_MOUSE) return semMouse(l, pausa)
  if (ENTRADA === 'mouse') return tocar(l, pausa)
  await l.evaluate(el => window.__wkTocar(el, true)).catch(() => {}); await espera(pausa); return true
}
async function tocar(alvo, pausa = 700) {
  const l = typeof alvo === 'string' ? p.locator(alvo).filter({ visible: true }).first() : alvo
  if (!(await l.count())) return false
  if (SEM_MOUSE) return semMouse(l, pausa)
  await l.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {})
  const b = await l.boundingBox().catch(() => null)
  if (b && b.y >= 0 && b.y + b.height / 2 <= VPH && b.x >= 0 && b.x + b.width / 2 <= VPW) {
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2
    // mouse: se outro elemento (moldura, camada) cobre o ponto, o clique de verdade não chegaria: anota e faz o clique sintético
    if (ENTRADA === 'mouse' && !(await l.evaluate((el, [x, y]) => { const t = document.elementFromPoint(x, y); return t === el || el.contains(t) || (t && t.contains(el)) || (t && el.className === t.closest('button')?.className) }, [cx, cy]).catch(() => true))) {
      nota(`  MOUSE_COBERTO: ${await descr(l)} está sob outra camada no ponto do clique (${ONDE})`)
      await l.evaluate(el => window.__wkTocar(el, true)).catch(() => {})
    } else { if (ENTRADA === 'mouse') await p.mouse.move(cx, cy, { steps: 4 }); await p.mouse.click(cx, cy) }
  }
  else if (await l.evaluate(el => window.__wkTocar(el, true), null, { timeout: 3000 }).then(() => 0, () => 1)) return false // sumiu antes do toque (a cena andou sozinha)
  await espera(pausa)
  return true
}
const titulo = () => p.locator('.ldj__topo h2').first().textContent().catch(() => '')
const dica = async () => ((await p.locator('.ldj__dica').first().textContent().catch(() => '')) || '').slice(0, 70)
// fim de minijogo: deixa o resultado na tela um pouco e continua
async function fechaJogo(nome) { await espera(1800); nota(`  ${nome} → ${await dica()}`); await tocar('.ldj__acoes .lk-botao--principal', 1500) }

// ---------- os jogos de cada Veia ----------
async function investigacao() {
  const nome = await titulo(); capitulo(`Investigação: ${nome}`)
  const sala = async () => (await p.locator('.ldj-invest__comodo').count()) ? await p.locator('.ldj-invest__comodo').textContent() : 'único'
  const anda = async vistos => {
    const aqui = await sala(); vistos.add(aqui); await espera(900)
    // abre os esconderijos (cama, gaveta...): o que tem dentro só aparece depois
    for (let e = p.locator('.ldj-invest__esconde'), k = await e.count(); k > 0; k--) { await tocarObj(e.first(), 1200); if (await tem('.ldj-pista .lk-botao')) await tocar('.ldj-pista .lk-botao', 600) }
    const n = await p.locator('.ldj-invest__obj').count()
    for (let i = 0; i < n; i++) {
      nota(`  invest: ${aqui} obj ${i + 1}/${n}`)
      { const o = p.locator('.ldj-invest__obj').nth(i); await o.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}); await tocarObj(o, 1400) } // direto no objeto: na beirada a moldura come o toque
      // a ficha da pista entra animada: espera ela aparecer e fecha, senão ela come o próximo toque
      for (let w = 0; w < 6 && !(await tem('.ldj-pista .lk-botao')); w++) await espera(300)
      for (let w = 0; w < 4 && (await tem('.ldj-pista .lk-botao')); w++) await tocar('.ldj-pista .lk-botao', 700)
    }
    for (const d of await p.locator('.ldj-invest__porta span').allTextContents()) {
      if (vistos.has(d)) continue
      nota(`  invest: ${aqui} → porta ${d}`)
      // a porta pode estar na beirada do panorama, embaixo da moldura: toca nela direto
      const porta = p.locator('.ldj-invest__porta').filter({ hasText: d }).first()
      await porta.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}); await tocarObj(porta, 1500)
      if ((await sala()) === aqui && ENTRADA === 'mouse') { // clique de verdade não abriu a porta: diagnostica (o que está no ponto?) e tenta o clique sintético
        nota(`  MOUSE_PORTA_SEM_EFEITO: porta ${d} em ${aqui}: no ponto do clique está ${await porta.evaluate(el => { const r = el.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return `${t?.tagName}.${String(t?.className).slice(0, 40)} · porta em ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} · vp ${innerWidth}x${innerHeight}` }).catch(() => '?')}`)
        await p.screenshot({ path: path.join(SAIDA, `porta-sem-efeito-${Date.now()}.png`) }).catch(() => {})
        await porta.evaluate(el => window.__wkTocar(el, true)).catch(() => {}); await espera(1500)
      }
      if ((await sala()) === aqui) { nota(`  invest: a porta ${d} não levou a lugar nenhum`); vistos.add(d); continue }
      await anda(vistos)
      await tocar(p.locator('.ldj-invest__porta').filter({ hasText: aqui }).first(), 1200)
    }
  }
  await anda(new Set())
  nota(`  achou: ${await p.locator('.ldj__placar').textContent().catch(() => '')} · ${(await p.evaluate(() => [...document.querySelectorAll('.ldj-invest__obj')].map(b => (b.classList.contains('is-visto') ? '✓' : '✗') + (b.getAttribute('aria-label') || '')).join(' '))).slice(0, 120)}`)
  await tocar('.ldj__acoes .lk-botao--principal', 1200)
  const ded = await p.evaluate(() => window.__ldjCaso.deducoes.map(d => d.pistas))
  // --perder-cubo: perde o 1º Cubo 47 de propósito (liga cartões errados) pra testar a janela de derrota
  if (process.argv.includes('--perder-cubo') && /Cubo 47/.test(nome) && !globalThis.__perdeuCubo) {
    globalThis.__perdeuCubo = true; nota('  PERDENDO DE PROPÓSITO (teste da janela de derrota)')
    for (let k = 0; k < 4; k++) { await tocar(`[data-pista="${ded[0][0]}"]`, 600); await tocar(`[data-pista="${ded[1][0]}"]`, 1100) }
    await espera(1500); nota(`  quadro: ${await p.locator('.ldj__placar').textContent().catch(() => '')}`); await tocar('.ldj__acoes .lk-botao--principal', 1500); return
  }
  for (const [a, c] of (RUIM && /Mural/.test(nome) ? ded.slice(0, 1) : ded)) { await tocar(`[data-pista="${a}"]`, 700); await tocar(`[data-pista="${c}"]`, 1300) }
  await espera(1500); nota(`  quadro: ${await p.locator('.ldj__placar').textContent().catch(() => '')}`)
  await tocar('.ldj__acoes .lk-botao--principal', 1500)
}
async function rastro() {
  capitulo(`Rastro: ${await titulo()}`); await espera(1500)
  // anda cruzamento a cruzamento: lê a pista boa (o objeto fica do lado da saída certa) e segue a pegada mais perto dela
  for (let k = 0; k < 40; k++) {
    if (await tem('.ldj-pista button')) { await tocar('.ldj-pista button', 900); continue }
    if (await tem('.ldj-rastro__entrada')) break
    const saidas = p.locator('.ldj-rastro__trilha[aria-label]')
    const n = await saidas.count(); if (!n) { nota(`  rastro: sem saídas (fim ${await tem('.ldj__acoes .lk-botao--principal')})`); break }
    const alvo = await p.evaluate(B => { const o = [...document.querySelectorAll('.ldj-rastro__objeto')].find(b => B.some(x => b.querySelector('img')?.src.includes('pista-' + x))); if (!o) return null; const r = o.getBoundingClientRect(); o.setAttribute('data-wk-obj', '1'); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }, RASTRO_BOAS)
    let idx = k % n
    if (alvo) {
      await tocarObj(p.locator('[data-wk-obj]').first(), 0); await p.evaluate(() => document.querySelectorAll('[data-wk-obj]').forEach(e => e.removeAttribute('data-wk-obj')))
      await espera(SEM_MOUSE ? 500 : 1200); if (await tem('.ldj-pista button')) await tocar('.ldj-pista button', SEM_MOUSE ? 300 : 900) // a trilha seca em 14 s: com lupa o robô não pode perder tempo
      // toda saída começa no mesmo ponto: compara com TODAS as pegadas (o objeto fica a 40% do caminho)
      const t = await p.evaluate(a => { let m = 0, d = 1e9; document.querySelectorAll('.ldj-rastro__trilha').forEach((b, i) => { const r = b.getBoundingClientRect(), dd = Math.hypot(r.x + r.width / 2 - a.x, r.y + r.height / 2 - a.y); if (dd < d) { d = dd; m = i } }); return m }, alvo)
      nota(`  rastro: ${n} saídas, pista sim, pegada ${t}`)
      await tocarObj(p.locator('.ldj-rastro__trilha').nth(t), SEM_MOUSE ? 600 : 1500); continue
    }
    nota(`  rastro: ${n} saídas, pista não, segue ${idx}`)
    await tocarObj(saidas.nth(idx), 1500)
  }
  for (let k = 0; k < 8 && !(await tem('.ldj__acoes .lk-botao--principal')); k++) {
    const e = p.locator('.ldj-rastro__entrada:not(.is-tentada)'); if (!(await e.count())) break
    await tocarObj(e.first(), 1500)
  }
  await fechaJogo('rastro')
}
async function lerLog() {
  capitulo(`Log: ${await titulo()}`); await espera(2000)
  const tortas = await p.evaluate(() => window.__ldjLog.linhas.map((l, i) => (l.torta ? i : -1)).filter(i => i >= 0))
  for (const k of tortas) await tocar(p.locator('.ldj-log__linha').nth(k), 1000)
  await tocar('.ldj-log .lk-botao--principal', 1200); await fechaJogo('log')
}
async function diferencas() {
  capitulo(`Diferenças: ${await titulo()}`); await espera(1500)
  // espia o "antes" segurando o botão, como um jogador
  const esp = p.locator('.ldj-dif__espiar').first()
  if (SEM_MOUSE) {
    if (await focar(esp)) {
      if (ENTRADA === 'teclado') await p.keyboard.down('Enter'); else await p.evaluate(() => window.__padApertar(0, true))
      await espera(1800)
      const viu = (await p.locator('.ldj-dif__antes.is-on').count()) > 0
      if (ENTRADA === 'teclado') await p.keyboard.up('Enter'); else await p.evaluate(() => window.__padApertar(0, false))
      if (!viu) semEntrada('"Espiar" (segurar pra ver o antes): segurar o botão não mostra o antes')
      await espera(600)
    } else semEntrada('botão Espiar fora de alcance')
  } else {
    const b = await esp.boundingBox()
    if (b) { await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await espera(1800); await p.mouse.up(); await espera(600) }
  }
  const pontos = await p.evaluate(() => window.__wkDiferencas())
  for (const pt of pontos) {
    await clicarPonto('.ldj-dif__alvo', pt.x, pt.y, 'um ponto de diferença')
    await espera(1500)
  }
  await fechaJogo('diferenças')
}
async function descosturar() {
  const nome = await titulo(); capitulo(`Descosturar: ${nome}`); await espera(1800)
  for (const [q, rot, dest] of (CORTES[nome] || [])) {
    await tocar(p.locator('.ldj-dsc__quadro').nth(q).locator(`.ldj-dsc__el[aria-label="${rot}"]`).first(), 900)
    await tocar(dest === 'm' ? p.locator('.ldj-dsc__margem').first() : p.locator('.ldj-dsc__quadro').nth(dest), 1100)
  }
  await tocar('.ldj-dsc .ldj__acoes .lk-botao--principal', 500)
  await espera(6500); await fechaJogo(nome)
}
async function fuga() {
  const nome = await titulo(); capitulo(`Fuga: ${nome}`); await espera(1800)
  for (const k of PASSOS[FUGA[nome]] || []) await tecla(k, 380)
  await fechaJogo(nome)
}
async function rede() {
  const nome = await titulo(); capitulo(`Rede: ${nome}`); await espera(1800)
  const giros = await p.evaluate(() => window.__wkRede())
  if (!giros) nota('  rede sem solução dentro do limite!')
  for (const [placa, n] of giros || []) for (let k = 0; k < n; k++) await tocar(p.locator('.ldj-rede__placa').nth(await p.evaluate(i => [...document.querySelectorAll('.ldj-rede__placa, .ldj-rede__vazio')].slice(0, i).filter(e => e.matches('.ldj-rede__placa')).length, placa)), 550)
  await fechaJogo(nome)
}
async function golpe() {
  const nome = await titulo(); capitulo(`Ler o Golpe: ${nome}`); await espera(1500)
  const errar = RUIM && /NULL/.test(nome)
  await tocar('.ldj-golpe .ldj__acoes .lk-botao--principal', 300)
  for (let k = 0; k < 60 && !(await tem('.ldj-golpe .ldj__acoes .lk-botao--principal')); k++) {
    const src = await p.locator('.ldj-golpe__lutador').getAttribute('src').catch(() => null)
    if (src) { const pose = ['soco', 'chute', 'finta'].find(x => src.includes('-' + x)); await espera(250); await tecla(errar ? 'ArrowRight' : GOLPE[pose], 1000) } else await espera(150)
  }
  await fechaJogo(nome)
}
async function telhados() {
  const nome = await titulo(); capitulo(`Telhados: ${nome}`); await espera(2000)
  const dur = await p.evaluate(() => window.__wkTelhados())
  await espera(dur * 1000 + 1500)
  for (let k = 0; k < 20 && !(await tem('.ldj__acoes .lk-botao--principal')); k++) await espera(500)
  await fechaJogo(nome)
}
async function aguentar() {
  const nome = await titulo(); capitulo(`Aguentar: ${nome}`); await espera(2500)
  const dur = await p.evaluate(() => window.__wkAguentar())
  await espera(dur * 1000 + 1500)
  for (let k = 0; k < 20 && !(await tem('.ldj__acoes .lk-botao--principal')); k++) await espera(500)
  await fechaJogo(nome)
}
async function rolo() {
  const nome = await titulo(); capitulo(`O Rolo: ${nome}`); await espera(2500)
  const alvo = await p.evaluate(() => window.__ldjRolo.alvo)
  for (const passo of ROLO[alvo] || []) {
    const [bar, ix] = passo.split(':'); const bi = await p.evaluate(b => window.__ldjRolo.barracas.findIndex(x => x.id === b), bar)
    await tocar(p.locator('.ldj-rolo__barraca').nth(bi).locator('.ldj-rolo__troca').nth(+ix), 1400)
  }
  await fechaJogo(nome)
}
async function labia() {
  const nome = await titulo(); capitulo(`Lábia: ${nome}`); await espera(2000)
  await tocar('.ldj__acoes .lk-botao--principal', 1200)
  for (let k = 0; k < 20 && !(await tem('.ldj__acoes .lk-botao--principal')); k++) {
    await espera(1200) // lê a cara da pessoa
    const cara = await p.evaluate(() => [...document.querySelector('.ldj-labia__palco').classList].find(c => c.startsWith('is-')).slice(3))
    const tom = await p.evaluate(c => window.__ldjLabia.gosta[c], cara)
    const bts = p.locator('.ldj-labia__tom'); const n = await bts.count(); let feito = false
    for (let j = 0; j < n && !feito; j++) if ((await bts.nth(j).locator('small').textContent()) === TOM[tom]) { await tocar(bts.nth(j), 900); feito = true }
    if (!feito) await tocar(bts.first(), 900)
  }
  await fechaJogo(nome)
}
async function sintonizar() {
  const nome = await titulo(); capitulo(`Sintonizar: ${nome}`); await espera(2000)
  const caso = await p.evaluate(() => window.__ldjSint)
  for (const a of caso.antenas) {
    const n = Math.round((a.freq - (caso.inicio ?? 50)) / 0.8)
    for (let k = 0; k < Math.abs(n); k++) await tecla(n > 0 ? 'ArrowRight' : 'ArrowLeft', 45)
    await espera(2200)
  }
  await espera(800)
  const alvo = RUIM ? { x: 3, y: 3 } : caso.alvo
  for (let k = 0; k < (RUIM ? 3 : 1); k++) {
    await clicarPonto('.ldj-sint__mapa', alvo.x, alvo.y, 'o ponto do mapa')
    await espera(1000)
  }
  await fechaJogo(nome)
}
async function separar() {
  const nome = await titulo(); capitulo(`Separar as Vozes: ${nome}`); await espera(2000)
  const caso = await p.evaluate(() => window.__ldjSep); let qual = 'freq'
  if (!RUIM) for (const e of caso.etapas) {
    for (const k of ['freq', 'fase']) {
      if (qual !== k) { await tecla('ArrowDown', 300); qual = k }
      const n = Math.round(e[k] - 50); for (let j = 0; j < Math.abs(n); j++) await tecla(n > 0 ? 'ArrowRight' : 'ArrowLeft', 35)
      await espera(500)
    }
    await espera(2000)
  }
  for (let k = 0; k < 160 && !(await tem('.ldj__acoes .lk-botao--principal')); k++) await espera(500)
  await fechaJogo(nome)
}
const JOGOS = [['.ldj-invest', investigacao], ['.ldj-rastro', rastro], ['.ldj-log', lerLog], ['.ldj-dif', diferencas], ['.ldj-dsc', descosturar],
  ['.ldj-fuga', fuga], ['.ldj-rede', rede], ['.ldj-golpe', golpe], ['.ldj-tel', telhados], ['.ldj-agu', aguentar], ['.ldj-rolo', rolo],
  ['.ldj-labia', labia], ['.ldj-sint', sintonizar], ['.ldj-sep', separar]]

// confirmar no menu/resultado da luta (no controle, o duelo lê o botão A direto)
async function botaoLuta(sel, pausa) {
  if (ENTRADA === 'controle') {
    await padBtn(0); await espera(pausa)
    if (await tem(sel)) { semEntrada('menu/resultado da luta: botão A não confirmou'); ultimoRecurso('clique no botão da luta'); await tocar(sel, pausa) }
    return
  }
  return tocar(sel, pausa)
}
// ---------- duelo: o lutador da página toca as notas; aqui só entra, espera e sai ----------
let lutas = 0, derrotas = 0
async function duelo() {
  const nome = ((await p.locator('.lp-menu h2, .lp-menu .lp-etapa__nome, .lp-menu').first().innerText().catch(() => '')) || '').split('\n').filter(Boolean).slice(0, 3).join(' · ')
  capitulo(`Luta: ${nome}`); lutas++
  // WK_PRINT=<arquivo>: só tira o print da tela da luta e sai (conferir layout)
  if (process.env.WK_PRINT) { await espera(1500); await p.screenshot({ path: process.env.WK_PRINT }); await ctx.close(); process.exit(0) }
  await espera(2500); if (await tem('.lp-menu')) await botaoLuta('.lp-menu .lp-primario', 500)
  const t0 = Date.now()
  let foto = 0
  while (Date.now() - t0 < 15 * 60000 && !(await tem('.lp-resultado'))) { await espera(500); if (Date.now() - t0 > 4 * 60000 * (foto + 1)) { foto++; await p.screenshot({ path: path.join(SAIDA, `duelo-${lutas}-${foto}.png`) }).catch(() => {}); nota(`  duelo sem fim após ${4 * foto} min: ${((await p.locator('.lp-topo, .lp-hud').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 80)}`) } }
  const placar = ((await p.locator('.lp-resultado').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 90)
  const venceu = (await p.locator('.lp-resultado__cartao').getAttribute('data-resultado').catch(() => '')) === 'vitoria'
  if (!venceu) derrotas++
  nota(`  ${venceu ? 'VENCEU' : 'perdeu'}: ${placar}`)
  await espera(3500); await botaoLuta('.lp-resultado .lp-primario, .lp-resultado button', 1500)
}

// ---------- roteiro ----------
await p.goto(URL + '/games/ldi', { waitUntil: 'networkidle' }).catch(() => {})
await espera(1500)
await comecarGravacao()
nota(`Walkthrough · Veia ${VEIA} · final ${FINAL} · quadro ${TEMPO} s · ${GRAVAR ? 'gravando → ' + SAIDA + '/walkthrough.mp4' : 'sem gravar'} · ${GRAVAR ? 'ao vivo http://localhost:5198' : 'ver pelo VNC'}`)
await espera(2500)
for (let k = 0; k < 12 && !(await tem('[data-qa=nova-jornada]')); k++) await tecla('Enter', 1200)
// abre a tela do nome (teclado/controle: o 1º Enter/A às vezes chega antes do seletor assentar, então confere e repete)
for (let k = 0; k < 5; k++) { await tocar('[data-qa=nova-jornada]', 1200); if (await tem('#ld-nome')) break; if (k) nota('  (tela do nome não abriu; tenta de novo)') }
if (ENTRADA === 'controle') { semEntrada('tela do nome: o controle não digita (sem teclado virtual)'); ultimoRecurso('digitar o nome no teclado') }
await p.locator('#ld-nome').pressSequentially(NOMES[VEIA], { delay: 180, timeout: 8000 }).catch(e => nota('  digitar o nome falhou: ' + e.message.split('\n')[0]))
await espera(900)
// teclado: Enter dentro do campo envia o formulário; controle: setas não saem do campo de texto (anota e clica como último recurso)
if (ENTRADA === 'teclado') await confirmar(2500); else await tocar('form button[type=submit]', 2500)

let comoPrint = false
let ultimaCena = '', parado = Date.now(), fim = false, ultimoAvanco = Date.now()
const LIMITE = Date.now() + MAX_MIN * 60000
while (!fim && Date.now() < LIMITE) {
  const cena = await p.locator('.ld-cena__titulo').first().textContent({ timeout: 500 }).catch(() => null)
  if (cena && cena !== ultimaCena) { capitulo(`Cena: ${cena}`); ultimaCena = cena; parado = Date.now() }

  let jogo = null; for (const [sel, fn] of JOGOS) if (await tem(sel)) { jogo = fn; break }
  if (jogo) {
    // um minijogo nunca segura o robô mais de 6 min: tira print, anota onde parou e segue
    let vigia; const travou = await Promise.race([jogo().then(() => false), new Promise(r => { vigia = setTimeout(() => r(true), 6 * 60000) })]); clearTimeout(vigia)
    if (travou) { const f = path.join(SAIDA, `travou-${Date.now()}.png`); await p.screenshot({ path: f }).catch(() => {}); nota(`  TRAVOU 6 min no minijogo (${await titulo()}): ${f}`) }
    parado = Date.now(); continue
  }
  if (await tem('.lp-menu') || await tem('.lp-trilhos')) { await duelo(); parado = Date.now(); continue } // (já lutando, sem menu: espera o resultado)
  if (await tem('.lp-resultado')) { await espera(2000); await botaoLuta('.lp-resultado .lp-primario, .lp-resultado button', 1500); continue }
  // "como jogar" (1ª vez de cada jogo/mecânica): WK_PRINT_COMO=<arquivo> tira print do 1º; lê passo a passo
  if (await tem('.ld-como')) {
    if (process.env.WK_PRINT_COMO && !comoPrint) { comoPrint = true; await espera(800); await p.screenshot({ path: process.env.WK_PRINT_COMO }) }
    nota('  como jogar: ' + ((await p.locator('.ld-como .ld-pausa__titulo').innerText().catch(() => '')) || ''))
    await espera(1200); await tocar('.ld-como .ld-pausa__continuar', 600)
    for (let w = 0; w < 10 && await tem('.ld-como'); w++) await espera(300) // sai da tela antes do próximo passo (um 2º Enter/A iniciaria a luta sem o robô ver)
    continue
  }
  // perdeu um desafio: a história não avança; o robô tenta de novo
  if (await tem('.ld-deslize')) { await espera(1200); if (globalThis.__perdasOnde === ONDE) globalThis.__perdasSeg++; else { globalThis.__perdasOnde = ONDE; globalThis.__perdasSeg = 1 }
    if (globalThis.__perdasSeg >= 10) { nota(`  LACO_DERROTA: perdeu ${globalThis.__perdasSeg}x seguidas em ${ONDE}: abortando (bug do jogo ou do robô)`); await p.screenshot({ path: path.join(SAIDA, `laco-${Date.now()}.png`) }).catch(() => {}); break }
    nota(`  perdeu o desafio: tenta de novo · foco ao abrir: ${await p.evaluate(() => { const a = document.activeElement; return a ? a.tagName + ' ' + (a.textContent || '').trim().slice(0, 30) + ' ' + String(a.className).slice(0, 40) : '-' })}`); await espera(1500); await tocar('.ld-deslize .lk-botao--principal', 1500); continue }
  // dificuldade da campanha (1ª luta): WK_DIF=muito_facil|facil|medio|dificil (padrão fácil); WK_PRINT_DIF=<arquivo> tira print
  if (await tem('.ld-dificuldade')) {
    await espera(1500)
    if (process.env.WK_PRINT_DIF) await p.screenshot({ path: process.env.WK_PRINT_DIF })
    const i = { muito_facil: 0, facil: 1, medio: 2, dificil: 3 }[process.env.WK_DIF || 'facil']
    await tocar(p.locator('.ld-dificuldade__opcao').nth(i), 1500); continue
  }
  // batalha facilitada: o walkthrough mostra o jogo de verdade, então recusa
  if (await tem('.ld-facil')) { await espera(2500); await tocar('.ld-facil .lk-botao--papel, .ld-facil button:last-child', 1500); continue }
  if (await tem('.ld-fim')) { capitulo('Fim da jornada'); await espera(9000); fim = true; break }
  if (await tem('.ld-decisao__ok')) { await espera(2200); await tocar('.ld-decisao__ok', 2000); continue }
  const esc = p.locator('.ld-escolha-overlay button.ld-escolha:not([disabled])').filter({ visible: true })
  if (await esc.count()) {
    await espera(3200) // tempo de ler as opções
    const ls = await esc.allTextContents(); let idx = -1
    if (!ls.length) continue // as opções sumiram enquanto lia (a cena mudou)
    const pref = [/Ver a sua jornada/, ENCRUZILHADA[VEIA], ...PREFERE[VEIA]]
    for (const re of pref) { idx = ls.findIndex(x => re.test(x)); if (idx >= 0) break }
    if (idx < 0) idx = 0
    if (!(await esc.nth(idx).count())) continue
    nota(`  escolhe: ${ls[idx].replace(/\s+/g, ' ').slice(0, 70)}`)
    await tocar(esc.nth(idx), 2800); parado = Date.now(); continue
  }
  if (await tem('.ld-abrir-escolha')) { await espera(1500); if (SEM_MOUSE) await confirmar(1200); else await tocar('.ld-abrir-escolha', 1200); continue } // teclado/controle: Enter/A abre as opções
  // capa de capítulo e VS esperam um toque: deixa ver e toca
  if (await tem('.ld-capitulo, .ld-vs')) { await espera(2600); if (SEM_MOUSE) await confirmar(1200); else await tocar('.ld-capitulo, .ld-vs', 1200); continue }
  // a leitura anda sozinha (contagem do quadro); se nada mudou por muito tempo, avança
  if (Date.now() - parado > 25000 && Date.now() - ultimoAvanco > 8000) { nota('  (nada mudou em 25 s: avança)'); if (SEM_MOUSE) nota('    estado: ' + await p.evaluate(() => { const a = document.activeElement; return `foco=${a ? a.tagName + '.' + String(a.className).split(' ')[0] : '-'} · camadas=` + ['.ld-decisao', '.ld-pausa', '.ld-opcoes', '.ld-diario', '.ld-escolha-overlay', '.ld-deslize', '.ld-como', '.lp-page', '.lp-menu', '.lp-resultado', '.ldj', '.ld-capitulo'].filter(x => document.querySelector(x)).join(',') + ' · botões=' + [...document.querySelectorAll("button.ld-escolha")].map(b => b.disabled + '/' + (b.offsetParent ? 'vis' : 'oculto')).join(',') }).catch(() => '?')); await tecla(ENTRADA === 'controle' ? 'Enter' : 'Space', 400); ultimoAvanco = Date.now() }
  await espera(600)
}
if (!fim) nota('PAROU sem chegar no fim (limite de tempo)')
await p.screenshot({ path: path.join(SAIDA, 'fim.png') }).catch(() => {})
await pararGravacao()
nota(`FIM: ${fim ? 'chegou no fim' : 'não chegou'} · lutas ${lutas} (derrotas ${derrotas}) · erros da página ${erros.length}${erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''}`)
log.end(); capitulos.end()
await ctx.close()
process.exit(0)
