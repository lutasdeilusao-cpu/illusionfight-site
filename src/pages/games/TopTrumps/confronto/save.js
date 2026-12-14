// Módulo de save em slots do Super Trunfo LDI (versão 4 — campanhas e coleção).
// Interface pronta para migrar de localStorage para Supabase no futuro.
import { CARTAS_INICIAIS_IDS, CARTAS_POR_ID } from './catalogo'

export const VERSAO_SAVE = 4
export const ETAPAS_ABERTURA = ['abertura', 'classico', 'convite', 'entrada', 'boas-vindas', 'concluida']
export const TOTAL_SLOTS = 3
const PREFIXO_CHAVE = 'ldi-st-slot-'
const CHAVE_ULTIMO_SLOT = 'ldi-st-ultimo-slot'

function chaveSlot(slot) {
  return `${PREFIXO_CHAVE}${slot}`
}

export function criarCarteiraVazia() {
  return {
    ultimoDeposito: null,
    sequencia: 0,
    resgatesData: null,
    resgatesHoje: 0,
    packsSemEvento: 0,
    apostaPendente: null,
    extrato: [],
  }
}

export function criarTutoriaisVazios() {
  return {
    carteira: false,
    aposta: false,
    loja: false,
    mesa: false,
    deck: false,
    dica_mao: false,
    dica_atrib: false,
    dica_aposta: false,
  }
}

function criarProgresso(agora = Date.now()) {
  return { cofreDesde: agora, torres: {}, copas: {}, trofeus: {}, album: {}, conquistas: {}, contadores: {} }
}

export function criarSaveVazio() {
  return {
    versao: VERSAO_SAVE,
    fichas: 0,
    fichasGanhasTotal: 0,
    cartasIds: [...CARTAS_INICIAIS_IDS],
    partidasJogadas: 0,
    vitorias: 0,
    ultimaMesa: 'treino',
    etapaAbertura: ETAPAS_ABERTURA[0],
    tutorialVisto: false,
    tutoriaisVistos: criarTutoriaisVazios(),
    carteira: criarCarteiraVazia(),
    progresso: criarProgresso(),
    opcoes: {
      sfx: true,
      musica: true,
      reduzirMovimento: false,
      giroRapido: false,
    },
    atualizadoEm: new Date().toISOString(),
  }
}

// Preserva economia e tutoriais antigos. A abertura é nova para os saves migrados.
export function migrar(dados) {
  if (!dados || typeof dados !== 'object') return null
  const base = criarSaveVazio()
  const versaoOrigem = Number(dados.versao) || 0

  const opcoes = {
    ...base.opcoes,
    ...(dados.opcoes && typeof dados.opcoes === 'object' ? dados.opcoes : {}),
  }

  const carteiraBruta = dados.carteira && typeof dados.carteira === 'object' ? dados.carteira : {}
  const carteira = {
    ...criarCarteiraVazia(),
    ...carteiraBruta,
    sequencia: Math.max(0, Math.min(7, Number(carteiraBruta.sequencia) || 0)),
    resgatesHoje: Math.max(0, Number(carteiraBruta.resgatesHoje) || 0),
    packsSemEvento: Math.max(0, Number(carteiraBruta.packsSemEvento) || 0),
    extrato: Array.isArray(carteiraBruta.extrato) ? carteiraBruta.extrato.slice(0, 20) : [],
  }

  const tutoriaisBrutos = dados.tutoriaisVistos && typeof dados.tutoriaisVistos === 'object'
    ? dados.tutoriaisVistos
    : {}
  const tutoriaisVistos = {
    ...criarTutoriaisVazios(),
    ...tutoriaisBrutos,
  }

  const atual = {
    ...base,
    ...dados,
    opcoes,
    carteira,
    tutoriaisVistos,
  }

  atual.fichas = Number.isFinite(Number(atual.fichas)) ? Math.max(0, Math.floor(Number(atual.fichas))) : 0
  atual.fichasGanhasTotal = Number.isFinite(Number(atual.fichasGanhasTotal))
    ? Math.max(0, Math.floor(Number(atual.fichasGanhasTotal)))
    : 0
  atual.partidasJogadas = Number.isFinite(Number(atual.partidasJogadas))
    ? Math.max(0, Math.floor(Number(atual.partidasJogadas)))
    : 0
  atual.vitorias = Number.isFinite(Number(atual.vitorias))
    ? Math.max(0, Math.floor(Number(atual.vitorias)))
    : 0
  if (!ETAPAS_ABERTURA.includes(atual.etapaAbertura)) atual.etapaAbertura = base.etapaAbertura
  atual.tutorialVisto = Boolean(atual.tutorialVisto)
  atual.atualizadoEm = typeof atual.atualizadoEm === 'string' ? atual.atualizadoEm : new Date().toISOString()

  // Migração v0/v1 -> v2: garante coleção inicial (25 cartas base sem evento)
  if (versaoOrigem < 2) {
    const existentes = Array.isArray(dados.cartasIds) ? dados.cartasIds.map(Number).filter(id => CARTAS_POR_ID.has(id)) : []
    atual.cartasIds = [...new Set([...CARTAS_INICIAIS_IDS, ...existentes])]
    // Conta antiga da v1 ganha +500 fichas de boas-vindas na migração
    if (versaoOrigem === 1) {
      atual.fichas += 500
      atual.carteira.extrato = [{ id: 'boas-vindas-v2', tipo: 'boas_vindas', valor: 500, saldoApos: atual.fichas }, ...atual.carteira.extrato].slice(0, 20)
    }
  } else {
    const existentes = Array.isArray(atual.cartasIds) ? atual.cartasIds.map(Number).filter(id => CARTAS_POR_ID.has(id)) : []
    atual.cartasIds = existentes.length ? [...new Set(existentes)] : [...CARTAS_INICIAIS_IDS]
  }

  const dataAnterior = Date.parse(dados.atualizadoEm)
  const progresso = dados.progresso || {}
  atual.progresso = criarProgresso(Number.isFinite(dataAnterior) ? dataAnterior : Date.now())
  for (const chave of Object.keys(atual.progresso)) {
    if (chave === 'cofreDesde') {
      if (Number.isFinite(progresso[chave]) && progresso[chave] > 0) atual.progresso[chave] = progresso[chave]
    } else if (progresso[chave] && typeof progresso[chave] === 'object' && !Array.isArray(progresso[chave])) {
      atual.progresso[chave] = progresso[chave]
    }
  }
  atual.versao = VERSAO_SAVE
  return atual
}

export function carregarSlot(slot) {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const bruto = window.localStorage.getItem(chaveSlot(slot))
    if (!bruto) return null
    const parsed = JSON.parse(bruto)
    const migrado = migrar(parsed)
    if (migrado && parsed?.versao !== VERSAO_SAVE) {
      salvarSlot(slot, migrado)
    }
    return migrado
  } catch {
    return null
  }
}

export function salvarSlot(slot, dados) {
  if (typeof window === 'undefined' || !window.localStorage) return null
  const normalizado = migrar({
    ...dados,
    versao: VERSAO_SAVE,
    atualizadoEm: new Date().toISOString(),
  })
  try {
    window.localStorage.setItem(chaveSlot(slot), JSON.stringify(normalizado))
  } catch {
    // ignora erro de cota/armazenamento privado
  }
  return normalizado
}

export function apagarSlot(slot) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.removeItem(chaveSlot(slot))
  } catch {
    // ignora
  }
}

export function listarSlots() {
  const lista = []
  for (let s = 1; s <= TOTAL_SLOTS; s++) {
    lista.push({
      slot: s,
      dados: carregarSlot(s),
    })
  }
  return lista
}

export function marcarTutorialVisto(slot, dados, chave) {
  if (!dados || !chave) return dados
  const proximo = {
    ...dados,
    tutoriaisVistos: {
      ...criarTutoriaisVazios(),
      ...(dados.tutoriaisVistos || {}),
      [chave]: true,
    },
  }
  return slot != null ? (salvarSlot(slot, proximo) || proximo) : proximo
}

export function obterUltimoSlot() {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const salvo = Number(window.localStorage.getItem(CHAVE_ULTIMO_SLOT))
    if (salvo >= 1 && salvo <= TOTAL_SLOTS && carregarSlot(salvo)) return salvo
  } catch {
    // ignora
  }
  const ocupados = listarSlots()
    .filter(item => Boolean(item.dados))
    .sort((a, b) => Date.parse(b.dados.atualizadoEm || 0) - Date.parse(a.dados.atualizadoEm || 0))
  return ocupados[0]?.slot ?? null
}

export function salvarUltimoSlot(slot) {
  if (typeof window === 'undefined' || !window.localStorage || slot == null) return
  try {
    window.localStorage.setItem(CHAVE_ULTIMO_SLOT, String(slot))
  } catch {
    // ignora
  }
}
