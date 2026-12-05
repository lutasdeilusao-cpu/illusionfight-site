import { setTimeout as espera } from 'node:timers/promises'
import * as E from '../../src/pages/games/JackDreamBeer/engine.js'
import * as W from '../../src/pages/games/JackDreamBeer/world.js'
import * as C from '../../src/pages/games/JackDreamBeer/combate.js'
import * as B from '../../src/pages/games/JackDreamBeer/bando.js'
import { linguagem } from '../../src/pages/games/JackDreamBeer/text.js'
import { observar } from './oraculos.mjs'

export const { t, nomeLocal } = linguagem('pt')
const LOCAL_DA_ROTA = Object.fromEntries(Object.entries(W.LOCAIS_DAS_ROTAS).flatMap(
  ([local, rotas]) => rotas.map(rota => [rota, local]),
))
const INTERACOES = ['bengala', 'sinal', 'delegacia', 'livroCaixa']
const bairroDe = local => Object.keys(W.CIDADES).find(cidade => W.CIDADES[cidade].locais.includes(local))
const nome = texto => ({ name: texto, exact: true })
const mercado = '.jdb-loja-objeto'
const travessias = new RegExp(`^${t('iniciarBatalha')}|^${t('iniciarRota')}`, 'i')

export function criarCampanha(aba, clicar) {
  const { page } = aba
  const estado = async () => await observar(aba) ?? aba.confirmado?.estado
  const doca = id => page.locator('.jdb-doca').getByRole('button', nome(t(id)))
  const ticket = rota => page.locator('.jdb-ticket').filter({ has: page.getByRole('heading', nome(t(rota))) }).first()

  async function irPara(local, e) {
    if (!local) return false
    const cidade = bairroDe(local)
    if (e.cidade !== cidade) {
      if (aba.tela !== 'viagem' && !await clicar(doca('viagem'))) return false
      const card = page.locator('.jdb-expedicao').filter({ has: page.getByRole('heading', nome(t(cidade))) })
      if (!await clicar(card.getByRole('button'), 'viajar')) return false
    } else if (aba.tela !== 'mapa' && !await clicar(doca('mapa'))) return false
    if (page.isClosed() || !await page.locator('.jdb-mundo').isVisible()) return false

    const atual = page.locator('.jdb-balao-rua h2, .jdb-interior h2, .jdb-loja h2')
    const rua = page.locator('.jdb-balao-rua')
    if (!await rua.isVisible()) {
      const nomeAtual = await atual.first().textContent({ timeout: 800 }).catch(() => '')
      if (nomeAtual?.trim() === nomeLocal(local) || (e.local === local && !nomeAtual)) return true
      if (!await clicar(page.locator('.jdb-mundo [data-jdb-voltar]').first())) return false
    }
    const marcador = page.locator('.jdb-lugar').and(page.getByRole('button', nome(nomeLocal(local))))
    if (await rua.locator('h2').textContent({ timeout: 800 }).catch(() => '') !== nomeLocal(local)) {
      if (!await clicar(marcador)) return false
      for (let i = 0; i < 15; i++) {
        if (await rua.locator('h2').textContent({ timeout: 800 }).catch(() => '') === nomeLocal(local)) break
        await espera(160)
      }
    }
    if (await rua.locator('h2').textContent({ timeout: 800 }).catch(() => '') !== nomeLocal(local)) return false
    return clicar(rua.locator('button').first())
  }

  async function ajustarNivel(rota, alvo) {
    let atual = C.nivelDe(await estado(), rota)
    if (!aba.estado && atual !== alvo) {
      const seletor = ticket(rota).getByRole('button', nome(t(atual < alvo ? 'nivelSeguinte' : 'nivelAnterior')))
      const passos = Math.min(12, Math.abs(atual - alvo))
      for (let i = 0; i < passos && await clicar(seletor); i++) {}
      return
    }
    for (let i = 0; i < 12 && atual !== alvo; i++) {
      if (!await clicar(ticket(rota).getByRole('button', nome(t(atual < alvo ? 'nivelSeguinte' : 'nivelAnterior'))))) break
      atual = C.nivelDe(await estado(), rota)
    }
  }

  async function lutar(e, rota, nivel) {
    if (!await irPara(LOCAL_DA_ROTA[rota], e)) return false
    if (C.CONFRONTOS[rota]) await ajustarNivel(rota, nivel)
    return clicar(ticket(rota).getByRole('button', { name: travessias }), 'travessia')
  }

  async function abrirCompraCura(e, id) {
    const item = W.ITENS_CURA[id]
    if (!E.localDisponivel(e, W.LOJA_CURA) || e.saldo[item.moeda] < item.preco ||
        e.estoqueCura[id] >= E.limiteEstoqueCura(e, id) || !await irPara(W.LOJA_CURA, e)) return null
    const loja = page.locator('.jdb-loja[data-balcao-cura=true]')
    await clicar(loja.locator('.jdb-cura-tutorial .jdb-preview-principal'))
    await clicar(loja.locator(`button[data-cura-item="${id}"]:not([aria-pressed=true])`))
    return loja.locator(`[data-comprar-cura="${id}"]`)
  }

  async function prepararLuta(e, { arriscada = false, apenasPreparar = false } = {}) {
    if (!e || e.batalha || e.resultado) return null
    const rotas = Object.keys(C.CONFRONTOS).filter(id => id !== 'festa' && E.rotaLiberada(e, id) &&
      !e.rotas[id]?.proximo && Object.entries(W.ROTAS[id].custo).every(([moeda, valor]) => e.saldo[moeda] >= valor))
    const alvos = rotas.map(id => {
      const nivel = arriscada ? C.nivelAberto(e, id) : 1
      return { id, nivel, perigo: E.perigo(e, id, nivel) }
    }).sort((a, b) => arriscada ? b.perigo - a.perigo || C.DEGRAU[b.id] - C.DEGRAU[a.id] : a.perigo - b.perigo)
    const alvo = alvos[0]
    if (!alvo || !await irPara(LOCAL_DA_ROTA[alvo.id], e)) return null
    await ajustarNivel(alvo.id, alvo.nivel)
    const botao = ticket(alvo.id).getByRole('button', { name: travessias })
    return apenasPreparar ? botao : clicar(botao, 'travessia')
  }

  async function inicioDeJornada(volta, marcos) {
    const e = await estado()
    if (aba.tela === 'batalha') {
      if (await clicar(page.locator('.jdb-cura-tutorial .jdb-preview-principal'))) marcos.tutorial = true
      const rival = page.locator('.jdb-encontro strong').filter({ hasText: new RegExp(`^${t('carvao')}$`) })
      if (await rival.isVisible()) {
        marcos.carvao = true
        const jack = page.locator('.jdb-luta-ficha[data-membro=jack][data-ko=false]')
        await clicar(jack.and(page.locator(':not([aria-pressed=true])')))
        const ferido = await jack.locator('meter').evaluateAll(lista => lista.some(m => m.value <= m.max * .75))
        if (ferido) await clicar(page.locator('.jdb-luta-acoes-membro [data-cura-item=cafe]'), 'cura', { testar: false })
      }
      return
    }
    if (e && aba.tela === 'mapa' && e.concluidas.onibus && !marcos.compra) {
      const comprar = await abrirCompraCura(e, 'cafe')
      if (comprar && await clicar(comprar, 'comprar', { testar: false })) {
        marcos.compra = { antes: e.estoqueCura.cafe, transacao: e.ultimaTransacao, prazo: Date.now() + 15_000 }
        return
      }
    }
    if (marcos.compra && !marcos.compraConfirmada) return
    if (await page.locator('.jdb-luta-resultado').isVisible() && marcos.carvao) marcos.desfecho = true
    if (e && aba.tela === 'mapa' && E.tarefaAtual(e) === 'becos' && !e.batalha && !e.resultado) {
      return lutar(e, 'becos', 1)
    }
    return passo(volta)
  }

  async function mercadorias(e) {
    for (const [local, itens] of Object.entries(W.LOJAS)) for (const id of itens) {
      const it = W.ITENS[id]
      if (e.itens[id] || !E.destinoLiberado(e, bairroDe(local)) || B.restricaoDeCompra(e, id) || e.saldo[it.moeda] < it.preco + 10) continue
      if (!await irPara(local, e)) return false
      if (!await clicar(page.locator(mercado).and(page.getByRole('button', nome(t(id)))))) return false
      return clicar(page.locator('.jdb-loja-oferta').getByRole('button', { name: new RegExp('^' + t('comprar')) }), 'comprar')
    }
    return false
  }

  async function selecionarEquipamento(membro, item) {
    if (aba.tela !== 'bolsa' && !await clicar(doca('bolsa'))) return false
    const maleta = page.locator('.jdb-maleta')
    await clicar(maleta.locator(`.jdb-maleta-membros button[data-membro="${membro}"]:not([aria-pressed=true])`))
    return clicar(maleta.locator('.jdb-maleta-itens').getByRole('button', nome(t(item))))
  }

  async function equipamento(e) {
    for (const [id, tem] of Object.entries(e.itens)) {
      const it = W.ITENS[id]
      if (!tem || !it?.espaco || B.donoDoItem(e, id)) continue
      const membro = e.bando.party.find(m => {
        const atual = e.bando.membros[m].equipado?.[it.espaco]
        return B.podeEquipar(e, m, id) && (!atual || (W.ITENS[atual].poder ?? 0) < it.poder)
      })
      if (!membro) continue
      if (!await selecionarEquipamento(membro, id)) return false
      return clicar(page.locator('.jdb-maleta').getByRole('button', nome(t('equipar'))), 'equipar')
    }
    for (const membro of e.bando.party) {
      const { equipado, melhorias } = e.bando.membros[membro]
      for (const id of Object.values(equipado ?? {}).filter(Boolean)) {
        const nivel = melhorias[id] ?? 0
        if (nivel >= W.MELHORIA_MAX) continue
        const bolso = { ...e.saldo, ...e.espolio }
        if (!Object.entries(W.custoMelhoria(id, nivel)).every(([saldo, custo]) => (bolso[saldo] ?? 0) >= custo)) continue
        if (!await selecionarEquipamento(membro, id)) return false
        return clicar(page.locator('.jdb-maleta').getByRole('button', { name: new RegExp('^' + t('melhorar')) }), 'melhorar')
      }
    }
    return false
  }

  async function automaticas(e, treino) {
    const rotas = Object.keys(C.CONFRONTOS).filter(id => !['ilha', 'festa'].includes(id) && E.rotaLiberada(e, id) && e.concluidas[id])
    const melhores = rotas.sort((a, b) => (b === treino) - (a === treino) || (C.DEGRAU[b] ?? 0) - (C.DEGRAU[a] ?? 0))
      .slice(0, E.limiteAuto(e))
    for (const [id, rota] of Object.entries(e.rotas)) {
      if (rota.auto && !melhores.includes(id) && await irPara(LOCAL_DA_ROTA[id], e)) {
        return clicar(ticket(id).getByRole('button', nome(t('desligarAuto'))))
      }
    }
    for (const id of melhores) {
      let nivel = C.nivelAberto(e, id)
      while (nivel > 1 && E.perigo(e, id, nivel) > 1) nivel--
      if (e.rotas[id]?.auto && C.nivelDe(e, id) === nivel) continue
      if (!await irPara(LOCAL_DA_ROTA[id], e)) return false
      await ajustarNivel(id, nivel)
      if (!e.rotas[id]?.auto) return clicar(ticket(id).getByRole('button', nome(t('ligarAuto'))))
      return true
    }
    return false
  }

  async function passo(volta) {
    const e = await estado()
    if (await clicar(page.locator('.jdb-ausencia button').last())) return
    if (await clicar(page.locator('.jdb-opcoes [data-jdb-voltar]'))) return
    if (await clicar(page.locator('.jdb-preview-erro').getByRole('button'))) return
    if (aba.tela === 'intro') return clicar(page.locator('.jdb-intro .jdb-preview-principal').first())
    if (aba.tela === 'producao') return clicar(page.locator('.jdb-producao .jdb-acao-grande'))
    if (aba.tela === 'resultado') return clicar(page.getByRole('button', nome(t('continuar'))))
    if (!e || aba.tela === 'batalha' || aba.tela === 'titulo') return

    const alvo = E.tarefaAtual(e)
    const treino = E.treinoAtual(e)?.rota
    if (alvo === 'final') {
      if (!e.concluidas.ilha && E.rotaLiberada(e, 'ilha') && E.perigo(e, 'ilha', 1) <= 1 &&
        await lutar(e, 'ilha', 1)) return
      if (aba.tela !== 'final' && e.concluidas.ilha && volta % 6 === 0) {
        if (aba.tela !== 'menu') await clicar(doca('menu'))
        return clicar(page.getByRole('button', nome(t('fimDetalhes'))))
      }
    }
    if (INTERACOES.includes(alvo) && await irPara(W.LOCAL_DA_TAREFA[alvo], e)) {
      return clicar(alvo === 'bengala' ? page.locator(mercado).filter({ hasText: t('bengala') }) : page.locator('.jdb-acao-grande').first())
    }
    if (alvo !== 'final' && E.rotaLiberada(e, alvo) && !e.rotas[alvo]?.proximo && !e.batalha &&
      (!C.CONFRONTOS[alvo] || E.perigo(e, alvo, 1) <= 1) && await lutar(e, alvo, 1)) return
    if (volta % 5 === 1 && await mercadorias(e)) return
    if (volta % 5 === 2 && await equipamento(e)) return
    if (volta % 5 === 3 && await automaticas(e, treino)) return
    if (treino && !e.rotas[treino]?.auto && !e.batalha && C.CONFRONTOS[treino] && E.perigo(e, treino, 1) <= 1 &&
      await lutar(e, treino, 1)) return
    if (volta % 5 === 4 && e.concluidas.onibus) {
      if (aba.tela !== 'diario') await clicar(doca('diario'))
      await clicar(page.locator('.jdb-pasta-missao button:visible:not(:disabled)').first(), 'receber')
    }
  }

  return { passo, doca, estado, irPara, ticket, prepararLuta, abrirCompraCura, inicioDeJornada }
}
