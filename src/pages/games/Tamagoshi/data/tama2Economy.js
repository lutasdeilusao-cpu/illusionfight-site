/**
 * Economia, Mercado, Minigames e Recompensas do LDI Tama.
 * Todos os textos visiveis moram em src/i18n/tama/{pt,en,es}.json (referenciados por id).
 */

// Taxas base de decaimento por minuto (em 1x). Compartilhadas entre tick() e notificacoes.
export const DECAY_RATES = Object.freeze({
  fome: 0.42,
  higiene: 0.28,
  diversao: 0.34,
  energia: 0.25,
  energiaDormindoGanho: 2.2,
  fatorPetExtra: 0.14,
  offlineCapSegundos: 28800, // ate 8h offline
  offlinePiso: 5,            // cozy: nunca zera nem pune em excesso
})

export const ALERT_THRESHOLDS = Object.freeze({
  fome: 30,
  higiene: 25,
  diversao: 25,
  energiaAcordar: 98,
})

export const MERCADO_ITENS = [
  // Comidas (consumiveis)
  {
    id: 'fruta_doce',
    categoria: 'comida',
    emoji: '🍓',
    preco: 15,
    efeitos: { fome: 45, energia: 12, xp: 28 },
  },
  {
    id: 'bolinho_real',
    categoria: 'comida',
    emoji: '🧁',
    preco: 30,
    efeitos: { fome: 65, diversao: 20, xp: 45 },
  },
  {
    id: 'nectar_ancestral',
    categoria: 'comida',
    emoji: '🍯',
    preco: 55,
    efeitos: { fome: 100, energia: 35, diversao: 15, xp: 80 },
  },

  // Cuidados (consumiveis)
  {
    id: 'sabonete_espuma',
    categoria: 'cuidado',
    emoji: '🧼',
    preco: 20,
    efeitos: { higiene: 55, diversao: 15, xp: 35 },
  },
  {
    id: 'shampoo_brilho',
    categoria: 'cuidado',
    emoji: '✨',
    preco: 40,
    efeitos: { higiene: 100, diversao: 25, xp: 60 },
  },
  {
    id: 'soneca_dourada',
    categoria: 'cuidado',
    emoji: '☕',
    preco: 35,
    efeitos: { energia: 65, diversao: 10, xp: 30 },
  },

  // Melhorias permanentes do Santuario (compradas 1x)
  {
    id: 'tapete_real',
    categoria: 'santuario',
    emoji: '🧶',
    preco: 90,
    permanente: true,
    bonus: { moedasMult: 0.15 },
  },
  {
    id: 'sino_amizade',
    categoria: 'santuario',
    emoji: '🔔',
    preco: 120,
    permanente: true,
    bonus: { xpMult: 0.25 },
  },
  {
    id: 'lanterna_zen',
    categoria: 'santuario',
    emoji: '🏮',
    preco: 150,
    permanente: true,
    bonus: { decayReducao: 0.2 },
  },
]

export function getItemMercado(id) {
  return MERCADO_ITENS.find((item) => item.id === id) || null
}

export function calcularMultiplicadores(upgrades = []) {
  let moedasMult = 1
  let xpMult = 1
  let decayMult = 1
  for (const id of upgrades) {
    const item = getItemMercado(id)
    if (!item?.bonus) continue
    if (item.bonus.moedasMult) moedasMult += item.bonus.moedasMult
    if (item.bonus.xpMult) xpMult += item.bonus.xpMult
    if (item.bonus.decayReducao) decayMult *= 1 - item.bonus.decayReducao
  }
  return { moedasMult, xpMult, decayMult: Math.max(0.5, decayMult) }
}

// Recompensas de Check-in Diario (dias 1 a 7)
export const STREAK_RECOMPENSAS = [
  { dia: 1, moedas: 25 },
  { dia: 2, moedas: 35 },
  { dia: 3, moedas: 50 },
  { dia: 4, moedas: 65 },
  { dia: 5, moedas: 80 },
  { dia: 6, moedas: 100 },
  { dia: 7, moedas: 150, itemBonus: 'nectar_ancestral' },
]

export const BAU_DIARIO_RECOMPENSA = Object.freeze({
  moedas: 80,
  xpTodos: 50,
})

// Catalogo de Minigames integrados ao LDI Tama
export const TAMA_MINIGAMES = [
  { id: 'simon',     emoji: '🎵', cor: '#8B5CF6', custoEnergia: 10 },
  { id: 'sliding',   emoji: '🧩', cor: '#06B6D4', custoEnergia: 10 },
  { id: 'labirinto', emoji: '🌀', cor: '#10B981', custoEnergia: 12 },
  { id: 'decoder',   emoji: '📡', cor: '#F59E0B', custoEnergia: 10 },
  { id: 'stealth',   emoji: '🥷', cor: '#EC4899', custoEnergia: 12 },
]

export const MINIGAME_DIFICULDADES = Object.freeze({
  easy:   { id: 'easy',   moedas: 25, diversao: 30, xp: 35, cor: '#22C55E' },
  medium: { id: 'medium', moedas: 45, diversao: 40, xp: 55, cor: '#F59E0B' },
  hard:   { id: 'hard',   moedas: 75, diversao: 50, xp: 85, cor: '#EF4444' },
})

export const MINIGAME_DERROTA_CONSOLO = Object.freeze({
  moedas: 5,
  diversao: 10,
  xp: 10,
})

export const MINIGAME_BONUS_PRIMEIRA_DIA = 20

export function dataLocalHoje(now = new Date()) {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function dataLocalOntem(now = new Date()) {
  const ontem = new Date(now.getTime() - 86400000)
  return dataLocalHoje(ontem)
}
