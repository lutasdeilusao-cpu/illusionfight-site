import sheetKroniki from '../arte/tama-kronik-6x.webp'
import sheetNinka from '../arte/tama-ninka-6x.webp'
import sheetKroum from '../arte/tama-kroum-6x.webp'
import sheetDraken from '../arte/tama-draken-6x.webp'
import sheetKaiser from '../arte/tama-kaiser-6x.webp'
import sheetLenna from '../arte/tama-lenna-6x.webp'
import sheetYawaru from '../arte/tama-yawaru-6x.webp'
import sheetAlion from '../arte/tama-alion-6x.webp'
import sheetIndye from '../arte/tama-indye-6x.webp'
import sheetPopystar from '../arte/tama-popystar-6x.webp'

import animKroniki from '../arte/tama-kronik-anim.webp'
import animNinka from '../arte/tama-ninka-anim.webp'
import animKroum from '../arte/tama-kroum-anim.webp'
import animDraken from '../arte/tama-draken-anim.webp'
import animKaiser from '../arte/tama-kaiser-anim.webp'
import animLenna from '../arte/tama-lenna-anim.webp'
import animYawaru from '../arte/tama-yawaru-anim.webp'
import animAlion from '../arte/tama-alion-anim.webp'
import animIndye from '../arte/tama-indye-anim.webp'
import animPopystar from '../arte/tama-popystar-anim.webp'

import { FALAS_CRIATURA as FALAS_PT } from './falas-criatura-pt'
import { FALAS_CRIATURA as FALAS_EN } from './falas-criatura-en'
import { FALAS_CRIATURA as FALAS_ES } from './falas-criatura-es'

// Segunda folha animada 4x4 (sono, fome, andando, carinho) — carregada quando existir
const ANIM2_GLOB = import.meta.glob('../arte/tama-*-anim2.webp', {
  eager: true,
  import: 'default',
})

function resolverAnim2(slug, arquivo) {
  return ANIM2_GLOB[`../arte/tama-${slug}-anim2.webp`] || ANIM2_GLOB[`../arte/tama-${arquivo}-anim2.webp`] || null
}

const FALAS_POR_LOCALE = { pt: FALAS_PT, en: FALAS_EN, es: FALAS_ES }

// Grade 3x2 dos spritesheets 6x (background-size: 300% 200%)
export const REACOES_GRID = {
  feliz:     { col: 0, row: 0, emoji: '😊', pos: '0% 0%' },
  comendo:   { col: 1, row: 0, emoji: '🍖', pos: '50% 0%' },
  brincando: { col: 2, row: 0, emoji: '🎮', pos: '100% 0%' },
  banho:     { col: 0, row: 1, emoji: '🛁', pos: '0% 100%' },
  sono:      { col: 1, row: 1, emoji: '💤', pos: '50% 100%' },
  fome:      { col: 2, row: 1, emoji: '🥺', pos: '100% 100%' },
}

export const TAMA2_CRIATURAS = [
  { id: 1,  slug: 'kroniki',  arquivo: 'kronik',   nome: 'Kroniki',  tipo: 'AGRESSIVO',    raridadeKey: 'raro',     emoji: '⏰', cor: '#EF4444', sheet: sheetKroniki,  animSheet: animKroniki,  anim2Sheet: resolverAnim2('kroniki', 'kronik') },
  { id: 2,  slug: 'ninka',    arquivo: 'ninka',    nome: 'Ninka',    tipo: 'INDEPENDENTE', raridadeKey: 'raro',     emoji: '🐉', cor: '#8B5CF6', sheet: sheetNinka,    animSheet: animNinka,    anim2Sheet: resolverAnim2('ninka', 'ninka') },
  { id: 3,  slug: 'kroum',    arquivo: 'kroum',    nome: 'Kroum',    tipo: 'AGRESSIVO',    raridadeKey: 'raro',     emoji: '👹', cor: '#DC2626', sheet: sheetKroum,    animSheet: animKroum,    anim2Sheet: resolverAnim2('kroum', 'kroum') },
  { id: 4,  slug: 'draken',   arquivo: 'draken',   nome: 'Draken',   tipo: 'CARENTE',      raridadeKey: 'comum',    emoji: '👻', cor: '#EC4899', sheet: sheetDraken,   animSheet: animDraken,   anim2Sheet: resolverAnim2('draken', 'draken') },
  { id: 5,  slug: 'kaiser',   arquivo: 'kaiser',   nome: 'Kaiser',   tipo: 'CARENTE',      raridadeKey: 'incomum',  emoji: '💧', cor: '#0EA5E9', sheet: sheetKaiser,   animSheet: animKaiser,   anim2Sheet: resolverAnim2('kaiser', 'kaiser') },
  { id: 6,  slug: 'lenna',    arquivo: 'lenna',    nome: 'Lenna',    tipo: 'CARENTE',      raridadeKey: 'raro',     emoji: '📡', cor: '#F43F5E', sheet: sheetLenna,    animSheet: animLenna,    anim2Sheet: resolverAnim2('lenna', 'lenna') },
  { id: 7,  slug: 'yawaru',   arquivo: 'yawaru',   nome: 'Yawaru',   tipo: 'FILOSOFO',     raridadeKey: 'epico',    emoji: '🎨', cor: '#10B981', sheet: sheetYawaru,   animSheet: animYawaru,   anim2Sheet: resolverAnim2('yawaru', 'yawaru') },
  { id: 8,  slug: 'alion',    arquivo: 'alion',    nome: 'Alion',    tipo: 'FOFO',         raridadeKey: 'lendario', emoji: '🦁', cor: '#F59E0B', sheet: sheetAlion,    animSheet: animAlion,    anim2Sheet: resolverAnim2('alion', 'alion') },
  { id: 9,  slug: 'indye',    arquivo: 'indye',    nome: 'Indye',    tipo: 'COMICO',       raridadeKey: 'comum',    emoji: '🔥', cor: '#F97316', sheet: sheetIndye,    animSheet: animIndye,    anim2Sheet: resolverAnim2('indye', 'indye') },
  { id: 10, slug: 'popystar', arquivo: 'popystar', nome: 'Popystar', tipo: 'FOFO',         raridadeKey: 'incomum',  emoji: '⭐', cor: '#D946EF', sheet: sheetPopystar, animSheet: animPopystar, anim2Sheet: resolverAnim2('popystar', 'popystar') },
]

export function getCriaturaById(id) {
  return TAMA2_CRIATURAS.find((c) => c.id === id) || TAMA2_CRIATURAS[0]
}

function limparAspas(str) {
  if (typeof str !== 'string') return ''
  return str.replace(/^["“]+|["”]+$/g, '').trim()
}

export function criarFalaDesc(evento = 'conversa', extra = {}) {
  return {
    kind: 'evento',
    evento,
    seed: Math.floor(Math.random() * 1000),
    ...extra,
  }
}

export function criarFalaSistema(key, params = {}) {
  return { kind: 'sistema', key, params }
}

export function criarFalaBanter(otherName) {
  return { kind: 'banter', otherName, seed: Math.floor(Math.random() * 1000) }
}

/**
 * Resolve o descritor estruturado da fala no idioma ativo (PT/EN/ES).
 * Mantem compatibilidade caso um save legado contenha string literal.
 */
export function resolverFalaPet(pet, locale, t) {
  if (!pet) return ''
  const desc = pet.falaDesc
  if (!desc) return typeof pet.fala === 'string' ? pet.fala : ''

  if (desc.kind === 'sistema') {
    return t(`tama.sistemaFalas.${desc.key}`, desc.params)
  }

  if (desc.kind === 'banter') {
    const arr = t('tama.banter')
    if (Array.isArray(arr) && arr.length) {
      const tpl = arr[desc.seed % arr.length]
      return typeof tpl === 'string' ? tpl.replace(/\{b\}/g, desc.otherName || '') : ''
    }
    return ''
  }

  const evento = desc.evento || 'conversa'
  if (evento === 'carinho' || evento === 'cutucar') {
    const arr = t(`tama.criaturas.${pet.criaturaId}.${evento}`)
    if (Array.isArray(arr) && arr.length) {
      return arr[desc.seed % arr.length]
    }
  }

  const falasBanco = FALAS_POR_LOCALE[locale] || FALAS_PT
  const porCriatura = falasBanco?.[pet.criaturaId]
  const mapChave = {
    alimentar: 'alimentar',
    brincar: 'passeio',
    banho: 'banhar',
    fome: 'fome',
    critico: 'critico',
    conversa: 'boasVindas',
  }
  const chave = mapChave[evento]
  if (chave && porCriatura?.[chave]?.length) {
    const arr = porCriatura[chave]
    return limparAspas(arr[desc.seed % arr.length])
  }

  return t(`tama.sistemaFalas.extras.${evento}`) || t('tama.sistemaFalas.extras.conversa')
}
