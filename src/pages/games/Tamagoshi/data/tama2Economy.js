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

// Dados de TamaCatalogo.Mercado no Unity. Os nove IDs do catálogo anterior são
// preservados para que mochilas, presentes, bônus e melhorias existentes continuem válidos.
export const MERCADO_ACOES = Object.freeze({
  comida: 'alimentar',
  banho: 'banhar',
  brincar: 'brincar',
  dormir: 'dormir',
  passeio: 'passear',
})

export const LIMITE_ESTOQUE_MERCADO = 99

export const MERCADO_ITENS = [
  {
    id: 'petisco', categoria: 'comida', emoji: '🍖', preco: 0,
    nivel: 1, tier: 0, pacote: 1, passo: 25, efeitos: { fome: 18, energia: 3, xp: 10 },
  },
  {
    id: 'fruta_doce', categoria: 'comida', emoji: '🍓', preco: 15,
    nivel: 1, tier: 1, pacote: 1, passo: 34, efeitos: { fome: 42, energia: 10, xp: 25 },
  },
  {
    id: 'bolinho_real', categoria: 'comida', emoji: '🧁', preco: 30,
    nivel: 2, tier: 2, pacote: 1, passo: 50, efeitos: { fome: 65, diversao: 18, xp: 45 },
  },
  {
    id: 'ensopado_santuario', categoria: 'comida', emoji: '🍖', preco: 50,
    nivel: 5, tier: 3, pacote: 1, passo: 50, efeitos: { fome: 85, energia: 20, xp: 65 },
  },
  {
    id: 'nectar_ancestral', categoria: 'comida', emoji: '🍯', preco: 80,
    nivel: 8, tier: 4, pacote: 1, passo: 100, efeitos: { fome: 100, diversao: 20, energia: 35, xp: 100 },
  },
  {
    id: 'esponja_basica', categoria: 'banho', emoji: '🧽', preco: 0,
    nivel: 1, tier: 0, pacote: 1, passo: 5, esfrega: 6, efeitos: { higiene: 20, diversao: 4, xp: 10 },
  },
  {
    id: 'sabonete_espuma', categoria: 'banho', emoji: '🧼', preco: 15,
    nivel: 1, tier: 1, pacote: 1, passo: 8, esfrega: 9, efeitos: { higiene: 48, diversao: 12, xp: 28 },
  },
  {
    id: 'espuma_nuvem', categoria: 'banho', emoji: '🧽', preco: 28,
    nivel: 2, tier: 2, pacote: 1, passo: 12, esfrega: 14, efeitos: { higiene: 70, diversao: 18, xp: 45 },
  },
  {
    id: 'sais_lavanda', categoria: 'banho', emoji: '🧽', preco: 48,
    nivel: 5, tier: 3, pacote: 1, passo: 16, esfrega: 18, efeitos: { higiene: 88, diversao: 22, energia: 15, xp: 65 },
  },
  {
    id: 'shampoo_brilho', categoria: 'banho', emoji: '✨', preco: 75,
    nivel: 8, tier: 4, pacote: 1, passo: 25, esfrega: 26, efeitos: { higiene: 100, diversao: 30, xp: 95 },
  },
  {
    id: 'bolinha_papel', categoria: 'brincar', emoji: '🎾', preco: 0,
    nivel: 1, tier: 0, pacote: 1, passo: 17, intervalo: 1.30, efeitos: { fome: -6, diversao: 18, energia: -10, xp: 12 },
  },
  {
    id: 'bola_saltitante', categoria: 'brincar', emoji: '🎾', preco: 36,
    nivel: 1, tier: 1, pacote: 3, passo: 20, intervalo: 1.55, efeitos: { fome: -5, diversao: 42, energia: -8, xp: 28 },
  },
  {
    id: 'peteca_arcoiris', categoria: 'brincar', emoji: '🎾', preco: 66,
    nivel: 3, tier: 2, pacote: 3, passo: 25, intervalo: 1.80, hitbox: 0.15, efeitos: { fome: -4, diversao: 62, energia: -6, xp: 48 },
  },
  {
    id: 'frisbee_luminoso', categoria: 'brincar', emoji: '🎾', preco: 120,
    nivel: 6, tier: 3, pacote: 3, passo: 34, intervalo: 2, hitbox: 0.20, efeitos: { fome: -3, diversao: 82, energia: -4, xp: 70 },
  },
  {
    id: 'varinha_estelar', categoria: 'brincar', emoji: '🎾', preco: 195,
    nivel: 9, tier: 4, pacote: 3, passo: 50, intervalo: 2.20, hitbox: 0.25, efeitos: { fome: -2, diversao: 100, xp: 105 },
  },
  {
    id: 'tapete_fino', categoria: 'dormir', emoji: '💤', preco: 0,
    nivel: 1, tier: 0, pacote: 1, sono: 1.6, efeitos: { energia: 10, xp: 8 },
  },
  {
    id: 'cha_camomila', categoria: 'dormir', emoji: '💤', preco: 15,
    nivel: 1, tier: 1, pacote: 1, sono: 2.4, efeitos: { energia: 25, xp: 20 },
  },
  {
    id: 'travesseiro_nuvem', categoria: 'dormir', emoji: '💤', preco: 75,
    nivel: 3, tier: 2, pacote: 3, sono: 3.5, efeitos: { diversao: 10, energia: 35, xp: 35 },
  },
  {
    id: 'soneca_dourada', categoria: 'dormir', emoji: '☕', preco: 45,
    nivel: 5, tier: 3, pacote: 1, efeitos: { diversao: 12, energia: 70, xp: 40 },
  },
  {
    id: 'rede_estrelar', categoria: 'dormir', emoji: '💤', preco: 180,
    nivel: 8, tier: 4, pacote: 3, sono: 6, efeitos: { diversao: 15, energia: 50, xp: 75 },
  },
  {
    id: 'passeio_livre', categoria: 'passeio', emoji: '🌳', preco: 0,
    nivel: 1, tier: 0, pacote: 1, passeioMin: 15, passeioMax: 30, efeitos: { diversao: 10, xp: 12 },
  },
  {
    id: 'guia_pano', categoria: 'passeio', emoji: '🌳', preco: 15,
    nivel: 1, tier: 1, pacote: 1, passeioMin: 12, passeioMax: 22, efeitos: { diversao: 22, xp: 25 },
  },
  {
    id: 'mapa_parque', categoria: 'passeio', emoji: '🌳', preco: 30,
    nivel: 3, tier: 2, pacote: 1, passeioMin: 10, passeioMax: 18, efeitos: { diversao: 35, xp: 45 },
  },
  {
    id: 'cesta_piquenique', categoria: 'passeio', emoji: '🌳', preco: 50,
    nivel: 6, tier: 3, pacote: 1, passeioMin: 8, passeioMax: 15, efeitos: { fome: 35, diversao: 50, xp: 70 },
  },
  {
    id: 'bussola_estelar', categoria: 'passeio', emoji: '🌳', preco: 85,
    nivel: 10, tier: 4, pacote: 1, passeioMin: 5, passeioMax: 10, efeitos: { diversao: 70, energia: 30, xp: 110 },
  },
  {
    id: 'tapete_real', categoria: 'santuario', emoji: '🧶', preco: 180,
    nivel: 1, tier: 0, pacote: 1, permanente: true, bonus: { moedasMult: 0.15 },
  },
  {
    id: 'sino_amizade', categoria: 'santuario', emoji: '🔔', preco: 260,
    nivel: 2, tier: 0, pacote: 1, permanente: true, bonus: { xpMult: 0.25 },
  },
  {
    id: 'lanterna_zen', categoria: 'santuario', emoji: '🏮', preco: 380,
    nivel: 4, tier: 0, pacote: 1, permanente: true, bonus: { decayReducao: 0.2 },
  },
  {
    id: 'despensa_real', categoria: 'santuario', emoji: '🏠', preco: 600,
    nivel: 6, tier: 0, pacote: 1, permanente: true,
  },
  {
    id: 'altar_santuario', categoria: 'santuario', emoji: '🏠', preco: 900,
    nivel: 9, tier: 0, pacote: 1, permanente: true,
  },
]

const BUFFS_MERCADO = {
  ensopado_santuario: [['decay_fome', 0.30, 3]],
  nectar_ancestral: [['decay_fome', 0.40, 4]],
  sais_lavanda: [['decay_higiene', 0.35, 4]],
  shampoo_brilho: [['decay_higiene', 0.45, 6], ['xp_bonus', 0.10, 1]],
  frisbee_luminoso: [['decay_diversao', 0.35, 4]],
  varinha_estelar: [['decay_diversao', 0.45, 6]],
  rede_estrelar: [['decay_energia', 0.40, 5], ['desconto_minigame', 0.50, 5]],
}

export function valorBuff(pet, tipo, agora = Date.now()) {
  return pet?.buffs?.find((buff) => buff.tipo === tipo && buff.ateMs > agora)?.valor || 0
}

export function aplicarBuffsMercado(pet, itemId, upgrades, agora) {
  let buffs = (pet.buffs || []).filter((buff) => buff.ateMs > agora)
  const duracao = upgrades.includes('altar_santuario') ? 1.25 : 1
  for (const [tipo, valor, horas] of BUFFS_MERCADO[itemId] || []) {
    const anterior = buffs.find((buff) => buff.tipo === tipo)
    if (anterior?.valor > valor) continue
    const validade = agora + horas * duracao * 3600000
    const ateMs = anterior?.valor === valor ? Math.max(anterior.ateMs, validade) : validade
    buffs = [...buffs.filter((buff) => buff.tipo !== tipo), { tipo, valor, ateMs }]
  }
  return buffs
}

export function custoEnergiaMinigame(pet, jogo) {
  return Math.round(jogo.custoEnergia * (1 - valorBuff(pet, 'desconto_minigame')))
}

export function nivelMercado(pets = []) {
  return Math.max(1, ...pets.map((pet) => Number(pet.vinculoNivel) || 1))
}

export function precoItemMercado(item, upgrades = []) {
  if (!item.permanente && item.preco > 0 && upgrades.includes('despensa_real')) {
    return Math.max(1, Math.round(item.preco * 0.9))
  }
  return item.preco
}

export function podeUsarItemMercado(item, pet) {
  if (!item || item.permanente || !pet || Number(pet.voltaEm) > 0) return false
  if (pet.dormindo && item.id !== 'soneca_dourada') return false
  return item.categoria !== 'passeio' || !pet.retornoPasseioPendente
}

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
