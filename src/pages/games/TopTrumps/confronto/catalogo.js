// Catálogo unificado do Super Trunfo LDI (30 cartas base + 75 da expansão = 105).
import base from './cartas.json'
import expansao from './cartas-expansao.json'
import { calcularNivel } from './nivel'

export const TODAS_CARTAS = [...base.cartas, ...expansao.cartas].map(c => ({
  ...c,
  nivel: calcularNivel(c),
  nivelOriginal: calcularNivel(c),
  nivelada: false,
}))

export const TOTAL_CATALOGO = TODAS_CARTAS.length

export const CARTAS_POR_ID = new Map(TODAS_CARTAS.map(c => [c.id, c]))

// Coleção inicial do jogador: as 30 iniciais menos as de evento (25 cartas).
export const CARTAS_INICIAIS_IDS = base.cartas
  .filter(c => c.tier !== 'evento')
  .map(c => c.id)

export const POOL_POR_TIER = {
  free: TODAS_CARTAS.filter(c => c.tier === 'free'),
  elite: TODAS_CARTAS.filter(c => c.tier === 'elite'),
  evento: TODAS_CARTAS.filter(c => c.tier === 'evento'),
}

export function obterCartasPorIds(ids = []) {
  const lista = []
  for (const id of ids) {
    const c = CARTAS_POR_ID.get(Number(id))
    if (c) lista.push(c)
  }
  return lista
}

export const RETRATOS_RIVAIS = {
  kim: 1, jack: 6, nina: 11, thunderbolt: 16, shuntaro: 17, lenna: 18, nexus_phantasm: 19,
  yawanari: 20, voidhunter: 21, kronos: 22, helena: 23, osvaldo: 24, brock: 25, maquina: 27, sarah_mikael: 37,
}

const BANDA = c => c.id <= 15 || [29, 30, 93, 94, 95, 96].includes(c.id)
const ANCESTRAL = c => [20, 29, 31, 32, 44, 45, 46, 98, 99, 100, 101, 102, 103, 104, 105].includes(c.id)
const CANONICA = c => c.linha !== 'legends'

const colecoes = {
  banda: BANDA,
  ancestral: ANCESTRAL,
  legends: c => c.linha === 'legends',
  gangues: c => CANONICA(c) && !BANDA(c) && !ANCESTRAL(c),
}

export const PAGINAS_ALBUM = Object.fromEntries(
  Object.entries(colecoes).map(([id, filtro]) => [id, TODAS_CARTAS.filter(filtro)])
)

export const ELEMENTOS_COPA = ['fogo', 'agua', 'terra', 'ar', 'luz', 'trevas', 'digital']

export const COPAS = {
  nivel50: { teto: 50, taxa: 60, chave: ['brock', 'helena', 'osvaldo', 'lenna', 'shuntaro', 'nina', 'kim'] },
  livre: { taxa: 90, chave: ['maquina', 'brock', 'jack', 'voidhunter', 'nexus_phantasm', 'thunderbolt', 'kronos'] },
  canonica: { filtro: CANONICA, taxa: 70, chave: ['brock', 'osvaldo', 'helena', 'nina', 'jack', 'kim', 'shuntaro'] },
  legends: { filtro: colecoes.legends, taxa: 80, chave: ['helena', 'shuntaro', 'lenna', 'sarah_mikael', 'nexus_phantasm', 'voidhunter', 'thunderbolt'] },
  elemental: { taxa: 80, chave: ['shuntaro', 'maquina', 'kim', 'nina', 'yawanari', 'voidhunter', 'thunderbolt'] },
  banda: { filtro: BANDA, taxa: 60, chave: ['nina', 'jack', 'kim', 'jack', 'kim', 'nina', 'kim'] },
  ancestral: { filtro: ANCESTRAL, taxa: 80, chave: ['kim', 'shuntaro', 'brock', 'nina', 'thunderbolt', 'nexus_phantasm', 'yawanari'] },
  campeao: { taxa: 100, chave: ['kronos'] },
}

export function cartasDaCopa(id, elemento) {
  const filtro = id === 'elemental' ? c => c.elementos.includes(elemento) : COPAS[id].filtro
  return filtro ? TODAS_CARTAS.filter(filtro) : TODAS_CARTAS
}
