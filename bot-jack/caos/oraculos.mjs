import { setTimeout as espera } from 'node:timers/promises'
import { rotaLiberada, tarefaAtual, taxaDeProducao } from '../../src/pages/games/JackDreamBeer/engine.js'
import { ITENS, ITENS_CURA, MELHORIA_MAX, ROTAS, SERVICOS, custoMelhoria } from '../../src/pages/games/JackDreamBeer/world.js'
import { BARRIL, CERVEJAS, rendimentoBarril } from '../../src/pages/games/JackDreamBeer/cervejas.js'
import { MISSOES } from '../../src/pages/games/JackDreamBeer/missoes.js'
import { NIVEL_PERSONAGEM_MAX, donoExclusivo, nivelMinimoDoItem, xpParaSubir } from '../../src/pages/games/JackDreamBeer/progressao.js'
import { TABELA_SAVES } from '../../src/pages/games/JackDreamBeer/tempoServidor.js'
import { BOTOES } from './entradas.mjs'

const JOGO = '.jdb-preview'
const SALDOS_CERVEJA = new Set(Object.values(CERVEJAS))

export function abortoDeSaveEmNavegacao({ erro, metodo, url, trocandoDocumento }) {
  return Boolean(trocandoDocumento && erro === 'net::ERR_ABORTED' && ['PATCH', 'POST'].includes(metodo) &&
    new URL(url).pathname === '/rest/v1/' + TABELA_SAVES)
}

export function ignorarFalhaDeRede({ erro, metodo, url, tipo, trocandoDocumento }) {
  if (erro !== 'net::ERR_ABORTED') return false
  const { hostname, pathname } = new URL(url)
  if (['PATCH', 'POST'].includes(metodo) && pathname === '/rest/v1/' + TABELA_SAVES) return false
  const analytics = /(^|\.)(google-analytics\.com|analytics\.google\.com|googletagmanager\.com)$/.test(hostname)
  return metodo === 'GET' || analytics || !['xhr', 'fetch'].includes(tipo) || trocandoDocumento
}

export async function observar(aba) {
  const atual = await aba.page.evaluate(() => ({
    tela: document.querySelector('.jdb-preview')?.dataset.tela ?? location.pathname,
    estado: window.__jdbQA?.estado ?? null,
    nivelDoBando: window.__jdbQA?.nivelDoBando,
  }))
  aba.tela = atual.tela
  aba.estado = atual.estado && { ...atual.estado, nivelDoBando: atual.nivelDoBando }
  if (aba.estado) aba.ultimoEstado = aba.estado
  return aba.estado
}

export function resumir(estado) {
  if (!estado) return null
  return {
    velocidade: estado.velocidade, segundos: estado.segundos, cidade: estado.cidade, local: estado.local,
    saldo: estado.saldo, tarefa: tarefaAtual(estado), batalha: estado.batalha?.rota, resultado: estado.resultado?.desfecho,
    concluidas: estado.concluidas, missoes: estado.missoes?.concluidas, itens: Object.keys(estado.itens ?? {}),
    bando: Object.fromEntries(Object.entries(estado.bando.membros).map(([id, { nivel, xp, equipado, melhorias }]) =>
      [id, { nivel, xp, equipado, melhorias }])),
  }
}

export async function efeito(aba) {
  const { page } = aba
  return page.evaluate(() => {
    const jogo = document.querySelector('.jdb-preview')
    const qa = window.__jdbQA?.estado
    const visivel = no => !!(no?.getClientRects().length && getComputedStyle(no).visibility === 'visible')
    const seletores = '.jdb-opcoes, [role="dialog"], [role="status"], .jdb-loja-oferta, .jdb-maleta-detalhe, .jdb-balao-rua, h1, h2, summary, button, [role="button"]'
    const controles = [...(jogo?.querySelectorAll(seletores) ?? [])].filter(visivel).map(no => [
      no.className.baseVal ?? no.className, no.getAttribute('aria-label')?.replace(/\d+×/g, '×'),
      no.matches('button,summary,[role],h1,h2') ? no.textContent.trim().replace(/\s+/g, ' ').replace(/\d+/g, '#') : '',
      no.getAttribute('aria-pressed'), no.getAttribute('aria-current'), no.disabled, no.parentElement?.open,
    ])
    const estado = qa && [qa.tela, qa.cidade, qa.local, qa.itens, qa.flags, qa.erro, qa.velocidade, qa.nivelEscolhido,
      qa.missoes?.concluidas, qa.batalha?.rota, qa.batalha?.comando, qa.resultado?.desfecho,
      Object.entries(qa.rotas).map(([id, r]) => [id, r.auto, r.estado]),
      Object.values(qa.bando.membros).map(m => [m.equipado, m.melhorias])]
    const foco = document.activeElement
    const detalhes = [...(jogo?.querySelectorAll('input[type=checkbox], .jdb-intro-quadro img, details, .jdb-luta-alvo') ?? [])]
      .map(el => [el.checked, el.getAttribute('src'), el.open, el.matches('select') ? el.value : null])
    return {
      efeito: JSON.stringify([location.href, jogo?.dataset.tela, controles, estado, detalhes]),
      tela: jogo?.dataset.tela,
      foco: foco === document.body ? '' : [foco?.outerHTML.slice(0, 450), [...(jogo?.querySelectorAll('*') ?? [])].indexOf(foco)].join('|'),
    }
  })
}

export function verificarEstado(estado, falhar, antes) {
  if (!estado) return
  for (const [moeda, valor] of Object.entries(estado.saldo)) {
    if (SALDOS_CERVEJA.has(moeda)) continue
    if (!Number.isFinite(valor) || valor < 0) falhar('saldo-invalido', 'alta', `Saldo inválido em ${moeda}`)
  }
  const donos = new Map()
  for (const [id, membro] of Object.entries(estado.bando.membros)) {
    const { nivel, xp } = membro
    if (!Number.isInteger(nivel) || nivel < 1 || nivel > NIVEL_PERSONAGEM_MAX ||
      !Number.isFinite(xp) || xp < 0 || xp >= xpParaSubir(nivel) || (nivel === NIVEL_PERSONAGEM_MAX && xp !== 0)) {
      falhar('nivel-xp', 'alta', `Nível ou XP incoerente para ${id}`)
    }
    for (const item of Object.values(membro.equipado ?? {}).filter(Boolean)) {
      const dono = donoExclusivo(item, ITENS[item])
      if (dono && dono !== id) falhar('equipamento-invalido', 'alta', `${item} exclusivo de ${dono} equipado em ${id}`)
      if (nivel < nivelMinimoDoItem(ITENS[item])) falhar('equipamento-invalido', 'alta', `${item} equipado abaixo do nível mínimo por ${id}`)
      if (donos.has(item)) falhar('equipamento-invalido', 'alta', `${item} equipado em mais de um membro`)
      donos.set(item, id)
    }
  }
  verificarCura(estado, falhar)
  verificarCervejas(estado, falhar, antes)
}

export function verificarJogadorNovo(estado, falhar) {
  if (!estado) return false
  const novo = estado.tela === 'intro' && estado.velocidade === 1 && !estado.acelerada &&
    estado.bando.membros.jack.nivel === 1 && !Object.keys(estado.concluidas).length
  if (!novo) falhar('jogador-novo', 'alta', 'Novo jogo não abriu a introdução com Jack no nível 1 em 1×')
  return novo
}

export function verificarSlotApagado(vazio, id, falhar) {
  if (!vazio) falhar('save-ressuscitado', 'alta', `O slot ${id} reapareceu após recarregar a segunda aba`)
  return vazio
}

export function verificarCura(estado, falhar) {
  if (!estado) return
  for (const [id, valor] of Object.entries(estado.estoqueCura ?? {})) {
    if (!Number.isInteger(valor) || valor < 0) falhar('estoque-cura-invalido', 'alta', `Estoque inválido de ${id}`, { valor })
  }
  for (const { id, vida, vidaMax } of estado.batalha?.combatentes ?? []) {
    if (!Number.isFinite(vida) || !Number.isFinite(vidaMax) || vidaMax <= 0 || vida < 0 || vida > vidaMax) {
      falhar('vida-invalida', 'alta', `Vida fora dos limites para ${id}`, { vida, vidaMax })
    }
  }
}

export function verificarTentativaCura(antes, depois, alvo, falhar) {
  verificarCura(depois, falhar)
  if (!antes?.estoqueCura || !depois?.estoqueCura || antes.curaAuto) return
  const gasto = antes.estoqueCura[alvo.item] - depois.estoqueCura[alvo.item]
  const membro = antes.batalha?.combatentes.find(m => m.id === alvo.membro)
  if (!membro) return
  const invalida = antes.estoqueCura[alvo.item] === 0 || membro.vida === membro.vidaMax ||
    (membro.ko && !ITENS_CURA[alvo.item].reanima)
  if (gasto > (invalida ? 0 : 1)) falhar('cura-cobrada-indevidamente', 'alta', `Uso inválido ou repetido de ${alvo.item} em ${alvo.membro}`, { gasto })
}

function mesmoPercurso(antes, depois) {
  return antes.batalha && depois.batalha && antes.batalha.rota === depois.batalha.rota &&
    antes.batalha.inicio === depois.batalha.inicio
}

function producao(antes, depois) {
  const taxa = taxaDeProducao(antes)
  return Math.floor(depois.segundos * taxa / 60) - Math.floor(antes.segundos * taxa / 60)
}

function outrasRotasConcluiram(antes, depois, rota) {
  return Object.entries(depois.concluidas).some(([id, total]) => id !== rota && total !== (antes.concluidas[id] ?? 0))
}

export function verificarSaidaDaLuta(antes, depois, falhar, gesto) {
  verificarCura(depois, falhar)
  if (!antes?.batalha || !depois || depois.segundos < antes.segundos) return
  const { rota, custo } = antes.batalha
  const conclusoes = (depois.concluidas[rota] ?? 0) - (antes.concluidas[rota] ?? 0)
  const resultado = depois.resultado?.rota === rota ? depois.resultado : null
  const continua = mesmoPercurso(antes, depois)
  const erro = mensagem => falhar('saida-da-luta', 'alta', mensagem, { rota, gesto })
  if (conclusoes > 1 || (conclusoes > 0 && (continua || resultado?.desfecho === 'retirada'))) {
    erro('Conclusão duplicada ou incompatível com o desfecho da luta')
  }
  if (gesto === 'recuar' && continua) erro('Recuar manteve o mesmo percurso em andamento')
  if (continua && depois.batalha.passo < antes.batalha.passo) erro('O percurso regrediu ao trocar de tela')

  const passos = continua ? depois.batalha.passo - antes.batalha.passo : null
  for (const [id, total] of Object.entries(antes.estoqueCura)) {
    const gasto = total - depois.estoqueCura[id]
    const cura = depois.batalha?.ultimo?.cura
    if (gasto < 0 || (continua && gasto > passos) ||
      (passos === 1 && gasto !== Number(cura?.item === id)) ||
      (!antes.curaAuto && antes.batalha.comando?.item !== id && gasto > 0)) {
      erro(`Estoque de ${id} mudou sem uma cura correspondente`)
    }
  }
  if (passos === 0 && antes.batalha.combatentes.some(m => depois.batalha.combatentes.find(a => a.id === m.id)?.vida !== m.vida)) {
    erro('A vida mudou sem avanço da luta')
  }
  if (passos === 1 && depois.batalha.ultimo?.cura) {
    const { id, cura } = depois.batalha.ultimo.cura
    const a = antes.batalha.combatentes.find(m => m.id === id)
    const b = depois.batalha.combatentes.find(m => m.id === id)
    if (!a || !b || cura <= 0 || b.vida - a.vida !== cura) erro('Cura gasta sem recuperar a vida anunciada')
  }
  if ((!continua && !resultado) || outrasRotasConcluiram(antes, depois, rota)) return
  const reembolso = resultado && resultado.desfecho !== 'vitoria' ? custo ?? ROTAS[rota].custo : {}
  const verificarCredito = (campo, anterior, atual) => {
    for (const moeda of Object.keys({ ...anterior, ...atual })) {
      const pilsen = moeda === 'cerveja' ? producao(antes, depois) : 0
      const espolio = (moeda in antes.saldo) === (campo === 'saldo') ? resultado?.espolio?.[moeda] ?? 0 : 0
      const maximo = campo === 'saldo' ? pilsen + (reembolso[moeda] ?? 0) + (resultado?.premio?.[moeda] ?? 0) + espolio : espolio
      if (moeda === 'puroMalte' && antes.cervejaria?.pilsen) continue
      if ((atual[moeda] ?? 0) - (anterior[moeda] ?? 0) > maximo) erro(`Crédito duplicado ou sem origem em ${moeda}`)
    }
  }
  verificarCredito('saldo', antes.saldo, depois.saldo)
  verificarCredito('espolio', antes.espolio, depois.espolio)
}

export function verificarCervejas(estado, falhar, antes, { rendimento, festaDisponivel } = {}) {
  if (!estado) return
  for (const [nome, chave] of Object.entries(CERVEJAS)) {
    const valor = estado.saldo[chave]
    if (!Number.isFinite(valor) || valor < 0) falhar('saldo-cerveja-invalido', 'alta', `Saldo inválido de ${nome}`, { valor })
  }
  const pilsen = estado.cervejaria?.pilsen
  if (estado.cervejaria && (!Number.isFinite(pilsen) || pilsen < 0)) falhar('saldo-cerveja-invalido', 'alta', 'Pilsen inválida na fila da cervejaria')
  const lote = estado.barrilCarvalho && rendimentoBarril(estado.barrilCarvalho, estado.segundos)
  const acimaDoTeto = valor => valor != null && (!Number.isFinite(valor) || valor > BARRIL.max || valor < 0)
  const retirado = antes?.barrilCarvalho?.inicio != null && estado.barrilCarvalho?.inicio === null
    ? estado.saldo.barril - antes.saldo.barril : null
  if ([lote, rendimento, retirado].some(acimaDoTeto)) falhar('rendimento-barril', 'alta', 'Rendimento do barril fora do limite por lote', { lote, rendimento, retirado })
  const custo = ROTAS.festa.custo.sonho
  const iniciou = antes && ((estado.batalha?.rota === 'festa' && !mesmoPercurso(antes, estado)) ||
    (antes.batalha?.rota !== 'festa' && (estado.concluidas.festa ?? 0) > (antes.concluidas.festa ?? 0)))
  if ((estado.saldo.sonho < custo && (festaDisponivel || rotaLiberada(estado, 'festa'))) ||
    (iniciou && antes.saldo.sonho < custo)) {
    falhar('festa-sem-sonho', 'alta', 'A Festa abriu sem Cerveja do Sonho suficiente')
  }
}

export function vigiarProgresso() {
  let assinatura
  let desde
  return (estado, falhar) => {
    if (!estado) return
    const tarefa = tarefaAtual(estado)
    // Contagens de farm sem XP não escondem um muro real da campanha.
    const atual = JSON.stringify([tarefa, estado.flags, estado.bando.party.map(id => {
      const { nivel, xp } = estado.bando.membros[id]
      return [id, nivel, xp]
    })])
    if (assinatura !== atual || estado.segundos < desde) {
      assinatura = atual
      desde = estado.segundos
    } else if (tarefa !== 'final' && estado.segundos - desde >= 8 * 3600) {
      falhar('progresso-travado', 'alta', `8h de jogo sem progresso na tarefa ${tarefa}`)
    }
  }
}

export function verificarSave(antes, depois, falhar, tolerancia = 1) {
  if (!antes || !depois) return false
  let integro = true
  if (depois.segundos + tolerancia < antes.segundos) {
    integro = false
    falhar('save-regrediu', 'alta', 'Tempo de jogo regrediu após retomar o mesmo slot', { antes: antes.segundos, depois: depois.segundos })
  }
  for (const [rota, quantidade] of Object.entries(antes.concluidas ?? {})) {
    const atual = depois.concluidas[rota] ?? 0
    if (atual < quantidade) {
      integro = false
      falhar('save-regrediu', 'alta', `Conclusões de ${rota} regrediram após retomar o mesmo slot`, { antes: quantidade, depois: atual })
    }
  }
  return integro
}

export async function alvoTransacao(alvo) {
  return alvo.evaluate(el => {
    const jogo = el.closest('.jdb-preview')
    const nome = el.getAttribute('aria-label') || el.textContent
    return {
      nome: nome.trim(), item: el.closest('.jdb-loja-oferta, .jdb-preview-linha')?.querySelector('h3')?.textContent.trim() ??
        jogo.querySelector('.jdb-maleta-itens [aria-pressed=true]')?.getAttribute('aria-label'),
      membro: jogo.querySelector('.jdb-maleta-membros [aria-pressed=true]')?.dataset.membro,
      rota: el.closest('.jdb-ticket')?.querySelector('h3')?.textContent,
      compraCura: el.dataset.comprarCura,
      cura: el.closest('.jdb-luta') ? el.dataset.curaItem : undefined,
    }
  })
}

export function verificarMultitoque(antes, depois, alvos, t, falhar) {
  verificarCura(depois, falhar)
  if (!antes || !depois || depois.segundos < antes.segundos) return
  const compras = new Set(), rotas = new Set(), curas = new Set()
  const itens = { ...ITENS, ...SERVICOS }
  for (const alvo of alvos) {
    if (alvo.cura) curas.add(alvo.cura)
    if (alvo.compraCura) compras.add(alvo.compraCura)
    if (alvo.nome.startsWith(t('comprar'))) {
      const compra = Object.keys(itens).find(id => t(id) === alvo.item)
      if (compra) compras.add(compra)
    }
    if ([t('iniciarBatalha'), t('iniciarRota')].includes(alvo.nome)) {
      const rota = Object.keys(ROTAS).find(id => t(id) === alvo.rota)
      if (rota) rotas.add(rota)
    }
  }
  const erro = (mensagem, dados) => falhar('multitoque-transacao', 'alta', mensagem, dados)
  const teto = {}
  const somar = (moeda, valor) => { teto[moeda] = (teto[moeda] ?? 0) + valor }
  for (const id of compras) {
    const item = ITENS_CURA[id] ?? itens[id]
    somar(item.moeda, item.preco)
    if (ITENS_CURA[id] && depois.estoqueCura[id] - antes.estoqueCura[id] > 1) erro(`Compra duplicada de ${id}`)
    const contar = e => e.eventos.filter(ev => ev.tipo === 'compra' && ev.alvo === id && ev.segundos >= antes.segundos).length
    if (contar(depois) - contar(antes) > 1) erro(`Compra duplicada de ${id}`)
  }
  for (const id of rotas) {
    for (const [moeda, valor] of Object.entries(ROTAS[id].custo)) somar(moeda, valor)
    if (!antes.rotas[id]?.auto && (depois.concluidas[id] ?? 0) - (antes.concluidas[id] ?? 0) > 1) erro(`Rota ${id} concluída mais de uma vez`)
  }
  if (!antes.curaAuto && !depois.curaAuto) {
    for (const [id, quantidade] of Object.entries(antes.estoqueCura)) {
      const gasto = quantidade - depois.estoqueCura[id]
      if (gasto > Number(curas.has(id))) erro(`Cura ${id} debitada além dos toques`, { gasto })
    }
  }
  if (Object.entries(depois.concluidas).some(([id, total]) => total !== (antes.concluidas[id] ?? 0)) ||
    (antes.batalha && !mesmoPercurso(antes, depois))) return
  for (const [moeda, limite] of Object.entries(teto)) {
    const pilsen = moeda === 'cerveja' ? producao(antes, depois) : 0
    const gasto = antes.saldo[moeda] - depois.saldo[moeda] + pilsen
    if (gasto > limite) erro(`Cobrança excedeu uma execução por controle em ${moeda}`, { gasto, limite })
  }
}

export function verificarSpam(antes, depois, alvo, t, falhar, tipo) {
  if (!antes || !depois) return
  const { nome } = alvo
  const itens = { ...ITENS, ...SERVICOS }
  const id = Object.keys(itens).find(chave => t(chave) === alvo.item)
  const eventos = depois.eventos.filter(evento => evento.segundos >= antes.segundos)
  const registros = (tipo, chave) => eventos.filter(e => e.tipo === tipo && e.alvo === chave).length -
    antes.eventos.filter(e => e.tipo === tipo && e.alvo === chave && e.segundos >= antes.segundos).length
  const erro = mensagem => falhar('spam-transacao', 'alta', mensagem)
  const gasto = (origem, recurso) => (origem.saldo[recurso] ?? origem.espolio?.[recurso] ?? 0) -
    (depois.saldo[recurso] ?? depois.espolio?.[recurso] ?? 0)
  const semPremios = JSON.stringify(antes.concluidas) === JSON.stringify(depois.concluidas) &&
    !Object.keys(depois.rotas).some(rota => depois.rotas[rota].auto && antes.rotas[rota]?.inicio !== depois.rotas[rota].inicio)
  if ((tipo === 'comprar' || nome.startsWith(t('comprar'))) && id) {
    const ganhou = !(antes.itens[id] || antes.flags[id]) && (depois.itens[id] || depois.flags[id])
    if (registros('compra', id) > 1 || (semPremios && ganhou && gasto(antes, itens[id].moeda) > itens[id].preco)) {
      erro(`Compra de ${id} cobrada mais de uma vez`)
    }
  }
  if (nome.startsWith(t('melhorar')) && ITENS[id]?.espaco && alvo.membro) {
    const anterior = antes.bando.membros[alvo.membro].melhorias[id] ?? 0
    const novo = depois.bando.membros[alvo.membro].melhorias[id] ?? 0
    const custo = {}
    for (let nivel = anterior; nivel < novo; nivel++) {
      for (const [recurso, valor] of Object.entries(custoMelhoria(id, nivel))) custo[recurso] = (custo[recurso] ?? 0) + valor
    }
    if (novo < anterior || novo > MELHORIA_MAX || (semPremios && Object.entries(custo).some(([recurso, valor]) => gasto(antes, recurso) > valor))) {
      erro(`Cobrança incoerente nas melhorias de ${id}`)
    }
  }
  if (nome === t('equipar') && id && ITENS[id]?.espaco && alvo.membro) {
    const { espaco } = ITENS[id]
    const equipado = depois.bando.membros[alvo.membro].equipado[espaco]
    if (equipado !== id && equipado !== null && equipado !== antes.bando.membros[alvo.membro].equipado[espaco]) {
      erro(`Spam ao equipar ${id} alterou para um terceiro item`)
    }
  }
  if (nome === t('receberMissao') && semPremios) {
    const novas = MISSOES.filter(m => !antes.missoes.concluidas[m.id] && depois.missoes.concluidas[m.id])
    const [missao] = novas
    if (novas.length > 1 || (missao && Object.entries(missao.premio ?? {}).some(([moeda, valor]) => -gasto(antes, moeda) > valor))) {
      erro('Recebimento duplicado de missão')
    }
  }
  if (nome === t('iniciarBatalha') || nome === t('iniciarRota')) {
    const rota = Object.keys(ROTAS).find(chave => t(chave) === alvo.rota)
    if (rota && !antes.rotas[rota]?.auto) {
      const repetiu = (depois.concluidas[rota] ?? 0) - (antes.concluidas[rota] ?? 0) > 1
      const cobrou = semPremios && Object.entries(ROTAS[rota].custo).some(([moeda, custo]) => moeda !== 'cerveja' && gasto(antes, moeda) > custo)
      if (repetiu || cobrou) erro(`Spam iniciou ou cobrou a rota ${rota} mais de uma vez`)
    }
  }
}

export async function verificarVisual(aba, falhar) {
  const medir = () => aba.page.evaluate(({ jogo, botoes }) => {
    if (document.querySelector('#ldi-rotate-lock')?.checkVisibility() ||
      document.querySelector('#ldi-intro')?.checkVisibility()) return {}
    const raiz = document.querySelector(jogo)
    const l = document.documentElement.clientWidth, a = document.documentElement.clientHeight
    function renderizado(no) {
      return no.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    }
    function naTela(no) {
      const r = no.getBoundingClientRect()
      return r.width > 1 && r.height > 1 && r.right > 0 && r.left < l && r.bottom > 0 && r.top < a
    }
    const arvore = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let no, visivel = false
    while ((no = arvore.nextNode())) {
      if (!no.textContent.trim() || no.parentElement.closest('style,script,noscript,[aria-hidden=true]')) continue
      if (renderizado(no.parentElement) && naTela(no.parentElement)) { visivel = true; break }
    }
    const midia = [...document.querySelectorAll('img, canvas, video, svg')].some(el =>
      (el.tagName !== 'IMG' || (el.complete && el.naturalWidth > 0)) && renderizado(el) && naTela(el))
    const cortados = new Set()
    const dialogo = raiz?.querySelector('[role="dialog"]')
    if (raiz && l <= 392) {
      const area = raiz.getBoundingClientRect()
      for (const el of (dialogo ?? raiz).querySelectorAll(botoes)) {
        if (!renderizado(el) || el.closest('[aria-hidden=true]')) continue
        const r = el.getBoundingClientRect()
        let recipiente = el.parentElement
        let rolagemX = false, rolagemY = false
        let borda = { left: Math.max(0, area.left), right: Math.min(l, area.right) }
        let corteVertical = el.closest('.jdb-doca, [role="dialog"]') ? { top: 0, bottom: a } : null
        while (recipiente && recipiente !== raiz) {
          const { overflowX, overflowY } = getComputedStyle(recipiente)
          rolagemX ||= /^(auto|scroll)$/.test(overflowX) && recipiente.scrollWidth > recipiente.clientWidth + 2
          rolagemY ||= /^(auto|scroll)$/.test(overflowY) && recipiente.scrollHeight > recipiente.clientHeight + 2
          if (/^(hidden|clip)$/.test(overflowX)) {
            const pai = recipiente.getBoundingClientRect()
            borda = { left: Math.max(borda.left, pai.left), right: Math.min(borda.right, pai.right) }
          }
          if (/^(hidden|clip)$/.test(overflowY)) {
            const pai = recipiente.getBoundingClientRect()
            corteVertical = { top: Math.max(corteVertical?.top ?? -Infinity, pai.top),
              bottom: Math.min(corteVertical?.bottom ?? Infinity, pai.bottom) }
          }
          recipiente = recipiente.parentElement
        }
        const horizontal = !rolagemX && r.width > 1 && (r.left < borda.left - 3 || r.right > borda.right + 3)
        const vertical = !rolagemY && corteVertical && r.height > 1 &&
          (r.top < corteVertical.top - 3 || r.bottom > corteVertical.bottom + 3)
        if (horizontal || vertical) {
          cortados.add((el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 100))
        }
      }
    }
    return { vazio: !visivel && !midia, cortados: [...cortados].slice(0, 12) }
  }, { jogo: JOGO, botoes: BOTOES })
  const dados = await medir()
  if (dados.vazio) {
    await espera(400)
    if ((await medir()).vazio) falhar('tela-vazia', 'alta', 'Tela branca ou preta sem conteúdo visível')
  }
  for (const nome of dados.cortados ?? []) falhar('layout-cortado', 'média', `Controle cortado ou fora da coluna de 390 px · ${nome}`)
  const escopo = aba.page.locator(JOGO)
  for (const botao of await escopo.getByRole('button', { name: '', exact: true }).all()) {
    if (!await botao.isVisible()) continue
    const seletor = await botao.evaluate(el => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].join('.') : ''))
    falhar('nome-acessivel', 'média', `Botão sem nome acessível · ${seletor}`)
  }
}

export async function testarEsc(aba, falhar) {
  const dialogos = aba.page.locator(`${JOGO} :is([role="dialog"],dialog[open]):visible`)
  if (!await dialogos.count()) return false
  await aba.page.keyboard.press('Escape')
  await espera(300)
  if (await dialogos.count()) falhar('escape-dialogo', 'média', 'Esc não fechou o diálogo aberto')
  return true
}

export async function testarTab(aba, falhar, registrar) {
  const { page } = aba
  const alvos = await page.evaluate(jogo => {
    const raiz = document.querySelector(jogo)
    const escopo = raiz?.querySelector('[role="dialog"], dialog[open]') ?? raiz
    if (!escopo) return []
    const ids = new WeakMap()
    const estilo = el => {
      const c = getComputedStyle(el)
      return { outline: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'transparent',
        sombra: c.boxShadow, cor: c.color, fundo: c.backgroundColor, borda: c.borderColor, filtro: c.filter }
    }
    const lista = [...escopo.querySelectorAll('button, [role="button"], select.jdb-luta-alvo')].filter(el =>
      !el.matches(':disabled,[aria-disabled=true]') && !el.closest('[inert],[aria-hidden=true]') &&
      el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }))
    const focaveis = new WeakMap([...document.querySelectorAll('button, a[href], input, select, summary, [tabindex]')]
      .map((el, indice) => [el, indice]))
    const estilos = lista.map((el, indice) => {
      ids.set(el, indice)
      return { indice, nome: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 100), normal: estilo(el) }
    })
    window.__caosFoco = () => {
      const el = document.activeElement
      const indice = ids.get(el)
      const visual = el ? estilo(el) : null
      const css = estilos[indice]?.normal
      const pos = el?.getBoundingClientRect()
      const naTela = pos && pos.right > 0 && pos.left < innerWidth && pos.bottom > 0 && pos.top < innerHeight
      return {
        indice, modal: escopo !== raiz, dentro: escopo.contains(el), mesmoDOM: lista.every(no => no.isConnected),
        // Contorno de foco conta mesmo com o botão rolado para fora da tela; outros sinais só valem na tela
        visivel: !!(visual && (visual.outline || naTela && el.matches(':focus-visible') && JSON.stringify(visual) !== JSON.stringify(css))),
        alvo: focaveis.get(el) ?? el?.tagName,
      }
    }
    return estilos
  }, JOGO)
  if (!alvos.length) return
  const vistos = new Set()
  const semFoco = new Set()
  const passos = async tecla => {
    const anteriores = new Set()
    let saiuDoJogo = false
    for (let i = 0; i < alvos.length + 40; i++) {
      await page.keyboard.press(tecla)
      const foco = await page.evaluate(() => window.__caosFoco())
      if (!foco?.mesmoDOM) return false
      saiuDoJogo ||= !foco.dentro
      if (foco.modal && !foco.dentro) falhar('foco-escapa', 'média', 'Tab escapou do diálogo aberto')
      if (foco.indice !== undefined) {
        vistos.add(foco.indice)
        if (!foco.visivel) semFoco.add(foco.indice)
      }
      const ref = foco.alvo
      if (anteriores.has(ref)) {
        if (!foco.modal && !saiuDoJogo && vistos.size < alvos.length) {
          falhar('foco-preso', 'média', 'A ordem de foco reiniciou antes de chegar a todos os botões')
        }
        return true
      }
      anteriores.add(ref)
    }
    return true
  }
  try {
    registrar('Tab e Shift+Tab · percorrer a ordem de foco')
    if (!await passos('Tab') || !await passos('Shift+Tab')) return
    for (const { indice, nome } of alvos) {
      if (!vistos.has(indice)) falhar('tab-inalcancavel', 'média', `Botão não alcançável por Tab · ${nome}`)
      else if (semFoco.has(indice)) falhar('foco-invisivel', 'média', `Botão sem indicador de foco visível · ${nome}`)
    }
  } finally { await page.evaluate(() => { delete window.__caosFoco }).catch(() => {}) }
}

// Luta beat'em up: ninguém pode ficar empilhado no palco, todo membro vivo luta e todo inimigo tem um oponente.
// Mede duas vezes com intervalo para não acusar quadro de transição.
export async function verificarLuta(aba, falhar) {
  const medir = () => aba.page.evaluate(() => {
    const palco = document.querySelector('.jdb-luta-palco')
    if (!palco?.checkVisibility()) return null
    const caixa = el => el.getBoundingClientRect()
    const membros = [...palco.querySelectorAll('.jdb-percurso-membro')].map(el => ({
      id: el.dataset.membro, alvo: el.dataset.alvo || '', r: caixa(el),
      ko: Boolean(el.querySelector('[data-acao="ko"]')) }))
    const rivais = [...palco.querySelectorAll('.jdb-percurso-rival[data-caiu="false"]')].map(el => ({
      id: el.dataset.inimigo, alvo: el.dataset.alvo || '', chegou: el.dataset.chegou === 'true' }))
    const sobre = (a, b) => {
      const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
      const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
      return x * y / Math.min(a.width * a.height, b.width * b.height || 1)
    }
    const empilhados = []
    for (let i = 0; i < membros.length; i++) for (let j = i + 1; j < membros.length; j++)
      if (sobre(membros[i].r, membros[j].r) > .55) empilhados.push(`${membros[i].id}+${membros[j].id}`)
    const vivos = membros.filter(m => !m.ko)
    const lutando = rivais.some(r => r.chegou)
    return {
      empilhados,
      parados: lutando ? vivos.filter(m => !m.alvo).map(m => m.id) : [],
      semOponente: rivais.filter(r => r.chegou && !vivos.some(m => m.id === r.alvo)).map(r => r.id),
    }
  })
  const a = await medir()
  if (!a) return
  await espera(1200)
  const b = await medir()
  if (!b) return
  const persistiu = campo => a[campo].filter(x => b[campo].includes(x))
  for (const par of persistiu('empilhados')) falhar('luta-empilhada', 'média', `Personagens um em cima do outro no palco · ${par}`)
  for (const id of persistiu('parados')) falhar('luta-membro-parado', 'alta', `Membro vivo sem inimigo enquanto o bando luta · ${id}`)
  for (const id of persistiu('semOponente')) falhar('luta-inimigo-sem-alvo', 'alta', `Inimigo no palco sem oponente vivo · ${id}`)
}
