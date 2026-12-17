import { MASMORRAS, masmorraLiberada } from './masmorras.js'
import { MARCOS_ALBUM, ROTAS_ALBUM, progressoMarcoAlbum, rotaAlbumLiberada } from './album.js'
import { CONFRONTOS, DEGRAU, criarBatalhaDeBando, fatorPremio, nivelAberto, nivelDe, nivelMinimoDaRota,
  ordenarCombatentes, passoCombate, podeComandarCombate, resumirCombate, SEGUNDOS_POR_PASSO, VERSAO_PERCURSO } from './combate.js'
import { ajustarOrdemDoBando, atributosMembro, efeitosDoClima, equipados, equiparMembro, formarBando,
  itemAtivoNoBando, novoBando, podeEquipar, recrutarMembro, restricaoDeCompra, vidaDisponivel } from './bando.js'
import { CIDADES, ITENS, ITENS_CURA, LOJAS, LOJA_CURA, ESPOLIOS, MELHORIA_MAX, ROTAS, SERVICOS, custoMelhoria } from './world.js'
import { NIVEL_MURO, darXpAoBando, donoExclusivo, nivelDoBando, nivelMinimoDoItem, xpDaVitoria } from './progressao.js'
import { MISSOES, atualizarMissoes } from './missoes.js'
import { ACESSOS_CERVEJA, BARRIL, CERVEJARIA, PREDIOS_CERVEJA, RECEITA_SONHO, SALDO_CERVEJAS,
  abastecimento, espolioBock, novoBarril, novaCervejaria, produzirMalte, rendimentoBarril } from './cervejas.js'

export const MAX_AUSENCIA = 12 * 60 * 60
export const PRIMEIRA_CERVEJA = 2
export const VELOCIDADES = [1, 4, 12, 30, 60, 300, 600]
export const VERSAO_SAVE = 5

export function novaPartida() {
  const bando = novoBando()
  return {
    segundos: 0,
    ato: 1,
    cidade: 'pista',
    local: 'paje',
    saldo: { cerveja: 0, notas: 0, material: 0, fragmentos: 0, fragmentosChefe: 0, lente: 0, ...SALDO_CERVEJAS },
    cervejaria: null,
    barrilCarvalho: null,
    itens: {},
    estoqueCura: { cafe: 0, caldo: 0, ressaca: 0 },
    curaAuto: false,
    bando,
    ordem: 60,
    batalha: null,
    resultado: null,
    flags: {},
    espolio: {},
    nivelEscolhido: {},
    avisosNivel: {},
    album: { rivais: {}, marcos: {} },
    missoes: { progresso: {}, concluidas: {} },
    melhorias: bando.membros.jack.melhorias,
    concluidas: {},
    rotas: {},
    resultadosAuto: {},
    ultimaTransacao: 0,
    eventos: [],
    tela: 'titulo',
    velocidade: 1,
    erro: null,
  }
}

export { eNoite, proximoHorario, clima } from './tempo.js'
import { eNoite, proximoHorario, clima } from './tempo.js'

function disponibilidadeNoturna(segundos, rota) {
  return rota.noturna && !eNoite(segundos) ? segundos + proximoHorario(segundos) : segundos
}

function produzPorMinuto(estado) {
  return estado.itens.fermentador ? 12 : 6
}

export const taxaDeProducao = produzPorMinuto

function ajustarSaldo(saldo, valores, fator = 1) {
  const atualizado = { ...saldo }
  for (const [moeda, quantidade] of Object.entries(valores)) {
    atualizado[moeda] += quantidade * fator
  }
  return atualizado
}

function podePagar(saldo, custo) {
  return Object.entries(custo).every(([moeda, quantidade]) => saldo[moeda] >= quantidade)
}

function registrar(estado, tipo, alvo, dados) {
  const [ultimo, ...anteriores] = estado.eventos
  const repetido = tipo === 'concluida' && ultimo?.tipo === tipo && ultimo.alvo === alvo
  const evento = { tipo, alvo, segundos: estado.segundos, ...dados }
  if (repetido) evento.total = (ultimo.total ?? 1) + 1
  return {
    ...estado,
    eventos: [evento, ...(repetido ? anteriores : estado.eventos)].slice(0, 24),
  }
}

function aplicarOrdem(estado) {
  if (estado.batalha) return estado
  const bando = ajustarOrdemDoBando(estado.bando, estado.ordem)
  return bando === estado.bando ? estado : { ...estado, bando }
}

// Kim entra só como Diabo Vermelho, depois do Carvão (Becos); Nina entra na Delegacia (interagir)
const MARCOS_DO_BANDO = { becos: 'kim' }

export function recrutarPorMarco(estado, rota) {
  let atual = estado
  for (const marco of rota ? [rota] : Object.keys(MARCOS_DO_BANDO)) {
    const id = MARCOS_DO_BANDO[marco]
    if (!id || !atual.concluidas[marco]) continue
    const bando = recrutarMembro(atual.bando, id)
    if (bando !== atual.bando) atual = registrar({ ...atual, bando }, 'recruta', id, { visual: bando.membros[id].visual, marco })
  }
  return aplicarOrdem(atual)
}

export function migrarEstadoJack(salvo, schemaVersion) {
  if (![1, 2, 3, 4, VERSAO_SAVE].includes(schemaVersion)) throw new Error('Versão de save incompatível')
  if (schemaVersion === VERSAO_SAVE) {
    const estado = Number.isFinite(salvo.saldo.fragmentosChefe) ? salvo
      : { ...salvo, saldo: { ...salvo.saldo, fragmentosChefe: 0 } }
    return restaurarPercurso(paraBairros(estado))
  }
  if (schemaVersion === 4) return restaurarPercurso(paraBairros(migrarCervejas(salvo)))

  const { equipado: legado, desequipados, niveis, vitoriasNivel, batalha, ...dados } = salvo
  if (batalha) {
    const { goles, cura, ...percurso } = batalha
    dados.batalha = {
      ...percurso,
      comando: percurso.comando?.tipo === 'gole' ? null : percurso.comando,
      ultimo: percurso.ultimo?.gole ? null : percurso.ultimo,
      combatentes: percurso.combatentes?.map(({ cura, ...membro }) => membro),
    }
  }
  const comCura = { ...dados, estoqueCura: { cafe: 3, caldo: 0, ressaca: 0 }, curaAuto: false }
  if (schemaVersion === 3) return restaurarPercurso(paraBairros(migrarCervejas(comCura)))

  let estado = { ...novaPartida(), ...comCura }
  if (!salvo.bando) {
    const jack = estado.bando.membros.jack
    const itensCompativeis = Object.fromEntries(Object.entries(salvo.itens ?? {}).filter(([id]) => itemDoMembro(id, 'jack')))
    jack.equipado = { ...jack.equipado, ...equipados({ ...salvo, itens: itensCompativeis }) }
    jack.melhorias = { ...salvo.melhorias }
  }
  estado = recrutarPorMarco(estado)
  if (estado.flags.ninaNoBando) estado = aplicarOrdem({ ...estado, bando: recrutarMembro(estado.bando, 'nina') })

  // Preserva o perigo aberto, os muros atravessados e o acesso das atividades em andamento.
  const rotasAbertas = Object.keys(niveis ?? {}).filter(id => CONFRONTOS[id])
  const rotasUsadas = Object.keys(estado.concluidas).filter(id => CONFRONTOS[id])
  const murosTranspostos = Object.entries(TREINO_ANTERIOR)
    .filter(([, [rota, perigo]]) => (niveis?.[rota] ?? 1) >= perigo)
    .map(([id]) => NIVEL_MURO[id])
  const emCurso = estado.batalha?.rota
  const nivel = Math.max(1, ...murosTranspostos,
    ...rotasUsadas.map(id => nivelMinimoDaRota(id)),
    ...rotasAbertas.map(id => nivelMinimoDaRota(id, niveis[id])),
    emCurso ? nivelMinimoDaRota(emCurso, estado.batalha.nivel ?? 1) : 1)

  const membros = Object.fromEntries(Object.entries(estado.bando.membros).map(([id, membro]) => {
    const equipados = Object.entries(membro.equipado)
    const nivelFinal = Math.max(nivel, membro.nivel ?? 1, ...equipados.map(([, item]) =>
      item && itemDoMembro(item, id) ? nivelMinimoDoItem(ITENS[item]) : 1))
    const equipado = Object.fromEntries(equipados.map(([espaco, item]) =>
      [espaco, itemDoMembro(item, id) ? item : null]))
    const melhorias = { ...membro.melhorias }
    for (const outro of Object.values(estado.bando.membros)) {
      for (const [item, melhoria] of Object.entries(outro.melhorias)) {
        if (donoExclusivo(item, ITENS[item]) === id) melhorias[item] = Math.max(melhorias[item] ?? 0, melhoria)
      }
    }
    return [id, { ...membro, nivel: nivelFinal, xp: nivelFinal === membro.nivel ? membro.xp ?? 0 : 0, equipado, melhorias }]
  }))
  const nivelEscolhido = { ...niveis, ...estado.nivelEscolhido }
  return restaurarPercurso(paraBairros(migrarCervejas({
    ...estado, nivelEscolhido, melhorias: membros.jack.melhorias, bando: { ...estado.bando, membros },
  })))
}

function migrarCervejas(estado) {
  const nivel = nivelDoBando(estado)
  const flags = { ...estado.flags }
  for (const local of Object.keys(ACESSOS_CERVEJA)) {
    if (LOJAS[local].some(id => estado.itens?.[id])) flags[`acesso-${local}`] = true
  }
  if (flags.ninaNoBando) flags['acesso-delegacia'] = true
  if (flags.livroCaixa) flags['acesso-escritorio'] = true
  const batalha = estado.batalha ? {
    ...estado.batalha,
    inicio: estado.batalha.inicio ?? Math.max(0, estado.batalha.proximo - estado.batalha.passo - 1),
    nivelDoBando: nivel,
    custo: estado.batalha.rota === 'festa' ? { notas: ROTAS.festa.custo.notas } : estado.batalha.custo,
  } : null
  return atualizarMissoes({
    ...estado, flags, batalha,
    saldo: { fragmentosChefe: 0, ...SALDO_CERVEJAS, ...estado.saldo },
    cervejaria: nivel >= PREDIOS_CERVEJA.cervejaria.nivel ? novaCervejaria() : null,
    barrilCarvalho: nivel >= PREDIOS_CERVEJA.barrilCarvalho.nivel ? novoBarril() : null,
  })
}

function itemDoMembro(item, id) {
  if (!ITENS[item]) return false
  const dono = donoExclusivo(item, ITENS[item])
  return !dono || dono === id
}

// Saves das 3 cidades antigas: o Jack volta para o bairro onde o lugar dele existe hoje
function paraBairros(estado) {
  if (CIDADES[estado.cidade]?.locais.includes(estado.local)) return estado
  const cidade = Object.keys(CIDADES).find(id => CIDADES[id].locais.includes(estado.local) && destinoLiberado(estado, id)) ?? 'pista'
  const local = CIDADES[cidade].locais.includes(estado.local) ? estado.local : CIDADES[cidade].locais[0]
  return { ...estado, cidade, local }
}

const NIVEL_BAIRRO = { feira: 5, baixada: 12, vila: 17, morro: 25, alto: 33, laje: 43 }
const vence = rota => ({ chave: 'bloqueioVitoria', alvo: rota })
const exigeFlag = alvo => ({ chave: 'bloqueioMarco', alvo })
const exigeNivel = nivel => ({ chave: 'bloqueioNivel', nivel })

export function destinoLiberado(estado, cidade) {
  return !!CIDADES[cidade] && !bloqueioDestino(estado, cidade)
}
export function bloqueioDestino(estado, cidade) {
  const nivel = NIVEL_BAIRRO[cidade]
  return nivel && nivelDoBando(estado) < nivel ? exigeNivel(nivel) : null
}
const LOCAL_APOS_ROTA = { ultimoGole: 'onibus', boteco: 'becos' }
export function bloqueioLocal(estado, local) {
  const predio = Object.hasOwn(PREDIOS_CERVEJA, local) ? PREDIOS_CERVEJA[local] : null
  if (predio && nivelDoBando(estado) < predio.nivel) return exigeNivel(predio.nivel)
  const acesso = Object.hasOwn(ACESSOS_CERVEJA, local) ? ACESSOS_CERVEJA[local] : null
  if (acesso) {
    if (nivelDoBando(estado) < acesso.nivel) return exigeNivel(acesso.nivel)
    if (!estado.flags[`acesso-${local}`]) {
      return { chave: 'bloqueioAcessoCerveja', alvo: acesso.moeda, quantidade: acesso.quantidade }
    }
  }
  if (local === 'onibus' && !estado.flags.bengala) return exigeFlag('bengala')
  if (local === 'camarote') return bloqueioRota(estado, 'geleira')
  if (local === 'ilha') return bloqueioRota(estado, 'ilha')
  const rota = LOCAL_APOS_ROTA[local]
  return rota && !estado.concluidas[rota] ? vence(rota) : null
}
export const localDisponivel = (estado, local) => !bloqueioLocal(estado, local)

export function limiteEstoqueCura(estado, id) {
  const item = ITENS_CURA[id]
  const nivel = nivelDoBando(estado)
  return nivel < item.nivelMin ? 0 : item.limite + Math.floor((nivel - item.nivelMin) / 10)
}
// Limiares do schema 2 usados para preservar muros já transpostos na migração.
const TREINO_ANTERIOR = { feira: ['becos', 3], cais: ['feira', 4], porto: ['cais', 5], ferrovia: ['porto', 5],
  conjunto: ['ferrovia', 6], telhados: ['conjunto', 6], escadaria: ['telhados', 7], mina: ['escadaria', 7],
  portaAco: ['mina', 8], geleira: ['portaAco', 8], festa: ['geleira', 9] }
export const muroAberto = (estado, id) => nivelDoBando(estado) >= (NIVEL_MURO[id] ?? 1)
const ROTA_APOS_VITORIA = {
  becos: 'onibus', boteco: 'becos', feira: 'boteco', remessa: 'cais', porto: 'cais',
  ferrovia: 'porto', telhados: 'conjunto', escadaria: 'telhados', mina: 'escadaria',
  geleira: 'portaAco', ilha: 'festa',
}
const ROTA_APOS_MARCO = {
  onibus: ['bengala'], cais: ['sinal'], rotaBoteco: ['rotaBoteco'], rotaOficina: ['rotaOficina'],
  conjunto: ['ninaNoBando', 'delegacia'], caisNoite: ['lenteInstalada', 'observatorio'], portaAco: ['livroCaixa'],
}

export function rotaLiberada(estado, id) {
  if (id === 'festa') return muroAberto(estado, id) && estado.saldo.sonho >= ROTAS.festa.custo.sonho
  const especial = MASMORRAS[id] ?? ROTAS_ALBUM[id]
  if (especial) return destinoLiberado(estado, especial.bairro) &&
    (!Object.hasOwn(ACESSOS_CERVEJA, especial.local) || localDisponivel(estado, especial.local)) &&
    (MASMORRAS[id] ? masmorraLiberada(estado, id) : rotaAlbumLiberada(estado, id))
  return muroAberto(estado, id) && rotaNaTrilha(estado, id) && (!CONFRONTOS[id] || nivelAberto(estado, id) > 0)
}
function rotaNaTrilha(estado, id) {
  const rota = ROTA_APOS_VITORIA[id]
  const marco = ROTA_APOS_MARCO[id]?.[0]
  return rota ? !!estado.concluidas[rota] : !!marco && !!estado.flags[marco]
}

export function bloqueioRota(estado, id) {
  if (rotaLiberada(estado, id)) return null
  if (id === 'festa' && muroAberto(estado, id)) {
    return { chave: 'bloqueioFestaSonho', alvo: 'sonho', quantidade: ROTAS.festa.custo.sonho }
  }
  const especial = MASMORRAS[id] ?? ROTAS_ALBUM[id]
  if (especial) {
    const { rota, chefe, nivelMin } = especial.requisito
    const pendente = [rota, chefe].find(requisito => requisito && !estado.concluidas[requisito])
    const acesso = Object.hasOwn(ACESSOS_CERVEJA, especial.local) ? bloqueioLocal(estado, especial.local) : null
    return bloqueioDestino(estado, especial.bairro) ?? acesso
      ?? (pendente ? vence(pendente) : exigeNivel(nivelMin))
  }
  const rota = ROTA_APOS_VITORIA[id]
  if (rota && !estado.concluidas[rota]) return vence(rota)
  const [flag, marco = flag] = ROTA_APOS_MARCO[id] ?? []
  if (flag && !estado.flags[flag]) return exigeFlag(marco)
  return exigeNivel(Math.max(NIVEL_MURO[id] ?? 1, CONFRONTOS[id] ? nivelMinimoDaRota(id, 1) : 1))
}

export function obstaculoParaIniciar(estado, id) {
  if (estado.batalha) return 'rotaComBatalha'
  if (estado.rotas[id]?.proximo != null) return 'rotaEmCurso'
  if (CONFRONTOS[id] && estado.resultado) return 'rotaComResultado'
  if (CONFRONTOS[id] && !bandoPodeLutar(estado)) return 'bandoFerido'
  if (!podePagar(estado.saldo, ROTAS[id].custo)) return 'saldo'
  return null
}

function premioDaRota(estado, id, nivel = CONFRONTOS[id] ? nivelDe(estado, id) : 1, party = estado.bando.party) {
  const premio = Object.fromEntries(Object.entries(ROTAS[id].premio).map(([m, v]) => [m, Math.round(v * fatorPremio(nivel))]))
  if (party.includes('jack') && premio.notas) premio.notas = Math.round(premio.notas * (1 + atributosMembro(estado, 'jack').sorte))
  if (itemAtivoNoBando(estado, 'mochila') && premio.cerveja) premio.cerveja += 4
  if (itemAtivoNoBando(estado, 'engradado') && id === 'remessa') premio.material += 1
  return premio
}

const SEGUNDOS_DESCANSO_POR_HP = 20

function bandoPodeLutar(estado) {
  return estado.bando.party.some(id => vidaDisponivel(estado, id) > 0)
}

function guardarFerimentos(estado, batalha) {
  const membros = { ...estado.bando.membros }
  for (const combatente of batalha.combatentes) {
    const { id, vida, vidaInicial, vidaMax } = combatente
    const membro = membros[id]
    const anterior = membro.ferimentos ?? 0
    const ferimentos = Math.max(0, Math.min(atributosMembro(estado, id).vida,
      anterior + (vidaInicial ?? vidaMax - anterior) - vida))
    if (ferimentos !== anterior) membros[id] = { ...membro, ferimentos }
  }
  return { ...estado, bando: { ...estado.bando, membros } }
}

function descansarBando(estado, segundos) {
  const { bando } = estado
  if (segundos <= 0 || estado.batalha || Object.values(estado.rotas).some(rota => rota.batalha) ||
    !Object.values(bando.membros).some(membro => membro.ferimentos > 0)) return estado
  const descanso = (bando.descanso ?? 0) + segundos
  const cura = Math.floor(descanso / SEGUNDOS_DESCANSO_POR_HP)
  const membros = cura ? Object.fromEntries(Object.entries(bando.membros).map(([id, membro]) =>
    [id, membro.ferimentos > 0 ? { ...membro, ferimentos: Math.max(0, membro.ferimentos - cura) } : membro])) : bando.membros
  return { ...estado, bando: { ...bando, membros, descanso: descanso % SEGUNDOS_DESCANSO_POR_HP } }
}

function iniciarRodada(estado, id, auto) {
  estado = aplicarOrdem(estado)
  const rota = ROTAS[id]
  const erro = CONFRONTOS[id] && !bandoPodeLutar(estado) ? 'bandoFerido'
    : !podePagar(estado.saldo, rota.custo) ? 'saldo' : null
  if (erro) {
    if (!auto) return { ...estado, erro }
    return registrar({
      ...estado,
      rotas: { ...estado.rotas, [id]: { auto: false, estado: 'interrompida', proximo: null } },
    }, 'interrompida', id)
  }

  const inicio = disponibilidadeNoturna(estado.segundos, rota)
  if (inicio > estado.segundos) {
    return {
      ...estado,
      rotas: { ...estado.rotas, [id]: { auto, estado: 'aguardando', inicio: estado.segundos, proximo: inicio } },
    }
  }
  const fx = efeitosDoClima(estado)
  let fator = itemAtivoNoBando(estado, 'sobretudo') && ['porto', 'ilha'].includes(id) ? .75 : 1
  if (fx.chuva && !itemAtivoNoBando(estado, 'capa')) fator *= 1.2
  if (fx.frio) fator *= 1.3
  const duracao = Math.ceil(rota.duracao * fator)
  const atividade = { auto, estado: 'andamento', inicio, proximo: inicio + duracao }
  return {
    ...estado,
    saldo: ajustarSaldo(estado.saldo, rota.custo, -1),
    rotas: { ...estado.rotas, [id]: CONFRONTOS[id] ? prepararRodada(estado, id, atividade) : atividade },
  }
}

function concluirRodada(estado, id) {
  const atividade = estado.rotas[id]
  if (atividade.estado === 'aguardando') {
    const resultado = iniciarRodada(estado, id, atividade.auto)
    if (!resultado.erro) return resultado
    return registrar({
      ...estado,
      rotas: { ...estado.rotas, [id]: { auto: false, estado: 'interrompida', proximo: null } },
    }, 'interrompida', id)
  }
  const atualizado = creditarRota(estado, id)
  return atividade.auto ? iniciarRodada(atualizado, id, true) : atualizado
}

function somarEspolio(estado, espolio = {}) {
  const atual = { ...(estado.espolio ?? {}) }
  for (const [id, n] of Object.entries(espolio)) atual[id] = (atual[id] ?? 0) + n
  return { ...estado, espolio: atual }
}

function creditarXp(estado, xp) {
  const { estado: atualizado, subiram } = darXpAoBando(estado, xp)
  const avisosNivel = subiram.length ? { ...estado.avisosNivel } : estado.avisosNivel
  for (const aviso of subiram) avisosNivel[aviso.id] = aviso.nivel
  return { estado: atualizarMissoes({ ...atualizado, avisosNivel }), xp, subiram }
}

function xpDaRota(estado, rota, nivel) {
  return creditarXp(estado, xpDaVitoria(DEGRAU[rota] ?? 0, nivel, nivelDoBando(estado)))
}

function creditarPremio(estado, premio = {}) {
  const saldo = { ...estado.saldo }
  const espolio = { ...estado.espolio }
  for (const [id, total] of Object.entries(premio)) {
    const bolso = id in saldo ? saldo : espolio
    bolso[id] = (bolso[id] ?? 0) + total
  }
  return { ...estado, saldo, espolio }
}

function registrarRivais(estado, derrotados = {}) {
  const novos = Object.keys(derrotados).filter(id => !estado.album.rivais[id])
  if (!novos.length) return estado
  const rivais = { ...estado.album.rivais }
  const marcos = { ...estado.album.marcos }
  for (const id of novos) rivais[id] = true
  let atual = { ...estado, album: { rivais, marcos } }
  for (const marco of MARCOS_ALBUM) {
    if (marcos[marco.id] || progressoMarcoAlbum(rivais, marco) < marco.total) continue
    marcos[marco.id] = true
    atual = creditarPremio(atual, marco.premio)
  }
  return atualizarMissoes(atual)
}

function receberMissao(estado, id) {
  const missao = MISSOES.find(m => m.id === id)
  const { missoes } = estado
  if (!missao || !destinoLiberado(estado, missao.bairro) ||
      missoes.concluidas[id] || (missoes.progresso[id] ?? 0) < missao.total) return estado
  const creditado = creditarPremio({
    ...estado,
    missoes: { ...missoes, concluidas: { ...missoes.concluidas, [id]: true } },
    itens: missao.item ? { ...estado.itens, [missao.item]: true } : estado.itens,
  }, missao.premio)
  return creditarXp(creditado, missao.xp).estado
}

function debitarCura(estoque, { ultimo }) {
  return ultimo?.cura ? { ...estoque, [ultimo.cura.item]: estoque[ultimo.cura.item] - 1 } : estoque
}

function simularBatalha(inicial, estoqueInicial, curaAuto) {
  let batalha = inicial
  let estoque = estoqueInicial
  let curas = 0
  for (;;) {
    const proxima = passoCombate(batalha, { estoque, curaAuto })
    if (proxima === batalha) return { ...resumirCombate(batalha), estoqueCura: estoque, curas }
    estoque = debitarCura(estoque, proxima)
    curas += Number(Boolean(proxima.ultimo?.cura))
    batalha = proxima
  }
}

export function simular(estado, rota, nivel = nivelDe(estado, rota)) {
  const atual = aplicarOrdem(estado)
  const resultado = simularBatalha(criarBatalhaDeBando(atual, rota, { nivel }), atual.estoqueCura, atual.curaAuto)
  const depoisDaLuta = { ...atual, estoqueCura: resultado.estoqueCura }
  const progressao = resultado.venceu ? xpDaRota(depoisDaLuta, rota, nivel) : { estado: depoisDaLuta, xp: 0, subiram: [] }
  return { ...resultado, ...progressao, espolio: espolioDaLuta(resultado, rota, nivelDoBando(atual), atual.segundos) }
}

function espolioDaLuta(resultado, rota, nivel, inicio) {
  const escura = espolioBock(DEGRAU[rota], nivel, resultado.capangasDerrotados, inicio)
  return escura ? { ...resultado.espolio, escura } : resultado.espolio
}

const previsoes = new Map()
const LIMITE_PREVISOES = 256

function preverBatalha(batalha, estoque, curaAuto) {
  const chave = JSON.stringify([batalha.rota, batalha.nivel, estoque, curaAuto, batalha.combatentes])
  const previsao = previsoes.get(chave)
  if (previsao) return previsao
  const resultado = simularBatalha(batalha, estoque, curaAuto)
  if (previsoes.size >= LIMITE_PREVISOES) previsoes.delete(previsoes.keys().next().value)
  previsoes.set(chave, resultado)
  return resultado
}

// 0 = tranquilo … 3 = o bando não completa a travessia.
export function perigo(estado, rota, nivel = nivelDe(estado, rota)) {
  const atual = aplicarOrdem(estado)
  const r = preverBatalha(criarBatalhaDeBando(atual, rota, { nivel }), atual.estoqueCura, atual.curaAuto)
  if (!r.venceu) return 3
  if (r.curas >= 2 || r.vida < .3) return 2
  if (r.curas || r.vida < .7) return 1
  return 0
}

function prepararRodada(estado, id, atividade) {
  const batalha = criarBatalhaDeBando({ ...estado, segundos: atividade.inicio, tela: 'automaticas' }, id)
  const { passos } = preverBatalha(batalha, estado.estoqueCura, estado.curaAuto)
  const duracao = Math.max(atividade.proximo - atividade.inicio, passos * SEGUNDOS_POR_PASSO)
  return { ...atividade, batalha, proximo: atividade.inicio + duracao, ritmo: passos / duracao }
}

function seguirRodada(estado, id, atividade) {
  let { batalha } = atividade
  let { estoqueCura } = estado
  const deveConcluir = estado.segundos >= atividade.proximo
  const previstos = Math.floor((estado.segundos - atividade.inicio) * atividade.ritmo + 1e-9)
  const alvo = deveConcluir ? Math.max(previstos, batalha.passo + 1) : previstos
  while (batalha.passo < alvo) {
    const proxima = passoCombate(batalha, { estoque: estoqueCura, curaAuto: estado.curaAuto })
    if (proxima === batalha) break
    estoqueCura = debitarCura(estoqueCura, proxima)
    batalha = proxima
  }
  if (deveConcluir) {
    const resultado = resumirCombate(batalha)
    if (resultado.desfecho) return lutaAutomatica({ ...estado, estoqueCura }, id, atividade, batalha, resultado)
  } else if (batalha === atividade.batalha) return estado
  const proximo = deveConcluir ? estado.segundos + 1 : atividade.proximo
  return { ...estado, estoqueCura, rotas: { ...estado.rotas, [id]: { ...atividade, batalha, proximo } } }
}

function lutaAutomatica(estado, id, atividade, batalha, r) {
  const { nivel } = batalha
  const espolio = espolioDaLuta(r, id, batalha.nivelDoBando, atividade.inicio)
  const premio = r.venceu ? premioDaRota(estado, id, nivel, batalha.combatentes.map(membro => membro.id)) : {}
  let atual = creditarPremio(guardarFerimentos(estado, batalha), espolio)
  atual = atualizarMissoes(registrarRivais(atual, r.rivais))
  const manteveNivel = nivelDe(atual, id) === nivel
  if (!r.venceu && manteveNivel && nivel > 1) {
    atual = { ...atual, nivelEscolhido: { ...atual.nivelEscolhido, [id]: nivel - 1 } }
  }
  const ganho = r.venceu ? xpDaRota(atual, id, nivel) : { estado: atual, xp: 0 }
  atual = { ...ganho.estado, resultadosAuto: { ...atual.resultadosAuto,
    [id]: { segundos: estado.segundos, desfecho: r.desfecho, premio, espolio, xp: ganho.xp } } }
  // A derrota reduz o perigo da próxima rodada. No nível 1, a expedição para.
  if (!r.venceu) {
    const caiu = registrar({
      ...atual,
      rotas: { ...atual.rotas, [id]: { auto: false, estado: r.desfecho, proximo: null } },
    }, r.desfecho, id)
    return atividade.auto && (nivel > 1 || !manteveNivel) ? iniciarRodada(caiu, id, true) : caiu
  }
  atual = creditarRota(atual, id, premio)
  return atividade.auto ? iniciarRodada(atual, id, true) : atual
}

function creditarRota(estado, id, premio = premioDaRota(estado, id)) {
  const conclusoes = (estado.concluidas[id] ?? 0) + 1
  const creditado = registrar({
    ...estado,
    saldo: ajustarSaldo(estado.saldo, premio),
    concluidas: { ...estado.concluidas, [id]: conclusoes },
    rotas: { ...estado.rotas, [id]: { auto: false, estado: 'concluida', proximo: null } },
    tela: id === 'festa' && conclusoes === 1 && !estado.batalha ? 'final' : estado.tela,
  }, 'concluida', id)
  return atualizarMissoes(recrutarPorMarco(creditado, id))
}

function abrirBatalha(estado, id) {
  estado = aplicarOrdem(estado)
  if (!bandoPodeLutar(estado)) return { ...estado, erro: 'bandoFerido' }
  const { custo } = ROTAS[id]
  if (!podePagar(estado.saldo, custo)) return { ...estado, erro: 'saldo' }

  return {
    ...estado,
    saldo: ajustarSaldo(estado.saldo, custo, -1),
    batalha: criarBatalhaDeBando(estado, id),
    resultado: null,
    tela: 'batalha',
    rotas: { ...estado.rotas, [id]: { auto: false, estado: 'emCombate', proximo: null } },
  }
}

function encerrarBatalha(estado, desfecho) {
  const { batalha } = estado
  const id = batalha.rota
  const venceu = desfecho === 'vitoria'
  const tela = estado.tela === 'batalha' ? 'resultado' : estado.tela
  const premio = venceu ? premioDaRota(estado, id, batalha.nivel ?? 1, batalha.combatentes.map(membro => membro.id)) : {}
  const espolio = espolioDaLuta(batalha, id, batalha.nivelDoBando, batalha.inicio)
  const base = {
    ...guardarFerimentos(estado, batalha),
    batalha: null,
    resultado: { rota: id, desfecho, origem: batalha.origem, distancia: batalha.distancia, nivel: batalha.nivel ?? 1,
      premio, espolio: espolio ?? {} },
    tela,
  }
  const comEspolio = atualizarMissoes(registrarRivais(creditarPremio(base, espolio), batalha.rivais))
  if (venceu) {
    const ganho = xpDaRota(comEspolio, id, batalha.nivel ?? 1)
    const creditado = creditarRota(ganho.estado, id, premio)
    return { ...creditado, tela, resultado: { ...creditado.resultado, xp: ganho.xp } }
  }
  return aplicarOrdem(registrar({
    ...comEspolio,
    saldo: ajustarSaldo(comEspolio.saldo, batalha.custo ?? ROTAS[id].custo),
    rotas: { ...comEspolio.rotas, [id]: { auto: false, estado: desfecho, proximo: null } },
  }, desfecho, id))
}

export function restaurarPercurso(estado) {
  let atual = estado
  const precisaRestaurar = batalha => batalha.versaoPercurso !== VERSAO_PERCURSO || !Array.isArray(batalha.inimigos)
  if (estado.batalha && precisaRestaurar(estado.batalha)) {
    atual = { ...atual, batalha: criarBatalhaDeBando(atual, estado.batalha.rota, { anterior: estado.batalha }) }
  }
  for (const [id, atividade] of Object.entries(atual.rotas ?? {})) {
    if (atividade.estado !== 'andamento' || !CONFRONTOS[id] || !Number.isFinite(atividade.proximo)) continue
    if (!atividade.batalha) {
      const inicio = atividade.inicio ?? Math.max(0, atividade.proximo - ROTAS[id].duracao)
      const rodada = prepararRodada(atual, id, { ...atividade, inicio })
      atual = seguirRodada({ ...atual, rotas: { ...atual.rotas, [id]: rodada } }, id, rodada)
    } else if (precisaRestaurar(atividade.batalha)) {
      const batalha = criarBatalhaDeBando(atual, id, { anterior: atividade.batalha })
      atual = { ...atual, rotas: { ...atual.rotas, [id]: { ...atividade, batalha } } }
    }
  }
  return atual
}

export { CARGA_ESPECIAL } from './combate.js'
export const limiteAuto = estado => Math.min(3, estado.ato)
export const rotasAssistiveis = estado => Object.keys(estado.rotas)
  .filter(id => CONFRONTOS[id] && (estado.rotas[id].auto || estado.rotas[id].batalha))

function seguirPercurso(estado) {
  const batalha = passoCombate(estado.batalha, { estoque: estado.estoqueCura, curaAuto: estado.curaAuto })
  const estoqueCura = batalha === estado.batalha ? estado.estoqueCura : debitarCura(estado.estoqueCura, batalha)
  const atualizado = { ...estado, batalha, estoqueCura }
  const { desfecho } = resumirCombate(batalha)
  return desfecho ? encerrarBatalha(atualizado, desfecho) : atualizado
}

export function avancar(estado, intervalo) {
  if (['titulo', 'intro'].includes(estado.tela) || !Number.isFinite(intervalo) || intervalo <= 0) return estado
  const fim = estado.segundos + Math.min(MAX_AUSENCIA, Math.floor(intervalo))
  let atual = restaurarPercurso(estado)
  while (atual.segundos < fim) {
    const eventos = Object.entries(atual.rotas)
      .filter(([, rota]) => Number.isFinite(rota.proximo))
      .sort(([nomeA, a], [nomeB, b]) => a.proximo - b.proximo || nomeA.localeCompare(nomeB))
    const curaDisputada = atual.curaAuto && eventos.some(([, rota]) => rota.batalha) &&
      Object.values(atual.estoqueCura).some(total => total > 0)
    const proximosSegundos = Math.max(atual.segundos, Math.min(fim, eventos[0]?.[1].proximo ?? fim,
      atual.batalha?.proximo ?? fim, curaDisputada ? atual.segundos + 1 : fim))
    const decorrido = proximosSegundos - atual.segundos
    const produzido = Math.floor(proximosSegundos * produzPorMinuto(atual) / 60) -
      Math.floor(atual.segundos * produzPorMinuto(atual) / 60)
    atual = {
      ...atual,
      segundos: proximosSegundos,
      saldo: ajustarSaldo(atual.saldo, { cerveja: produzido }),
    }
    if (atual.cervejaria?.pilsen) {
      const { lotes, cervejaria } = produzirMalte(atual.cervejaria, decorrido)
      atual = { ...atual, cervejaria, saldo: ajustarSaldo(atual.saldo, { puroMalte: lotes }) }
    }
    atual = descansarBando(atual, decorrido)
    for (const [id, rota] of eventos) {
      if (rota.batalha) atual = seguirRodada(atual, id, rota)
      else if (rota.proximo <= proximosSegundos) atual = concluirRodada(atual, id)
    }
    if (atual.batalha?.proximo <= proximosSegundos) atual = seguirPercurso(atual)
  }
  return atual
}

// Trilha principal: cada objetivo abre o próximo ponto de farm (ver campanha.js)
export const TRILHA = ['bengala', 'onibus', 'becos', 'boteco', 'feira', 'sinal', 'cais', 'porto', 'ferrovia',
  'delegacia', 'conjunto', 'telhados', 'escadaria', 'mina', 'livroCaixa', 'portaAco', 'geleira', 'festa']
const FLAG_DA_TAREFA = { bengala: 'bengala', sinal: 'sinal', delegacia: 'ninaNoBando', livroCaixa: 'livroCaixa' }
const ROTA_DE_TREINO = { feira: 'becos', cais: 'feira', porto: 'cais', ferrovia: 'porto', conjunto: 'ferrovia',
  telhados: 'conjunto', escadaria: 'telhados', mina: 'escadaria', portaAco: 'mina', geleira: 'portaAco', festa: 'geleira' }

// A dica indica o nível de personagem pedido e onde ganhar XP.
export function treinoAtual(estado) {
  const id = TRILHA.find(t => !(FLAG_DA_TAREFA[t] ? estado.flags[FLAG_DA_TAREFA[t]] : estado.concluidas[t]))
  return ROTA_DE_TREINO[id] && !muroAberto(estado, id) ? { rota: ROTA_DE_TREINO[id], nivel: NIVEL_MURO[id], proxima: id } : null
}
// 48 h no mesmo objetivo (tempo de jogo, que corre também com o jogo fechado) e o jogo oferece uma dica
export const ESPERA_DICA = 48 * 3600
export function precisaDeDica(estado) {
  const { dica, segundos } = estado
  if (!dica || dica.alvo === 'final' || dica.alvo !== tarefaAtual(estado)) return false
  return segundos - dica.desde >= ESPERA_DICA && segundos >= (dica.adiada ?? 0)
}
export function tarefaAtual(estado) {
  for (const id of TRILHA) {
    const feito = FLAG_DA_TAREFA[id] ? estado.flags[FLAG_DA_TAREFA[id]] : estado.concluidas[id]
    if (feito) continue
    if (id === 'festa' && muroAberto(estado, id) && !rotaLiberada(estado, id)) return 'balcaoReceitas'
    return !FLAG_DA_TAREFA[id] && !muroAberto(estado, id) ? 'treino' : id
  }
  return 'final'
}

// Conversas nos lugares (o Jack só toca no lugar e a coisa acontece)
const INTERACOES = {
  paje: e => !e.flags.bengala && 'bengala',
  oficina: e => !e.flags.sinal && 'sinal',
  delegacia: e => !e.flags.ninaNoBando && 'delegacia',
  escritorio: e => !e.flags.livroCaixa && 'livroCaixa',
  observatorio: e => e.concluidas.porto && !e.flags.lenteInstalada && 'observatorio',
}
export function interacaoLocal(estado) {
  return localDisponivel(estado, estado.local) ? INTERACOES[estado.local]?.(estado) || null : null
}

function interagir(estado) {
  const id = interacaoLocal(estado)
  const flags = { bengala: 'bengala', sinal: 'sinal', observatorio: 'lenteInstalada', delegacia: 'ninaNoBando', livroCaixa: 'livroCaixa' }
  if (!id) return estado
  let atual = registrar({ ...estado, flags: { ...estado.flags, [flags[id]]: true } }, 'marco', id)
  if (id === 'delegacia') {
    const bando = recrutarMembro(atual.bando, 'nina')
    if (bando !== atual.bando) atual = registrar({ ...atual, bando }, 'recruta', 'nina', { visual: bando.membros.nina.visual, marco: id })
    atual = aplicarOrdem(atual)
  }
  return atual
}

export const TIPOS_TRANSACAO = new Set(['rota', 'auto', 'comprar', 'melhorar', 'receberMissao', 'cura', 'abrirAcessoCerveja',
  'comprarPredio', 'abastecerCervejaria', 'melhorarCervejaria', 'encherBarril', 'retirarBarril', 'prepararSonho'])

export function reduzir(estado, acao) {
  const { transacao } = acao
  if (!TIPOS_TRANSACAO.has(acao.tipo) || transacao === undefined) return reduzirAcao(estado, acao)
  if (!Number.isSafeInteger(transacao) || transacao <= (estado.ultimaTransacao ?? 0)) return estado
  return { ...reduzirAcao(estado, acao), ultimaTransacao: transacao }
}

function reduzirAcao(estado, acao) {
  if (acao.tipo === 'avancar') return avancar(estado, acao.segundos)
  const base = { ...estado, erro: null }
  const { id } = acao

  switch (acao.tipo) {
    case 'comecar': return { ...novaPartida(), tela: 'intro' }
    case 'concluirIntro': return estado.tela === 'intro' ? { ...base, tela: 'producao' } : estado
    case 'sairParaRua':
      return estado.tela === 'producao' && estado.saldo.cerveja >= PRIMEIRA_CERVEJA
        ? { ...base, tela: 'mapa' }
        : estado
    case 'titulo': return { ...base, tela: 'titulo' }
    case 'continuar': return { ...base, tela: estado.concluidas.festa ? 'final' : 'mapa' }
    case 'tela': return { ...base, tela: id }
    case 'acompanhar':
      return base.batalha ? { ...base, tela: 'batalha' } : estado
    case 'verResultado':
      return base.resultado ? { ...base, tela: 'resultado' } : estado
    case 'retirada':
      return base.batalha ? encerrarBatalha(base, 'retirada') : estado
    case 'resultado': {
      if (!base.resultado) return estado
      const { rota, desfecho, origem } = base.resultado
      return { ...base, resultado: null, tela: rota === 'festa' && desfecho === 'vitoria' ? 'final' : origem }
    }
    case 'formacao': {
      const bando = formarBando(base.bando, acao.party ?? id)
      if (bando === base.bando) return estado
      const batalha = base.batalha ? ordenarCombatentes(base.batalha, bando.party) : null
      return { ...base, bando, batalha }
    }
    case 'ordem': {
      const delta = acao.delta ?? acao.extra
      if (!Number.isFinite(delta)) return estado
      const ordem = Math.max(0, Math.min(100, base.ordem + delta))
      if (ordem === base.ordem) return estado
      return aplicarOrdem(registrar({ ...base, ordem }, 'ordem', acao.motivo ?? id, { delta: ordem - base.ordem }))
    }
    case 'equipar':
      return equiparMembro(base, acao.membro ?? acao.extra ?? 'jack', id)
    case 'curaAuto':
      return typeof id === 'boolean' ? { ...base, curaAuto: id } : estado
    // Dica para quem está parado: 'marcar' guarda quando o objetivo atual começou; 'adiar' pede 48 h de silêncio.
    case 'dica': {
      const alvo = tarefaAtual(estado)
      if (id === 'marcar') return estado.dica?.alvo === alvo ? estado : { ...estado, dica: { alvo, desde: estado.segundos, adiada: null } }
      if (id === 'adiar' && estado.dica) return { ...estado, dica: { ...estado.dica, adiada: estado.segundos + ESPERA_DICA } }
      return estado
    }
    case 'tutorialCura':
      return base.flags.tutorialCura ? estado : { ...base, flags: { ...base.flags, tutorialCura: true } }
    case 'cura':
    case 'especial': {
      if (!base.batalha) return estado
      const comando = acao.tipo === 'cura' ? { tipo: 'cura', id, item: acao.extra } : { tipo: 'especial', id }
      if (!podeComandarCombate(base.batalha, comando, base.estoqueCura)) return estado
      return { ...base, batalha: { ...base.batalha, comando, especial: acao.tipo === 'especial' } }
    }
    case 'nivel': {
      const nivel = acao.extra
      if (!CONFRONTOS[id] || !Number.isInteger(nivel) || nivel < 1 || nivel > nivelAberto(base, id)) return estado
      return { ...base, nivelEscolhido: { ...(base.nivelEscolhido ?? {}), [id]: nivel } }
    }
    case 'receberMissao': return receberMissao(atualizarMissoes(base), id)
    case 'melhorar': {
      const membroId = acao.membro ?? acao.extra ?? 'jack'
      if (!podeEquipar(base, membroId, id)) return estado
      const membro = base.bando.membros[membroId]
      const atual = membro.melhorias[id] ?? 0
      if (atual >= MELHORIA_MAX) return estado
      const custo = custoMelhoria(id, atual)
      const bolso = { ...base.saldo, ...(base.espolio ?? {}) }
      if (!Object.entries(custo).every(([m, n]) => (bolso[m] ?? 0) >= n)) return { ...base, erro: 'saldo' }
      const saldo = { ...base.saldo }
      const espolio = { ...(base.espolio ?? {}) }
      for (const [m, n] of Object.entries(custo)) (m in saldo ? saldo : espolio)[m] -= n
      const melhorias = { ...membro.melhorias, [id]: atual + 1 }
      const membros = { ...base.bando.membros, [membroId]: { ...membro, melhorias } }
      return registrar({ ...base, saldo, espolio, bando: { ...base.bando, membros }, melhorias: membros.jack.melhorias },
        'melhoria', id, { membro: membroId })
    }
    case 'qaBonus':
      return somarEspolio({ ...base, saldo: ajustarSaldo(base.saldo, { cerveja: 100, notas: 30, fragmentos: 20, material: 1, lente: 1 }) },
        Object.fromEntries(ESPOLIOS.map(id => [id, 3])))
    case 'velocidade': return VELOCIDADES.includes(id) ? { ...base, velocidade: id } : estado
    case 'horario': return avancar(base, proximoHorario(base.segundos))
    case 'interagir': return interagir(base)
    case 'tutorialCerveja':
      if (!Object.hasOwn(PREDIOS_CERVEJA, id) || base.local !== id || !localDisponivel(base, id)) return estado
      return { ...base, flags: { ...base.flags, [`tutorial-${id}`]: true } }
    case 'abrirAcessoCerveja': {
      const bloqueio = bloqueioLocal(base, id)
      if (!CIDADES[base.cidade].locais.includes(id) || bloqueio?.chave !== 'bloqueioAcessoCerveja') return estado
      const custo = { [bloqueio.alvo]: bloqueio.quantidade }
      if (!podePagar(base.saldo, custo)) return { ...base, erro: 'saldo' }
      return { ...base, saldo: ajustarSaldo(base.saldo, custo, -1), local: id,
        flags: { ...base.flags, [`acesso-${id}`]: true } }
    }
    case 'comprarPredio': {
      const custo = Object.hasOwn(PREDIOS_CERVEJA, id) ? PREDIOS_CERVEJA[id].custo : null
      if (!custo || base.local !== id || base[id] || !localDisponivel(base, id)) return estado
      if (!podePagar(base.saldo, custo)) return { ...base, erro: 'saldo' }
      return { ...base, saldo: ajustarSaldo(base.saldo, custo, -1),
        [id]: id === 'cervejaria' ? novaCervejaria() : novoBarril() }
    }
    case 'abastecerCervejaria': {
      if (base.local !== 'cervejaria' || !base.cervejaria || !localDisponivel(base, base.local)) return estado
      const pilsen = abastecimento(base.cervejaria, base.saldo)
      if (pilsen <= 0) return estado
      return { ...base, saldo: ajustarSaldo(base.saldo, { cerveja: pilsen }, -1),
        cervejaria: { ...base.cervejaria, pilsen: base.cervejaria.pilsen + pilsen } }
    }
    case 'melhorarCervejaria': {
      if (base.local !== 'cervejaria' || !base.cervejaria || !localDisponivel(base, base.local) ||
          !Object.hasOwn(CERVEJARIA.melhorias, id)) return estado
      const nivel = base.cervejaria[id]
      const preco = CERVEJARIA.melhorias[id][nivel]
      if (!preco) return estado
      const custo = { puroMalte: preco }
      if (!podePagar(base.saldo, custo)) return { ...base, erro: 'saldo' }
      const progresso = id === 'velocidade'
        ? Math.floor(base.cervejaria.progresso * CERVEJARIA.intervalo[nivel + 1] / CERVEJARIA.intervalo[nivel])
        : base.cervejaria.progresso
      return { ...base, saldo: ajustarSaldo(base.saldo, custo, -1),
        cervejaria: { ...base.cervejaria, [id]: nivel + 1, progresso } }
    }
    case 'encherBarril':
      if (base.local !== 'barrilCarvalho' || base.barrilCarvalho?.inicio !== null || !localDisponivel(base, base.local)) return estado
      if (!podePagar(base.saldo, BARRIL.custo)) return { ...base, erro: 'saldo' }
      return { ...base, saldo: ajustarSaldo(base.saldo, BARRIL.custo, -1), barrilCarvalho: { inicio: base.segundos } }
    case 'retirarBarril': {
      if (base.local !== 'barrilCarvalho' || !base.barrilCarvalho || !localDisponivel(base, base.local)) return estado
      const barril = rendimentoBarril(base.barrilCarvalho, base.segundos)
      if (!barril) return estado
      return { ...base, saldo: ajustarSaldo(base.saldo, { barril }), barrilCarvalho: novoBarril() }
    }
    case 'prepararSonho':
      if (base.local !== 'balcaoReceitas' || !localDisponivel(base, base.local)) return estado
      if (!podePagar(base.saldo, RECEITA_SONHO)) return { ...base, erro: 'saldo' }
      return { ...base, saldo: ajustarSaldo(ajustarSaldo(base.saldo, RECEITA_SONHO, -1), { sonho: 1 }) }
    case 'local':
      if (!CIDADES[base.cidade].locais.includes(id) || !localDisponivel(base, id)) return estado
      return { ...base, local: id }
    case 'viajar':
      if (id === base.cidade || !CIDADES[id] || !destinoLiberado(base, id)) return estado
      return registrar({
        ...base,
        cidade: id,
        local: CIDADES[id].locais[0],
        ato: Math.max(base.ato, CIDADES[id].ato),
      }, 'viagem', id)
    case 'comprar': {
      if (Object.hasOwn(ITENS_CURA, id)) {
        if (base.local !== LOJA_CURA || !localDisponivel(base, LOJA_CURA) ||
            base.estoqueCura[id] >= limiteEstoqueCura(base, id)) return estado
        const { moeda, preco } = ITENS_CURA[id]
        const custo = { [moeda]: preco }
        if (!podePagar(base.saldo, custo)) return { ...base, erro: 'saldo' }
        return {
          ...base, saldo: ajustarSaldo(base.saldo, custo, -1),
          estoqueCura: { ...base.estoqueCura, [id]: base.estoqueCura[id] + 1 },
        }
      }
      const item = ITENS[id] ?? SERVICOS[id]
      if (!item) return estado
      if (ITENS[id] && (!base.flags.bengala || !LOJAS[base.local]?.includes(id) || !localDisponivel(base, base.local) ||
          base.itens[id] || restricaoDeCompra(base, id))) return estado
      if (SERVICOS[id] && (base.local !== 'oficina' || base.flags.rotaBoteco || base.flags.rotaOficina)) return estado
      if (!podePagar(base.saldo, { [item.moeda]: item.preco })) return { ...base, erro: 'saldo' }
      const novo = { ...base, saldo: ajustarSaldo(base.saldo, { [item.moeda]: item.preco }, -1) }
      const campo = ITENS[id] ? 'itens' : 'flags'
      const comprado = { ...novo, [campo]: { ...base[campo], [id]: true } }
      const espaco = ITENS[id]?.espaco
      const membro = donoExclusivo(id, item) ?? 'jack'
      const equipado = espaco && !equipados(base, membro)[espaco] ? equiparMembro(comprado, membro, id) : comprado
      return registrar(equipado, 'compra', id)
    }
    case 'rota':
      if (base.batalha || !rotaLiberada(base, id) || base.rotas[id]?.proximo != null) return estado
      return CONFRONTOS[id]
        ? base.resultado ? { ...base, tela: 'resultado' } : abrirBatalha(base, id)
        : iniciarRodada(base, id, false)
    case 'auto': {
      if (base.batalha?.rota === id) return estado
      const rota = base.rotas[id]
      if (rota?.auto) {
        const atualizado = rota.estado === 'aguardando'
          ? { auto: false, estado: 'concluida', proximo: null }
          : { ...rota, auto: false }
        return { ...base, rotas: { ...base.rotas, [id]: atualizado } }
      }
      if (!rotaLiberada(base, id) || !base.concluidas[id]) return estado
      if (Object.values(base.rotas).filter(atividade => atividade.auto).length >= limiteAuto(base)) return { ...base, erro: 'limite' }
      const rodada = rota?.proximo != null
        ? { ...base, rotas: { ...base.rotas, [id]: { ...rota, auto: true } } }
        : iniciarRodada(base, id, true)
      return acao.extra === 'assistir' && rodada.rotas[id]?.auto ? { ...rodada, tela: 'automaticas' } : rodada
    }
    default: return estado
  }
}
