// Economia de trabalho do Tama web = mesmas regras da Unity (TamaEconomiaTrabalho.cs + TamaJogo.ComprarPremium).
// Módulo PURO (sem React/DOM): recebe e devolve objetos, nunca muta o estado recebido.
// Dados vêm de conteudo/compartilhado/*.json (gerados pelo tama-sync a partir do C#).
import contasJson from '../conteudo/compartilhado/contas.json'
import premiumJson from '../conteudo/compartilhado/premium.json'
import tetosJson from '../conteudo/compartilhado/tetos.json'
import trabalhoJson from '../conteudo/compartilhado/trabalho.json'
import decoracaoJson from '../conteudo/dados/Personalizacao/catalogo.json'

export const CONTAS = contasJson.contas // [{id, dia, valor}]
export const CATALOGO_PREMIUM = premiumJson.itens // [{id, icone, tipo, preco, slot?}]
export const EFEITO_PREMIUM_MS = premiumJson.duracaoEfeitoHoras * 3600 * 1000
export const MESADA_DIARIA = trabalhoJson.mesadaDiaria
export const EMPREGOS = trabalhoJson.empregos
export const LIMITE_HISTORICO = trabalhoJson.limiteHistorico
export const TETOS = tetosJson
const MASCARA_COMPLETA = (1 << EMPREGOS.length) - 1
const INT_MAX = 2147483647

// ---------------- datas (dia = dias desde 1970 no calendário LOCAL; Data(dia) é calendário puro) ----------------
export const diaDe = (data = new Date()) => Math.floor(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) / 86400000)
export const dataDe = (dia) => {
  const d = new Date(dia * 86400000)
  return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() }
}
export const mesDe = (dia) => { const d = dataDe(dia); return d.ano * 100 + d.mes }
const mesAnterior = (mes) => (mes % 100 === 1 ? (Math.floor(mes / 100) - 1) * 100 + 12 : mes - 1)
export const rotuloMes = (dia) => { const d = dataDe(dia); return `${d.ano}/${String(d.mes).padStart(2, '0')}` }
export const hojeStr = (data = new Date()) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`

/** Dia da economia nunca anda para trás (relógio do aparelho mexido). */
export const diaEconomia = (trabalho, agora = new Date()) => Math.max(trabalho?.dia || 0, diaDe(agora))

// ---------------- histórico ----------------
export function registrar(trabalho, chave, valor, ehTrabalho) {
  if (!valor) return trabalho
  const historico = [{ chave, valor, trabalho: Boolean(ehTrabalho) }, ...trabalho.historico].slice(0, LIMITE_HISTORICO)
  return { ...trabalho, historico }
}

// ---------------- contas e mesada ----------------
function proximaConta(estado, dia) {
  const d = dataDe(dia)
  for (let i = 0; i < CONTAS.length; i++) {
    const c = CONTAS[i]
    if (d.dia >= c.dia && (estado.trabalho.contasPagas & (1 << i)) === 0 && estado.moedas >= c.valor) return i
  }
  return -1
}

export function precisaAtualizar(estado, dia) {
  if (dia > estado.trabalho.dia) return true
  return proximaConta(estado, dia) >= 0
}

/**
 * Vira o dia (mesada +30, rotação de empregos, reset mensal das contas) e paga as contas devidas.
 * estado = { moedas, trabalho, progressoTrabalho, estatisticas }. Devolve o mesmo formato (novo objeto).
 */
export function atualizarDia(estado, dia) {
  let moedas = estado.moedas
  let trabalho = { ...estado.trabalho, historico: [...estado.trabalho.historico] }
  const progresso = { ...estado.progressoTrabalho }
  const estatisticas = { ...(estado.estatisticas || {}) }

  if (dia > trabalho.dia) {
    trabalho.dia = dia
    trabalho.emprego = ''
    trabalho.primeiraSessaoPaga = false
    if ((trabalho.empregosUsados & MASCARA_COMPLETA) === MASCARA_COMPLETA) {
      trabalho.empregosUsados = 0
      progresso.empregosConcluidos = 0
    }
    const mes = mesDe(dia)
    if (mes !== trabalho.mesContas) {
      trabalho.mesContas = mes
      trabalho.contasPagas = 0
      progresso.contasNoPrazo = 0
      if (progresso.ultimoMesCompleto !== mesAnterior(mes)) progresso.mesesContasSeguidos = 0
    }
    const mesada = Math.min(MESADA_DIARIA, INT_MAX - Math.max(0, moedas))
    moedas += mesada
    trabalho = registrar(trabalho, 'mesada', mesada, false)
  }

  const est = { moedas, trabalho, progressoTrabalho: progresso, estatisticas }
  const d = dataDe(dia)
  for (let i = proximaConta(est, dia); i >= 0; i = proximaConta(est, dia)) {
    const c = CONTAS[i]
    est.moedas -= c.valor
    est.trabalho = registrar({ ...est.trabalho, contasPagas: est.trabalho.contasPagas | (1 << i) }, c.id, -c.valor, false)
    if (d.dia !== c.dia) continue // paga atrasada: não conta "no prazo"
    est.progressoTrabalho.contasNoPrazo |= 1 << i
    if (c.id === 'condominio' && !est.estatisticas.conta_condominio_em_dia) est.estatisticas.conta_condominio_em_dia = 1
    if (est.progressoTrabalho.contasNoPrazo === (1 << CONTAS.length) - 1) {
      est.progressoTrabalho.mesesContasSeguidos += 1
      est.progressoTrabalho.ultimoMesCompleto = mesDe(dia)
    }
  }
  return est
}

/** Situação de cada conta no mês exibido: 'paga' | 'pendente' | 'prevista'. */
export function situacaoContas(trabalho, dia) {
  const d = dataDe(dia)
  return CONTAS.map((c, i) => {
    const paga = trabalho.mesContas === mesDe(dia) && (trabalho.contasPagas & (1 << i)) !== 0
    return { ...c, estado: paga ? 'paga' : d.dia >= c.dia ? 'pendente' : 'prevista' }
  })
}

// ---------------- Loja Premium ----------------
export const chaveAcessorio = (criaturaId, id) => `${criaturaId}:${id}`
export const possuiAcessorio = (trabalho, criaturaId, id) => trabalho.acessoriosComprados.includes(chaveAcessorio(criaturaId, id))
export const acessorioEquipado = (pet) => (pet && pet.acessorios && pet.acessorios.premium) || ''
const decoracaoExiste = (slot, id) => decoracaoJson.slots.some((s) => s.id === slot && s.itens.some((i) => i.id === id))
const itemPremium = (id) => CATALOGO_PREMIUM.find((i) => i.id === id)

/** Tudo que a loja precisa mostrar de um item para o pet-alvo: ação possível, detalhe, bloqueio. */
export function estadoItemPremium(item, estado, pet, agora = Date.now()) {
  const trabalho = estado.trabalho
  if (item.tipo === 'alimentacao' || item.tipo === 'limpeza') {
    const ate = (item.tipo === 'alimentacao' ? pet?.alimentadoAteMs : pet?.limpoAteMs) || 0
    if (ate > agora) return { acao: null, detalhe: 'efeitoAtivo', ate }
    return { acao: 'comprar', detalhe: item.tipo === 'alimentacao' ? 'alimentado' : 'limpo' }
  }
  if (item.tipo === 'acessorio') {
    if (pet && possuiAcessorio(trabalho, pet.criaturaId, item.id)) {
      const equipado = acessorioEquipado(pet) === item.id
      return { acao: equipado ? 'tirar' : 'equipar', detalhe: equipado ? 'equipado' : 'possui' }
    }
    return { acao: 'comprar', detalhe: 'preco' }
  }
  if ((estado.decoracoesDesbloqueadas || []).includes(item.id)) {
    const equipado = (estado.casaEquipada || {})[item.slot] === item.id
    return { acao: equipado ? null : 'equipar', detalhe: equipado ? 'equipado' : 'possui' }
  }
  return { acao: 'comprar', detalhe: 'preco' }
}

/**
 * Compra/equipa um item Premium numa única operação (saldo + item + pet + histórico juntos).
 * estado = { moedas, trabalho, progressoTrabalho, estatisticas, decoracoesDesbloqueadas, casaEquipada, pets }
 * Retorna { ok:true, estado } ou { ok:false, motivo: 'invalido'|'ja_possui'|'sem_saldo' }.
 */
export function comprarPremium(estado, id, petUid, agoraMs = Date.now(), agoraData = new Date()) {
  const item = itemPremium(id)
  if (!item || !estado.pets?.length) return { ok: false, motivo: 'invalido' }
  const movel = item.tipo === 'movel'
  const acessorio = item.tipo === 'acessorio'
  const pet = estado.pets.find((p) => p.uid === petUid)
  if (!movel && !pet) return { ok: false, motivo: 'invalido' }
  if (movel && !decoracaoExiste(item.slot, id)) return { ok: false, motivo: 'invalido' }
  const possui = movel
    ? (estado.decoracoesDesbloqueadas || []).includes(id)
    : acessorio && possuiAcessorio(estado.trabalho, pet.criaturaId, id)
  if ((item.tipo === 'alimentacao' && (pet.alimentadoAteMs || 0) > agoraMs)
    || (item.tipo === 'limpeza' && (pet.limpoAteMs || 0) > agoraMs)) return { ok: false, motivo: 'ja_possui' }
  if (!possui && estado.trabalho.saldo < item.preco) return { ok: false, motivo: 'sem_saldo' }

  const base = atualizarDia(estado, diaEconomia(estado.trabalho, agoraData))
  let trabalho = base.trabalho
  const out = {
    moedas: base.moedas,
    progressoTrabalho: base.progressoTrabalho,
    estatisticas: base.estatisticas,
    decoracoesDesbloqueadas: estado.decoracoesDesbloqueadas || [],
    casaEquipada: estado.casaEquipada || {},
    pets: estado.pets,
  }
  if (movel) {
    if (!possui) out.decoracoesDesbloqueadas = [...out.decoracoesDesbloqueadas, id]
    out.casaEquipada = { ...out.casaEquipada, [item.slot]: id }
  } else {
    let alterado = { ...pet }
    if (acessorio) {
      if (!possui) trabalho = { ...trabalho, acessoriosComprados: [...trabalho.acessoriosComprados, chaveAcessorio(pet.criaturaId, id)] }
      const acessorios = { ...(pet.acessorios || {}) }
      if (acessorioEquipado(pet) === id) delete acessorios.premium
      else acessorios.premium = id
      alterado.acessorios = acessorios
    } else if (item.tipo === 'alimentacao') {
      alterado = { ...alterado, fome: 100, alimentadoAteMs: agoraMs + EFEITO_PREMIUM_MS }
    } else {
      alterado = { ...alterado, higiene: 100, limpoAteMs: agoraMs + EFEITO_PREMIUM_MS }
    }
    out.pets = estado.pets.map((p) => (p.uid === petUid ? alterado : p))
  }
  if (!possui) {
    trabalho = registrar({ ...trabalho, saldo: trabalho.saldo - item.preco }, id, -item.preco, true)
  }
  return { ok: true, comprou: !possui, estado: { ...out, trabalho } }
}

// ---------------- tetos diários (Mercado / minigames / passeios) ----------------
export const contagemHoje = (data, qtd, hoje) => (data === hoje ? qtd || 0 : 0)
const roundJs = (x) => Math.floor(x + 0.5)

/** Ação de cuidado paga (barra < 85): 5 moedas por degrau, até `acoesPagasPorDia`/dia. */
export function pagarAcaoCuidado(estado, hoje, moedasMult = 1) {
  const pagas = contagemHoje(estado.acoesPagasData, estado.acoesPagasHoje, hoje)
  if (pagas >= TETOS.acoesPagasPorDia) return { moedas: 0, acoesPagasHoje: pagas, acoesPagasData: hoje }
  const passo = TETOS.acaoPagaMoedasPorDegrau
  const moedas = roundJs((pagas + 1) * passo * moedasMult) - roundJs(pagas * passo * moedasMult)
  return { moedas, acoesPagasHoje: pagas + 1, acoesPagasData: hoje }
}

/** Minigame: recorta o prêmio no que resta do teto diário. */
export function limitarMoedasMinigame(estado, hoje, moedas) {
  const feitas = contagemHoje(estado.minigameMoedasData, estado.minigameMoedasHoje, hoje)
  const restante = Math.max(0, TETOS.minigameMoedasPorDia - feitas)
  const dadas = Math.min(restante, moedas)
  return { moedas: dadas, minigameMoedasHoje: feitas + dadas, minigameMoedasData: hoje }
}

export const limitePasseiosPremiados = (upgrades = []) =>
  upgrades.includes('altar_santuario') ? TETOS.passeiosPremiadosComAltar : TETOS.passeiosPremiadosPorDia
