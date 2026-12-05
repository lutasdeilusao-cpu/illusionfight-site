// Bot QA da campanha Marelia, 1951 — joga do zero até a festa do Rei PELA TELA (cliques reais).
// Só LÊ o estado (window.__jdbQA, modo acelerado do admin) para decidir; toda ação é um clique.
// Política de jogador: segue a trilha; no muro, farma a rota pedida; compra, equipa e melhora; liga automático.
// Uso: node bot-jack/olhar.mjs ./campanha.mjs   (RODADA=n para nomear fotos/relatório)
import fs from 'node:fs'
const R = process.cwd() + '/src/pages/games/JackDreamBeer/'
const E = await import(R + 'engine.js'), W = await import(R + 'world.js'), C = await import(R + 'combate.js'), B = await import(R + 'bando.js')
const { BARRIL, CERVEJARIA, RECEITA_SONHO, PREDIOS_CERVEJA, abastecimento, rendimentoBarril } = await import(R + 'cervejas.js')
const { MISSOES } = await import(R + 'missoes.js')
const { t, nomeLocal } = (await import(R + 'text.js')).linguagem('pt')
const RODADA = process.env.RODADA || '1'
const OUT = (process.env.OUT || '/tmp/claude-1000/s/170355706514/scratchpad/jdb/') + `campanha${RODADA}/`
fs.mkdirSync(OUT, { recursive: true })
const LIMITE_MIN = +(process.env.LIMITE_MIN || 90)
const LOCAL_DA_ROTA = Object.fromEntries(Object.entries(W.LOCAIS_DAS_ROTAS).flatMap(([l, rs]) => rs.map(r => [r, l])))
const INTER = { bengala: 'paje', sinal: 'oficina', delegacia: 'delegacia', livroCaixa: 'escritorio' }
const bairroDe = l => Object.keys(W.CIDADES).find(c => W.CIDADES[c].locais.includes(l))
const log = [], erros = [], marcos = []
const nota = s => { const l = `[${new Date().toISOString().slice(11, 19)}] ${s}`; log.push(l); console.log(l); fs.appendFileSync(OUT + 'log.txt', l + '\n') }
const RETOMAR = process.env.RETOMAR === '1'

export default async (p, foto) => {
  p.on('dialog', d => d.accept())
  p.on('pageerror', e => erros.push(e.message))
  const est = () => p.evaluate(() => {
    const qa = window.__jdbQA
    return qa ? { ...qa.estado, nivelDoBando: qa.nivelDoBando } : null
  })
  const espera = ms => p.waitForTimeout(ms)
  const clicar = async (loc, ms = 350) => {
    try { if (await loc.count() && await loc.first().isEnabled()) { await loc.first().click({ timeout: 4000 }); await espera(ms); return true } } catch (x) { nota('clique falhou: ' + x.message.split('\n')[0]) }
    return false
  }
  const doca = nome => clicar(p.locator(`.jdb-doca button[aria-label="${t(nome)}"]`), 600)
  const fotoMarco = async nome => { await p.screenshot({ path: OUT + nome + '.png' }) }

  const pularCura = () => clicar(p.locator('[data-jdb-pular-cura]:visible'), 150)
  const pularCerveja = () => clicar(p.locator('[data-jdb-pular-cerveja]:visible'), 150)

  // Fecha avisos de ausência, resultado de luta e tutorial de cura.
  async function limpar() {
    const e = await est()
    if (e && e.tela !== 'mapa' && e.tela !== 'batalha' && !e.resultado) {
      await clicar(p.locator('button:visible:not(:disabled)').filter({ hasText: /pular|avançar|acordar|sair para a rua|começar/i }), 800)
      if (['bolsa', 'atividades', 'diario', 'viagem', 'menu'].includes(e.tela)) await clicar(p.locator('.jdb-doca button[aria-label="Cidade"]'), 500)
    }
    if (e?.resultado) { await clicar(p.getByRole('button', { name: /^continuar$/i })); }
    for (let i = 0; i < 3 && await p.locator('.jdb-ausencia').count(); i++) await clicar(p.locator('.jdb-ausencia button').last(), 500)
    await pularCura()
  }

  // ---- começo do zero
  await p.getByRole('button', { name: /acelerad/i }).click(); await espera(2500)
  await limpar()
  if (!RETOMAR) { fs.rmSync(OUT + 'log.txt', { force: true }); await doca('menu'); await clicar(p.getByRole('button', { name: /reiniciar/i }), 2500) }
  else nota('RETOMANDO do save (navegador caiu por fora)')
  for (let i = 0; i < 20 && (await est())?.tela !== 'mapa'; i++) {
    await clicar(p.locator('button:visible:not(:disabled)').filter({ hasText: /pular|avançar|acordar|sair para a rua|começar/i }), 1500)
  }
  // velocidade máxima: toca no botão ⏩ até o estado marcar 600×
  for (let i = 0; i < 12 && (await est()).velocidade !== 600; i++) await clicar(p.locator('button').filter({ hasText: /⏩/ }), 250)
  nota('começo: ' + JSON.stringify({ tela: (await est()).tela, vel: (await est()).velocidade }))

  async function irPara(local) {
    let e = await est()
    const b = bairroDe(local)
    if (e.cidade !== b) {
      await doca('viagem')
      const card = p.locator('.jdb-expedicao').filter({ has: p.locator('h3', { hasText: new RegExp('^' + t(b) + '$') }) })
      if (!(await clicar(card.getByRole('button'), 900))) { nota(`não consegui viajar para ${b}`); return false }
    }
    await doca('mapa')
    e = await est()
    const bloqueio = E.bloqueioLocal(e, local)
    if (bloqueio && bloqueio.chave !== 'bloqueioAcessoCerveja') return false
    if (e.local !== local || bloqueio) {
      if (!(await clicar(p.locator(`.jdb-lugar[aria-label="${nomeLocal(local)}"]`), 300))) { nota(`lugar sumido: ${local}`); return false }
      if (bloqueio && !(await clicar(p.locator(`[data-jdb-abrir-acesso="${local}"]`)))) return false
      for (let i = 0; i < 20 && (await est()).local !== local; i++) await espera(200)
    }
    if ((await est()).local !== local) return false
    await clicar(p.locator('.jdb-balao-rua .jdb-preview-principal'), 700)
    await pularCerveja()
    return (await est()).local === local
  }

  const ticket = rota => p.locator('.jdb-ticket').filter({ has: p.locator('h3', { hasText: new RegExp('^' + t(rota) + '$') }) }).first()

  async function ajustarNivel(rota, alvo) {
    const tk = ticket(rota)
    for (let i = 0; i < 12; i++) {
      const n = C.nivelDe(await est(), rota)
      if (n === alvo) return
      const b = tk.locator(`button[aria-label="${t(n < alvo ? 'nivelSeguinte' : 'nivelAnterior')}"]`)
      if (!(await clicar(b, 150))) return
    }
  }

  async function lutar(rota, nivel) {
    if (!(await irPara(LOCAL_DA_ROTA[rota]))) return false
    if (C.CONFRONTOS[rota] && nivel) await ajustarNivel(rota, nivel)
    const ok = await clicar(ticket(rota).getByRole('button', { name: new RegExp(t('iniciarBatalha') + '|' + t('iniciarRota')) }), 800)
    if (!ok) return false
    const inicio = Date.now()
    let fotografou = false
    while (Date.now() - inicio < 120000) {
      const e = await est()
      if (!e.flags.tutorialCura) await pularCura()
      if (!fotografou && e?.tela === 'batalha' && e.batalha?.inimigos?.some(inimigo => inimigo.vida > 0) &&
          await p.locator('.jdb-percurso-rival[data-caiu="false"]').count()) {
        await fotoMarco(`luta-${rota}`)
        fotografou = true
      }
      if (!e.batalha && !e.rotas[rota]?.proximo) break
      if (e.resultado) break
      await espera(500)
    }
    const e = await est()
    if (e.resultado) nota(`luta ${rota} nv${e.resultado.nivel ?? nivel ?? 1}: ${e.resultado.desfecho} · bando ${e.bando.party.join('+')}`)
    await limpar()
    return true
  }

  async function comprarEquiparMelhorar() {
    let e = await est()
    for (const [loja, itens] of Object.entries(W.LOJAS)) for (const id of itens) {
      e = await est()
      const it = W.ITENS[id]
      if (!it || e.itens[id] || !E.destinoLiberado(e, bairroDe(loja)) || B.restricaoDeCompra(e, id)) continue
      const reserva = it.moeda === 'barril' && !e.saldo.sonho && e.nivelDoBando >= 40 ? RECEITA_SONHO.barril : 0
      if ((e.saldo[it.moeda] ?? 0) < it.preco + reserva) continue
      if (!(await irPara(loja))) continue
      await clicar(p.locator(`.jdb-loja-objeto[aria-label="${t(id)}"]`), 300)
      if (await clicar(p.locator('.jdb-loja-oferta button').filter({ hasText: new RegExp(t('comprar'), 'i') }), 500) && (await est()).itens[id]) nota(`comprou ${id}`)
    }
    // maleta: cada item para quem pode usar e tem o espaço vazio ou pior; depois melhora o que der
    e = await est()
    const pendentes = []
    for (const [id, tem] of Object.entries(e.itens)) {
      const it = W.ITENS[id]; if (!tem || !it?.espaco || B.donoDoItem(e, id)) continue
      const m = e.bando.party.find(m => { const atual = e.bando.membros[m].equipado?.[it.espaco]; return B.podeEquipar(e, m, id) && (!atual || (W.ITENS[atual].poder ?? 0) < (it.poder ?? 0)) })
      if (m) pendentes.push([m, id])
    }
    const melhorar = []
    for (const m of e.bando.party) for (const id of Object.values(e.bando.membros[m].equipado ?? {}).filter(Boolean)) {
      const n = e.bando.membros[m].melhorias[id] ?? 0
      if (n >= W.MELHORIA_MAX) continue
      const custo = W.custoMelhoria(id, n), bolso = { ...e.saldo, ...e.espolio }
      if (Object.entries(custo).every(([k, v]) => (bolso[k] ?? 0) >= v)) melhorar.push([m, id])
    }
    if (!pendentes.length && !melhorar.length) return
    await doca('bolsa')
    for (const [m, id] of [...pendentes, ...melhorar]) {
      await clicar(p.locator(`.jdb-maleta-membros button[data-membro="${m}"]`), 250)
      await clicar(p.locator(`.jdb-maleta-itens button[aria-label="${t(id)}"]`), 250)
      if (pendentes.some(([a, b]) => a === m && b === id)) {
        if (await clicar(p.locator('.jdb-maleta button').filter({ hasText: new RegExp('^' + t('equipar') + '$', 'i') }), 300)) nota(`equipou ${id} em ${m}`)
      } else {
        for (let k = 0; k < 4; k++) if (!(await clicar(p.locator('.jdb-maleta button').filter({ hasText: new RegExp(t('melhorar'), 'i') }), 250))) break
        nota(`melhorou ${id} de ${m} → +${(await est()).bando.membros[m].melhorias[id] ?? 0}`)
      }
    }
    await doca('mapa')
  }

  async function administrarCervejas() {
    let e = await est()
    const prontas = MISSOES.filter(({ id, total, premio }) =>
      premio?.trigo && e.missoes.progresso[id] >= total && !e.missoes.concluidas[id])
    if (prontas.length && await doca('diario')) {
      for (const { id } of prontas) {
        const botao = p.locator(`[data-jdb-receber-missao="${id}"]`)
        if (!await botao.count()) continue
        const grupo = botao.locator('xpath=ancestor::details[1]')
        if (await grupo.getAttribute('open') === null) await clicar(grupo.locator('summary'))
        if (await clicar(botao)) nota(`resgatou trigo na missão ${id}`)
      }
      await doca('mapa')
    }
    const capacidade = e.cervejaria && CERVEJARIA.capacidade[e.cervejaria.capacidade] * CERVEJARIA.pilsenPorLote
    if (e.nivelDoBando >= PREDIOS_CERVEJA.cervejaria.nivel &&
        (!e.cervejaria || (e.cervejaria.pilsen <= capacidade / 4 && abastecimento(e.cervejaria, e.saldo))) &&
        await irPara('cervejaria')) {
      if (await clicar(p.locator('[data-jdb-comprar-predio="cervejaria"]'))) nota('comprou a cervejaria')
      for (const id of Object.keys(CERVEJARIA.melhorias)) {
        e = await est()
        const preco = CERVEJARIA.melhorias[id][e.cervejaria?.[id]]
        if (preco && e.saldo.puroMalte >= preco + BARRIL.custo.puroMalte &&
            await clicar(p.locator(`[data-jdb-melhorar-cerveja="${id}"]`))) nota(`melhorou ${id} da cervejaria`)
      }
      if (await clicar(p.locator('[data-jdb-abastecer]'))) nota('abasteceu a cervejaria')
    }
    e = await est()
    const ingredientes = custo => Object.entries(custo).every(([id, n]) => e.saldo[id] >= n)
    const barril = e.barrilCarvalho
    const teto = barril && rendimentoBarril(barril, e.segundos) === BARRIL.max
    if (e.nivelDoBando >= PREDIOS_CERVEJA.barrilCarvalho.nivel &&
        (teto || (barril?.inicio === null && ingredientes(BARRIL.custo)) ||
          (!barril && ingredientes(PREDIOS_CERVEJA.barrilCarvalho.custo))) &&
        await irPara('barrilCarvalho')) {
      if (await clicar(p.locator('[data-jdb-comprar-predio="barrilCarvalho"]'))) nota('comprou o barril de carvalho')
      if (teto && await clicar(p.locator('[data-jdb-retirar-barril]'))) nota('retirou cerveja envelhecida')
      if (await clicar(p.locator('[data-jdb-encher-barril]'))) nota('depositou puro malte e bock no barril')
    }
    e = await est()
    if (!e.saldo.sonho && e.nivelDoBando >= PREDIOS_CERVEJA.balcaoReceitas.nivel && ingredientes(RECEITA_SONHO) &&
        await irPara('balcaoReceitas') && await clicar(p.locator('[data-jdb-preparar-sonho]'))) nota('preparou a cerveja do sonho')
  }

  async function prepararCura() {
    let e = await est()
    if (!e.curaAuto && await doca('menu')) {
      if (await clicar(p.getByRole('button', { name: t('curaAuto'), pressed: false }))) nota('ligou cura automática')
      await doca('mapa')
      e = await est()
    }
    if (!E.localDisponivel(e, W.LOJA_CURA)) return
    const itens = Object.entries(W.ITENS_CURA).filter(([id, item]) =>
      e.estoqueCura[id] < Math.ceil(E.limiteEstoqueCura(e, id) / 2) && e.saldo[item.moeda] >= item.preco + 10)
    if (!itens.length || !(await irPara(W.LOJA_CURA))) return
    await pularCura()
    for (const [id, item] of itens) {
      if (!(await clicar(p.locator(`.jdb-loja-item-cura[data-cura-item="${id}"]`), 150))) continue
      const comprar = p.locator(`[data-comprar-cura="${id}"]`)
      const limite = E.limiteEstoqueCura(await est(), id)
      let comprados = 0
      for (let i = 0; i < limite; i++) {
        const antes = await est()
        if (antes.estoqueCura[id] >= limite || antes.saldo[item.moeda] < item.preco + 10 || !(await clicar(comprar, 650))) break
        comprados++
      }
      if (comprados) nota(`reabasteceu ${id} · estoque ${(await est()).estoqueCura[id]}/${limite}`)
    }
  }

  async function ligarAutos() {
    const e = await est()
    const tr = E.treinoAtual(e)?.rota
    const rotas = Object.keys(C.CONFRONTOS).filter(id => id !== 'ilha' && id !== 'festa' && E.rotaLiberada(e, id) && e.concluidas[id])
    const melhores = rotas.sort((a, b) => (b === tr) - (a === tr) || (C.DEGRAU[b] ?? 0) - (C.DEGRAU[a] ?? 0)).slice(0, E.limiteAuto(e))
    for (const id of Object.keys(e.rotas)) if (e.rotas[id].auto && !melhores.includes(id) && LOCAL_DA_ROTA[id]) {
      if (await irPara(LOCAL_DA_ROTA[id])) await clicar(ticket(id).getByRole('button', { name: t('desligarAuto') }))
    }
    for (const id of melhores) {
      const atual = await est()
      let n = C.nivelAberto(atual, id); if (E.perigo(atual, id, n) > 2) while (n > 1 && E.perigo(atual, id, n) > 1) n--
      if (atual.rotas[id]?.auto && C.nivelDe(atual, id) === n) continue
      if (!(await irPara(LOCAL_DA_ROTA[id]))) continue
      await ajustarNivel(id, n)
      if (!atual.rotas[id]?.auto && await clicar(ticket(id).getByRole('button', { name: t('ligarAuto') }))) nota(`auto ${id} nv${n}`)
    }
  }

  // ---- laço principal
  const t0 = Date.now()
  let ultimaTarefa = null, desde = Date.now(), ultimoProgresso = '', desdeJogo = 0
  while (Date.now() - t0 < LIMITE_MIN * 60000) {
    await limpar()
    const e = await est()
    const alvo = E.tarefaAtual(e)
    const rot = alvo === 'treino' ? `treino ${JSON.stringify(E.treinoAtual(e))}` : alvo
    if (rot !== ultimaTarefa) {
      marcos.push({ tarefa: rot, jogoH: +(e.segundos / 3600).toFixed(2), realMin: +((Date.now() - t0) / 60000).toFixed(1) })
      nota(`>> ${rot} (bando Nv ${e.nivelDoBando}, jogo ${(e.segundos / 3600).toFixed(1)}h)`)
      if (alvo !== 'treino') await fotoMarco(`${String(marcos.length).padStart(2, '0')}-${alvo}`)
      ultimaTarefa = rot; desde = Date.now()
    }
    if (alvo === 'final') { nota('FINAL alcançado'); break }
    if (INTER[alvo]) {
      if (await irPara(INTER[alvo])) {
        if (alvo === 'bengala') await clicar(p.locator('.jdb-loja-objeto').filter({ hasText: new RegExp(t('bengala'), 'i') }), 500)
        else await clicar(p.locator('.jdb-acao-grande'), 600)
      }
    } else if (E.rotaLiberada(e, alvo) && !e.batalha && (!C.CONFRONTOS[alvo] || E.perigo(e, alvo, 1) <= 2)) {
      await lutar(alvo, 1)
    }
    await administrarCervejas()
    await comprarEquiparMelhorar()
    await prepararCura()
    await ligarAutos()
    // O nível e o XP da party contam como progresso enquanto ela farma.
    const progresso = JSON.stringify([rot, e.nivelDoBando, e.bando.party.map(id => e.bando.membros[id].xp),
      e.cervejaria?.pilsen, e.barrilCarvalho?.inicio, e.saldo.barril, e.saldo.sonho])
    if (progresso !== ultimoProgresso) { ultimoProgresso = progresso; desdeJogo = e.segundos }
    if (e.segundos - desdeJogo > 8 * 3600) { nota(`TRAVADO em ${rot}: 8h de jogo sem progresso`); erros.push('travado ' + rot); break }
    if ((await est()).velocidade !== 600) await clicar(p.locator('button').filter({ hasText: /⏩/ }), 250)
    await espera(1500)
  }
  const e = await est()
  const relatorio = {
    rodada: RODADA, final: E.tarefaAtual(e) === 'final', jogoH: +(e.segundos / 3600).toFixed(2), realMin: +((Date.now() - t0) / 60000).toFixed(1),
    bando: e.bando.party, nivelDoBando: e.nivelDoBando,
    niveis: Object.fromEntries(e.bando.party.map(id => [id, e.bando.membros[id].nivel])),
    itens: Object.keys(e.itens), saldo: e.saldo, erros, marcos,
  }
  fs.writeFileSync(OUT + 'relatorio.json', JSON.stringify(relatorio, null, 2))
  await fotoMarco('zz-fim')
  nota(`RESULTADO: final=${relatorio.final} jogo=${relatorio.jogoH}h real=${relatorio.realMin}min erros=${erros.length}`)
}
