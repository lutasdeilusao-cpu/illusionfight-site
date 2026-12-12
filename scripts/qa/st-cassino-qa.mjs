// Chrome na rota oficial /games/toptrumps. QA_MODOS=web executa toque/mouse/teclado/gamepad.
// Reinicie o Vite com VITE_ST_PLATAFORMA=switch e rode QA_MODOS=switch.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'

const { chromium } = createRequire(import.meta.url)('playwright')

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const RAIZ = path.resolve(AQUI, '..', '..')
const URL_BASE = (process.env.QA_URL || 'http://localhost:4795').replace(/\/$/, '')
const IDIOMA = process.env.QA_IDIOMA || 'pt'
const ROTA_CONFRONTO = `${URL_BASE}${IDIOMA === 'en' ? '' : `/${IDIOMA}`}/games/toptrumps`
const PASTA_PRINTS = process.env.QA_PRINTS || `/tmp/st-qa/${process.env.QA_IDIOMA || 'pt'}`

const CENAS_RESPONSIVAS = [
  'titulo', 'mesas', 'loja', 'torre', 'copa-chave', 'cofre', 'album', 'trofeus', 'conquistas', 'blefe', 'partida-fim',
]

const ARTES_CASSINO = {
  mesas: ['.st-mesa-previa'],
  loja: ['.st-loja-pack-arte'],
  cofre: ['.st-cofre-arte', '.st-cofre-coleta .st-pilha-fichas img'],
  blefe: ['.st-blefe > .st-partida-fundo', '.st-rival-retrato', '.st-pilha-fichas img'],
  'partida-fim': ['.st-rival-retrato'],
}

const MODOS = [
  { nome: 'toque', width: 390, height: 844, hasTouch: true, isMobile: true },
  { nome: 'mouse', width: 1366, height: 768 },
  { nome: 'teclado', width: 1366, height: 768 },
  { nome: 'gamepad', width: 1920, height: 1080 },
  { nome: 'switch', width: 1920, height: 1080 },
]

// Lê variáveis de .env.local na raiz do projeto (mesmo padrão dos demais scripts QA/admin)
function carregarEnvLocal() {
  const arquivo = path.join(RAIZ, '.env.local')
  if (!fs.existsSync(arquivo)) return {}
  const mapa = {}
  const linhas = fs.readFileSync(arquivo, 'utf8').split(/\r?\n/)
  for (const linha of linhas) {
    const limpa = linha.trim()
    if (!limpa || limpa.startsWith('#')) continue
    const idx = limpa.indexOf('=')
    if (idx <= 0) continue
    const chave = limpa.slice(0, idx).trim()
    let valor = limpa.slice(idx + 1).trim()
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1)
    }
    mapa[chave] = valor
  }
  return mapa
}

// Cria um coletor de console.error e pageerror por página, drenado a cada passo
function criarColetorErros(page) {
  const fila = []
  page.on('pageerror', err => {
    fila.push(`pageerror: ${err?.message || String(err)}`)
  })
  page.on('console', msg => {
    if (msg.type() === 'error') {
      fila.push(`console.error: ${msg.text()}`)
    }
  })
  return {
    drenar() {
      return fila.splice(0, fila.length)
    },
  }
}

// Tira print, drena erros de console/página, checa botões dentro da viewport e chaves i18n cruas
async function auditarPasso(page, tamanho, passo, coletorErros, resultados, errosExtras = []) {
  if (passo === 'titulo') {
    try {
      const fundo = page.locator('.st-titulo-cena img:visible')
      await fundo.evaluate(img => img.decode())
      await page.waitForFunction(() => {
        const imgs = [...document.querySelectorAll('.st-titulo-cena img')]
        const img = imgs.find(capa => getComputedStyle(capa).display !== 'none')
        return img?.naturalWidth > 1 && img.currentSrc.includes('salao_saguao') &&
          !document.querySelector('.route-loading, .ldi-traduzindo') &&
          document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.st-titulo')
      })
    } catch (erro) {
      errosExtras.push(`salão do título indisponível: ${erro.message}`)
    }
  }
  await page.waitForTimeout(300)

  const caminhoPrint = path.join(PASTA_PRINTS, `${tamanho}-${passo}.png`)
  await page.screenshot({ path: caminhoPrint }).catch(err => {
    errosExtras.push(`falha ao salvar print: ${err.message}`)
  })

  const inspecao = await page.evaluate(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const texto = document.body?.innerText || ''

    // Busca qualquer ocorrência crua de 'games.toptrumps.' no texto visível da página
    const chavesCruas = [...new Set(texto.match(/games\.toptrumps\.[a-zA-Z0-9_.-]*/g) || [])]

    // Verifica botões visíveis que extrapolem os limites da viewport
    const botoesFora = []
    const candidatos = document.querySelector('.cf').querySelectorAll('button, [role="button"]')
    for (const el of candidatos) {
      if (el.closest('[aria-hidden="true"]')) continue
      const st = window.getComputedStyle(el)
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue
      if (el.offsetParent === null && st.position !== 'fixed') continue

      const r = el.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) continue

      const recorte = el.closest('.st-cassino-conteudo, .st-deck-grade')?.getBoundingClientRect()
      if (recorte && (r.top < recorte.top || r.bottom > recorte.bottom)) continue
      const fora = r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1
      if (fora) {
        const rotulo = (el.innerText || el.getAttribute('aria-label') || el.className || 'botão')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 45)
        botoesFora.push(
          `"${rotulo}" [${Math.round(r.left)},${Math.round(r.top)}..${Math.round(r.right)},${Math.round(r.bottom)}] fora de ${vw}x${vh}`
        )
      }
    }

    for (const el of document.querySelectorAll('.st-blefe-acoes button, .is-fase-fim .cf-baixo button')) {
      const r = el.getBoundingClientRect()
      const limite = el.closest('.st-cassino-conteudo')?.getBoundingClientRect()
      if (r.top < Math.max(0, limite?.top ?? 0) - 1 || r.bottom > Math.min(vh, limite?.bottom ?? vh) + 1) {
        botoesFora.push(`ação principal encoberta: ${el.innerText.trim()}`)
      }
    }
    // Texto desalinhado: cortado dentro da caixa, vazando do botão/painel ou saindo da tela
    const textosRuins = []
    const raiz = document.querySelector('.cf')
    const andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
    const vistos = new Set()
    while (andar.nextNode()) {
      const no = andar.currentNode
      const txt = no.textContent.replace(/\s+/g, ' ').trim()
      const el = no.parentElement
      if (!txt || !el || vistos.has(el) || el.closest('[aria-hidden="true"], .sr-only, kbd')) continue
      vistos.add(el)
      const st = getComputedStyle(el)
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue
      const intervalo = document.createRange()
      intervalo.selectNodeContents(no)
      const r = st.textOverflow === 'ellipsis' && st.overflowX === 'hidden'
        ? el.getBoundingClientRect()
        : intervalo.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) continue
      const nome = `"${txt.slice(0, 40)}"`
      const rolavel = el.closest('.st-cassino-conteudo, .st-deck-grade, [data-rolavel]')
      if (!rolavel && (r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1)) {
        textosRuins.push(`${nome} sai da tela`)
        continue
      }
      if (st.textOverflow !== 'ellipsis' && st.overflow !== 'visible' && el.scrollWidth > el.clientWidth + 2) {
        textosRuins.push(`${nome} cortado na horizontal`)
        continue
      }
      const caixa = el.closest('button, [role="button"], .st-mesa-balao, .st-historia-balao, .st-painel')
      if (caixa && caixa !== el) {
        const c = caixa.getBoundingClientRect()
        if (r.left < c.left - 2 || r.right > c.right + 2 || r.top < c.top - 2 || r.bottom > c.bottom + 2) {
          textosRuins.push(`${nome} vaza da caixa .${String(caixa.className).split(' ')[0]}`)
        }
      }
    }
    const dicas = [...document.querySelectorAll('.cf kbd')].map(el => el.textContent)
    return { chavesCruas, botoesFora, dicas, textosRuins }
  }).catch(err => ({ chavesCruas: [], botoesFora: [`falha ao inspecionar DOM: ${err.message}`] }))

  const erros = [
    ...errosExtras,
    ...coletorErros.drenar(),
    ...(tamanho === 'switch' && inspecao.dicas?.some(dica => !['A', 'B'].includes(dica))
      ? ['Dica de teclado na versão Switch'] : []),
    ...inspecao.chavesCruas.map(c => `chave i18n crua: ${c}`),
    ...inspecao.botoesFora.map(b => `botão fora da viewport: ${b}`),
    ...(inspecao.textosRuins ?? []).map(t => `texto desalinhado: ${t}`),
  ]

  resultados.push({
    tamanho,
    passo,
    status: erros.length ? 'FALHA' : 'OK',
    erros,
  })
}

// Faz login uma única vez com BOT_QA_EMAIL / BOT_QA_PASSWORD e devolve o storageState autenticado
async function fazerLoginEAutorizar(browser, email, password) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await ctx.addInitScript(() => {
    localStorage.setItem('ldi-qa-admin', '1')
  })
  const page = await ctx.newPage()

  await page.goto(`${URL_BASE}/login`, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('input[type="email"]', { timeout: 15000 })
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', password)
  await page.click('button[type="submit"]')

  // Aguarda sair da tela de login ou a sessão do Supabase ser gravada no localStorage
  await page.waitForFunction(
    () => !window.location.pathname.includes('/login') ||
      Object.keys(localStorage).some(k => k.includes('auth-token')),
    { timeout: 25000 }
  )
  await page.waitForTimeout(1200)

  const state = await ctx.storageState()
  await ctx.close()
  return state
}

// QA_MODOS=web ou switch permite servir os dois builds na mesma porta, em sequência.
async function executar(browser, storageState, { nome, width, height, ...entrada }) {
  const controle = ['gamepad', 'switch'].includes(nome)
  const ponteiro = ['toque', 'mouse'].includes(nome)
  const reduzido = process.env.QA_MOVIMENTO === 'reduce'
  const viewport = process.env.QA_360 === '1' ? { width: 360, height: 640 } : { width, height }
  const ctx = await browser.newContext({
    viewport, storageState, locale: IDIOMA === 'en' ? 'en-US' : IDIOMA === 'es' ? 'es-ES' : 'pt-BR', reducedMotion: reduzido ? 'reduce' : 'no-preference', ...entrada,
  })
  const resultados = []
  const page = await ctx.newPage()
  const erros = criarColetorErros(page)
  page.setDefaultTimeout(8000)

  await ctx.addInitScript(({ controle }) => {
    localStorage.setItem('ldi-qa-admin', '1')
    if (controle) {
      const buttons = Array.from({ length: 16 }, () => ({ pressed: false }))
      window.qaBotoes = buttons
      Object.defineProperty(navigator, 'getGamepads', {
        value: () => [{ connected: true, buttons, axes: [0, 0], mapping: 'standard' }],
      })
    }
  }, { controle })

  const botoes = { Enter: 0, Escape: 1, ArrowUp: 12, ArrowDown: 13, ArrowRight: 15 }
  async function tecla(tecla) {
    if (controle) {
      await page.evaluate(async indice => {
        const quadro = () => new Promise(resolve => requestAnimationFrame(resolve))
        window.qaBotoes[indice].pressed = true
        await quadro()
        await quadro()
        window.qaBotoes[indice].pressed = false
        await quadro()
        await quadro()
      }, botoes[tecla])
    } else {
      await page.keyboard.press(tecla)
    }
  }
  const cf = page.locator('.cf')
  const loc = seletor => cf.locator(seletor)
  const texto = nome => cf.getByRole('button', { name: nome })
  async function acionar(alvo, tipo = 'direto') {
    await alvo.waitFor()
    if (nome === 'mouse') return alvo.click()
    if (nome === 'toque') return alvo.tap()
    if (tipo !== 'direto') {
      const ativo = tipo === 'menu'
        ? el => el.classList.contains('is-selecionado')
        : el => el === document.activeElement
      for (let i = 0; i < 25; i++) {
        if (await alvo.evaluate(ativo)) return tecla('Enter')
        await tecla(tipo === 'painel-reverso' ? 'ArrowUp' : 'ArrowDown')
      }
      throw new Error('O foco não alcançou o botão')
    }
    await tecla('Enter')
  }
  async function auditar(passo) {
    const falhasArte = []
    for (const seletor of ARTES_CASSINO[passo] ?? []) {
      try {
        await page.waitForFunction(sel => {
          const imagens = [...document.querySelectorAll(sel)]
          return imagens.length && imagens.every(img =>
            img.complete && img.naturalWidth > 1 && !img.classList.contains('is-arte-placeholder'))
        }, seletor, { timeout: 2500 })
      } catch {
        falhasArte.push(`arte indisponível: ${seletor}`)
      }
    }
    await auditarPasso(page, nome, passo, erros, resultados, falhasArte)
    if (process.env.QA_GRADE !== '1' || nome !== 'toque' || !CENAS_RESPONSIVAS.includes(passo)) return
    for (const [w, h] of [[360, 640], [390, 844], [412, 915], [430, 932], [768, 1024]]) {
      await page.setViewportSize({ width: w, height: h })
      await auditarPasso(page, `toque-${w}`, passo, erros, resultados)
    }
    await page.setViewportSize(viewport)
    await page.evaluate(() => { document.documentElement.style.fontSize = '130%' })
    await auditarPasso(page, 'texto-130', passo, erros, resultados)
    await page.evaluate(() => { document.documentElement.style.removeProperty('font-size') })
  }
  async function dialogos() {
    const capturadas = new Set()
    for (let i = 0; i < 40 && await page.locator('.st-historia').isVisible(); i++) {
      const cena = await page.locator('.st-historia').getAttribute('data-cena')
      if (['entrada', 'boas-vindas', 'mapa', 'blefe-guia'].includes(cena) && !capturadas.has(cena)) {
        capturadas.add(cena)
        await auditar(cena === 'mapa' ? 'mapa-guia' : cena)
      }
      await acionar(loc('.st-historia-painel .cf-btn').first())
    }
    if (await page.locator('.st-historia').isVisible()) throw new Error('Diálogo não terminou')
  }
  async function abrirMenu() {
    const titulo = page.locator('.st-titulo')
    await titulo.waitFor()
    for (let i = 0; i < 3 && await titulo.isVisible(); i++) {
      await page.waitForTimeout(100)
      if (await titulo.isVisible()) await acionar(titulo)
    }
    await page.locator('.st-menu').waitFor()
  }
  async function voltarPainel() {
    if (ponteiro) await acionar(loc('.st-cassino-miolo > button'))
    else await tecla('Escape')
  }

  try {
    await page.goto(ROTA_CONFRONTO)
    await page.locator('.st-titulo').waitFor()
    await auditar('titulo')
    await abrirMenu()
    if (nome === 'switch' && await loc('.st-dicas kbd').allTextContents().then(v => v.join('') !== 'AB')) {
      throw new Error('O servidor Switch precisa iniciar com VITE_ST_PLATAFORMA=switch')
    }
    await auditar('menu')
    await acionar(loc('.st-menu-btn').first())
    await auditar('slots')
    await acionar(loc('.st-slot-card button').first())
    await page.locator('.st-mapa').waitFor()
    await auditar('mapa')

    const saveSlot = () => page.evaluate(() => JSON.parse(localStorage.getItem('ldi-st-slot-1')))
    const mapa = rotulo => acionar(texto(rotulo), 'painel')
    async function montarDeck() {
      const jogar = loc('.st-deck-jogar')
      for (let i = 0; i < 5 && !(await jogar.isEnabled()); i++) {
        const carta = loc('.st-deck-item[aria-pressed="false"]').first()
        await acionar(carta, 'painel')
      }
      await acionar(jogar, 'painel-reverso')
    }

    // Simule um slot v3 com saldo para testar a migração, a compra e as apostas.
    await page.evaluate(() => {
      const chave = 'ldi-st-slot-1'
      const save = JSON.parse(localStorage.getItem(chave))
      if (!save) throw new Error('O slot novo não foi registrado')
      localStorage.setItem(chave, JSON.stringify({ ...save, versao: 3, etapaAbertura: 'concluida',
        progresso: undefined, fichas: 1400,
        atualizadoEm: new Date(Date.now() - 7200000).toISOString() }))
    })
    await page.reload()
    await abrirMenu()
    await acionar(loc('.st-menu-btn').first())
    await acionar(loc('.st-slot-card button').first())
    await page.locator('.st-mapa').waitFor()

    if ((await saveSlot()).versao !== 4 || !(await saveSlot()).carteira.extrato.some(e => e.tipo === 'cofre' && e.valor === 24)) {
      throw new Error('Migração v3 ou coleta automática de duas horas falhou')
    }
    await auditar('cofre-coleta')
    await mapa(/^Cofre$/)
    await auditar('cofre')
    await voltarPainel()
    for (const [rotulo, passo] of [[/^Álbum de cartas$/, 'album'], [/^Sala de Troféus$/, 'trofeus'], [/^Conquistas$/, 'conquistas']]) {
      await mapa(rotulo)
      await dialogos()
      await auditar(passo)
      await voltarPainel()
    }
    await mapa(/^Torres$/)
    await dialogos()
    if (await loc('.st-e4-torre li').count() !== 6) throw new Error('A Torre da Rua deve ter seis andares')
    await auditar('torre')
    await mapa(/^Torre de Gala$/)
    if (await loc('.st-e4-torre li').count() !== 8) throw new Error('A Torre de Gala deve ter oito andares')
    await mapa(/^Torre do Kronos$/)
    if (await loc('.st-e4-torre li').count() !== 10) throw new Error('A Torre do Kronos deve ter dez andares')
    await mapa(/^Torre da Rua$/)
    await mapa(/^Entrar no desafio$/)
    await dialogos()
    await montarDeck()
    await dialogos()
    if ((await saveSlot()).progresso.torres.torre_rua.fase !== 0) throw new Error('A inscrição da torre não foi salva')
    if (ponteiro) await acionar(loc('.cf-sair'))
    else await tecla('Escape')
    if (ponteiro) await acionar(loc('.cf-modal .cf-acoes button').last())
    else { await tecla('ArrowRight'); await tecla('Enter') }
    await voltarPainel()
    await mapa(/^Copas$/)
    await dialogos()
    await auditar('copa-chave')
    await mapa(/^Ranking da copa$/)
    await auditar('copa-ranking')
    await mapa(/^Ranking geral$/)
    await auditar('ranking-geral')
    await mapa(/^Entrar no desafio$/)
    await montarDeck()
    await dialogos()
    const copa = (await saveSlot()).progresso.copas.nivel50
    if (!copa?.ativa || copa.chave.map(rodada => rodada.length).join() !== '4,2,1') throw new Error('Chave de oito lugares não gravada')
    await loc('.cf-leque.is-pronto').waitFor()
    await auditar('copa-partida')
    if (ponteiro) await acionar(loc('.cf-sair'))
    else await tecla('Escape')
    if (ponteiro) await acionar(loc('.cf-modal .cf-acoes button').last())
    else { await tecla('ArrowRight'); await tecla('Enter') }
    await voltarPainel()

    await acionar(loc('.st-mapa-grade button').nth(2), 'painel')
    await loc('.st-cassino-pack').first().waitFor()
    await auditar('loja')
    await acionar(loc('.st-cassino-pack:not(:disabled)').first(), 'painel')
    await page.locator('.st-pack-abertura').waitFor()
    if (!reduzido) {
      if (ponteiro) {
        await loc('.st-pack-saquinho.is-rasgado').waitFor()
        await auditar('pack-abrindo')
      } else {
        await loc('.st-pack-saquinho, .st-pack-frente').first().waitFor()
        await auditar('pack-fechado')
      }
    }
    await loc('.st-pack-frente').first().waitFor()
    await auditar('pack-cartas')
    if (nome === 'toque') {
      const cdp = await ctx.newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 25, y: 25 }] })
      await page.locator('.st-pack-abertura').waitFor({ state: 'hidden' })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else if (ponteiro) {
      const concluir = texto(/^Entendi!?$/i)
      await concluir.waitFor()
      if (await loc('.st-pack-frente').count() !== 3) throw new Error('Pack Rua não revelou as três cartas')
      await auditar('pack-completo')
      await acionar(concluir)
    }
    else await tecla('Escape')

    await voltarPainel()
    await acionar(loc('.st-mapa-grade button').first(), 'painel')
    await page.locator('.st-mesas').waitFor()
    await auditar('mesas')
    if (nome === 'toque') {
      await page.setViewportSize({ width: 360, height: 640 })
      const ultima = page.locator('.st-mesas .st-cassino-grade section').last()
      await ultima.scrollIntoViewIfNeeded()
      if (!(await ultima.evaluate(el => {
        const r = el.getBoundingClientRect()
        const painel = el.closest('.st-cassino-conteudo').getBoundingClientRect()
        return r.top >= painel.top - 1 && r.bottom <= painel.bottom + 1 &&
          el.scrollWidth <= el.clientWidth && !el.innerText.includes('Nv null')
      }))) throw new Error('A última mesa não cabe inteira na área de rolagem a 360×640')
      await auditarPasso(page, 'toque-360', 'mesas-final', erros, resultados)
      await page.setViewportSize(viewport)
    }
    await acionar(texto(/Mesa de Rua/), 'painel')
    await dialogos()
    await auditar('deck')
    await montarDeck()
    const fases = new Set()
    let fotografouReacao = false
    for (let i = 0; i < 160; i++) {
      await page.waitForTimeout(90)
      if (await page.locator('.st-historia').isVisible()) { await dialogos(); continue }
      if (!fotografouReacao && await loc('.st-mesa-figurinha:not(.is-arte-placeholder)').isVisible()) {
        await auditar('mesa-fala')
        fotografouReacao = true
      }
      if (await loc('.cf-placar-final').isVisible()) { await auditar('partida-fim'); break }
      if (await texto(/^Apostar /).isVisible()) {
        if (!fases.has('aposta')) await auditar('aposta')
        fases.add('aposta')
        await acionar(texto(/^Apostar /), 'painel')
      } else if (await loc('.st-cassino-conteudo').getByRole('button', { name: 'Pagar', exact: true }).isVisible()) {
        if (!fases.has('blefe')) await auditar('blefe')
        fases.add('blefe')
        await acionar(texto(/^Pagar$/), 'painel')
      } else if (await page.locator('.cf.is-fase-escolha').isVisible()) {
        const mao = loc('.cf-leque.is-pronto .cf-leque-carta')
        await mao.first().waitFor()
        if (ponteiro) {
          await acionar(mao.nth(Math.floor(await mao.count() / 2)))
          await acionar(loc('.cz-escolher'))
        } else {
          await tecla('ArrowRight')
          await tecla('Enter')
        }
        await page.locator('.st-cassino, .st-historia, .is-fase-round').first().waitFor()
      } else if (await page.locator('.cf.is-fase-round').isVisible()) {
        if (ponteiro) await acionar(loc('button.st-carta-cel:not(:disabled)').first())
        else await tecla('Enter')
        await acionar(loc('.cf-baixo .cf-acoes button').last())
      } else if (await loc('.slot-wrap').isVisible()) {
        if (!fases.has('roleta')) {
          if (!reduzido) {
            await loc('.slot-palco.is-antecipacao').waitFor()
            await auditar('slot-antecipacao')
          } else if (await loc('.slot-wrap').evaluate(el => !el.classList.contains('is-sem-movimento'))) {
            throw new Error('Slot ignorou prefers-reduced-motion')
          }
          await loc('.slot-palco.is-acabou').waitFor()
          await auditar('slot-revelacao')
          fases.add('roleta')
        }
        await acionar(loc('.slot-wrap button'))
      } else if (await loc('.cf-ppt').first().isVisible()) {
        await acionar(loc('.cf-ppt').first())
      } else {
        const avancar = loc('.cf-baixo .cf-acoes button').last()
        if (await avancar.isVisible() && await avancar.isEnabled()) await acionar(avancar)
      }
    }
    await loc('.cf-placar-final').waitFor()
    await acionar(loc('.cf-baixo .cf-acoes button').first())
    await voltarPainel()
    await voltarPainel()
    await page.locator('.st-menu').waitFor()
    await auditar('voltar-menu')
    await acionar(texto(/^Coleção$/), 'menu')
    await dialogos()
    await auditar('colecao')
    await voltarPainel()
    await acionar(texto(/^Opções$/), 'menu')
    await auditar('opcoes')
    if (!fases.has('aposta') || !fases.has('roleta') || !fases.has('blefe')) throw new Error('Partida sem aposta, blefe ou slot')
  } catch (erro) {
    await auditarPasso(page, nome, 'falha', erros, resultados, [erro.message])
  } finally {
    await ctx.close()
  }
  return resultados
}

async function main() {
  fs.mkdirSync(PASTA_PRINTS, { recursive: true })
  const env = carregarEnvLocal()
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-timer-throttling'] })
  try {
    const storageState = await fazerLoginEAutorizar(
      browser, process.env.BOT_QA_EMAIL || env.BOT_QA_EMAIL,
      process.env.BOT_QA_PASSWORD || env.BOT_QA_PASSWORD,
    )
    const modos = MODOS.filter(({ nome }) => {
      if (process.env.QA_MODOS === 'switch') return nome === 'switch'
      if (!process.env.QA_MODOS || process.env.QA_MODOS === 'web') return nome !== 'switch'
      return nome === process.env.QA_MODOS
    })
    const resultados = []
    for (const modo of modos) {
      const passos = await executar(browser, storageState, modo)
      resultados.push(...passos)
      for (const { tamanho, passo, status, erros } of passos) {
        console.log(`[${tamanho}] ${passo} | ${status}${erros.length ? ` | ${erros.join(' | ')}` : ''}`)
      }
    }
    const falhas = resultados.filter(r => r.status === 'FALHA').length
    console.log(`Resumo: ${resultados.length - falhas} OK · ${falhas} FALHA`)
    process.exitCode = falhas || !modos.length ? 1 : 0
  } finally {
    await browser.close()
  }
}

main().catch(erro => {
  console.error(erro.message)
  process.exitCode = 1
})
