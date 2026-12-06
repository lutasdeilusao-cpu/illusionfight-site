// API do bando. Todas as operações devolvem novos dados quando há mudança.
// FAIXAS: ordem da linha de frente ao fundo. novoBando(): começa com Jack.
// recrutarMembro(bando, id): inclui um membro do catálogo e ocupa uma vaga ou o banco.
// formarBando(bando, party): reordena os mesmos membros ativos e atualiza suas faixas.
// ajustarOrdemDoBando(bando, ordem): na transição de travessia, afasta ou traz Nina de volta.
// equipados(estado, id?), itemAtivo(estado, itemId, id?), melhoria(estado, itemId, id?):
// consultas por membro; Jack é o padrão. itemAtivoNoBando(estado, itemId): considera a party.
// donoDoItem(estado, itemId), podeEquipar(estado, id, itemId), equiparMembro(estado, id, itemId):
// consulta, validação e alternância de equipamento. Peças ocupadas ficam com o dono atual.
// efeitosDoClima(estado, id?), atributosMembro(estado, id): ficha para a UI e para a travessia.
// Em combate.js: criarBatalhaDeBando(estado, rota, { nivel, anterior }?), passoCombate(batalha,
// { estoque, curaAuto, comando }?), resumirCombate(batalha), filaDeTurnos(batalha) e
// podeComandarCombate(batalha, { tipo, id, item? }, estoque). A ficha vem de batalha.combatentes.
// ultimo.golpes registra atacante, alvo e dano de cada acerto. Derrotado encerra o encontro.
// Cura indica membro, item e pontos recuperados. Participantes lista quem executou o combo.
// Em engine.js: migrarEstadoJack(estado, schemaVersion), recrutarPorMarco(estado, rota?),
// simular(estado, rota, nivel?), perigo(estado, rota, nivel?) e reduzir(estado, acao).
// A simulação e a previsão do bilhete seguem o estoque e a opção de cura automática.
// Ações: formacao com party (ou id = lista); ordem com delta e motivo (ou id = motivo,
// extra = delta); equipar/melhorar com id = item e membro opcional (ou extra = membro);
// Cura e especial recebem o id do membro. A cura também recebe o item em extra.

import { ESPACOS, ITENS, MEMBROS } from './world.js'
import { clima, eNoite } from './tempo.js'
import { bonusDeNivel, donoExclusivo, nivelMinimoDoItem } from './progressao.js'

export const FAIXAS = ['frente', 'meio', 'tras']

function novoMembro(id, nivel) {
  const { caminho, visual } = MEMBROS[id]
  return {
    id, caminho, visual, nivel, xp: 0,
    equipado: Object.fromEntries(ESPACOS.map(espaco => [espaco, null])),
    melhorias: {}, faixa: null,
  }
}

function distribuirFaixas(bando, party) {
  const membros = { ...bando.membros }
  for (const [id, membro] of Object.entries(membros)) {
    const faixa = FAIXAS[party.indexOf(id)] ?? null
    if (membro.faixa !== faixa) membros[id] = { ...membro, faixa }
  }
  return { ...bando, membros, party: [...party] }
}

export function novoBando() {
  return recrutarMembro({ membros: {}, party: [], banco: [] }, 'jack')
}

export function recrutarMembro(bando, id) {
  if (!Object.hasOwn(MEMBROS, id) || Object.hasOwn(bando.membros, id)) return bando
  const nivel = bando.party.length ? Math.min(...bando.party.map(ativo => bando.membros[ativo].nivel ?? 1)) : 1
  const membro = novoMembro(id, nivel)
  for (const veterano of Object.values(bando.membros)) {
    for (const [item, melhoria] of Object.entries(veterano.melhorias)) {
      if (donoExclusivo(item, ITENS[item]) === id) membro.melhorias[item] = Math.max(membro.melhorias[item] ?? 0, melhoria)
    }
  }
  const atualizado = { ...bando, membros: { ...bando.membros, [id]: membro } }
  if (bando.party.length >= FAIXAS.length) return { ...atualizado, banco: [...bando.banco, id] }
  return distribuirFaixas(atualizado, id === 'kim' ? [id, ...bando.party] : [...bando.party, id])
}

export function formarBando(bando, party) {
  if (!Array.isArray(party) || party.length !== bando.party.length || new Set(party).size !== party.length ||
    Array.from(party).some(id => !bando.party.includes(id)) || party.every((id, i) => id === bando.party[i])) return bando
  return distribuirFaixas(bando, party)
}

export function ajustarOrdemDoBando(bando, ordem) {
  const ausentes = bando.ausentes ?? []
  if (ordem < 20 && bando.party.includes('nina')) {
    return distribuirFaixas({ ...bando, ausentes: [...ausentes, 'nina'] }, bando.party.filter(id => id !== 'nina'))
  }
  if (ordem >= 50 && ausentes.includes('nina')) {
    const atualizado = { ...bando, ausentes: ausentes.filter(id => id !== 'nina') }
    if (bando.party.length >= FAIXAS.length) return { ...atualizado, banco: [...bando.banco, 'nina'] }
    return distribuirFaixas(atualizado, [...bando.party, 'nina'])
  }
  return bando
}

export function equipados(estado, id = 'jack') {
  if (estado.bando) return estado.bando.membros[id]?.equipado ?? {}
  if (id !== 'jack') return {}
  if (estado.equipado) return estado.equipado
  // Saves antigos: o primeiro item de cada espaço que não foi desequipado.
  const lista = {}
  for (const itemId of Object.keys(estado.itens ?? {})) {
    const espaco = ITENS[itemId]?.espaco
    if (espaco && !estado.desequipados?.[itemId] && !lista[espaco]) lista[espaco] = itemId
  }
  return lista
}

export function itemAtivo(estado, itemId, id = 'jack') {
  if (!estado.itens?.[itemId]) return false
  const espaco = ITENS[itemId]?.espaco
  return espaco ? equipados(estado, id)[espaco] === itemId : true
}

export function itemAtivoNoBando(estado, itemId) {
  return (estado.bando?.party ?? ['jack']).some(id => itemAtivo(estado, itemId, id))
}

export function melhoria(estado, itemId, id = 'jack') {
  if (!itemAtivo(estado, itemId, id)) return 0
  const melhorias = estado.bando ? estado.bando.membros[id]?.melhorias : estado.melhorias
  return melhorias?.[itemId] ?? 0
}

export function donoDoItem(estado, itemId) {
  const espaco = ITENS[itemId]?.espaco
  if (!espaco) return null
  return Object.keys(estado.bando.membros).find(id => equipados(estado, id)[espaco] === itemId) ?? null
}

export function restricaoDoItem(estado, id, itemId) {
  const membro = estado.bando.membros[id]
  const item = ITENS[itemId]
  const exclusivo = donoExclusivo(itemId, item)
  if (exclusivo && exclusivo !== id) return { chave: 'itemExclusivo', membro: exclusivo }
  if (!membro) return { chave: 'itemRecruta', membro: id }
  const nivel = nivelMinimoDoItem(item)
  if ((membro.nivel ?? 1) < nivel) return { chave: 'itemRequerNivel', membro: id, nivel }
  const dono = donoDoItem(estado, itemId)
  return dono && dono !== id ? { chave: 'equipadoPorMembro', membro: dono } : null
}

export function restricaoDeCompra(estado, itemId) {
  const item = ITENS[itemId]
  if (!item?.espaco) return null
  const dono = donoExclusivo(itemId, item)
  const candidatos = dono ? [dono] : Object.keys(estado.bando.membros)
  const restricoes = candidatos.map(id => restricaoDoItem(estado, id, itemId))
  return restricoes.every(Boolean) ? restricoes[0] : null
}

export function podeEquipar(estado, id, itemId) {
  return Boolean(ITENS[itemId]?.espaco && estado.itens[itemId] && !restricaoDoItem(estado, id, itemId))
}

export function equiparMembro(estado, id, itemId) {
  if (!podeEquipar(estado, id, itemId)) return estado
  const membro = estado.bando.membros[id]
  const { espaco } = ITENS[itemId]
  const equipado = { ...membro.equipado, [espaco]: membro.equipado[espaco] === itemId ? null : itemId }
  return { ...estado, bando: { ...estado.bando, membros: { ...estado.bando.membros, [id]: { ...membro, equipado } } } }
}

export function efeitosDoClima(estado, id) {
  const tempo = clima(estado.cidade, estado.segundos)
  const ativo = itemId => id ? itemAtivo(estado, itemId, id) : itemAtivoNoBando(estado, itemId)
  return {
    tempo,
    chuva: ['chuva', 'garoa'].includes(tempo),
    emboscada: tempo === 'nevoa' && !itemAtivoNoBando(estado, 'lanterna'),
    frio: ['neve', 'nevasca'].includes(tempo) && !ativo('sobretudo'),
    escuro: eNoite(estado.segundos) && ativo('lanterna'),
  }
}

export function atributosMembro(estado, id) {
  const membro = estado.bando?.membros[id]
  const base = MEMBROS[id]
  if (!base || (estado.bando && !membro)) return null
  const bonus = bonusDeNivel(id, membro?.nivel)
  const fx = efeitosDoClima(estado, id)
  const corpo = equipados(estado, id)
  const ativo = itemId => itemAtivo(estado, itemId, id)
  const poder = espaco => ITENS[corpo[espaco]]?.poder ?? 0
  // melhoria rende mais em item de degrau alto (+10 num item de poder 5 vale o dobro de um de poder 1)
  const m = espaco => Math.round(melhoria(estado, corpo[espaco], id) * (1 + (poder(espaco) - 1) / 4))

  let ataque = base.ataque
  if (ativo('socoIngles')) ataque = 8
  if (ativo('guardaChuva')) ataque = 6
  ataque += bonus.ataque + m('arma') + Math.floor(m('arma') / 3) + 2 * poder('arma')
  if (fx.escuro) ataque += 2

  let defesa = base.defesa + bonus.defesa + Math.floor(m('casaco') / 2) + Math.floor(m('cabeca') / 3) +
    Math.floor(poder('casaco') / 2) + Math.floor(poder('cabeca') / 3)
  if (ativo('sobretudo')) defesa += 2
  if (ativo('capa')) defesa += 1
  if (ativo('fedora')) defesa += 1
  if (fx.chuva && ativo('guardaChuva')) defesa += 2

  const vida = base.vida + bonus.vida + (ativo('sobretudo') ? 5 : 0) + (ativo('fedora') ? 3 : 0) +
    3 * m('casaco') + 3 * m('cabeca') + 2 * m('acessorio') +
    6 * poder('casaco') + 4 * poder('cabeca') + 3 * poder('acessorio')
  return {
    vida, ataque, defesa, velocidade: base.velocidade, sorte: (base.sorte ?? 0) + (bonus.sorte ?? 0),
    critico: bonus.critico ?? 0,
    cargaMax: ativo('isqueiro') ? 3 : base.cargaMax,
    emboscada: fx.emboscada, frio: fx.frio,
  }
}


export function vidaDisponivel(estado, id, maxima = atributosMembro(estado, id).vida) {
  return Math.max(0, maxima - (estado.bando?.membros[id]?.ferimentos ?? 0))
}
