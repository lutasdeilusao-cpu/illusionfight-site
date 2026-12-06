import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { abortoDeSaveEmNavegacao, ignorarFalhaDeRede } from './oraculos.mjs'
import { TABELA_SAVES } from '../../src/pages/games/JackDreamBeer/tempoServidor.js'

export const MOVEL = { width: 390, height: 844 }
export const DESKTOP = { width: 1366, height: 768 }
export const ROTA = '/pt/games/jackcandy'
export const ALIAS = '/pt/games/jackdreambeer/preview'
export const seletorJogo = '.jdb-preview'
const supabase = url => /\.supabase\.co\//.test(url)
const endpoint = url => {
  const u = new URL(url)
  return u.host + u.pathname
}
const escrita = req => req.url().includes('/rest/v1/' + TABELA_SAVES) && ['POST', 'PATCH'].includes(req.method())

export async function trocarDocumento(aba, navegar) {
  aba.visita = (aba.visita ?? 0) + 1
  aba.confirmado = null
  aba.navegando = true
  try { return await navegar() } finally { aba.navegando = false }
}

function instalarControles() {
  if (location.protocol.startsWith('http')) {
    localStorage.setItem('ldi-qa-admin', '1')
    localStorage.setItem('ldi-locale', 'pt')
  }
  const NativeDate = Date
  const horaReal = NativeDate.now.bind(NativeDate)
  let deslocamento = 0
  function Relogio(...args) {
    if (!new.target) return new NativeDate(horaReal() + deslocamento).toString()
    return Reflect.construct(NativeDate, args.length ? args : [horaReal() + deslocamento], new.target)
  }
  Relogio.prototype = NativeDate.prototype
  Object.setPrototypeOf(Relogio, NativeDate)
  Relogio.now = () => horaReal() + deslocamento
  window.Date = Relogio
  window.__caosRelogio = ms => { deslocamento = ms }

  const pad = {
    id: 'Controle de QA', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], timestamp: 0,
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  }
  let conectado = false
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [conectado ? pad : null, null, null, null] })
  window.__caosControle = (indice, apertado) => {
    if (!conectado) {
      conectado = true
      const evento = new Event('gamepadconnected')
      Object.defineProperty(evento, 'gamepad', { value: pad })
      window.dispatchEvent(evento)
    }
    pad.timestamp = performance.now()
    pad.buttons[indice] = { pressed: apertado, touched: apertado, value: Number(apertado) }
  }
}

function credenciais() {
  let env = {}
  try { env = parseEnv(readFileSync(new URL('../../.env.local', import.meta.url), 'utf8')) } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro
  }
  const email = process.env.BOT_QA_EMAIL || env.BOT_QA_EMAIL
  const senha = process.env.BOT_QA_PASSWORD || env.BOT_QA_PASSWORD
  if (!email || !senha) throw new Error('Defina BOT_QA_EMAIL e BOT_QA_PASSWORD no ambiente ou em .env.local')
  return { email, senha }
}

export function criarNavegador(config, registro, denunciar, guardarAborto) {
  let browser
  let storage
  const conta = credenciais()
  const paginas = new Map()
  const metodosInjetados = new WeakSet()

  async function abrir(movel, contextoExistente, normal) {
    if (!browser?.isConnected()) {
      browser = await chromium.launch({
        headless: true, executablePath: '/usr/bin/google-chrome',
        args: ['--headless=new', '--disable-background-timer-throttling'],
      })
      registro.log('Chrome conectado')
    }
    const context = contextoExistente ?? await browser.newContext({
      ...(storage ? { storageState: storage } : {}), locale: 'pt-BR', serviceWorkers: 'block',
      viewport: movel ? MOVEL : DESKTOP, hasTouch: movel, isMobile: movel, deviceScaleFactor: 1,
    })
    try {
      if (!contextoExistente) await context.addInitScript(instalarControles)
      const page = await context.newPage()
      page.setDefaultTimeout(3500)
      page.setDefaultNavigationTimeout(12000)
      const cdp = await context.newCDPSession(page)
      const aba = { page, context, cdp, movel, normal, estado: null, confirmado: null, falha: false, offline: false }
      const visitasDasEscritas = new WeakMap()
      paginas.set(page, aba)
      page.on('close', () => paginas.delete(page))
      page.on('dialog', dialogo => dialogo.dismiss().catch(() => {}))
      page.on('crash', () => {
        aba.falha = true
        void denunciar(aba, 'navegador-caiu', 'alta', 'A aba do jogo caiu')
      })
      page.on('pageerror', erro => {
        if (!page.url().includes('/login')) void denunciar(aba, 'pageerror', 'alta', erro.message)
      })
      page.on('console', msg => {
        if (msg.type() !== 'error' || page.url().includes('/login')) return
        const url = msg.location().url
        // O mesmo erro de transporte chega com a requisição e com uma mensagem do Chromium.
        if (/^Failed to load resource: net::ERR_/i.test(msg.text())) return
        if (url && !url.startsWith(config.base) && aba.rejeicoes?.has(endpointSeguro(url)) &&
          /failed to (load|fetch)/i.test(msg.text())) return
        void denunciar(aba, 'console.error', 'média', msg.text())
      })
      page.on('request', req => { if (escrita(req)) visitasDasEscritas.set(req, aba.visita) })
      page.on('requestfailed', req => {
        const erro = req.failure()?.errorText || 'falha desconhecida'
        const falha = {
          erro, metodo: req.method(), url: req.url(), tipo: req.resourceType(),
          trocandoDocumento: aba.navegando || aba.fechando ||
            (visitasDasEscritas.has(req) && visitasDasEscritas.get(req) !== aba.visita),
        }
        if ((page.url().includes('/login') && !escrita(req)) || ignorarFalhaDeRede(falha) ||
          (!escrita(req) && aba.offline && /ERR_INTERNET_DISCONNECTED/.test(erro)) || metodosInjetados.has(req)) return
        const mensagem = `${req.method()} ${endpoint(req.url())} · ${erro}`
        const saveInterrompido = escrita(req) && (
          (aba.offline && erro === 'net::ERR_INTERNET_DISCONNECTED') || abortoDeSaveEmNavegacao(falha)
        )
        if (saveInterrompido) {
          guardarAborto(aba, mensagem)
        }
        else void denunciar(aba, 'requisicao-falhou', 'média', mensagem)
      })
      page.on('response', res => {
        const req = res.request()
        if (res.status() >= 500) {
          void denunciar(aba, 'http-5xx', 'alta', `${req.method()} ${endpoint(res.url())} · HTTP ${res.status()}`)
        }
        const leitura = req.method() === 'GET' && req.url().includes('/rest/v1/' + TABELA_SAVES) &&
          new URL(req.url()).searchParams.has('slot')
        if (!res.ok() || (!escrita(req) && !leitura)) return
        const visita = aba.visita
        void res.json().then(linhas => {
          if (visita !== aba.visita) return
          const salvo = Array.isArray(linhas) ? linhas[0] : linhas
          if (salvo?.state && Number.isFinite(salvo.revision) && (!leitura || !aba.confirmado) &&
            (!aba.confirmado || salvo.revision >= aba.confirmado.revision)) {
            aba.confirmado = { slot: salvo.slot, revision: salvo.revision, estado: salvo.state, escrita: !leitura }
          }
        }).catch(() => {})
      })

      if (!storage && !contextoExistente) await autenticar(aba)
      await navegar(aba)
      if (new URL(page.url()).pathname.endsWith('/login') || await page.locator('input[type="email"]').isVisible()) {
        await autenticar(aba)
        await navegar(aba)
      }
      try { await page.locator(seletorJogo).waitFor({ state: 'visible', timeout: 15000 }) } catch (erro) {
        if (!contextoExistente) {
          await autenticar(aba)
          await navegar(aba)
          await page.locator(seletorJogo).waitFor({ state: 'visible', timeout: 15000 })
        } else throw erro
      }
      storage = await context.storageState()
      return aba
    } catch (erro) {
      if (!contextoExistente) await context.close().catch(() => {})
      else {
        const aba = [...paginas.values()].find(aba => aba.context === context && aba.page === context.pages().at(-1))
        await aba?.page.close().catch(() => {})
      }
      throw erro
    }
  }

  async function autenticar({ page }) {
    await page.goto(config.base + '/pt/login', { waitUntil: 'domcontentloaded' })
    await page.locator('input[type="email"]').fill(conta.email)
    await page.locator('input[type="password"]').fill(conta.senha)
    await page.locator('button[type="submit"]').click()
    await page.waitForURL(url => !url.pathname.endsWith('/login'), { timeout: 20000 })
  }

  const urlJogo = (alias = false, normal = config.modo === 'real') => config.base + (alias ? ALIAS : ROTA) + (normal ? '' : '?modo=qa')

  async function navegar(aba, alias = false) {
    return trocarDocumento(aba, () => aba.page.goto(urlJogo(alias, aba.normal), { waitUntil: 'domcontentloaded' }))
  }

  async function interromperSupabase(aba, sorteio) {
    const filtro = url => supabase(url.href) && url.pathname.startsWith('/rest/v1/')
    aba.rejeicoes = new Set()
    const rota = async route => {
      const req = route.request()
      if (sorteio.numero() < 0.4) {
        registro.log(`Rede injetada · abortando ${req.method()} ${endpoint(req.url())}`)
        metodosInjetados.add(req)
        aba.rejeicoes.add(endpoint(req.url()))
        await route.abort('failed').catch(erro => {
          if (!aba.page.isClosed()) registro.log(`Falha ao injetar erro de rede · ${erro.message.split('\n')[0]}`)
        })
      } else await route.continue().catch(erro => {
        if (!aba.page.isClosed()) registro.log(`Falha ao liberar requisição · ${erro.message.split('\n')[0]}`)
      })
    }
    await aba.page.route(filtro, rota)
    return () => aba.page.unroute(filtro, rota)
  }

  async function offline(aba, estado) {
    aba.offline = estado
    if (estado) {
      for (const tab of paginas.values()) if (tab.context === aba.context) tab.offline = true
    }
    await aba.context.setOffline(estado)
    if (!estado) {
      for (const tab of paginas.values()) if (tab.context === aba.context) tab.offline = false
    }
  }

  async function fechar(aba, soPagina = false) {
    if (!aba) return
    try {
      if (!aba.page.isClosed()) storage = await aba.context.storageState()
    } catch { /* O último estado de autenticação continua em memória. */ }
    aba.fechando = true
    if (soPagina) await aba.page.close().catch(() => {})
    else await aba.context.close().catch(() => {})
  }

  return { abrir, fechar, navegar, urlJogo, offline, interromperSupabase, parar: () => browser?.close() }
}

function endpointSeguro(url) {
  try { return endpoint(url) } catch { return '' }
}
