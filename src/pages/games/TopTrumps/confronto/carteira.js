// Camada de Carteira de Fichas LDI, Apostas e Loja de Packs.
// Hoje persiste no save local (save.js); a interface foi desenhada para trocar
// o backend diretamente pelas RPCs SECURITY DEFINER do Supabase (070_toptrumps_cassino_carteira.sql).
import { POOL_POR_TIER } from './catalogo'
import { carregarSlot, salvarSlot } from './save'

export const SEQUENCIA_DEPOSITO = [300, 350, 400, 450, 500, 600, 800]
export const RESGATE_LIMITE_SALDO = 25
export const RESGATE_VALOR = 100
export const RESGATE_MAX_DIA = 2
export const GARANTIA_PACKS_EVENTO = 10
export const MAX_EXTRATO = 20

export const ATALHOS_APOSTA = [25, 50, 100, 250, 500]
export const APOSTA_MIN_GLOBAL = 25
export const APOSTA_MAX_GLOBAL = 500
export const BONUS_LIMPO_PCT = 0.25
export const BONUS_JACKPOT_PCT = 0.50

export const REPETIDA_FICHAS = {
  free: 60,
  elite: 180,
  evento: 450,
}

export const PACKS_LOJA = {
  rua: {
    id: 'rua',
    preco: 400,
    qtd: 3,
    chances: { free: 78, elite: 19, evento: 3 },
    ultimaRaraGarantida: false,
  },
  clube: {
    id: 'clube',
    preco: 1000,
    qtd: 5,
    chances: { free: 78, elite: 19, evento: 3 },
    chancesUltima: { elite: 85, evento: 15 },
    ultimaRaraGarantida: true,
  },
}

// Data YYYY-MM-DD no fuso de Brasília (America/Sao_Paulo), com fallback seguro UTC-3.
export function dataBrasilia(dataRef = new Date()) {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    const partes = Object.fromEntries(fmt.formatToParts(dataRef).map(({ type, value }) => [type, value]))
    return [partes.year, partes.month, partes.day].join('-')
  } catch {
    const deslocada = new Date(dataRef.getTime() - 3 * 3600 * 1000)
    return deslocada.toISOString().slice(0, 10)
  }
}

export function ontemBrasilia(dataRef = new Date()) {
  const ontem = new Date(dataRef.getTime() - 24 * 3600 * 1000)
  return dataBrasilia(ontem)
}

function criarEntradaExtrato(tipo, valor, saldoApos, detalhe = '') {
  return {
    id: `${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36)}`,
    tipo,
    valor,
    saldoApos,
    detalhe,
    em: new Date().toISOString(),
  }
}

function anexarExtrato(carteira, entrada) {
  const lista = Array.isArray(carteira?.extrato) ? carteira.extrato : []
  return [entrada, ...lista].slice(0, MAX_EXTRATO)
}

function persistir(slot, proximoSave) {
  if (slot == null) return proximoSave
  return salvarSlot(slot, proximoSave) || proximoSave
}

export function contarEvento(save, eventos) {
  const contadores = { ...save.progresso.contadores }
  for (const [id, n] of Object.entries(eventos)) contadores[id] = (contadores[id] || 0) + n
  return { ...save, progresso: { ...save.progresso, contadores } }
}

export function movimentarFichas(save, valor, tipo, detalhe) {
  const fichas = save.fichas + valor
  return {
    ...save, fichas, fichasGanhasTotal: save.fichasGanhasTotal + Math.max(0, valor),
    carteira: { ...save.carteira, extrato: anexarExtrato(save.carteira, criarEntradaExtrato(tipo, valor, fichas, detalhe)) },
  }
}

const HORA = 3600000
export function saldoCofre(save, agora = Date.now()) {
  const nivel = Math.min(100, 1 + Math.floor(save.vitorias / 3))
  const taxa = 10 + nivel * 2
  const teto = taxa * 24
  const horas = Math.max(0, Math.floor((agora - save.progresso.cofreDesde) / HORA))
  return { nivel, taxa, teto, horas, valor: Math.min(teto, taxa * horas) }
}

export function coletarCofre(slot, save, agora = Date.now()) {
  if (slot != null) save = carregarSlot(slot) || save
  const { horas, valor } = saldoCofre(save, agora)
  if (!valor) return { save, valor }
  const atualizado = movimentarFichas(save, valor, 'cofre')
  atualizado.progresso = { ...save.progresso, cofreDesde: save.progresso.cofreDesde + horas * HORA }
  return { save: persistir(slot, atualizado), valor }
}

export function proximoDepositoInfo(save, agora = new Date()) {
  const hoje = dataBrasilia(agora)
  const ontem = ontemBrasilia(agora)
  const cart = save?.carteira || {}
  const jaFezHoje = cart.ultimoDeposito >= hoje
  const manteveSeq = cart.ultimoDeposito === ontem
  const proxDia = jaFezHoje
    ? Math.max(1, cart.sequencia || 1)
    : (manteveSeq ? Math.min(SEQUENCIA_DEPOSITO.length, (cart.sequencia || 0) + 1) : 1)
  const valor = SEQUENCIA_DEPOSITO[proxDia - 1] || SEQUENCIA_DEPOSITO[0]
  return {
    disponivel: !jaFezHoje,
    dia: proxDia,
    valor,
    sequenciaAtual: cart.sequencia || 0,
  }
}

export function depositarDiario(slot, save, agora = new Date()) {
  if (slot != null) save = carregarSlot(slot) || save
  if (!save) return { ok: false, motivo: 'sem_save', save }
  const info = proximoDepositoInfo(save, agora)
  if (!info.disponivel) return { ok: false, motivo: 'ja_resgatado', save }

  const hoje = dataBrasilia(agora)
  const novoSaldo = (save.fichas || 0) + info.valor
  const entrada = criarEntradaExtrato('deposito_diario', info.valor, novoSaldo, `d${info.dia}`)
  const atualizado = persistir(slot, {
    ...save,
    fichas: novoSaldo,
    fichasGanhasTotal: (save.fichasGanhasTotal || 0) + info.valor,
    carteira: {
      ...save.carteira,
      ultimoDeposito: hoje,
      sequencia: info.dia,
      extrato: anexarExtrato(save.carteira, entrada),
    },
  })
  return { ok: true, valor: info.valor, dia: info.dia, save: atualizado }
}

export function infoResgate(save, agora = new Date()) {
  const hoje = dataBrasilia(agora)
  const cart = save?.carteira || {}
  const usadosHoje = cart.resgatesData === hoje ? (cart.resgatesHoje || 0) : 0
  const restantesHoje = Math.max(0, RESGATE_MAX_DIA - usadosHoje)
  const saldoBaixo = (save?.fichas || 0) < RESGATE_LIMITE_SALDO
  return {
    disponivel: saldoBaixo && restantesHoje > 0,
    saldoBaixo,
    usadosHoje,
    restantesHoje,
  }
}

export function resgatarCasa(slot, save, agora = new Date()) {
  if (slot != null) save = carregarSlot(slot) || save
  if (!save) return { ok: false, motivo: 'sem_save', save }
  const info = infoResgate(save, agora)
  if (!info.disponivel) return { ok: false, motivo: 'indisponivel', save }

  const hoje = dataBrasilia(agora)
  const novoSaldo = (save.fichas || 0) + RESGATE_VALOR
  const entrada = criarEntradaExtrato('resgate', RESGATE_VALOR, novoSaldo)
  const atualizado = persistir(slot, {
    ...save,
    fichas: novoSaldo,
    carteira: {
      ...save.carteira,
      resgatesData: hoje,
      resgatesHoje: info.usadosHoje + 1,
      extrato: anexarExtrato(save.carteira, entrada),
    },
  })
  return {
    ok: true,
    valor: RESGATE_VALOR,
    restantesHoje: Math.max(0, RESGATE_MAX_DIA - (info.usadosHoje + 1)),
    save: atualizado,
  }
}

export function calcularLimitesAposta(saldo, mesa) {
  if (!mesa || mesa.apostaMax <= 0) {
    return { min: 0, max: 0, podeApostar: false, livre: true }
  }
  const minMesa = Math.max(APOSTA_MIN_GLOBAL, mesa.apostaMin || APOSTA_MIN_GLOBAL)
  const maxMesa = Math.min(APOSTA_MAX_GLOBAL, mesa.apostaMax || APOSTA_MAX_GLOBAL)
  if (saldo < minMesa) {
    return { min: minMesa, max: 0, podeApostar: false, livre: false }
  }
  const metade = Math.floor(saldo * 0.5)
  const maxPermitido = Math.min(maxMesa, saldo, Math.max(minMesa, metade))
  return { min: minMesa, max: maxPermitido, podeApostar: true, livre: false }
}

export function apostarTurno(slot, save, valor, mesa) {
  if (slot != null) save = carregarSlot(slot) || save
  if (!save || !mesa || mesa.travada) return { ok: false, save }
  const limites = calcularLimitesAposta(save.fichas, mesa)
  if (limites.livre) return { ok: true, id: null, save }
  if (!limites.podeApostar || !Number.isInteger(valor) || valor < limites.min || valor > limites.max) {
    return { ok: false, save }
  }
  const fichas = save.fichas - valor
  const entrada = criarEntradaExtrato('aposta', -valor, fichas, mesa.id)
  const atualizado = persistir(slot, {
    ...contarEvento(save, { primeira_aposta: 1, aposta_250: Number(valor >= 250), aposta_maxima: Number(valor >= 500) }),
    fichas,
    carteira: {
      ...save.carteira,
      apostaPendente: { id: entrada.id, valor, valorOriginal: valor, mesaId: mesa.id },
      extrato: anexarExtrato(save.carteira, entrada),
    },
  })
  return { ok: true, id: entrada.id, save: atualizado }
}

export function aumentarAposta(slot, save, id, valor, mesa, blefou) {
  if (slot != null) save = carregarSlot(slot) || save
  const pendente = save.carteira.apostaPendente
  if (!pendente || pendente.id !== id || valor > Math.min(mesa.apostaMax, APOSTA_MAX_GLOBAL) ||
      !Number.isInteger(valor) || valor <= pendente.valor || valor - pendente.valor > save.fichas) return { ok: false, save }
  const atualizado = movimentarFichas(save, pendente.valor - valor, 'aposta', mesa.id)
  atualizado.carteira.apostaPendente = { ...pendente, valor, blefou }
  return { ok: true, save: persistir(slot, contarEvento(atualizado, {
    primeiro_blefe: Number(blefou), blefe_25: Number(blefou),
    aposta_250: Number(valor >= 250), aposta_maxima: Number(valor >= 500),
  })) }
}

export function calcularPagamentoTurno({ aposta, venceu, limpo = false, jackpot = false }) {
  const a = Math.max(0, Math.floor(Number(aposta) || 0))
  if (a === 0) return { retorno: 0, bonusLimpo: 0, bonusJackpot: 0, lucroLiquido: 0 }
  if (!venceu) return { retorno: 0, bonusLimpo: 0, bonusJackpot: 0, lucroLiquido: -a }
  const pote = a * 2
  const bonusLimpo = limpo ? Math.round(a * BONUS_LIMPO_PCT) : 0
  const bonusJackpot = jackpot ? Math.round(a * BONUS_JACKPOT_PCT) : 0
  const retorno = pote + bonusLimpo + bonusJackpot
  return {
    retorno,
    bonusLimpo,
    bonusJackpot,
    lucroLiquido: retorno - a,
  }
}

export function fecharTurnoAposta(slot, save, { id, venceu, limpo, jackpot, correu, rivalCorreu }) {
  if (slot != null) save = carregarSlot(slot) || save
  const pendente = save?.carteira?.apostaPendente
  if (!id || pendente?.id !== id) return { ok: !id, lucroLiquido: 0, save }
  const pag = calcularPagamentoTurno({ aposta: pendente.valor, venceu, limpo, jackpot })
  if (rivalCorreu) {
    const base = pendente.valorOriginal ?? pendente.valor
    pag.retorno = pendente.valor + base
    pag.lucroLiquido = base
  }
  const fichas = save.fichas + pag.retorno
  const extrato = pag.retorno
    ? anexarExtrato(save.carteira, criarEntradaExtrato('premio_turno', pag.retorno, fichas, pendente.mesaId))
    : save.carteira.extrato
  const atualizado = persistir(slot, {
    ...contarEvento(save, {
      banca_5000: Math.max(0, pag.lucroLiquido), jackpot_3: Number(venceu && jackpot),
      correr_certo: Number(!!correu), blefe_vencido: Number(venceu && !!pendente.blefou),
    }),
    fichas,
    fichasGanhasTotal: save.fichasGanhasTotal + Math.max(0, pag.lucroLiquido),
    carteira: { ...save.carteira, apostaPendente: null, extrato },
  })
  return { ok: true, ...pag, save: atualizado }
}

function sortearDe(lista) {
  return lista[Math.floor(Math.random() * lista.length)]
}

function sortearTier(chances) {
  const r = Math.random() * 100
  let acum = 0
  for (const [tier, pct] of Object.entries(chances)) {
    acum += pct
    if (r < acum) return tier
  }
  return 'free'
}

const PACK_PREMIO = {
  id: 'kronos', preco: 0, qtd: 3, chances: { free: 25, elite: 60, evento: 15 },
  ultimaRaraGarantida: true, chancesUltima: { evento: 100 },
}

export function abrirPackPremio(save) {
  return abrirPack(null, save, PACK_PREMIO)
}

export function comprarPack(slot, save, packId) {
  if (slot != null) save = carregarSlot(slot) || save
  return abrirPack(slot, save, PACKS_LOJA[packId])
}

function abrirPack(slot, save, pack) {
  if (!save || !pack) return { ok: false, motivo: 'pack_invalido', save }
  if ((save.fichas || 0) < pack.preco) {
    return { ok: false, motivo: 'saldo_insuficiente', save }
  }

  const semEventoAntes = save.carteira?.packsSemEvento || 0
  const precisaGarantirEvento = semEventoAntes + 1 >= GARANTIA_PACKS_EVENTO

  const colecaoSet = new Set(save.cartasIds || [])
  const itens = []
  let saiuEvento = false
  let totalFichasRepetidas = 0

  for (let i = 0; i < pack.qtd; i++) {
    const ultima = i === pack.qtd - 1
    let tier
    if (ultima && precisaGarantirEvento && !saiuEvento) {
      tier = 'evento'
    } else if (ultima && pack.ultimaRaraGarantida) {
      tier = sortearTier(pack.chancesUltima)
    } else {
      tier = sortearTier(pack.chances)
    }

    if (tier === 'evento') saiuEvento = true
    const pool = POOL_POR_TIER[tier]?.length ? POOL_POR_TIER[tier] : POOL_POR_TIER.free
    const carta = sortearDe(pool)
    const repetida = colecaoSet.has(carta.id)
    const fichasGanhas = repetida ? (REPETIDA_FICHAS[carta.tier] || REPETIDA_FICHAS.free) : 0

    if (!repetida) colecaoSet.add(carta.id)
    totalFichasRepetidas += fichasGanhas
    itens.push({ carta, repetida, fichasGanhas })
  }

  const saldoAposCompra = save.fichas - pack.preco
  let extrato = anexarExtrato(
    save.carteira,
    criarEntradaExtrato('compra_pack', -pack.preco, saldoAposCompra, pack.id)
  )

  const saldoFinal = saldoAposCompra + totalFichasRepetidas
  if (totalFichasRepetidas > 0) {
    extrato = [
      criarEntradaExtrato('carta_repetida', totalFichasRepetidas, saldoFinal, pack.id),
      ...extrato,
    ].slice(0, MAX_EXTRATO)
  }

  const atualizado = persistir(slot, {
    ...contarEvento(save, {
      primeiro_pack: 1, packs_10: 1, packs_50: 1,
      evento_pack: Number(saiuEvento), rara_garantida: Number(pack.id === 'clube'),
    }),
    fichas: saldoFinal,
    fichasGanhasTotal: save.fichasGanhasTotal + totalFichasRepetidas,
    cartasIds: [...colecaoSet],
    carteira: {
      ...save.carteira,
      packsSemEvento: saiuEvento ? 0 : semEventoAntes + 1,
      extrato,
    },
  })

  return {
    ok: true,
    pack,
    id: pack.id,
    saldoInicial: saldoAposCompra,
    itens,
    totalFichasRepetidas,
    garantiuEvento: precisaGarantirEvento && saiuEvento,
    save: atualizado,
  }
}

export function registrarResultadoPartida(slot, save, venceu, mesa, placar) {
  if (slot != null) save = carregarSlot(slot) || save
  if (!save) return save
  const contadores = save.progresso.contadores
  const sequencia = venceu ? (contadores.sequenciaAtual || 0) + 1 : 0
  return persistir(slot, {
    ...contarEvento(save, {
      sequenciaAtual: sequencia - (contadores.sequenciaAtual || 0),
      sequencia_5: Math.max(0, sequencia - (contadores.sequencia_5 || 0)),
      limpo_3x0: Number(placar?.[0] === 3 && placar?.[1] === 0),
      [`mesa_${mesa}`]: Number(venceu),
    }),
    partidasJogadas: (save.partidasJogadas || 0) + 1,
    vitorias: (save.vitorias || 0) + (venceu ? 1 : 0),
  })
}

export function obterExtrato(save) {
  return Array.isArray(save?.carteira?.extrato) ? save.carteira.extrato : []
}
