import { ACESSOS_CERVEJA, BARRIL, PREDIOS_CERVEJA, RECEITA_SONHO, abastecimento, rendimentoBarril } from '../cervejas.js'
import { CONFRONTOS, DEGRAU, nivelAberto, nivelDe } from '../combate.js'
import { avancar, bloqueioLocal, limiteAuto, limiteEstoqueCura, novaPartida, perigo, reduzir,
  rotaLiberada, tarefaAtual, treinoAtual } from '../engine.js'
import { MISSOES } from '../missoes.js'
import { nivelDoBando } from '../progressao.js'
import { CIDADES, ITENS_CURA, LOCAL_DA_TAREFA, LOJA_CURA } from '../world.js'

const EQUIPAMENTO = {
  paje: ['fermentador', 'patua', 'socoIngles'],
  penhores: ['guardaChuva', 'capa', 'fedora'],
  barbearia: ['garrafaBriga', 'manoplaCorrente'],
  delegacia: ['distintivo', 'katana', 'quepe', 'capaPolicia'],
  capela: ['sobretudo', 'lanterna', 'isqueiro', 'fedoraChuva', 'capuzDiabo', 'boinaPolicia'],
}
const MISSOES_TRIGO = MISSOES.filter(({ premio }) => premio?.trigo)
const BAIRROS = Object.fromEntries(Object.entries(CIDADES).flatMap(([bairro, { locais }]) => locais.map(local => [local, bairro])))
const agir = (estado, tipo, id, extra) => reduzir(estado, { tipo, id, extra })

function ir(estado, local) {
  const cidade = BAIRROS[local]
  let atual = agir(estado, 'viajar', cidade)
  if (atual.cidade !== cidade) return atual
  if (Object.hasOwn(ACESSOS_CERVEJA, local) && bloqueioLocal(atual, local)?.chave === 'bloqueioAcessoCerveja') {
    atual = agir(atual, 'abrirAcessoCerveja', local)
  }
  return agir(atual, 'local', local)
}

function produzir(estado) {
  let atual = estado
  for (const { id, total } of MISSOES_TRIGO) {
    if (!atual.missoes.concluidas[id] && atual.missoes.progresso[id] >= total) atual = agir(atual, 'receberMissao', id)
  }
  const nivel = nivelDoBando(atual)
  const { local: origem, cervejaria, barrilCarvalho: barril } = atual
  if (nivel >= PREDIOS_CERVEJA.cervejaria.nivel &&
      (!cervejaria || (!cervejaria.pilsen && abastecimento(cervejaria, atual.saldo)))) {
    atual = agir(ir(atual, 'cervejaria'), 'comprarPredio', 'cervejaria')
    atual = agir(atual, 'melhorarCervejaria', 'capacidade')
    atual = agir(atual, 'melhorarCervejaria', 'velocidade')
    atual = ir(agir(atual, 'abastecerCervejaria'), origem)
  }
  if (nivel >= PREDIOS_CERVEJA.barrilCarvalho.nivel &&
      (!barril || barril.inicio === null || rendimentoBarril(barril, atual.segundos) === BARRIL.max)) {
    atual = agir(ir(atual, 'barrilCarvalho'), 'comprarPredio', 'barrilCarvalho')
    atual = agir(atual, 'retirarBarril')
    atual = ir(agir(atual, 'encherBarril'), origem)
  }
  if (nivel >= PREDIOS_CERVEJA.balcaoReceitas.nivel && !atual.saldo.sonho &&
      Object.entries(RECEITA_SONHO).every(([id, quantidade]) => atual.saldo[id] >= quantidade)) {
    atual = ir(agir(ir(atual, 'balcaoReceitas'), 'prepararSonho'), origem)
  }
  return atual
}

function comprar(estado) {
  let atual = estado
  for (const [loja, itens] of Object.entries(EQUIPAMENTO)) {
    if (itens.every(id => atual.itens[id])) continue
    const naLoja = ir(atual, loja)
    if (naLoja.local !== loja) continue
    let compras = naLoja
    for (const id of itens) if (!compras.itens[id]) compras = agir(compras, 'comprar', id)
    if (compras.itens !== naLoja.itens) atual = ir(compras, atual.local)
  }
  if (!atual.concluidas.onibus) return atual
  let estoque = ir(atual, LOJA_CURA)
  for (const [id, { moeda, preco }] of Object.entries(ITENS_CURA)) {
    const limite = limiteEstoqueCura(estoque, id)
    while (estoque.estoqueCura[id] < limite && estoque.saldo[moeda] >= preco) {
      estoque = agir(estoque, 'comprar', id)
    }
  }
  return ir(estoque, atual.local)
}

function organizarFarm(estado) {
  const treino = treinoAtual(estado)?.rota
  const rotas = Object.keys(CONFRONTOS).filter(id => id !== 'ilha' && id !== 'festa' &&
    estado.concluidas[id] && rotaLiberada(estado, id))
    .sort((a, b) => (b === treino) - (a === treino) || DEGRAU[b] - DEGRAU[a]).slice(0, limiteAuto(estado))
  let atual = estado
  for (const [id, rota] of Object.entries(atual.rotas)) {
    if (rota.auto && !rotas.includes(id)) atual = agir(atual, 'auto', id)
  }
  for (const id of rotas) {
    const naRota = ir(atual, LOCAL_DA_TAREFA[id])
    let nivel = nivelAberto(naRota, id)
    if (perigo(naRota, id, nivel) > 2) {
      while (nivel > 1 && perigo(naRota, id, nivel) > 1) nivel--
    }
    if (nivel !== nivelDe(atual, id)) atual = agir(naRota, 'nivel', id, nivel)
    if (!atual.rotas[id]?.auto) atual = agir(ir(atual, LOCAL_DA_TAREFA[id]), 'auto', id)
  }
  return atual
}

export function simularCampanha() {
  const inicial = novaPartida()
  let estado = agir({ ...inicial, tela: 'mapa', saldo: { ...inicial.saldo, cerveja: 2 } }, 'interagir')
  estado = agir(estado, 'curaAuto', true)
  let entradaFesta
  while (!estado.concluidas.festa && estado.segundos <= 360 * 3600) {
    const alvo = tarefaAtual(estado)
    estado = produzir(estado)
    if (['sinal', 'delegacia', 'livroCaixa'].includes(alvo)) {
      estado = agir(ir(estado, LOCAL_DA_TAREFA[alvo]), 'interagir')
      if (tarefaAtual(estado) !== alvo) continue
    }
    estado = comprar(estado)
    if (rotaLiberada(estado, alvo) && (!CONFRONTOS[alvo] || perigo(estado, alvo, 1) < 3)) {
      const partida = agir(ir(estado, LOCAL_DA_TAREFA[alvo]), 'nivel', alvo, 1)
      const inicio = agir(partida, 'rota', alvo)
      if (inicio.batalha || inicio.rotas[alvo]?.proximo != null) {
        estado = inicio
        if (alvo === 'festa') entradaFesta ??= partida.segundos
        while (estado.batalha || estado.rotas[alvo]?.proximo != null) {
          estado = avancar(estado, estado.batalha ? 1 : Math.max(1, estado.rotas[alvo].proximo - estado.segundos))
        }
        estado = agir(estado, 'resultado')
        continue
      }
    }
    estado = avancar(organizarFarm(estado), 180)
  }
  return { estado, entradaFesta }
}
