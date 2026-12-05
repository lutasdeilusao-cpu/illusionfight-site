// Bot de QA + gameplay do LDI Gangues — joga a Pista do começo até o chefe Carvão.
// Uso: node bot-gangues/bot.mjs        (dev server em :5173)
// Assistir: abrir http://localhost:5199 no Simple Browser do VS Code.
// CAOS=0.3: QA de caos (caos.mjs) — a cada ciclo, essa chance de fazer algo inesperado (F5, sem internet, teclado amassado, redimensionar…) e checar o save.
// Env: HEADLESS=1 (Chrome invisível; padrão é janela visível) · ESPERA=ms antes de começar · FIM=ms antes de fechar · NOVO=1 (apaga o save e começa do zero)
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn, execSync } from 'node:child_process'
import { criarMetricas } from './metricas.mjs'
import { criarCaos } from './caos.mjs'

const env = Object.fromEntries(fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split('\n').filter(l => l.includes('=') && !l.startsWith('#')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))
const BASE = process.env.BASE || 'http://localhost:5173'
const OUT = path.resolve('bot-gangues/out/' + new Date().toISOString().replace(/[:.]/g, '-'))
fs.mkdirSync(OUT, { recursive: true })
const T0 = Date.now()
const LIMITE_MS = Number(process.env.LIMITE || 4 * 3600e3)

const log = [], bugs = [], marcos = []
// MUNDO=feira joga o território 2 (precisa do save com o Carvão vencido).
const MUNDO = process.env.MUNDO || 'pista'
const SLOT = process.env.SLOT || ''
const MUNDOS = {
  pista: {
    label: /pista/i, tunel: 'tunel', tunelAberto: 'tunel_m2', fimLojas: 'galpao_m2', inicio: 'sinal',
    descanso: 'descanso', descanso2: 'descanso_2', posMuro: 'posmuro_1', agiota: 'agiota',
    lojaAntes: 'loja_pocoes', lojaDepois: 'loja', ferreiro: 'oficina',
    ORDEM: ['sinal', 'ferro', 'achado', 'oficina', 'informante', 'beco', 'beco_2', 'beco_3', 'sinaleiro', 'rasteira_velha', 'tunel_m1', 'tunel_m2', 'tunel_m3', 'posmuro_1', 'posmuro_2', 'galpao_m1', 'galpao_m2', '__chefe'],
    NIVEL: { beco: 8, beco_2: 11, beco_3: 14, sinaleiro: 17, rasteira_velha: 20, tunel_m2: 8, galpao_m1: 12, galpao_m2: 14, posmuro_1: 23, posmuro_2: 26, __chefe: 20 },
    REP: { posmuro_2: 25, galpao_m2: 25 },
    FARM: ['rinha', 'galpao_m1', 'posmuro_2', 'posmuro_1', 'rasteira_velha', 'sinaleiro', 'beco_3', 'beco_2', 'beco'],
  },
  // Feira (data/cenas/feira/*.js, 28/11/2026). O "túnel" é a Galeria dos Gato.
  feira: {
    label: /feira/i, tunel: 'galeria', tunelAberto: 'galeria_m2', fimLojas: 'barraca_6', inicio: 'catraca',
    descanso: 'pensao', descanso2: 'pensao_2', posMuro: 'deposito_1', agiota: 'juro_alto',
    lojaAntes: 'camelo', lojaDepois: 'mercearia', ferreiro: 'serralheria',
    ORDEM: ['catraca', 'banca_turco', 'cobranca', 'quadro_luz', 'pagina_1', 'beco_gato', 'muamba', 'balanca', 'caderneta_viva', 'radio', 'mao_turco', 'caixa_forte', 'favor_marmita', 'favor_devedor', 'favor_cobrador', 'radio_pirata', 'galeria_m1', 'galeria_porta', 'galeria_m2', 'pagina_3', 'galeria_m3', 'pagina_2', 'deposito_1', 'deposito_2', 'barraca_1', 'barraca_2', 'mercadao_achado', 'barraca_3', 'barraca_4', 'barraca_5', 'barraca_6', 'mercadao_m2', 'livro_caixa', 'rinha_apostas', '__chefe'],
    NIVEL: { catraca: 22, cobranca: 23, beco_gato: 25, balanca: 26, caderneta_viva: 26, mao_turco: 27, caixa_forte: 28, galeria_m1: 21, galeria_m2: 22, galeria_m3: 23, deposito_1: 30, deposito_2: 31, barraca_1: 30, barraca_2: 30, barraca_3: 31, barraca_4: 31, barraca_5: 31, barraca_6: 32, mercadao_m2: 31, __chefe: 33 },
    REP: {},
    FARM: ['rinha_apostas', 'barraca_2', 'barraca_1', 'deposito_2', 'deposito_1', 'galeria_m3', 'galeria_m2', 'galeria_m1', 'caixa_forte', 'mao_turco', 'caderneta_viva', 'balanca', 'beco_gato', 'cobranca', 'catraca'],
  },
  // Baixada (data/cenas/baixada/*.js, 30/11/2026): sem muro; o chefe abre pela história (folgados → café → velho).
  baixada: {
    label: /baixada/i, tunel: '__sem_tunel', tunelAberto: '__nunca', fimLojas: '__nunca', inicio: 'veio',
    descanso: 'birosca', descanso2: 'birosca_2', posMuro: '__nunca', agiota: 'taxa_fixa',
    lojaAntes: 'deposito', lojaDepois: 'deposito', ferreiro: null,
    ORDEM: ['veio', 'folgado_1', 'folgado_2', 'caixa_trilho', 'folgado_3', 'folgado_4', 'folgado_5', 'folgado_final', 'dona_cida', 'veio_cafe', 'informante_vila', 'rinha_trilho', '__chefe'],
    NIVEL: { folgado_1: 34, folgado_2: 36, folgado_3: 38, folgado_4: 41, folgado_5: 43, folgado_final: 34, __chefe: 46 },
    REP: {},
    FARM: ['rinha_trilho', 'folgado_5', 'folgado_4', 'folgado_3', 'folgado_2', 'folgado_1'],
  },
  // Vila (data/cenas/vila/*.js, território 4): prédio vertical. Térreo livre; o Bloco A
  // abre batendo o Cadeado e cada andar abre batendo quem segura o patamar (subida pela
  // escada; o elevador é atalho opcional). Chefe Ferrugem na cobertura (10º andar).
  // Laje (território 7, o FINAL): rua → sala de costura (6 salas) → topo (2 fases + O Retalho).
  laje: {
    label: /laje/i, tunel: '__sem_tunel', tunelAberto: '__nunca', fimLojas: '__nunca', inicio: 'ultima_guarda',
    descanso: 'birosca_laje', descanso2: 'birosca_laje', posMuro: '__nunca', agiota: 'ponto_da_laje',
    lojaAntes: 'loja_laje', lojaDepois: 'loja_laje', ferreiro: 'alfaiataria',
    ORDEM: ['ultima_guarda','revanche_carvao','fiapo','revanche_cobrador','agulha','revanche_fura_bucho','linha_reta','revanche_ferrugem','revanche_zefa','costura_fina','tesoura','corte_certo','revanche_contador','fase_costura','fase_colcha','__chefe'],
    NIVEL: { ultima_guarda: 86, revanche_carvao: 87, fiapo: 88, revanche_cobrador: 89, agulha: 90, revanche_fura_bucho: 91, linha_reta: 92, revanche_ferrugem: 93, revanche_zefa: 94, costura_fina: 95, tesoura: 97, corte_certo: 98, revanche_contador: 98, fase_costura: 98, fase_colcha: 99, __chefe: 99 },
    REP: {}, FARM: ['rinha_laje_topo','ultima_guarda'],
  },
  alto: {
    label: /alto/i, tunel: '__sem_tunel', tunelAberto: '__nunca', fimLojas: '__nunca', inicio: 'porta_aco',
    descanso: 'birosca_alto', descanso2: 'birosca_alto', posMuro: '__nunca', agiota: 'divida_do_alto',
    lojaAntes: 'emporio', lojaDepois: 'emporio', ferreiro: 'ferraria_alto',
    ORDEM: ['porta_aco','sala_fechada','cinco_verme','cinco_presa','cinco_engrenagem','cinco_quase','cinco_quarto','roda','formacao_completa','mesa_dos_cinco','favor_devido','jogo_porrinha','jogo_bilhar','__chefe'],
    NIVEL: { porta_aco: 73, sala_fechada: 74, cinco_verme: 75, cinco_presa: 76, cinco_engrenagem: 77, cinco_quase: 78, cinco_quarto: 79, roda: 80, formacao_completa: 82, favor_devido: 83, __chefe: 85 },
    REP: {}, FARM: ['rinha_alto','sala_fechada','porta_aco'],
  },
  morro: {
    label: /morro/i, tunel: '__sem_tunel', tunelAberto: '__nunca', fimLojas: '__nunca', inicio: 'escadaria',
    descanso: 'birosca_morro', descanso2: 'birosca_morro', posMuro: '__nunca', agiota: 'fiado_da_zefa',
    lojaAntes: 'venda', lojaDepois: 'venda', ferreiro: 'serralheria_morro',
    ORDEM: ['escadaria','cupim','morador','laje_nova','posto_rojao','segunda_mae','creche','escadaria_inteira','ultima_escada','conta_do_morro','__chefe'],
    NIVEL: { escadaria: 60, cupim: 61, laje_nova: 63, posto_rojao: 65, segunda_mae: 66, escadaria_inteira: 68, ultima_escada: 69, conta_do_morro: 70, __chefe: 72 },
    REP: {}, FARM: ['rinha_morro','laje_nova','escadaria'],
  },
  vila: {
    label: /vila/i, tunel: '__sem_tunel', tunelAberto: '__nunca', fimLojas: '__nunca', inicio: 'guarita',
    descanso: 'birosca_vila', descanso2: 'dona_neide_descanso', posMuro: '__nunca', agiota: 'aluguel_vencido',
    lojaAntes: 'brecho', lojaDepois: 'brecho', ferreiro: 'oficina_zelador',
    ORDEM: ['guarita', 'portaria_fuga_1', 'varal_patio', 'cadeado', 'andar_1', 'andar_2', 'trinco', 'apto_302', 'andar_4', 'dona_neide', 'condominio', 'andar_6', 'apto_604', 'bloco_inteiro', 'goteira', 'chave_mestra', 'caixa_dagua', '__chefe'],
    NIVEL: { guarita: 47, portaria_fuga_1: 48, cadeado: 49, andar_1: 50, andar_2: 51, trinco: 52, andar_4: 53, condominio: 54, andar_6: 55, bloco_inteiro: 56, goteira: 57, chave_mestra: 58, __chefe: 59 },
    REP: {},
    FARM: ['rinha_laje', 'andar_2', 'andar_1', 'portaria_fuga_1', 'guarita'],
  },
}
const CFG = MUNDOS[MUNDO]
// Nome do mundo e do chefe pro relatório e pros marcos (antes o relatório dizia sempre Pista/Carvão).
const NOME_MUNDO = { pista: 'Pista', feira: 'Feira', baixada: 'Baixada', vila: 'Vila', morro: 'Morro', alto: 'Alto', laje: 'Laje' }[MUNDO] || MUNDO
const CHEFE = { pista: 'Carvão', feira: 'Cobrador', baixada: 'Fura-Bucho', vila: 'Ferrugem', morro: 'A Fera', alto: 'Contador', laje: 'Retalho' }[MUNDO] || 'do mundo'
const hora = () => new Date().toISOString().slice(11, 19)
const note = (m) => { const l = `[${hora()}] ${m}`; console.log(l); log.push(l) }
const marco = (m) => { marcos.push({ t: Math.round((Date.now() - T0) / 1000), m, v: typeof tempoVideo === 'function' ? tempoVideo() : '' }); note('★ ' + m); try { fs.writeFileSync(OUT + '/CAPITULOS.txt', marcos.map(x => `${x.v} ${x.m}`).join('\n')) } catch {} }
let nShot = 0
const shot = async (nome) => { const f = `${String(++nShot).padStart(3, '0')}_${nome}.png`; await page.screenshot({ path: `${OUT}/${f}` }).catch(() => {}); return f }
const bug = async (tipo, msg) => { const print = await shot('BUG_' + tipo); bugs.push({ t: Math.round((Date.now() - T0) / 1000), tipo, msg, print }); note(`⚠ BUG ${tipo}: ${msg}`) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// GRAVAR=1: MP4 1080×1920 nítido. Placa de vídeo LIGADA (Vulkan): sem ela o
// Chrome invisível desenhava 20–40 quadros/s e o boneco teleportava no vídeo. Escala real do Chrome (2,5×) + tela de
// 432×768 por CDP — o deviceScaleFactor do Playwright não chega no screencast.
const GRAVAR = Boolean(process.env.GRAVAR)
const MULTIDAO = MUNDO !== 'pista' || Boolean(process.env.MULTIDAO)
// Fecha Chrome de execução anterior do bot que tenha sobrado (Isaias, 27/11/2026:
// "feche os Chromes anteriores antes de abrir um novo"). Só o Chrome do
// Playwright (perfil temporário playwright_chromiumdev_profile); o Chrome da
// porta 9222 das outras automações não é tocado.
try { execSync("pkill -f 'playwright_chromiumdev_profile'", { stdio: 'ignore' }) } catch {}
const browser = GRAVAR
  ? await chromium.launch({ channel: 'chrome', headless: true, args: ['--window-size=432,768', '--force-device-scale-factor=2.5', '--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl', ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean)] })
  : await chromium.launch({ channel: 'chrome', headless: Boolean(process.env.HEADLESS), args: ['--window-size=460,900', '--autoplay-policy=no-user-gesture-required'] })
const ctx = GRAVAR ? await browser.newContext({ viewport: null }) : await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
// Métricas de balanceamento (metricas.mjs): eventos do store → out/metricas_<mundo>.jsonl
const met = criarMetricas({ ctx, page, mundo: MUNDO, outDir: path.resolve('bot-gangues/out') })
await met.instalar(); met.inicio({ slot: SLOT })
const metTimer = setInterval(() => { met.drenar() }, 4000)
// Janela do "celular como controle" (LDI Controller, em desenvolvimento noutra sessão): o QA não usa;
// se abrir (Tab+Enter do caos cai no botão), fecha sozinho, esteja o bot andando, lutando ou num modal.
const foraTimer = setInterval(() => {
  page.evaluate(() => { const p = document.querySelector('.gcc-painel'); if (!p) return false; const b = [...p.querySelectorAll('button')].find(x => x.innerText.trim() === 'Fechar'); (b || document.querySelector('.gcc-fundo'))?.click(); return true })
    .then(f => { if (f) note('fechou a janela do celular como controle') }).catch(() => {})
}, 3000)
// Rastro das últimas ações (tecla/clique) — vai junto no bug quando algo inesperado acontece.
const rastro = []; const rastrear = m => { rastro.push(new Date().toISOString().slice(14, 22) + ' ' + m); if (rastro.length > 25) rastro.shift() }
for (const f of ['press', 'down']) { const o = page.keyboard[f].bind(page.keyboard); page.keyboard[f] = (k, ...r) => { if (!/^Arrow/.test(k) || f === 'press') rastrear(f + ' ' + k); return o(k, ...r) } }
// Tela muda no meio da ação (ex.: recrutamento → modos): sem isso o Playwright
// esperava 30 s um elemento que já sumiu. Com 8 s a exceção cai e a tela é relida.
page.setDefaultTimeout(8000)
const ignorar = /favicon|ResizeObserver|Failed to load resource.*(ipwho|analytics|gtag)/i
page.on('response', r => { const st = r.status(); if (st >= 400 && st < 500) note(`resposta ${st}: ${r.request().method()} ${r.url().replace(/apikey=[^&]+/, '').slice(0, 160)}`) })
page.on('console', async m => { if (/same key/.test(m.text()) && !globalThis.__pilhaKey) { globalThis.__pilhaKey = 1; const args = await Promise.all(m.args().map(x => x.jsonValue().catch(() => '?'))); note('pilha chave repetida: ' + JSON.stringify(args).slice(0, 1500)) }
});
page.on('console', m => { if (m.type() === 'error' && !ignorar.test(m.text())) { bugs.push({ t: Math.round((Date.now() - T0) / 1000), tipo: 'console', msg: m.text().slice(0, 500) }); console.log('⚠ BUG console: ' + m.text().slice(0, 200)) } })
page.on('pageerror', e => { bugs.push({ t: Math.round((Date.now() - T0) / 1000), tipo: 'pageerror', msg: e.message.slice(0, 500) }); note('⚠ pageerror: ' + e.message.slice(0, 160)) })

// ---------- transmissão ao vivo (Simple Browser do VS Code) ----------
const clientes = new Set()
let ultimoFrame = null
const enviar = (r, buf) => { r.write(`--f\r\nContent-Type: image/jpeg\r\nContent-Length: ${buf.length}\r\n\r\n`); r.write(buf); r.write('\r\n') }
const srv = http.createServer((req, res) => {
  if (req.url === '/stream') {
    res.writeHead(200, { 'Content-Type': 'multipart/x-mixed-replace; boundary=f', 'Cache-Control': 'no-cache', Connection: 'close' })
    clientes.add(res); ligarTela(); req.on('close', () => { clientes.delete(res); if (!clientes.size) desligarTela() })
    if (ultimoFrame) enviar(res, ultimoFrame)
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end('<!doctype html><title>Gangues ao vivo</title><body style="margin:0;background:#111;display:flex;justify-content:center;align-items:center;height:100vh"><img src="/stream" style="height:100vh;max-width:100vw;object-fit:contain">')
}).listen(5199)
const cdp = await ctx.newCDPSession(page)
if (GRAVAR) await cdp.send('Emulation.setDeviceMetricsOverride', { width: 432, height: 768, deviceScaleFactor: 0, mobile: false })
cdp.on('Page.screencastFrame', f => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  ultimoFrame = Buffer.from(f.data, 'base64'); for (const r of clientes) enviar(r, ultimoFrame)
})
// Captura contínua só quando grava ou quando alguém abre o AO VIVO (senão é CPU à toa).
let telaLigada = false
async function ligarTela() { if (telaLigada) return; telaLigada = true; await cdp.send('Page.startScreencast', GRAVAR ? { format: 'jpeg', quality: 92 } : { format: 'jpeg', quality: 70, maxWidth: 432, maxHeight: 768 }).catch(() => { telaLigada = false }) }
async function desligarTela() { if (!telaLigada || GRAVAR) return; telaLigada = false; await cdp.send('Page.stopScreencast').catch(() => {}) }
if (GRAVAR) await ligarTela()
// Gravador: 30 fps fixos pelo relógio (repete o último quadro quando a tela
// não muda), direto pro ffmpeg.
let ffmpeg = null, gravT0 = 0, quadros = 0, gravTimer = null
if (GRAVAR) {
  ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT + '/gameplay.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] })
  ffmpeg.stdin.on('error', () => {})
  gravT0 = Date.now()
  gravTimer = setInterval(() => {
    if (!ultimoFrame) return
    const devia = Math.floor((Date.now() - gravT0) / (1000 / 30))
    while (quadros < devia) { ffmpeg.stdin.write(ultimoFrame); quadros++ }
  }, 15)
  note('GRAVANDO → ' + OUT + '/gameplay.mp4')
}
const tempoVideo = () => { const t = Math.round((Date.now() - (gravT0 || T0)) / 1000); return `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
note('AO VIVO: http://localhost:5199')

// ---------- helpers de DOM ----------
const vis = async (sel) => (await page.locator(sel).filter({ visible: true }).count()) > 0
const click = async (sel, opt = {}) => { rastrear('click ' + sel + (opt.hasText ? ' ' + opt.hasText : '')); const l = page.locator(sel, opt).filter({ visible: true }).first(); if (!(await l.count())) return false; await l.click({ timeout: 3000 }).catch(() => {}); return true }

// Simon: observador no próprio navegador grava a sequência que acende
await ctx.addInitScript(() => {
  const S = window.__botSimon = { seq: [], prev: -1, fresh: true }
  setInterval(() => {
    const bs = [...document.querySelectorAll('.gang-cena-puzzle-wrap button')].filter(b => b.style.aspectRatio)
    if (bs.length !== 4) { S.seq = []; S.prev = -1; S.fresh = true; return }
    const dis = bs[0].disabled, lit = bs.findIndex(b => (b.style.transform || '').includes('1.05'))
    if (dis) { if (lit >= 0 && S.prev < 0) { if (S.fresh) { S.seq = []; S.fresh = false } S.seq.push(lit) } S.prev = lit } else { S.fresh = true; S.prev = -1 }
  }, 30)
})

// LDI Controller (outra sessão, ainda não publicado): o botão flutuante "Celular como controle"
// cobre o "Segue na quebrada" do resultado da luta no servidor local. Escondido só no bot.
await ctx.addInitScript(() => {
  const css = '.gcc-abrir,.gcc-pilula{display:none!important}'
  const por = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', por); else por()
})

// ---------- planejador (usa o motor de colisão do jogo) ----------
async function instalarPlanejador() {
  await page.evaluate(async (mundo) => {
    const M = await import('/src/pages/games/Gangues/engine/ganguesCenaMotor.js')
    const C = await import(`/src/pages/games/Gangues/data/cenas/${mundo}/index.js`)
    const H = await import('/src/pages/games/Gangues/data/cenas/cenaHelpers.js')
    const X = await import('/src/pages/games/Gangues/data/ganguesCharacters.js')
    const L = await import('/src/pages/games/Gangues/data/ganguesLoadout.js')
    const E = await import('/src/pages/games/Gangues/data/ganguesEquip.js')
    const CENA = C['CENA_' + mundo.toUpperCase()]
    window.__botAmb = () => {
      const st = window.__ganguesStore.getState()
      const prog = { resolvidos: {}, revelados: {}, boss: false, ...(st.cenaProgresso?.[mundo] || {}) }
      const local = prog.posicao?.local || null
      const baseFeita = H.portaoAberto(CENA, prog.resolvidos)
      const amb = M.montarAmbiente(CENA, local, prog, baseFeita, Boolean(prog.boss), st.storyProgress?.__flags || {})
      return { amb, prog, local, baseFeita, st }
    }
    window.__botMontarRua = (prog, baseFeita, st) => M.montarAmbiente(CENA, null, prog, baseFeita, Boolean(prog.boss), st.storyProgress?.__flags || {})
    window.__botPos = () => { const el = document.querySelector('.gang-world-player'); return el && { x: Math.round(parseFloat(el.style.left)), y: Math.round(parseFloat(el.style.top)) } }
    const achar = (amb, id) => amb?.alvos.find(a => id === '__chefe' ? a.ehChefe : a.id === id)
    window.__botEstado = () => {
      const { amb, prog, local, baseFeita, st } = window.__botAmb()
      const time = st.activeParty.length ? st.activeParty : st.roster
      const membros = time.map(m => {
        // PV máximo COM equipamento (peça dá PV fixo) — sem isso a vida passava de 100%.
        const eff = E.getGanguesAttributesWithEquip(m.attributes)
        const r = L.getGanguesResources(m.combat_path, eff?.PV ?? m.attributes?.PV, eff?.PM ?? m.attributes?.PM)
        const pv = Math.min(r.pvMax, m.attributes?.pv_atual ?? r.pvMax)
        const bonus = ['A', 'H', 'D'].reduce((s, k) => s + Math.max(0, (Number(eff?.[k]) || 0) - (Number(m.attributes?.[k]) || 0)), 0)
        return { nome: m.sheet_name, nivel: (X.getGanguesLevelFromXp ? X.getGanguesLevelFromXp(m.xp_total ?? 0) : m.level) + bonus, bonusEquip: bonus, pv, pvMax: r.pvMax }
      })
      return {
        local, baseFeita, boss: Boolean(prog.boss), resolvidos: Object.keys(prog.resolvidos || {}), revelados: Object.keys(prog.revelados || {}),
        grana: st.grana, rep: st.rep, divida: st.storyProgress?.__birosca?.divida || 0,
        membros, nivel: Math.round(membros.reduce((s, m) => s + m.nivel, 0) / Math.max(1, membros.length)),
        pvFrac: Math.min(...membros.map(m => m.pvMax ? m.pv / m.pvMax : 1)),
        alvos: (amb?.alvos || []).map(a => ({ id: a.ehChefe ? '__chefe' : a.id, estado: a.estado, porta: a.ehPorta ? a.interId : null })),
      }
    }
    // onde mora um POI: rua (null) ou {inter, comodo}
    window.__botLocalizar = (id) => {
      let achou = null
      for (const [inter, def] of Object.entries(CENA.interiores || {})) (def.comodos || []).forEach((c, i) => { (c.pois || []).forEach(pd => { if (!achou && (pd.ref || pd.poi?.id) === id) achou = { inter, comodo: i } }) })
      return achou
    }
    window.__botPlano = (alvoId) => {
      const { amb } = window.__botAmb(); const alvo = achar(amb, alvoId)
      if (!alvo) return { erro: 'alvo não visível: ' + alvoId }
      if (alvo.estado === 'trancado' && !alvo.ehPassagem) return { erro: 'trancado: ' + alvoId }
      const W = amb.world || M.WORLD, ini = window.__botPos()
      if (!ini) return { erro: 'sem jogador' }
      const outros = amb.alvos.filter(a => a !== alvo && a.zona && (a.estado === 'disponivel' || a.repetivel))
      const livre = p => !outros.some(a => M.insideZone(p, a.zona))
      const meta = p => M.insideZone(p, alvo.zona) && (window.__botExclusivo === false || livre(p))
      if (meta(ini)) return { moves: [] }
      const key = p => p.x + ',' + p.y, prev = new Map([[key(ini), null]]), fila = [ini]
      const D = [[1, 0, 'ArrowRight'], [-1, 0, 'ArrowLeft'], [0, 1, 'ArrowDown'], [0, -1, 'ArrowUp']]
      while (fila.length) {
        const p = fila.shift()
        if (meta(p)) { const moves = []; let k = key(p); while (prev.get(k)) { const [pk, m] = prev.get(k); moves.unshift(m); k = pk } return { moves } }
        for (const [dx, dy, m] of D) {
          const q = M.stepPlayer(p, dx, dy, amb.gateAtivo, amb.colliders, W)
          if (q === p || prev.has(key(q))) continue
          prev.set(key(q), [key(p), m]); fila.push(q)
        }
        if (prev.size > 60000) break
      }
      if (window.__botExclusivo !== false) { window.__botExclusivo = false; const r = window.__botPlano(alvoId); window.__botExclusivo = true; return r }
      return { erro: 'sem caminho: ' + alvoId, semCaminho: true }
    }
    // Caminho livre até o ponto alcançável mais perto de (x,y) — pra encostar
    // num NPC que está do outro lado de um obstáculo (BFS pela colisão do jogo).
    window.__botPlanoPerto = (x, y) => {
      const { amb } = window.__botAmb(); const W = amb.world || M.WORLD, ini = window.__botPos()
      const key = p => p.x + ',' + p.y, prev = new Map([[key(ini), null]]), fila = [ini]
      const D = [[1, 0, 'ArrowRight'], [-1, 0, 'ArrowLeft'], [0, 1, 'ArrowDown'], [0, -1, 'ArrowUp']]
      let melhor = ini, dMelhor = Math.hypot(ini.x - x, ini.y - y)
      while (fila.length && prev.size < 20000) {
        const p = fila.shift(); const d = Math.hypot(p.x - x, p.y - y)
        if (d < dMelhor) { melhor = p; dMelhor = d }
        for (const [dx, dy, m] of D) { const q = M.stepPlayer(p, dx, dy, amb.gateAtivo, amb.colliders, W); if (q === p || prev.has(key(q))) continue; prev.set(key(q), [key(p), m]); fila.push(q) }
      }
      const moves = []; let k = key(melhor); while (prev.get(k)) { const [pk, m] = prev.get(k); moves.unshift(m); k = pk }
      return { moves, dist: Math.round(dMelhor) }
    }
  }, MUNDO)
}
const estado = () => page.evaluate(() => window.__botEstado())

// ---------- modais / telas por cima da cena ----------
let objetivo = null, escolheu = false
// [padrão principal, ...padrões intermediários] — só o principal conta como "escolheu"
const ESCOLHA = {
  sinal: [/Aperta/i], oficina: [/sucata|peça/i],
  descanso: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i], descanso_2: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
  agiota: [/paga/i], juro_alto: [/paga/i],
  livro_caixa: [/l[eê]/i],
  veio: [/ouve/i], veio_cafe: [/entrega/i], dona_cida: [/pega/i], informante_vila: [/ouve/i],
  birosca: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i], birosca_2: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
  informante: [/pergunt/i],
  __chefe: [/encar|briga|bora|cola|parte/i],
  pensao: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i], pensao_2: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
  banca_turco: [/n[ãa]o paga|nem/i], favor_devedor: [/convenc|papo|conversa/i], radio: [/entrega|consert/i], radio_pirata: [/escut|ouv/i],
  // Vila
  birosca_vila: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i], dona_neide_descanso: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
  aluguel_vencido: [/paga/i], dona_neide: [/pega/i], informante_morro: [/recebe|recado/i], vizinho: [/ouve|escut/i],
  aval_morro_pista: [/paga/i], aval_morro_feira: [/entrega/i], aval_morro_baixada: [/entrega/i],
  cinco_verme: [/porrada/i], cinco_presa: [/porrada/i], cinco_engrenagem: [/porrada/i], cinco_quase: [/porrada/i], cinco_quarto: [/porrada/i], informante_laje: [/recebe/i],
  linha_pista: [/corta/i], linha_feira: [/corta/i], linha_baixada: [/corta/i], linha_vila: [/corta/i], linha_morro: [/corta/i], linha_alto: [/corta/i],
  birosca_laje: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
  birosca_alto: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
  morador: [/ouve/i], creche: [/ouve/i], informante_alto: [/recebe/i], birosca_morro: [[/Recuperar com o caído/i, /Descansar/i], /Só quer|informa/i],
}
const FALTA_ITEM = { radio: [15, 3, 'balanca'] }
async function tratarModal() {
  if (await vis('.gang-menu__painel')) { await page.locator('.gang-menu__fechar').first().click({ timeout: 1500 }).catch(() => {}); return 'menu' }
  // Bolsa aberta fora de hora (o caos amassou a tecla "i"): fecha pelo X.
  if (await vis('.gang-bag-row')) { if (await vis('.gang-cena-enc-x')) await click('.gang-cena-enc-x'); else await page.keyboard.press('Escape'); await sleep(400); return 'bolsa' }
  // Janela por cima do relatório (subiu de nível, prêmio de reputação): fecha antes, senão o clique no relatório bate nela.
  { const ok = page.locator('.gang-progression-prompt__confirm').filter({ visible: true }).last(); if (await ok.count()) { await ok.click({ timeout: 2000 }).catch(async () => { await page.keyboard.press('Enter') }); await sleep(400); return 'levelup' } }
  if (await vis('.gang-dados-rodada__ok')) { await click('.gang-dados-rodada__ok'); return 'combate' }
  // Rinha: a luta segue sozinha no automático; de 10 em 10 s confere o nível e, batida a meta, sai pelo "Sair da rinha".
  if (rinhaMeta && /^rinha/.test(objetivo || '')) {
    if (Date.now() - rinhaCheck > 10000) {
      rinhaCheck = Date.now(); const s = await estado().catch(() => null)
      if (s && s.nivel !== rinhaNivelVisto) { rinhaNivelVisto = s.nivel; rinhaNivelDesde = Date.now() }
      const noTeto = Date.now() - rinhaNivelDesde > 20 * 60e3
      if (noTeto && !rinhaSair) { rinhaTeto = s?.nivel || 0; note(`rinha: nível parado em ${s?.nivel} há 20 min — teto da rinha, vai farmar em outro lugar`) }
      if (s && (s.nivel >= rinhaMeta || noTeto || Date.now() - rinhaDesde > 40 * 60e3) && !rinhaSair) { rinhaSair = true; note(`rinha: meta batida (nível ${s.nivel}/${rinhaMeta}) — saindo na próxima tela`) }
    }
    const sair = page.locator('button', { hasText: /Sair da rinha/i }).filter({ visible: true }).first()
    if (rinhaSair && await sair.count()) { await sair.click().catch(() => {}); const s = await estado().catch(() => null); marco(`saiu da rinha: nível ${s?.nivel} em ${Math.round((Date.now() - rinhaDesde) / 60000)} min`); rinhaMeta = 0; rinhaSair = false; return 'relatorio' }
  }
  // Caiu no mapa da cidade no meio do jogo (saída do bairro): volta pro mundo certo.
  if (objetivo && await vis('.gang-world__pergunta-acoes')) { await click('.gang-world__pergunta-acoes button:not(.is-nao)'); return 'mapa' }
  if (objetivo && await vis('.gang-world__map')) { await bug('saiu_bairro', 'foi parar no mapa da cidade andando até ' + objetivo + ' | rastro: ' + rastro.join(' · ')); await click('button.gang-world__region-label', { hasText: CFG.label }); return 'mapa' }
  { const c = await clubeTela(); if (c) return c }
  if (await vis('.gang-tip-overlay')) { if (!(await click('.gang-tip-overlay .gang-dlg-skip'))) await click('.gang-tip-next'); return 'tutorial' }
  // Cutscene do fim: assiste tocando até acabar (cada toque é um painel/fala).
  if (await vis('.gang-cut')) { await page.locator('.gang-cut__pagina').click({ timeout: 1500 }).catch(() => {}); await sleep(700); return 'cutscene' }
  if (await vis('.gang-dlg-skip')) { await click('.gang-dlg-skip'); return 'dialogo' }
  if (await vis('.gang-multidao-prompt-btn')) { await click(MULTIDAO ? '.gang-multidao-prompt-btn--sim' : '.gang-multidao-prompt-btn:not(.gang-multidao-prompt-btn--sim)'); if (MULTIDAO) marco('briga em multidão: aceitou'); return 'multidao' }
  if (await vis('.gang-report-primary')) {
    const s = await estado().catch(() => null)
    if (s?.boss) return 'fim'
    // Rinha: luta atrás de luta até o nível pedido (ou 60 lutas, teto da rinha) — aí "sair".
    if (rinhaMeta && /^rinha/.test(objetivo || '')) {
      rinhaLutas++
      if ((s && s.nivel >= rinhaMeta) || rinhaLutas >= 60) {
        marco(`saiu da rinha: nível ${s?.nivel} depois de ${rinhaLutas} lutas`); rinhaMeta = 0
        const sair = page.locator('.gang-report-secondary', { hasText: /sai|vaza|fora|segue/i }).last()
        if (await sair.count()) { await sair.click().catch(() => {}); return 'relatorio' }
      } else { if (rinhaLutas % 10 === 0) note(`rinha: ${rinhaLutas} lutas, nível ${s?.nivel}/${rinhaMeta}`); const prox = page.locator('button', { hasText: /pr[óo]xima/i }).first(); if (await prox.count()) { await prox.click().catch(() => {}); return 'relatorio' } }
    }
    // Relatório da rinha sem meta ativa: o botão principal é "Próxima luta" — sai.
    if (!rinhaMeta) { const sair = page.locator('button', { hasText: /Sair da rinha/i }).filter({ visible: true }).first(); if (await sair.count()) { await sair.click().catch(() => {}); note('rinha: saiu (sem meta ativa)'); return 'relatorio' } }
    await click('.gang-report-primary'); return 'relatorio'
  }
  if (await vis('.gloja')) { await comprar(); return 'loja' }
  if (await vis('.gang-combat')) { await lutar(); return 'combate' }
  if (await vis('.gang-jogo')) { await jogoContador(); return 'jogo' }
  if (await vis('.gang-cena-puzzle-wrap .puzzle-decoder-range')) { await decoder(); return 'puzzle' }
  if (await vis('.gang-cena-puzzle-wrap .puzzle-stealth-grid')) { await infiltracao(); return 'puzzle' }
  if (await vis('.gang-cena-puzzle-wrap .puzzle-dpad')) { await labirinto(); return 'puzzle' }
  if (await vis('.gang-cena-puzzle-wrap')) { await simon(); return 'puzzle' }
  // Carta da treta (cartão do encontro com o bando): encarar é o botão principal.
  if (await vis('.gang-cena-modal .gdlg-card--treta')) { await click('.gang-cena-modal .gdlg-card--treta .gdlg-btn--go'); return 'modal-go' }
  if (await vis('.gang-cena-modal .gdlg-btn')) { await escolherPapo(); return 'papo' }
  { const go = page.locator('.gang-cena-modal button', { hasText: /partiu porrada|encarar|encara\b/i }).filter({ visible: true }).first(); if (await go.count()) { await go.click().catch(() => {}); return 'modal-go' } }
  if (await vis('.gang-cena-modal .gang-cena-btn--go, .gang-cena-modal .rua .is-principal')) { await click('.gang-cena-modal .gang-cena-btn--go, .gang-cena-modal .rua .is-principal'); return 'modal-go' }
  if (await vis('.gang-cena-modal')) { if (!(await click('.gang-cena-modal .gdlg-close')) && !(await click('.gang-cena-modal .gang-cena-enc-x, .gang-cena-modal .rua-x'))) await page.keyboard.press('Escape'); return 'modal-fechar' }
  return null
}
async function escolherPapo() {
  const btns = page.locator('.gang-cena-modal .gdlg-btn:not([disabled])').filter({ visible: true })
  const n = await btns.count(); if (!n) { await click('.gang-cena-modal .gdlg-close'); return }
  const textos = await btns.allInnerTexts()
  if (clubeModo && objetivo === CFG.agiota) {
    const k = textos.findIndex(t => /^\s*Topar/i.test(t)) >= 0 ? textos.findIndex(t => /^\s*Topar/i.test(t)) : textos.findIndex(t => /Clube da Luta/i.test(t))
    if (k >= 0) { note(`papo [${objetivo}] → "${textos[k].trim().slice(0, 50)}" (Clube)`); escolheu = true; await btns.nth(k).click().catch(() => {}); return }
  }
  const pads = ESCOLHA[objetivo] || []
  let i = -1, principal = false
  if (!escolheu) {
    const prim = pads.length ? [].concat(pads[0]) : []
    if (!prim.length) i = 0
    for (const re of prim) { if (i < 0) i = textos.findIndex(t => re.test(t)) }
    principal = i >= 0
    for (let k = 1; i < 0 && k < pads.length; k++) i = textos.findIndex(t => pads[k].test(t))
  }
  if (i < 0) {
    i = textos.findIndex(t => /continua|segue|fechar|valeu|sair|bora|ok|\bpegar$/i.test(t))
    if (i < 0) { await click('.gang-cena-modal .gdlg-close'); return }
  }
  note(`papo [${objetivo}] → "${textos[i].trim().slice(0, 50)}"`)
  if (principal) escolheu = true
  await btns.nth(i).click().catch(() => {})
}
// ---------- Clube da Luta (clube/GanguesClube*.jsx) ----------
// Endividado sem grana pra pagar: o jogador vai no agiota, "▸ O Clube da Luta" →
// "Topar", e vence as 3 rondas — a vitória na ronda 3 QUITA a dívida inteira.
let clubeModo = false, clubeAjeites = 0, clubeRondasVistas = 0
async function clubeTela() {
  if (!clubeModo && !(await vis('.gang-clube, .gang-clube-cena'))) return null
  // Cutscene do sequestro: toca até arrancarem o saco.
  if (await vis('.gang-clube-venda')) { await click('.gang-clube-venda'); await sleep(500); return 'clube-venda' }
  // Saguão: sobe até a porta da roda (spawn 170,420 → porta 130..210 × 40..84) e "ENTRAR NA RODA".
  if (await vis('.gang-clube-sala')) {
    if (await page.locator('.gang-world-interagir:not([disabled])').count()) { marco('Clube: entrou na roda'); await click('.gang-world-interagir'); await sleep(800); return 'clube-saguao' }
    await page.keyboard.down('ArrowUp'); await sleep(1200); await page.keyboard.up('ArrowUp'); return 'clube-saguao'
  }
  // Sala entre rondas: decide o ajeite.
  if (await vis('.gang-clube-cena--sala')) {
    const seguir = page.locator('.gang-clube-cena-btn:not(.gang-clube-cena-btn--ajeite):not(.gang-clube-cena-btn--sair):not([disabled])').first()
    if (!(await seguir.count())) { await sleep(400); return 'clube-sala' }   // ainda no "impacto"
    const s = await estado()
    const ronda = Number(await page.evaluate(() => window.__ganguesStore.getState().storyTarget?.clubeRonda).catch(() => 0)) || 0
    const pvMedio = s.membros.reduce((t, m) => t + (m.pvMax ? m.pv / m.pvMax : 1), 0) / Math.max(1, s.membros.length)
    const caidos = s.membros.filter(m => m.pv <= 0).length
    // Regra: vencer a ronda 3 zera a dívida com ou sem ajeite — o ajeite (cura + dívida ×2)
    // só pesa se PERDER depois. Então: tropa inteira → vai assim (não arrisca dobrar à toa);
    // alguém caído ou vida média < 60% → ajeita, porque perder aí é o risco maior.
    const ajeitar = (caidos > 0 || pvMedio < 0.6) && await page.locator('.gang-clube-cena-btn--ajeite:not([disabled])').count()
    marco(`Clube: venceu a ronda ${ronda}/3 — pv médio ${Math.round(pvMedio * 100)}%, ${caidos} caído(s), dívida ${s.divida} → ${ajeitar ? `ACEITA o ajeite (dívida vira ${s.divida * 2}; só fica se perder)` : 'segue sem ajeite'}`)
    clubeRondasVistas = ronda
    if (ajeitar) { clubeAjeites++; await click('.gang-clube-cena-btn--ajeite') } else await seguir.click().catch(() => {})
    await sleep(800); return 'clube-sala'
  }
  // Fuga (só se vazar): "Voltar".
  if (await vis('.gang-clube-cena')) { const b = page.locator('.gang-clube-cena-btn').filter({ visible: true }).first(); if (await b.count()) await b.click().catch(() => {}); await sleep(500); return 'clube-resultado' }
  return null
}
let clubeBloqueadoAte = { ciclo: 0, nivel: 0 }
async function irAoClube(s) {
  marco(`Clube da Luta: dívida ${s.divida}, grana ${s.grana} (não paga) — vai no agiota (${CFG.agiota}) topar as 3 rondas · nível ${s.nivel}, pv ${Math.round(s.pvFrac * 100)}%`)
  clubeModo = true; clubeAjeites = 0; clubeRondasVistas = 0
  await shot('clube_antes')
  let r
  try { r = await fazer(CFG.agiota, 'Clube da Luta') } finally { clubeModo = false }
  const d = await estado()
  await shot('clube_depois')
  if (d.divida === 0) { marco(`CLUBE VENCIDO: dívida ${s.divida} → 0 (quitada) · grana ${s.grana} → ${d.grana} · ${clubeAjeites} ajeite(s)`); return true }
  if (!clubeRondasVistas && d.divida <= s.divida) { await bug('clube', `não conseguiu entrar no Clube pelo agiota (fazer → ${r}); dívida ${s.divida} → ${d.divida}`) }
  marco(`Clube PERDIDO (passou da ronda ${clubeRondasVistas}): dívida ${s.divida} → ${d.divida} · ${clubeAjeites} ajeite(s) — volta ao farm`)
  return false
}

let ultimoAtaque = 0, autoTentado = false, lutaDesde = 0
async function lutar() {
  // Ficha de lutador aberta por cima da luta: fecha.
  if (await vis('.gang-ficha-modal')) { await page.locator('.gang-ficha-modal').first().click({ position: { x: 5, y: 5 } }).catch(() => {}); await page.keyboard.press('Escape').catch(() => {}); await sleep(300); return }
  // Luta empacada (ninguém tira dano) passou de 5 min: o jogador mete o pé.
  if (!lutaDesde) lutaDesde = Date.now()
  if (Date.now() - lutaDesde > 5 * 60e3) { const pe = page.locator('button', { hasText: /mete o p[ée]/i }).filter({ visible: true }).first(); if (await pe.count()) { await pe.click().catch(() => {}); await sleep(600); await click('button', { hasText: /fugir pra rua|sair pro menu|sim|confirm/i }); marco('luta empacada há 5 min: meteu o pé'); lutaDesde = 0; return } }
  // Resumo da rodada da multidão ("RODADA · N GOLPES" → Continuar)
  const cont = page.locator('.gang-dados-rodada__ok').filter({ visible: true }).first()
  if (await cont.count()) { await cont.click().catch(() => {}); await sleep(300); return }
  if (await vis('.gang-mdao__avancar')) {
    if (await page.locator('.gang-mdao__avancar:not([disabled])').count()) await click('.gang-mdao__avancar')
    return
  }
  // O automático fica salvo de uma luta pra outra: se a bolinha já está no automático (.gang-orb--auto),
  // não tenta o Ajustar de novo (antes dava 'botão Ajustar não apareceu' em toda luta depois da 1ª).
  if (!autoTentado && await vis('button.gang-orb--auto')) autoTentado = true
  if (!autoTentado && await vis('button.gang-orb')) {
    autoTentado = true
    const orb = page.locator('button.gang-orb').first()
    const bb = await orb.boundingBox().catch(() => null)
    if (bb) { await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await sleep(80); await page.mouse.up() }
    await sleep(400)
    // Ajustar primeiro (liga "usar poção" de vida e de PM), depois liga o automático — o jogador faz assim pra deixar upando na rinha.
    if (await click('.gang-orb-ajustar')) {
      await sleep(600); await click('.gang-tip-overlay .gang-dlg-skip'); await sleep(300)
      for (const sel of ['.gang-orb-pocao:not(.gang-orb-pocao--pm)', '.gang-orb-pocao--pm']) { const b = page.locator(sel + ':not(.is-on)').first(); if (await b.count()) { await b.click().catch(() => {}); marco('automático: ligou ' + (sel.endsWith('pm') ? 'poção de PM' : 'poção de vida')) } }
    } else note('automático: botão Ajustar não apareceu')
    if (await click('.gang-orb-auto')) { await sleep(400); await click('.gang-tip-overlay .gang-dlg-skip'); note('combate no automático') }

    await page.keyboard.press('Escape').catch(() => {})
  }
  if (caos && Math.random() < CAOS * 0.05) { note('🌀 caos na luta: teclas'); for (const k of ['Escape', '1', '9', 'Tab', 'Enter', 'Escape', 'i', 'm', 'Escape']) { await page.keyboard.press(k).catch(() => {}); await sleep(80) } }
  if (Date.now() - ultimoAtaque > 700) { ultimoAtaque = Date.now(); await page.keyboard.press('a').catch(() => {}) }
}
let lojaFeita = false
let preparouTopo = false
// Loja (as duas: a do Zé da Lojinha, antes do muro, e a de equipamento, depois).
// Testa o máximo da loja como um jogador que quer ver tudo: 2 de cada
// consumível e toda peça que ainda não tem, equipando cada uma num membro
// diferente — sempre guardando RESERVA de grana pro descanso.
const RESERVA = 120
const grana = () => page.evaluate(() => window.__ganguesStore.getState().grana)
let equipVez = 0
async function comprar() {
  if (lojaFeita) { await click('.gang-loja-det__x'); await click('.gloja__sair'); return }
  lojaFeita = true
  const comprados = []
  const abas = await page.locator('.gloja__cats [role=tab]').count() || 1
  for (let a = 0; a < abas; a++) {
    if (abas > 1) { await page.locator('.gloja__cats [role=tab]').nth(a).click().catch(() => {}); await sleep(400) }
    const n = await page.locator('.gloja-item').count()
    // item de missão (válvula) primeiro: com pouca grana, é o que o jogador compraria
    const nomes = await page.$$eval('.gloja-item', els => els.map(e => e.querySelector('strong')?.innerText || '')).catch(() => [])
    const ordem = [...Array(n).keys()].sort((a, b) => /V[ÁA]LVULA/i.test(nomes[b] || '') - /V[ÁA]LVULA/i.test(nomes[a] || ''))
    for (const i of ordem) {
      const it = page.locator('.gloja-item').nth(i)
      const meta = await it.locator('.gloja-item__meta').innerText().catch(() => '')
      const nome = (await it.locator('strong').first().innerText().catch(() => '?')).trim()
      const ehEquip = /nív|nivel|nível/i.test(meta)
      const precoTxt = await it.locator('.gloja-preco').first().innerText().catch(() => '')
      const preco = Number((precoTxt.match(/\d[\d.]*/) || ['0'])[0].replace(/\./g, '')) || 0
      if (!ehEquip) {
        const tem = Number((meta.match(/(?:tens|tem)\s*(\d+)/i) || [0, 0])[1])
        // cura é o que segura chefe: o jogador enche a bolsa de poção de HP/PM
        const alvo = /V[ÁA]LVULA/i.test(nome) ? 3 : /PO[ÇC][ÃA]O DE (HP|MP)|PO[ÇC][ÃA]O DE PM/i.test(nome) ? 20 : 8
        for (let k = tem; k < alvo; k++) {
          if ((await grana()) - preco < RESERVA) break
          if (!(await it.locator('.gloja-preco:not([disabled])').count())) break
          await it.locator('.gloja-preco').first().click().catch(() => {}); comprados.push(nome); await sleep(300)
        }
        continue
      }
      if (/tens \d|você tem|tem \d/i.test(meta) && !/não tens|nao tens/i.test(meta)) continue
      if ((await grana()) - preco < RESERVA) continue
      await it.locator('.gloja-item__info').click().catch(() => {}); await sleep(500)
      const cand = page.locator('.gloja-ficha__quem .gang-bagq-cand__btn:not([disabled])')
      const nc = await cand.count()
      if (nc) { await cand.nth(equipVez++ % nc).click().catch(() => {}); comprados.push(nome + ' (equipado)'); await sleep(500) }
      if (await vis('.gang-loja-det__x')) await click('.gang-loja-det__x')
      await sleep(250)
    }
  }
  marco('loja: ' + (comprados.length ? comprados.join(', ') : 'nada comprado'))
  await vender()
  await click('.gloja__sair')
}

// Vende o que sobra (sucata, drop repetido): 1 de cada item com 3 ou mais, conferindo se a grana entrou.
async function vender() {
  const modos = page.locator('.gloja__modo'); if ((await modos.count()) < 2) return
  await modos.nth(1).click().catch(() => {}); await sleep(500)
  const vendidos = []
  const abas = await page.locator('.gloja__cats [role=tab]').count() || 1
  for (let a = 0; a < abas; a++) {
    if (abas > 1) { await page.locator('.gloja__cats [role=tab]').nth(a).click().catch(() => {}); await sleep(400) }
    const linhas = page.locator('.gloja-item--venda')
    for (let i = 0; i < await linhas.count(); i++) {
      const l = linhas.nth(i)
      const meta = await l.locator('.gloja-item__meta').innerText().catch(() => '')
      const qtd = Number((meta.match(/(\d+)/) || [])[1] || 0); if (qtd < 3) continue
      const nome = (await l.locator('strong').innerText().catch(() => '?')).trim()
      if (/V[ÁA]LVULA|COBRE|P[ÁA]GINA|PO[ÇC][ÃA]O|XAROPE|ENERG|GUARAN/i.test(nome)) continue // item de missão / consumível de luta: jogador guarda
      const antes = await grana()
      await l.locator('.gloja-preco--venda').first().click().catch(() => {}); await sleep(400)
      const depois = await grana()
      if (depois > antes) vendidos.push(`${nome} (+${depois - antes})`)
      else await bug('venda', `vendeu ${nome} e a grana não subiu (${antes} → ${depois})`)
    }
  }
  marco('vendeu: ' + (vendidos.length ? vendidos.join(', ') : 'nada'))
  await modos.nth(0).click().catch(() => {}); await sleep(300)
}
// Usa poção pela mochila (fora da luta) — testa o uso de item.
async function usarBolsa() {
  if (!(await cenaLivre())) return false
  await page.keyboard.press('i'); await sleep(700)
  let usou = false
  const usar = page.locator('.gang-bag-usar').first()
  if (await usar.count()) {
    const nome = (await page.locator('.gang-bag-row').filter({ has: usar }).first().innerText().catch(() => '')).split('\n')[0]
    await usar.click().catch(() => {}); await sleep(400)
    const alvos = page.locator('.gang-bag-alvo:not([disabled])')
    let alvo = alvos.first(), pior = 2
    for (const a of await alvos.all()) { const m = (await a.innerText().catch(() => '')).match(/(\d+)\/(\d+)/); const f = m ? +m[1] / +m[2] : 1; if (f < pior) { pior = f; alvo = a } }
    if (await alvo.count()) { await alvo.click().catch(() => {}); await sleep(500); usou = true; marco('usou item fora da luta: ' + nome) }
  }
  if (await vis('.gang-cena-enc-x')) await click('.gang-cena-enc-x'); else await page.keyboard.press('Escape')
  await sleep(400)
  return usou
}
// Decodificador: o alvo de cada canal fica à mostra — põe o slider nele e decodifica.
// ---------- jogos do Contador (Alto) ----------
// Porrinha: esconde 0 e chuta a média da mão dele. Bilhar: a física do jogo
// (components/cena/jogos/JogoBilhar.jsx) é determinística — o bot roda a mesma
// conta aqui, testa ângulo × força e dá a tacada que mais encaçapa.
const BIL = { W: 300, H: 480, R: 9, BORDA: 18, CACAPA: 17, ATRITO: 0.985, PARADO: 0.05, FMAX: 16 }
BIL.CACAPAS = [[BIL.BORDA, BIL.BORDA], [BIL.W - BIL.BORDA, BIL.BORDA], [BIL.BORDA, BIL.H / 2], [BIL.W - BIL.BORDA, BIL.H / 2], [BIL.BORDA, BIL.H - BIL.BORDA], [BIL.W - BIL.BORDA, BIL.H - BIL.BORDA]]
BIL.INICIO = { x: BIL.W / 2, y: BIL.H - 110 }
const bilInicio = () => [{ id: 0, ...BIL.INICIO, vx: 0, vy: 0 }, { id: 1, x: 150, y: 150, vx: 0, vy: 0 }, { id: 2, x: 150 - BIL.R - 1, y: 150 - 2 * BIL.R, vx: 0, vy: 0 }, { id: 3, x: 150 + BIL.R + 1, y: 150 - 2 * BIL.R, vx: 0, vy: 0 }]
function bilPasso(bolas) {
  const { R, W, H, BORDA, ATRITO, PARADO } = BIL; const caiu = []
  for (const b of bolas) {
    b.x += b.vx; b.y += b.vy; b.vx *= ATRITO; b.vy *= ATRITO
    if (Math.hypot(b.vx, b.vy) < PARADO) { b.vx = 0; b.vy = 0 }
    if (b.x < BORDA + R) { b.x = BORDA + R; b.vx = -b.vx * 0.85 }
    if (b.x > W - BORDA - R) { b.x = W - BORDA - R; b.vx = -b.vx * 0.85 }
    if (b.y < BORDA + R) { b.y = BORDA + R; b.vy = -b.vy * 0.85 }
    if (b.y > H - BORDA - R) { b.y = H - BORDA - R; b.vy = -b.vy * 0.85 }
  }
  for (let i = 0; i < bolas.length; i++) for (let j = i + 1; j < bolas.length; j++) {
    const a = bolas[i], b = bolas[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy)
    if (d > 0 && d < 2 * R) {
      const nx = dx / d, ny = dy / d, sobra = (2 * R - d) / 2
      a.x -= nx * sobra; a.y -= ny * sobra; b.x += nx * sobra; b.y += ny * sobra
      const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny
      if (va - vb > 0) { const troca = va - vb; a.vx -= troca * nx; a.vy -= troca * ny; b.vx += troca * nx; b.vy += troca * ny }
    }
  }
  for (const b of bolas) if (BIL.CACAPAS.some(([cx, cy]) => Math.hypot(b.x - cx, b.y - cy) < BIL.CACAPA)) caiu.push(b.id)
  return caiu
}
function bilSimular(bolas0, vx, vy) {
  let bolas = bolas0.map(b => ({ ...b })); bolas[0].vx = vx; bolas[0].vy = vy; let branca = false
  for (let f = 0; f < 5000; f++) {
    for (const id of bilPasso(bolas)) { if (id === 0) { Object.assign(bolas[0], BIL.INICIO, { vx: 0, vy: 0 }); branca = true } else bolas = bolas.filter(b => b.id !== id) }
    if (bolas.every(b => !b.vx && !b.vy)) break
  }
  return { bolas, branca }
}
let bilEstado = null
async function bilhar() {
  const placar = await page.locator('.gang-jogo-bilhar .gang-jogo-placar').innerText().catch(() => '')
  const tac = Number((placar.match(/(\d+)\s*\/\s*\d+/) || [0, 0])[1])
  // Estado REAL da mesa: acha cada bola no canvas pela cor (a simulação sozinha desvia com o arrasto do mouse).
  const lidas = await page.evaluate(() => {
    const c = document.querySelector('.gang-jogo-mesa'); if (!c) return null
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    const cores = { 0: [244, 241, 234], 1: [245, 166, 35], 2: [255, 0, 85], 3: [24, 218, 251] }
    const acc = {}
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4
      for (const [id, [r, g, b]] of Object.entries(cores)) if (Math.abs(d[i] - r) < 14 && Math.abs(d[i + 1] - g) < 14 && Math.abs(d[i + 2] - b) < 14) { const a = acc[id] ||= { x: 0, y: 0, n: 0 }; a.x += x; a.y += y; a.n++ }
    }
    return Object.entries(acc).filter(([, a]) => a.n > 30).map(([id, a]) => ({ id: Number(id), x: a.x / a.n, y: a.y / a.n }))
  }).catch(() => null)
  if (lidas && lidas.some(b => b.id === 0)) bilEstado = lidas.sort((a, b) => a.id - b.id).map(b => ({ ...b, vx: 0, vy: 0 }))
  else if (tac === 0 || !bilEstado) bilEstado = bilInicio()
  let melhor = null
  for (let a = 0; a < 360; a += 1) for (const f of [5, 7, 9, 11, 13, 16]) {
    const vx = Math.cos(a * Math.PI / 180) * f, vy = Math.sin(a * Math.PI / 180) * f
    const r = bilSimular(bilEstado, vx, vy)
    const nota = (bilEstado.length - r.bolas.length) * 100 - (r.branca ? 50 : 0) - f
    if (!melhor || nota > melhor.nota) melhor = { nota, vx, vy, r }
  }
  const box = await page.locator('.gang-jogo-mesa').boundingBox(); if (!box) return
  const sx = box.width / BIL.W, sy = box.height / BIL.H
  const x0 = box.x + box.width / 2, y0 = box.y + box.height / 2
  await page.mouse.move(x0, y0); await page.mouse.down()
  await page.mouse.move(x0 - melhor.vx * 6 * sx, y0 - melhor.vy * 6 * sy, { steps: 5 }); await page.mouse.up()
  bilEstado = melhor.r.bolas
  note(`bilhar: tacada ${tac + 1} — encaçapa ${Math.round(melhor.nota / 100)} na simulação, sobram ${bilEstado.length - 1}`)
  await sleep(2500)
}
async function jogoContador() {
  const btn = re => page.locator('.gang-jogo button', { hasText: re }).filter({ visible: true }).first()
  if (await btn(/^Seguir$/i).count() && !(await vis('.gang-jogo-porrinha'))) { marco('ganhou o jogo do Contador'); await btn(/^Seguir$/i).click(); bilEstado = null; return }
  if (await btn(/Jogar de novo/i).count()) { note('perdeu o jogo do Contador — de novo'); bilEstado = null; await btn(/Jogar de novo/i).click(); return }
  if (await btn(/^Jogar$/i).count()) { await btn(/^Jogar$/i).click(); bilEstado = null; return }
  if (await vis('.gang-jogo-bilhar')) return bilhar()
  if (await vis('.gang-jogo-porrinha')) {
    if (await vis('.gang-jogo-revela')) { await page.locator('.gang-jogo-revela button').click().catch(() => {}); return }
    const ops = page.locator('.gang-jogo-porrinha .gang-jogo-opcoes')
    const dele = ((await page.locator('.gang-jogo-placar span').nth(1).innerText().catch(() => '')).match(/\|/g) || []).length
    await ops.nth(0).locator('button').nth(0).click().catch(() => {})
    await ops.nth(1).locator('button').nth(Math.round(dele / 2)).click().catch(() => {})
    await page.locator('.gang-jogo-porrinha .gang-jogo-acao').click().catch(() => {})
  }
}

async function decoder() {
  const canais = page.locator('.gang-cena-puzzle-wrap .puzzle-decoder-canal')
  const n = await canais.count(); const alvos = []
  for (let i = 0; i < n; i++) {
    const alvo = Number((await canais.nth(i).locator('.puzzle-decoder-alvo b').innerText().catch(() => '50')).trim())
    alvos.push(alvo)
    await canais.nth(i).locator('.puzzle-decoder-range').evaluate((el, v) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true }))
    }, alvo).catch(() => {})
    await sleep(500)
  }
  note('decoder: ' + alvos.join(','))
  await click('.gang-cena-puzzle-wrap .puzzle-btn--amber'); await sleep(1500)
}
// Infiltração: a cada passo lê câmeras e cones de visão e anda pela menor rota livre até a bandeira.
async function infiltracao() {
  let passos = 0, parado = 0
  for (let i = 0; i < 80 && await vis('.gang-cena-puzzle-wrap .puzzle-stealth-grid'); i++) {
    const k = await page.evaluate(() => {
      const g = document.querySelector('.gang-cena-puzzle-wrap .puzzle-stealth-grid'); if (!g) return null
      const cells = [...g.children], n = Math.round(Math.sqrt(cells.length))
      let p = null, goal = [n - 1, n - 1]; const bloq = new Set()
      cells.forEach((el, i) => { const r = Math.floor(i / n), c = i % n; if (/--player|--caught/.test(el.className)) p = [r, c]; if (/--goal/.test(el.className)) goal = [r, c]; if (/--camera|--vision/.test(el.className)) bloq.add(r + ',' + c) })
      if (!p) return null
      const D = [[-1, 0, 'ArrowUp'], [1, 0, 'ArrowDown'], [0, 1, 'ArrowRight'], [0, -1, 'ArrowLeft']]
      const prev = new Map([[p.join(), null]]), q = [p]
      while (q.length) { const [r, c] = q.shift(); if (r === goal[0] && c === goal[1]) break; for (const [dr, dc, key] of D) { const nr = r + dr, nc = c + dc, nk = nr + ',' + nc; if (nr < 0 || nc < 0 || nr >= n || nc >= n || prev.has(nk) || bloq.has(nk)) continue; prev.set(nk, [r + ',' + c, key]); q.push([nr, nc]) } }
      let kk = goal.join(), first = null; if (!prev.has(kk)) return 'esperar'
      while (prev.get(kk)) { const [pk, key] = prev.get(kk); first = key; kk = pk }
      return first
    }).catch(() => null)
    if (!k) break
    if (k === 'esperar') { if (++parado > 10) break; await sleep(400); continue }
    await page.keyboard.press(k); passos++; await sleep(250)
  }
  note('infiltração: ' + passos + ' passos')
  await sleep(1200)
}
// Labirinto: lê as paredes pelas bordas das casas e anda pelo caminho mais curto.
async function labirinto() {
  const r = await page.evaluate(() => {
    const vp = document.querySelector('.gang-cena-puzzle-wrap .puzzle-stealth-viewport')
    const cells = [...vp.firstElementChild.children]
    const w = parseFloat(cells[0].style.width)
    const g = new Map(); let player = null, max = 0
    for (const el of cells) {
      const r = Math.round(parseFloat(el.style.top) / w), c = Math.round(parseFloat(el.style.left) / w)
      const par = b => !/transparent/.test(b)
      g.set(r + ',' + c, { n: par(el.style.borderTop), s: par(el.style.borderBottom), e: par(el.style.borderRight), w: par(el.style.borderLeft) })
      if (el.textContent.includes('🕵')) player = [r, c]
      max = Math.max(max, r, c)
    }
    const goal = [max, max], prev = new Map([[player.join(), null]]), q = [player]
    const D = [[-1, 0, 'n', 'ArrowUp'], [1, 0, 's', 'ArrowDown'], [0, 1, 'e', 'ArrowRight'], [0, -1, 'w', 'ArrowLeft']]
    while (q.length) {
      const [r, c] = q.shift(); if (r === goal[0] && c === goal[1]) break
      for (const [dr, dc, wall, k] of D) { const nk = (r + dr) + ',' + (c + dc); if (!g.get(r + ',' + c)[wall] && g.has(nk) && !prev.has(nk)) { prev.set(nk, [r + ',' + c, k]); q.push([r + dr, c + dc]) } }
    }
    const keys = []; let k = goal.join(); while (prev.get(k)) { const [pk, key] = prev.get(k); keys.unshift(key); k = pk }
    return keys
  }).catch(() => [])
  const BTN = { ArrowUp: '--up', ArrowDown: '--down', ArrowLeft: '--left', ArrowRight: '--right' }
  const pos = () => page.evaluate(() => { const el = [...document.querySelectorAll('.gang-cena-puzzle-wrap .puzzle-stealth-viewport > div > div')].find(e => e.textContent.includes('🕵')); return el ? el.style.top + ',' + el.style.left : null })
  let falhou = 0
  for (const k of r) {
    const antes = await pos()
    // Joga com as setas do teclado, como no PC; se a seta não andar é bug do jogo (e usa o botão da tela pra seguir).
    await page.keyboard.press(k); await sleep(60)
    if (await pos() === antes) { falhou++; await page.locator('.gang-cena-puzzle-wrap .puzzle-dpad-btn' + BTN[k]).click({ timeout: 1000 }).catch(() => {}); await sleep(60) }
  }
  note(`labirinto: ${r.length} passos, ${falhou} não andaram`)
  if (falhou) await bug('teclado', `labirinto: ${falhou} de ${r.length} setas do teclado não andaram`)
  await sleep(1200)
}
async function simon() {
  if (!(await vis('.gang-cena-puzzle-wrap button:not([disabled])'))) return
  const seq = await page.evaluate(() => window.__botSimon.seq.slice())
  if (!seq.length) return
  note('simon: ' + seq.join(''))
  const cores = []
  for (const b of await page.locator('.gang-cena-puzzle-wrap button').all()) if (await b.evaluate(e => Boolean(e.style.aspectRatio))) cores.push(b)
  for (const c of seq) { await cores[c].click().catch(() => {}); await sleep(260) }
  await page.evaluate(() => { window.__botSimon.seq = [] })
  await sleep(500)
}
const cenaLivre = async () => (await vis('.gang-world-player')) && !(await vis('.gang-menu__painel')) && !(await vis('.gang-clube, .gang-clube-cena')) && !(await vis('.gang-cena-modal')) && !(await vis('.gang-dlg-skip')) && !(await vis('.gang-tip-overlay')) && !(await vis('.gang-progression-prompt'))

async function resolverModais(maxMs = 15 * 60e3) {
  const ini = Date.now(); let parado = 0, ultimo = ''
  while (Date.now() - ini < maxMs) {
    if (await cenaLivre()) return true
    if (process.env.SHOTS) await shot('modal_' + objetivo)
    const r = await tratarModal()
    if (process.env.SHOTS) note('modal → ' + r)
    if (r === 'fim') return 'fim'
    if (r === 'combate' && ultimo !== 'combate') { autoTentado = false; lutaDesde = 0; marco('luta: ' + objetivo) }
    if (!r) { parado++; if (parado === 40) await bug('travou', 'tela sem saída reconhecida (objetivo ' + objetivo + ')'); if (parado > 60) return false } else parado = 0
    ultimo = r || ultimo
    await sleep(r === 'combate' ? 300 : 450)
  }
  await bug('timeout', 'modal não fechou em ' + maxMs / 1000 + 's (objetivo ' + objetivo + ')')
  return false
}

// ---------- andar ----------
async function andarCaminho(moves) {
  let atual = null
  for (let j = 0; j < moves.length;) {
    const t = moves[j]; let run = 1; while (j + run < moves.length && moves[j + run] === t) run++
    if (atual && atual !== t) await page.keyboard.up(atual)
    if (atual !== t) await page.keyboard.down(t)
    atual = t
    await sleep(run * 110 - (j + run >= moves.length ? 40 : 0))
    j += run
  }
  if (atual) await page.keyboard.up(atual)
}
async function irAte(alvoId) {
  let semProgresso = 0, ultimaPos = null
  for (let tent = 0; tent < 150; tent++) {
    if (!(await cenaLivre())) { const r = await resolverModais(); if (r === 'fim') return { fim: true }; continue }
    const r = await page.evaluate(id => window.__botPlano(id), alvoId)
    if (r.erro) return r
    if (process.env.DEBUGMOV) note(`irAte ${alvoId}: ${r.moves.length} passos, pos ${JSON.stringify(await page.evaluate(() => window.__botPos()))}`)
    if (!r.moves.length) return { ok: true }
    // Caminho inteiro de uma vez, trocando de seta sem soltar no meio — andar
    // contínuo como um jogador (antes: segmento, solta, espera, replaneja).
    await andarCaminho(r.moves.slice(0, 40))
    await sleep(60)
    const pos = await page.evaluate(() => window.__botPos())
    if (pos && ultimaPos && pos.x === ultimaPos.x && pos.y === ultimaPos.y) { if (++semProgresso === 8) { for (const k of ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp']) { await page.keyboard.down(k); await sleep(450); await page.keyboard.up(k); const p2 = await page.evaluate(() => window.__botPos()); if (p2 && (p2.x !== pos.x || p2.y !== pos.y)) { note(`desgrudou com ${k} (${pos.x},${pos.y} → ${p2.x},${p2.y}) indo até ${alvoId}`); semProgresso = 0; break } } if (semProgresso) await bug('preso', `boneco não anda pra lado nenhum em ${pos.x},${pos.y} (indo até ${alvoId})`) } if (semProgresso > 15) { await shot('preso_' + alvoId); return { erro: 'preso andando até ' + alvoId } } } else semProgresso = 0
    ultimaPos = pos
  }
  return { erro: 'desistiu de ' + alvoId }
}
async function encostar() {
  for (let i = 0; i < 40; i++) {
    if (await page.locator('.gang-world-interagir:not([disabled])').count()) return true
    const d = await page.evaluate(() => {
      const pl = document.querySelector('.gang-world-player>span')?.getBoundingClientRect(); if (!pl) return null
      let best = null
      for (const el of document.querySelectorAll('.gang-world-npc')) { const r = el.getBoundingClientRect(); const dx = r.left + r.width / 2 - (pl.left + pl.width / 2), dy = r.top + r.height / 2 - (pl.top + pl.height / 2); const dist = Math.hypot(dx, dy); if (!best || dist < best.dist) best = { dx, dy, dist } }
      return best
    })
    if (process.env.DEBUGMOV) note('encostar ' + JSON.stringify(d))
    if (!d) return false
    // Reto não chega (parede no meio): dá a volta pelo caminho livre até o NPC.
    if (i % 4 === 3) {
      const r = await page.evaluate(({ dx, dy }) => { const p = window.__botPos(); return window.__botPlanoPerto(p.x + dx, p.y + dy) }, d)
      if (r.moves.length) {
        for (let j = 0; j < r.moves.length;) { const t = r.moves[j]; let run = 1; while (j + run < r.moves.length && r.moves[j + run] === t && run < 12) run++; await page.keyboard.down(t); await sleep(run * 110 - 40); await page.keyboard.up(t); await sleep(120); j += run; if (await page.locator('.gang-world-interagir:not([disabled])').count()) return true }
        continue
      }
    }
    const tecla = Math.abs(d.dx) > Math.abs(d.dy) ? (d.dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (d.dy > 0 ? 'ArrowDown' : 'ArrowUp')
    await page.keyboard.down(tecla); await sleep(90); await page.keyboard.up(tecla); await sleep(200)
  }
  return false
}
async function apertarE() {
  if (!(await page.locator('.gang-world-interagir:not([disabled])').count())) await encostar()
  rastrear('E em ' + JSON.stringify(await page.evaluate(() => window.__botPos()).catch(() => null)) + ' botão: ' + (await page.locator('.gang-world-interagir').first().innerText().catch(() => '?')).replace(/\s+/g, ' ').slice(0, 40))
  if (/SAIR DO BAIRRO/i.test(await page.locator('.gang-world-interagir').first().innerText().catch(() => ''))) { note('E ia sair do bairro (objetivo ' + objetivo + ') — não aperta | rastro: ' + rastro.slice(-6).join(' · ')); saidaEvitada++; return }
  await page.keyboard.press('e'); await sleep(600)
}
let saidaEvitada = 0
async function esperarFade() { await sleep(2600); for (let i = 0; i < 20 && !(await cenaLivre()); i++) { const r = await tratarModal(); if (!r) await sleep(300) } }

// Atravessa pelo túnel (lado de baixo ↔ lado de cima do muro)
async function cruzarMuro() { for (let t = 0; t < 2; t++) if (await cruzarMuro1()) return true; return false }
async function cruzarMuro1() {
  const s = await estado()
  if (!s.baseFeita) return false
  const portas = s.alvos.filter(a => a.porta === CFG.tunel).map(a => a.id)
  note('cruzarMuro: portas ' + portas.join(','))
  for (const p of portas) {
    const r = await irAte(p); if (!r.ok) { note('cruzarMuro ' + p + ': ' + r.erro); continue }
    await apertarE(); await esperarFade()
    const s2 = await estado(); if (!s2.local) { note('cruzarMuro: não entrou em ' + p); continue }
    const subir = s2.local.comodo === 0
    for (let k = 0; k < 3; k++) {
      const atual = (await estado()).local; if (!atual) break
      const alvo = subir ? (atual.comodo === 2 ? '__saida' : '__passagem') : (atual.comodo === 0 ? '__saida' : '__volta')
      const rr = await irAte(alvo); if (!rr.ok) { note('túnel: ' + (rr.erro || '')); return false }
      await apertarE(); await esperarFade()
    }
    // Confere de verdade: fora do túnel e do outro lado do muro. As passagens
    // do túnel ficam trancadas até vencer tunel_m1/tunel_m2 — antes disso o
    // bot "cruzava" sem sair do lugar e repetia pra sempre.
    const fim = await estado(), pos = await page.evaluate(() => window.__botPos())
    if (fim.local || !pos || (subir ? pos.y > 1340 : pos.y < 1340)) {
      note('túnel: não atravessou (passagem trancada?) — saindo')
      for (let k = 0; k < 4 && (await estado()).local; k++) { const l = (await estado()).local; if (!(await irAte(l.comodo === 0 ? '__saida' : '__volta')).ok) break; await apertarE(); await esperarFade() }
      return false
    }
    note('cruzou o muro pelo túnel (' + (subir ? 'subindo' : 'descendo') + ')')
    return true
  }
  return false
}

// Vai até o POI (rua ou interior) e fica dentro da zona dele
const vistos = new Set()
async function irPara(id) {
  const destino = await page.evaluate(i => window.__botLocalizar(i), id)
  for (let passo = 0; passo < 14; passo++) {
    const s = await estado()
    if (!s.local) {
      if (!destino) {
        const r = await irAte(id); if (r.fim) return 'fim'
        if (r.ok) return true
        if (r.semCaminho && await cruzarMuro()) continue
        note('irPara ' + id + ': ' + r.erro); return false
      }
      const portas = s.alvos.filter(a => a.porta === destino.inter && a.estado === 'disponivel').map(a => a.id)
      let entrou = false
      for (const p of portas) { const r = await irAte(p); if (r.ok) { await apertarE(); await esperarFade(); entrou = Boolean((await estado()).local); if (entrou) break } }
      if (entrou && !vistos.has(destino.inter)) { vistos.add(destino.inter); await shot('interior_' + destino.inter) }
      if (!entrou) { if (await cruzarMuro()) continue; note('irPara ' + id + ': não achou porta de ' + destino.inter); return false }
      continue
    }
    if (destino && destino.inter === s.local.id) {
      if (s.local.comodo === destino.comodo) { const r = await irAte(id); if (r.ok) return true; note('irPara ' + id + ': ' + r.erro); return false }
      const via = s.local.comodo < destino.comodo ? '__passagem' : '__volta'
      const r = await irAte(via); if (!r.ok) { note('irPara ' + id + ' via ' + via + ': ' + r.erro); return false }
      await apertarE(); await esperarFade(); continue
    }
    const temSaida = s.alvos.some(a => a.id === '__saida')
    const r = await irAte(temSaida ? '__saida' : '__volta'); if (!r.ok) { note('saindo do interior: ' + r.erro); return false }
    await apertarE(); await esperarFade()
  }
  return false
}

async function fazer(...a) { const t0 = Date.now(), e0 = await estado().catch(() => null); const r = await fazer1(...a); const e1 = await estado().catch(() => null); met.acao({ id: a[0], rotulo: a[1] || a[0], duracaoS: Math.round((Date.now() - t0) / 1000), ok: r === true || r === 'fim', nivel0: e0?.nivel, nivel1: e1?.nivel, grana0: e0?.grana, grana1: e1?.grana, divida1: e1?.divida, feitos: e1?.resolvidos?.length }); return r }
async function fazer1(...a) { let t; const r = await Promise.race([fazer0(...a), new Promise(ok => { t = setTimeout(() => ok("timeout"), /^rinha/.test(a[0]) || clubeModo ? 50 * 60e3 : 360000) })]); clearTimeout(t); if (r === 'timeout') { await bug('travou', 'fazer ' + a[0] + ' passou de 6 min sem terminar'); await page.keyboard.press('Escape').catch(() => {}) } return r === 'timeout' ? false : r }
async function fazer0(id, rotulo) {
  objetivo = id; escolheu = false
  note(`→ ${rotulo || id}`)
  const r = await irPara(id); if (r === 'fim') return 'fim'
  if (!r) return false
  await apertarE()
  if (await cenaLivre()) {
    await sleep(800)
    if (await cenaLivre()) { await encostar(); await apertarE(); await sleep(600) }
    if (await cenaLivre()) { const st = await estado(); if (st.resolvidos.includes(id)) return true; await bug('nao_abriu', `apertou E em ${id} e nada abriu [${rastro.slice(-3).join(' · ')}] (local ${JSON.stringify(st.local)}, alvos ${st.alvos.map(a => a.id + ':' + a.estado).join(',')})`); return false }
  }
  const m = await resolverModais(/^rinha/.test(id) || clubeModo ? 50 * 60e3 : undefined); if (m === 'fim') return 'fim'
  // Depois da luta: onde o boneco aparece (tela) × onde o jogo guardou a posição
  await sleep(1500)
  const p = await page.evaluate(m => { const el = document.querySelector('.gang-world-player'); const pos = window.__ganguesStore.getState().cenaProgresso?.[m]?.posicao; return { tela: el && [Math.round(parseFloat(el.style.left)), Math.round(parseFloat(el.style.top))], salvo: pos && [pos.x, pos.y], botao: document.querySelector('.gang-world-interagir')?.innerText.replace(/\s+/g, ' ').slice(0, 30) } }, MUNDO).catch(() => null)
  rastrear('pós-' + id + ' ' + JSON.stringify(p)); note('pós-' + id + ' ' + JSON.stringify(p))
  return true
}

// ---------- estratégia ----------
const { ORDEM, NIVEL, REP, FARM } = CFG
const feitoLocal = new Set()
// nivelRec de cada ponto, igual ao dado do jogo (data/cenas/pista/*.js, 27/11/2026).
// Tenta a partir de nivelRec − 4; cada derrota a mais exige +2 níveis (teto: nivelRec).
const derrotas = {}

let rinhaMeta = 0, rinhaLutas = 0, rinhaCheck = 0, rinhaDesde = 0, rinhaSair = false, rinhaTeto = 0, rinhaNivelVisto = 0, rinhaNivelDesde = 0
async function farmar(s, motivo) {
  // A rinha é o lugar de upar: luta no automático até o nível que falta.
  // A Rinha só dá XP: pra pagar dívida o farm é em luta de rua, que dá grana.
  const precisaGrana = /dívida/.test(motivo)
  const rinha = !precisaGrana && FARM.find(f => /^rinha/.test(f) && (s.alvos.some(a => a.id === f) || s.resolvidos.includes(f)))
  if (rinha && !rinhaTeto) {
    const prox = ORDEM.find(id => id === '__chefe' ? !s.boss : !s.resolvidos.includes(id) && !feitoLocal.has(id))
    rinhaDesde = Date.now(); rinhaNivelDesde = Date.now(); rinhaNivelVisto = s.nivel; rinhaSair = false; rinhaMeta = Math.max(s.nivel + 1, (NIVEL[prox] || s.nivel + 2) - 2 + 2 * Math.max(0, (derrotas[prox] || 0) - 1)); rinhaLutas = 0
    marco(`rinha (${motivo}) — nível ${s.nivel} → meta ${rinhaMeta}`)
    const r = await fazer(rinha, 'rinha'); rinhaMeta = 0; if (!r) await sleep(4000); return r
  }
  const pode = f => !(/^rinha/.test(f) && (rinhaTeto || precisaGrana))
  const alvo = FARM.find(f => pode(f) && s.resolvidos.includes(f) && (NIVEL[f] || 0) <= s.nivel - 1) || FARM.find(f => pode(f) && s.resolvidos.includes(f)) || CFG.inicio
  marco(`farm em ${alvo} (${motivo}) — nível ${s.nivel}, rep ${s.rep}, grana ${s.grana}`)
  const r = await fazer(alvo, 'farm ' + alvo)
  farmFalhas = r ? 0 : farmFalhas + 1
  if (farmFalhas === 8) await bug('progresso', 'farm em ' + alvo + ' falhou 8 vezes seguidas')
  if (!r) await sleep(2000)
  return r
}
let farmFalhas = 0

let curaBloqueadaAte = 0, proxLoja = 0, proxLojinha = 0, bolsaEm = -99
const CAOS = Number(process.env.CAOS || 0)
// Montar a gangue (Isaias: "é crítico do jogo"): cada bairro dominado abre 1 vaga no elenco
// (2 + dominados, até 10 — getGanguesRosterLimitComHistoria). Com vaga sobrando, sai do bairro
// pelo menu, recruta no lobby (o jogo já põe o recruta na tropa) e volta pro bairro.
async function vagasNoElenco() {
  return page.evaluate(() => { const s = window.__ganguesStore.getState(); const dom = Object.values(s.storyProgress || {}).filter(t => t?.chefe).length; return Math.min(10, 2 + Math.min(7, dom)) - (s.roster || []).length })
}
async function recrutarSePrecisa() {
  const vagas = await vagasNoElenco().catch(() => 0)
  if (vagas <= 0) return
  marco(`elenco com ${vagas} vaga(s) — indo recrutar`)
  for (let i = 0; i < 6 && await vis('.gang-world-player'); i++) { await page.keyboard.press('m'); await sleep(600); await click('.gang-menu__lista li:last-child button'); await sleep(1500) }
  foiLobby = false
  await entrarNaPista()
  const st = await page.evaluate(() => { const s = window.__ganguesStore.getState(); return { elenco: s.roster.length, tropa: s.activeParty.length } }).catch(() => ({}))
  marco(`depois do recrutamento: elenco ${st.elenco}, tropa ${st.tropa}`)
}
let caos = null
async function jogar() {
  await recrutarSePrecisa()
  // SO=<ponto>: faz só esse ponto e encerra (ex.: MUNDO=pista SO=informante — o Duda libera o chefe da Feira)
  if (process.env.CHECKLIST) { await page.keyboard.press('m'); await sleep(800); await shot('checklist'); await page.keyboard.press('Escape'); await sleep(300) }
  if (process.env.SO) { const r = await fazer(process.env.SO); marco('SO ' + process.env.SO + ': ' + r); if (process.env.FOTO) { await sleep(1500); await shot('rua') } if (process.env.CHECKLIST) { await sleep(1500); await click('.gang-cena-meta-btn'); await sleep(900); await shot('checklist_rua') } return true }
  for (let ciclo = 0; ciclo < 100000 && Date.now() - T0 < LIMITE_MS; ciclo++) {
    const s = await estado()
    if (s.boss) { marco(`CHEFE ${CHEFE.toUpperCase()} DERROTADO`); return true }
    if (caos && Math.random() < CAOS) { await caos.rodada('ciclo ' + ciclo); continue }
    if (ciclo % 5 === 0) note(`⏱ ${tempoVideo()} · estado: nível ${s.nivel} · pv ${Math.round(s.pvFrac * 100)}% · grana ${s.grana} · rep ${s.rep} · dívida ${s.divida} · feitos ${s.resolvidos.length}`)
    if (s.divida > 0 && s.grana >= s.divida) { await fazer(CFG.agiota, 'pagar dívida'); continue }
    // Deve e a grana não paga: o Clube da Luta quita tudo (quem deve nunca é barrado pelo gate de rep).
    // Perdeu: farma 1 nível e volta pro Clube — com dívida é sempre o Clube.
    if (s.divida > 0 && s.grana < s.divida && ciclo >= clubeBloqueadoAte.ciclo && s.nivel >= clubeBloqueadoAte.nivel) {
      const temAgiota = s.alvos.some(a => a.id === CFG.agiota) || await page.evaluate(i => Boolean(window.__botLocalizar(i)), CFG.agiota).catch(() => false)
      // Clube só com a tropa curada (Isaias): descansa antes se alguém está ferido ou caído.
      if (temAgiota && s.pvFrac < 0.95 && ciclo >= curaBloqueadaAte) {
        const foi = await fazer(s.resolvidos.includes(CFG.posMuro) && !s.local ? CFG.descanso2 : CFG.descanso, 'curar antes do Clube')
        const dep = await estado()
        if (dep.pvFrac > s.pvFrac) { marco(`curou antes do Clube: pv ${Math.round(s.pvFrac * 100)}% → ${Math.round(dep.pvFrac * 100)}%`); continue }
        if (!foi) curaBloqueadaAte = ciclo + 4
      }
      if (temAgiota) { const ok = await irAoClube(s); if (!ok) clubeBloqueadoAte = { ciclo: ciclo + 1, nivel: s.nivel + 1 }; continue }  // com dívida é sempre o Clube (Isaias): perdeu, farma 1 nível e volta
    }
    const temCaido = s.membros.some(m => m.pv <= 0)
    // Laje: o topo não tem volta (sair desfaz as fases) — lá em cima só poção, nunca desce pra curar.
    if (s.pvFrac < 0.55 && s.local?.id === 'topo' && !s.boss) { if (!temCaido) await usarBolsa().catch(() => {}) }
    else if (s.pvFrac < 0.55 && s.grana >= (temCaido ? 30 : 10) && ciclo >= curaBloqueadaAte) {
      const pvAntes = s.pvFrac
      if (!temCaido && ciclo - bolsaEm > 12) { bolsaEm = ciclo; if (await usarBolsa()) { const dep = await estado(); const soma = x => x.membros.reduce((t, m) => t + m.pv, 0); if (dep.pvFrac > pvAntes || soma(dep) > soma(s)) { marco(`poção: pv ${Math.round(pvAntes * 100)}% → ${Math.round(dep.pvFrac * 100)}%`); continue } await bug('item', `usou poção e a vida não subiu (${Math.round(pvAntes * 100)}% → ${Math.round(dep.pvFrac * 100)}%)`) } }
      const foi = await fazer(s.resolvidos.includes(CFG.posMuro) && !s.local ? CFG.descanso2 : CFG.descanso, 'descansar')
      const dep = await estado()
      if (!foi) { curaBloqueadaAte = ciclo + 4; note('não chegou no descanso') }
      else if (dep.pvFrac <= pvAntes && dep.membros.reduce((t, m) => t + m.pv, 0) <= s.membros.reduce((t, m) => t + m.pv, 0)) { curaBloqueadaAte = ciclo + 4; await bug('cura', `descanso não curou (pv ${Math.round(pvAntes * 100)}% → ${Math.round(dep.pvFrac * 100)}%, grana ${s.grana} → ${dep.grana})`) }
      else marco(`curou: pv ${Math.round(pvAntes * 100)}% → ${Math.round(dep.pvFrac * 100)}%`)
      continue
    }
    // Antes de subir pro topo sem volta (Laje): enche a bolsa e se equipa, como o jogador faz antes da luta final.
    if (CFG.ORDEM.includes('fase_costura') && s.resolvidos.includes('revanche_contador') && !s.resolvidos.includes('fase_costura') && s.local?.id !== 'topo' && !preparouTopo && s.grana >= 300) { preparouTopo = true; lojaFeita = false; await fazer(CFG.lojaDepois, 'preparar pro topo (poções + equipamento)'); continue }
    if (s.resolvidos.includes(CFG.inicio) && !s.local && s.grana >= RESERVA + 60 && ciclo >= proxLojinha && !s.resolvidos.includes(CFG.fimLojas)) { proxLojinha = ciclo + 30; lojaFeita = false; await fazer(CFG.lojaAntes, 'loja antes do muro'); continue }
    if (s.baseFeita && s.grana >= 300 && ciclo >= proxLoja && (CFG.tunelAberto === '__nunca' || s.resolvidos.includes(CFG.tunelAberto)) && !s.resolvidos.includes(CFG.fimLojas)) { proxLoja = ciclo + 40; lojaFeita = false; await fazer(CFG.lojaDepois, 'loja depois do muro'); continue }
    const visivel = async id => {
      if (id === '__chefe' || s.alvos.some(a => a.id === id)) return true
      const d = await page.evaluate(i => window.__botLocalizar(i), id).catch(() => null)
      // ponto de interior: só se a porta do interior já abre (ou já está lá dentro)
      // dentro de um interior a lista só tem os alvos de lá: ponto de rua conta como visível (o irPara sai e procura)
      if (!d) return Boolean(s.local)
      if (s.local?.id === d.inter) return true
      // dentro de OUTRO interior (ex.: birosca depois de curar) a porta deste não está na lista: pergunta à rua
      if (s.local) return page.evaluate(i => { const { amb, prog, baseFeita, st } = window.__botAmb(); const r = window.__botMontarRua?.(prog, baseFeita, st); return r ? r.alvos.some(a => a.ehPorta && a.interId === i && a.estado !== 'trancado') : true }, d.inter).catch(() => true)
      return s.alvos.some(a => a.porta === d.inter && a.estado !== 'trancado')
    }
    let prox = null
    for (const id of ORDEM) { if (id === '__chefe' ? s.boss : (s.resolvidos.includes(id) || feitoLocal.has(id))) continue; if (await visivel(id)) { prox = id; break } }
    if (!prox) { await farmar(s, 'nada novo visível'); continue }
    if (s.divida > 0 && prox === '__chefe') { await farmar(s, 'pagar dívida'); continue }
    if (REP[prox] && s.rep < REP[prox]) { await farmar(s, 'rep para ' + prox); continue }
    if (NIVEL[prox] && s.nivel < NIVEL[prox] - 4) { await farmar(s, 'nível para ' + prox); continue }
    if ((derrotas[prox] || 0) >= 2 && s.nivel < Math.min(NIVEL[prox] || 0, (NIVEL[prox] || 0) - 4 + 2 * (derrotas[prox] - 1))) { await farmar(s, `perdeu ${derrotas[prox]}x ` + prox); continue }
    // missão de entrega sem os itens: vai buscar onde o jogo dá (a balança dá válvula a cada vitória)
    const falta = FALTA_ITEM[prox]
    if (falta) {
      const inv = await page.evaluate(() => window.__ganguesStore.getState().inventario || {})
      const [item, qtd, fonte] = falta
      if ((inv[item] || 0) < qtd) { note(`${prox}: tem ${inv[item] || 0}/${qtd} do item ${item} — buscando em ${fonte}`); await fazer(fonte); continue }
    }
    const antes = s.resolvidos.length
    const r = await fazer(prox)
    if (r === 'fim') continue
    const depois = await estado()
    // papo repetível (informante) o jogo nunca marca como resolvido: vale ter feito a escolha
    if (escolheu && !depois.resolvidos.includes(prox) && prox !== '__chefe') { feitoLocal.add(prox); marco('feito (papo repetível): ' + prox); continue }
    if (prox === '__chefe' ? depois.boss : depois.resolvidos.includes(prox)) { marco('feito: ' + prox); derrotas[prox] = 0; await shot('feito_' + prox.replace(/_/g, '-')) }
    else {
      derrotas[prox] = (derrotas[prox] || 0) + 1
      note(`não concluiu ${prox} (tentativa ${derrotas[prox]})`)
      if (derrotas[prox] >= 6) { await bug('progresso', `não consegue concluir ${prox} depois de 6 tentativas`); return false }
    }
    if (depois.resolvidos.length < antes) await bug('regressao', 'POIs resolvidos diminuíram')
  }
  return false
}

// ---------- entrada no jogo ----------
let foiLobby = MUNDO === 'pista'
const TELAS = [
  ['titulo', '.gang-titulo', async () => { await page.keyboard.press('Enter'); await sleep(500); await click('.gang-titulo__jogar') }],
  // SLOT=<nome da gangue>: entra nesse save; se não existir, funda uma gangue nova com esse nome (sem apagar as outras).
  ['saves', '.gang-saves__card', async () => {
    if (!SLOT) { await click('.gang-saves__card'); return }
    const card = page.locator('.gang-saves__card', { hasText: SLOT }).first()
    if (await card.count()) { await card.click().catch(() => {}); return }
    note('save ' + SLOT + ' não existe — fundando gangue nova'); await click('.gang-saves__spray--ghost, .gang-saves__spray--primary')
  }],
  ['fundar', '.gang-saves__spray--primary', async () => { await click('.gang-saves__spray--primary') }],
  ['naming', '#gang-nome-input', async () => { await page.fill('#gang-nome-input', SLOT || 'Bonde do Bot'); await click('.gang-naming-spray') }],
  ['lobby-vazio', '.gang-lobby-convite__entrar', async () => { await click('.gang-lobby-convite__entrar') }],
  ['ficha-modal', '.gang-sheet-modal', async () => {
    const sel = page.locator('.gang-sheet-modal__select').first()
    const c = await sel.getAttribute('class', { timeout: 2000 }).catch(() => null); if (c !== null && !c.includes('is-selected')) { await sel.click({ timeout: 3000 }).catch(() => {}); note('recrutou') }
    await sleep(500); if (await vis('.gang-sheet-modal')) await click('.gang-sheet-modal__close')
    await click('.gang-recruit__arrow--right')
  }],
  ['recrutamento', '.gang-recruit', async () => {
    if (await page.locator('.gang-recruit__confirm:not([disabled])').count()) { await click('.gang-recruit__confirm'); return }
    const atual = page.locator('.gang-fighter-card--current').first()
    const cls = await atual.getAttribute('class', { timeout: 2000 }).catch(() => null); if (cls === null) return
    if (cls.includes('--selected')) await click('.gang-recruit__arrow--right'); else await atual.click({ timeout: 3000 }).catch(() => {})
  }],
  ['recrutar-vaga', '.gang-roster-carousel__recrutar, .gang-new-sheet', async () => { marco('recrutando membro novo (vaga livre)'); await click('.gang-roster-carousel__recrutar, .gang-new-sheet') }],  // o botão mudou no redesign do lobby
  ['lobby', '.gang-lobby-brigar', async () => { await click('.gang-lobby-brigar') }],
  ['modos', '.gang-modes-card--historia', async () => { await click(MUNDO === 'laje' ? '.gang-modes-dif-btn--medio' : '.gang-modes-dif-btn--facil') /* a Laje bloqueia o fácil (design) */; await sleep(300); await click('.gang-modes-card--historia') }],
  ['mapa-confirma', '.gang-world__pergunta-acoes', async () => { await click('.gang-world__pergunta-acoes button:not(.is-nao)') }],
  ['mapa', '.gang-world__map', async () => {
    // 1ª vez no mapa: passa no lobby pra ver se tem vaga de recruta (o chefe derrotado libera uma).
    if (!foiLobby) { foiLobby = true; note('mapa → lobby (conferir vaga de recruta)'); await click('.gang-world__top-gang'); return }
    await click('button.gang-world__region-label', { hasText: CFG.label })
  }],
]
async function entrarNaPista() {
  let ultima = '', parado = 0
  for (let passo = 0; passo < 300; passo++) {
    await sleep(600)
    if (await vis('.gang-world-player')) {
      if (await cenaLivre()) {
        // O save abre na última cena jogada: se não é o mundo pedido, sai pelo "← voltar" até o mapa.
        const terr = await page.evaluate(() => window.__ganguesStore.getState().storyTarget?.territorioId)
        if (terr === MUNDO) return true
        note(`cena aberta é ${terr}, quero ${MUNDO} — voltando pro mapa`)
        await page.keyboard.press('m'); await sleep(600); await click('.gang-menu__lista li:last-child button'); await sleep(1500); continue
      }
      await tratarModal(); continue
    }
    if (await tratarModal()) continue
    let t = null; for (const x of TELAS) if (await vis(x[1])) { t = x; break }
    const nome = t?.[0] || '?'
    if (nome !== ultima) { note('tela: ' + nome); ultima = nome; parado = 0 } else if (++parado > 30) { await bug('travou', 'entrada presa em ' + nome); return false }
    if (t) await t[2]().catch(e => note(`tela ${nome}: ${e.message.split("\n")[0]} (relendo)`))
  }
  return false
}

async function apagarSaves() {
  for (let i = 0; i < 5 && await vis('.gang-saves__card-delete'); i++) {
    page.once('dialog', d => d.accept())
    await click('.gang-saves__card-delete'); await sleep(800)
    await click('button', { hasText: /apagar|sim|confirm/i }); await sleep(1500)
  }
  note('saves apagados')
}

let resultado = false
try {
  await sleep(Number(process.env.ESPERA ?? 12000))
  await page.goto(BASE + '/login')
  await page.evaluate(() => { localStorage.setItem('ldi-gangues-controle', 'teclado'); localStorage.setItem('ldi-gangues-velocidade-auto', '3') })
  await page.fill('input[type="email"]', env.BOT_QA_EMAIL)
  await page.fill('input[type="password"]', env.BOT_QA_PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 20000 })
  marco('logado')
  await page.goto(BASE + '/games/ldi-gangues')
  await sleep(4000)
  if (process.env.NOVO && await vis('.gang-saves__card')) await apagarSaves()
  if (!(await entrarNaPista())) throw new Error('não entrou na Pista')
  marco('entrou na Pista')
  if (process.env.MEDIR) {
    const r = await page.evaluate(async () => {
      const el = () => document.querySelector('.gang-world-player'), w = () => document.querySelector('.gang-cena-world')
      const res = {}
      for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: k }))
        const xs = [], cs = []; const t0 = performance.now()
        await new Promise(ok => { const f = () => { const st = el().style; xs.push(parseFloat(st.left) + parseFloat(st.top)); const m = new DOMMatrix(getComputedStyle(w()).transform); cs.push(m.m41 + m.m42); performance.now() - t0 < 1500 ? requestAnimationFrame(f) : ok() }; requestAnimationFrame(f) })
        window.dispatchEvent(new KeyboardEvent('keyup', { key: k }))
        await new Promise(ok => setTimeout(ok, 400))
        const an = a => { const d = a.slice(1).map((v, i) => Math.abs(v - a[i])).slice(8, -8); return { q: d.length, parados: d.filter(v => v < 0.05).length, min: +Math.min(...d).toFixed(2), max: +Math.max(...d).toFixed(2), anda: +(a.at(-1) - a[0]).toFixed(0) } }
        res[k] = { fps: Math.round(xs.length / 1.5), boneco: an(xs), camera: an(cs) }
      }
      return res
    })
    note('MEDIDA ' + JSON.stringify(r))
    const pos0 = await page.evaluate((() => { const el = document.querySelector('.gang-world-player'); return { x: el.style.left, y: el.style.top } }))
    await page.keyboard.down('ArrowUp'); await sleep(800); await page.keyboard.up('ArrowUp'); await sleep(300)
    const pos1 = await page.evaluate((() => { const el = document.querySelector('.gang-world-player'); return { x: el.style.left, y: el.style.top } }))
    note('TECLADO REAL ' + JSON.stringify({ pos0, pos1, overlays: await page.evaluate(() => [...document.querySelectorAll('.gang-tip-overlay,.gang-dlg-skip,.gang-cena-modal,[class*=dialog],[class*=Dialog],[class*=overlay]')].filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').map(e => e.className).slice(0, 8)), foco: await page.evaluate(() => document.hasFocus() + ' ' + document.activeElement?.tagName) }))
    await browser.close(); process.exit(0)
  }
  await instalarPlanejador()
  if (CAOS) caos = criarCaos({ page, ctx, estado, note, bug, marco, shot, vis, resolverModais, recuperar: async () => { await sleep(3000); await entrarNaPista().catch(() => {}); await instalarPlanejador().catch(() => {}) } })
  if (process.env.DUMP) { note('DUMP ' + await page.evaluate(() => { const s = window.__ganguesStore.getState(); return JSON.stringify({ party: s.activeParty.map(m => ({ n: m.sheet_name, a: m.attributes, xp: m.xp_total, lv: m.level, cp: m.combat_path })), est: window.__botEstado().membros }) })); throw new Error('dump') }
  // Exceção no meio do jogo (elemento sumiu, tela inesperada) vira bug no
  // relatório e o bot segue de onde está, em vez de encerrar a partida.
  for (let vida = 0; vida < 200; vida++) {
    try { resultado = await jogar(); break }
    catch (e) {
      if (/closed|Target page/i.test(e.message)) throw e
      // Página recarregou (servidor de dev, versão nova): reinstala o planejador e volta pra cena.
      const recarregou = /__bot\w* is not a function|context was destroyed|navigation/i.test(e.message) || await page.evaluate(() => typeof window.__botEstado !== 'function').catch(() => true)
      if (recarregou) { note('página recarregou — reinstalando o bot'); await sleep(4000); await entrarNaPista().catch(() => {}); await instalarPlanejador().catch(() => {}); continue }
      await bug('excecao', e.message.split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await sleep(1500)
    }
  }
} catch (e) {
  await bug('excecao', e.message.split('\n')[0])
} finally {
  await met.drenar(); clearInterval(metTimer); clearInterval(foraTimer)
  const s = await estado().catch(() => null)
  met.fim({ resultado, nivel: s?.nivel, grana: s?.grana, feitos: s?.resolvidos?.length })
  const min = Math.round((Date.now() - T0) / 60000)
  const rel = [
    `# Relatório do bot — LDI Gangues, ${NOME_MUNDO}`, ``,
    `- Data: ${new Date().toISOString()}`, `- Duração: ${min} min`, `- Resultado: ${resultado ? `✅ chefe ${CHEFE} derrotado` : '❌ não chegou ao fim'}`,
    s ? `- Estado final: nível ${s.nivel}, grana ${s.grana}, rep ${s.rep}, dívida ${s.divida}, POIs feitos: ${s.resolvidos.join(', ')}` : '',
    caos ? `- Caos: ${caos.resumo()}` : '',
    ``, `## Bugs / problemas (${bugs.length})`, ...bugs.map(b => `- [${b.t}s] **${b.tipo}** — ${b.msg}${b.print ? ` (print: ${b.print})` : ''}`),
    ``, `## Linha do tempo`, ...marcos.map(m => `- ${Math.floor(m.t / 60)}:${String(m.t % 60).padStart(2, '0')} — ${m.m}`),
  ].join('\n')
  fs.writeFileSync(OUT + '/RELATORIO.md', rel)
  fs.writeFileSync(OUT + '/log.txt', log.join('\n'))
  fs.writeFileSync(OUT + '/bugs.json', JSON.stringify(bugs, null, 2))
  console.log('\n' + rel + '\n\nsaída em ' + OUT)
  await sleep(Number(process.env.FIM ?? 30000))
  if (ffmpeg) { clearInterval(gravTimer); await new Promise(ok => { ffmpeg.on('close', ok); ffmpeg.stdin.end() }); console.log('vídeo: ' + OUT + '/gameplay.mp4 (' + tempoVideo() + ')') }
  for (const r of clientes) r.end(); srv.close()
  await browser.close()
  process.exit(0)
}
