import { DESKTOP, MOVEL } from './navegador.mjs'
import { acionar, gestoDeToque, pontoDoAlvo } from './entradas.mjs'
import { t } from './campanha.mjs'
import { alvoTransacao, observar, verificarCervejas, verificarMultitoque, verificarSaidaDaLuta, verificarTentativaCura } from './oraculos.mjs'
import { ITENS_CURA } from '../../src/pages/games/JackDreamBeer/world.js'
import { nivelDoBando } from '../../src/pages/games/JackDreamBeer/progressao.js'
import { destinoLiberado } from '../../src/pages/games/JackDreamBeer/engine.js'

const nome = texto => ({ name: texto, exact: true })
const ficha = (aba, id) => aba.page.locator(`.jdb-luta-ficha[data-membro="${id}"]`)

export function alvosDeCura(estado, casos) {
  const alvos = []
  for (const membro of estado?.batalha?.combatentes ?? []) {
    for (const [id, item] of Object.entries(ITENS_CURA)) {
      const estoque = estado.estoqueCura[id]
      if (!estoque && nivelDoBando(estado) < item.nivelMin) continue
      const caso = membro.ko ? 'nocauteado' : estoque === 0 ? 'estoque-zero' : membro.vida === membro.vidaMax ? 'vida-cheia' : null
      if (caso && !casos.has(caso)) alvos.push({ caso, membro: membro.id, item: id })
    }
  }
  const prioridade = alvo => alvo.caso === 'nocauteado'
    ? 2 + Number(Boolean(estado.estoqueCura[alvo.item] && ITENS_CURA[alvo.item].reanima)) : Number(alvo.caso === 'vida-cheia')
  return alvos.sort((a, b) => prioridade(b) - prioridade(a))
}

export async function testarCura({ aba, clicar, esperar, falhar, registrar, campanha }, casos) {
  let estado = await observar(aba)
  if (!estado) return true
  if (estado.curaAuto) {
    if (!await aba.page.locator('.jdb-cura-auto').isVisible()) await clicar(campanha.doca('menu'))
    await clicar(aba.page.locator('.jdb-cura-auto[aria-pressed=true]'))
    return false
  }
  if (!estado.batalha) {
    if (estado.resultado) {
      await clicar(aba.page.getByRole('button', nome(t(aba.tela === 'resultado' ? 'continuar' : 'verResultado'))))
      return false
    }
    if (!casos.has('vida-cheia') && !Object.values(estado.estoqueCura).some(n => n > 0)) {
      const compra = await campanha.abrirCompraCura(estado, 'cafe')
      if (compra && await clicar(compra, 'comprar', { testar: false })) estado = await observar(aba)
    }
    return !await campanha.prepararLuta(estado, { arriscada: casos.has('vida-cheia') && casos.has('estoque-zero') })
  }
  if (aba.tela !== 'batalha') await clicar(aba.page.getByRole('button', nome(t('acompanharPercurso'))))
  const [alvo] = alvosDeCura(estado, casos)
  if (!alvo) {
    if (!casos.has('estoque-zero')) {
      const ferido = estado.batalha.combatentes.find(m => !m.ko && m.vida < m.vidaMax)
      if (ferido) {
        await clicar(ficha(aba, ferido.id).and(aba.page.locator(':not([aria-pressed=true])')))
        const item = Object.keys(ITENS_CURA).filter(id => estado.estoqueCura[id] > 0)
          .sort((a, b) => estado.estoqueCura[a] - estado.estoqueCura[b])[0]
        if (item) await clicar(aba.page.locator(`.jdb-luta-acoes-membro [data-cura-item="${item}"]`), 'cura', { testar: false })
      }
    }
    return false
  }
  await clicar(ficha(aba, alvo.membro).and(aba.page.locator(':not([aria-pressed=true])')))
  const botao = aba.page.locator(`.jdb-luta-acoes-membro [data-cura-item="${alvo.item}"]`)
  if (!await botao.isVisible()) return false
  const ponto = await pontoDoAlvo(botao)
  const antes = await observar(aba)
  if (ponto.fora || ponto.bloqueado || !alvosDeCura(antes, casos).some(a => a.caso === alvo.caso && a.membro === alvo.membro && a.item === alvo.item)) return false
  registrar(`Cura · ${alvo.caso} · ${alvo.membro} / ${alvo.item}`)
  await acionar(aba, botao, aba.movel ? 'toque' : 'mouse', { ponto })
  await esperar(1100)
  const depois = await observar(aba)
  verificarTentativaCura(antes, depois, alvo, falhar)
  casos.add(alvo.caso)
  return casos.size === 3
}

export async function testarSaidaDaLuta({ aba, clicar, esperar, falhar, registrar, campanha }) {
  const { page } = aba
  const botao = chave => page.getByRole('button', nome(t(chave)))
  const inicial = await observar(aba)
  if (!inicial) return true
  if (!inicial.batalha) {
    if (inicial.resultado) {
      await clicar(botao(aba.tela === 'resultado' ? 'continuar' : 'verResultado'))
      return false
    }
    return !await campanha.prepararLuta(inicial)
  }
  if (aba.tela !== 'batalha') await clicar(botao('acompanharPercurso'))
  if (!inicial.batalha.inimigos.some(i => i.vida > 0)) return false

  async function observarAcao(alvo, gesto) {
    const antes = await observar(aba)
    if (!await clicar(alvo, null, { testar: false })) return false
    const depois = await observar(aba)
    verificarSaidaDaLuta(antes, depois, falhar, gesto)
    return true
  }

  registrar('Sair em encontro · Voltar à cidade → trocar de aba na doca → acompanhar percurso → Recuar')
  if (!await observarAcao(botao('deixarRodando'), 'cidade')) return false
  const doca = aba.tela === 'menu' ? 'mapa' : 'menu'
  if (!await observarAcao(campanha.doca(doca), 'doca')) return false
  if (!await observarAcao(botao('acompanharPercurso').or(botao('verResultado')), 'voltar')) return false
  if (!aba.estado?.batalha) return false
  if (!await observarAcao(botao('recuar'), 'recuar')) return false
  const resultado = aba.estado
  await esperar(1250)
  verificarSaidaDaLuta(inicial, await observar(aba), falhar, 'recuar')
  if (resultado?.resultado && aba.estado?.resultado?.desfecho !== resultado.resultado.desfecho) {
    await falhar('saida-da-luta', 'alta', 'O desfecho mudou sozinho após recuar')
  }
  return true
}

async function botoesAoAlcance(aba, alvo, quantidade) {
  const { page } = aba
  const centro = await pontoDoAlvo(alvo)
  if (centro.fora || centro.bloqueado) return null
  const botoes = page.locator('.jdb-preview :is(.jdb-loja-curas button, .jdb-ticket-nivel button, .jdb-luta-ficha, .jdb-luta-recuar, .jdb-doca button):visible:enabled')
  const extras = await botoes.evaluateAll((lista, centro) => lista.flatMap((el, indice) => {
    const caixa = el.getBoundingClientRect()
    const x = Math.round(caixa.x + caixa.width / 2), y = Math.round(caixa.y + caixa.height / 2)
    if ((x === centro.x && y === centro.y) || !el.contains(document.elementFromPoint(x, y))) return []
    return [{ x, y, indice }]
  }), centro)
  if (extras.length < quantidade - 1) return null
  const acompanhantes = extras.slice(0, quantidade - 1)
  return {
    pontos: [centro, ...acompanhantes],
    alvos: await Promise.all([alvo, ...acompanhantes.map(p => botoes.nth(p.indice))].map(alvoTransacao)),
  }
}

export async function testarMultitoque({ aba, clicar, esperar, registrar, falhar, campanha }, testados) {
  const { page } = aba
  let estado = await observar(aba)
  if (!estado) return true
  let alvo, tipo
  if (aba.tela === 'batalha') {
    const palco = await page.locator('.jdb-luta-palco').boundingBox()
    if (palco && !testados.has('arrastar')) {
      const de = { x: palco.x + palco.width * .25, y: palco.y + palco.height * .5 }
      const ate = { x: palco.x + palco.width * .75, y: de.y }
      if (de.y > 0 && de.y < page.viewportSize().height) {
        registrar('Multitoque · arrastar no palco da luta')
        await gestoDeToque(aba, [de], { fim: ate })
        verificarMultitoque(estado, await observar(aba), [], t, falhar)
        testados.add('arrastar')
      }
    }
    estado = await observar(aba)
    const ferido = estado?.batalha?.combatentes.find(m => !m.ko && m.vida < m.vidaMax)
    if (!ferido) return testados.has('cura')
    if (!Object.values(estado.estoqueCura).some(n => n > 0)) return true
    await clicar(ficha(aba, ferido.id).and(page.locator(':not([aria-pressed=true])')))
    alvo = page.locator('.jdb-luta-acoes-membro [data-cura-item]:enabled').first()
    tipo = 'cura'
  } else if (estado.batalha || estado.resultado) {
    const chave = estado.batalha ? 'acompanharPercurso' : aba.tela === 'resultado' ? 'continuar' : 'verResultado'
    await clicar(page.getByRole('button', nome(t(chave))))
    return false
  } else {
    const comprar = !testados.has('comprar') || !Object.values(estado.estoqueCura).some(n => n > 0)
    if (comprar) alvo = await campanha.abrirCompraCura(estado, 'cafe')
    tipo = alvo ? 'comprar' : 'rota'
    alvo ??= await campanha.prepararLuta(estado, { apenasPreparar: true })
  }
  if (!alvo || !await alvo.isVisible() || await alvo.evaluate(el => el.matches(':disabled,[aria-disabled=true]'))) return true
  const quantidade = testados.has('2') && !testados.has('3') ? 3 : 2
  const gesto = await botoesAoAlcance(aba, alvo, quantidade)
  if (!gesto) return tipo !== 'rota'
  const antes = await observar(aba)
  registrar(`Multitoque · ${quantidade} dedos em botões distintos · ${tipo}`)
  await gestoDeToque(aba, gesto.pontos)
  await esperar(1150)
  const depois = await observar(aba)
  verificarMultitoque(antes, depois, gesto.alvos, t, falhar)
  testados.add(String(quantidade))
  testados.add(tipo)
  // O navegador pode cancelar os cliques simultâneos. Prepare o estoque e a luta com toques comuns depois da medição.
  if (tipo === 'comprar' && depois && !Object.values(depois.estoqueCura).some(n => n > 0)) {
    const compra = await campanha.abrirCompraCura(depois, 'cafe')
    if (compra) await clicar(compra, 'comprar', { testar: false })
  }
  if (tipo === 'rota' && depois && !depois.batalha && !depois.resultado && (!testados.has('arrastar') || !testados.has('cura'))) {
    await campanha.prepararLuta(depois)
  }
  return tipo !== 'rota' || testados.has('cura') && testados.has('arrastar')
}

export async function testarCervejas({ aba, clicar, falhar, campanha, registrar }, preferirFesta) {
  const antes = await campanha.estado()
  verificarCervejas(antes, falhar)
  if (!antes) return
  const { page } = aba
  if (preferirFesta && antes.saldo.sonho === 0 && destinoLiberado(antes, 'laje')) {
    if (!await campanha.irPara('clube', antes)) return
    const aberto = await campanha.ticket('festa').getByRole('button', nome(t('iniciarBatalha'))).isVisible()
    verificarCervejas(await observar(aba) ?? antes, falhar, antes, { festaDisponivel: aberto })
  } else if (antes.barrilCarvalho && destinoLiberado(antes, 'feira') && await campanha.irPara('barrilCarvalho', antes)) {
    await clicar(page.locator('.jdb-predio [data-jdb-pular-cerveja]'))
    const retirar = page.locator('[data-jdb-retirar-barril]')
    if (!await retirar.isVisible()) {
      await clicar(page.locator('[data-jdb-encher-barril]'))
      return
    }
    const rendimento = Number((await retirar.textContent()).match(/\d+/)?.[0])
    registrar(`Barril de Carvalho · rendimento exibido ${rendimento}`)
    await clicar(retirar, null, { testar: false })
    verificarCervejas(await observar(aba) ?? antes, falhar, antes, { rendimento })
  }
}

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
