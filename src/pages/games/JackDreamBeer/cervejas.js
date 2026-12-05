export const CERVEJAS = {
  pilsen: 'cerveja', puroMalte: 'puroMalte', escura: 'escura', trigo: 'trigo', barril: 'barril', sonho: 'sonho',
}
export const SALDO_CERVEJAS = { puroMalte: 0, escura: 0, trigo: 0, barril: 0, sonho: 0 }

export const PREDIOS_CERVEJA = {
  cervejaria: { nivel: 5, custo: { cerveja: 120 } },
  barrilCarvalho: { nivel: 25, custo: { puroMalte: 30, escura: 16 } },
  balcaoReceitas: { nivel: 45 },
}

export const ACESSOS_CERVEJA = {
  barbearia: { nivel: 12, moeda: 'puroMalte', quantidade: 6 },
  delegacia: { nivel: 17, moeda: 'escura', quantidade: 8 },
  capela: { nivel: 25, moeda: 'trigo', quantidade: 2 },
  escritorio: { nivel: 33, moeda: 'barril', quantidade: 4 },
}

export const CERVEJARIA = {
  pilsenPorLote: 10,
  capacidade: [60, 120, 240, 480],
  intervalo: [300, 240, 180, 120],
  melhorias: { capacidade: [12, 24, 48], velocidade: [15, 30, 60] },
}
export const novaCervejaria = () => ({ pilsen: 0, progresso: 0, capacidade: 0, velocidade: 0 })

export const BARRIL = { custo: { puroMalte: 24, escura: 24 }, intervalo: 2 * 3600, max: 8 }
export const novoBarril = () => ({ inicio: null })
export const RECEITA_SONHO = { cerveja: 2400, puroMalte: 120, escura: 60, trigo: 4, barril: 12, fragmentosChefe: 60 }
export const BOCK = { nivel: 13, degrauMin: 3.5, chance: 3 }

export function abastecimento(cervejaria, saldo) {
  const { pilsenPorLote, capacidade } = CERVEJARIA
  const lotes = Math.min(Math.floor(saldo.cerveja / pilsenPorLote), capacidade[cervejaria.capacidade] - cervejaria.pilsen / pilsenPorLote)
  return lotes * pilsenPorLote
}

export function produzirMalte(cervejaria, segundos) {
  const { intervalo, pilsenPorLote } = CERVEJARIA
  const duracao = intervalo[cervejaria.velocidade]
  const tempo = cervejaria.progresso + segundos
  const lotes = Math.min(Math.floor(tempo / duracao), cervejaria.pilsen / pilsenPorLote)
  const pilsen = cervejaria.pilsen - lotes * pilsenPorLote
  return { lotes, cervejaria: { ...cervejaria, pilsen, progresso: pilsen ? tempo % duracao : 0 } }
}

export function rendimentoBarril(barril, segundos) {
  if (barril.inicio === null) return 0
  return Math.max(0, Math.min(BARRIL.max, Math.floor((segundos - barril.inicio) / BARRIL.intervalo)))
}

// O instante da partida e o índice da baixa dão uma rolagem reproduzível por capanga.
export function espolioBock(degrau, nivel, capangas = 0, inicio = 0) {
  if (!(degrau >= BOCK.degrauMin) || nivel < BOCK.nivel) return 0
  let total = 0
  for (let i = 0; i < capangas; i++) {
    let sorte = Math.imul(inicio + Math.round(degrau * 100) + i, 0x9e3779b1)
    sorte = Math.imul(sorte ^ (sorte >>> 16), 0x85ebca6b)
    if (((sorte ^ (sorte >>> 13)) >>> 0) % 100 < BOCK.chance) total++
  }
  return total
}
