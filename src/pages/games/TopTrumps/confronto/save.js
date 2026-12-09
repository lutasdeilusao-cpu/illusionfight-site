// Módulo de save em slots do Super Trunfo LDI.
// Interface pronta para migrar de localStorage para Supabase no futuro.

export const VERSAO_SAVE = 1
export const TOTAL_SLOTS = 3
const PREFIXO_CHAVE = 'ldi-st-slot-'

function chaveSlot(slot) {
  return `${PREFIXO_CHAVE}${slot}`
}

export function criarSaveVazio() {
  return {
    versao: VERSAO_SAVE,
    fichas: 0,
    cartasIds: [],
    partidasJogadas: 0,
    vitorias: 0,
    tutorialVisto: false,
    opcoes: {
      sfx: true,
      musica: true,
      reduzirMovimento: false,
    },
    atualizadoEm: new Date().toISOString(),
  }
}

// Migra dados de versões anteriores para a estrutura atual.
export function migrar(dados) {
  if (!dados || typeof dados !== 'object') return null
  const base = criarSaveVazio()
  const versaoOrigem = Number(dados.versao) || 0

  let atual = {
    ...base,
    ...dados,
    opcoes: {
      ...base.opcoes,
      ...(dados.opcoes && typeof dados.opcoes === 'object' ? dados.opcoes : {}),
    },
  }

  if (versaoOrigem < 1) {
    atual.fichas = Number.isFinite(Number(atual.fichas)) ? Math.max(0, Number(atual.fichas)) : 0
    atual.cartasIds = Array.isArray(atual.cartasIds) ? [...new Set(atual.cartasIds)] : []
    atual.partidasJogadas = Number.isFinite(Number(atual.partidasJogadas)) ? Math.max(0, Number(atual.partidasJogadas)) : 0
    atual.vitorias = Number.isFinite(Number(atual.vitorias)) ? Math.max(0, Number(atual.vitorias)) : 0
    atual.tutorialVisto = Boolean(atual.tutorialVisto)
    atual.atualizadoEm = typeof atual.atualizadoEm === 'string' ? atual.atualizadoEm : new Date().toISOString()
    atual.versao = VERSAO_SAVE
  }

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
