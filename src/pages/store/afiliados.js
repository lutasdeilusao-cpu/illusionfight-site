// Links de creator da LDI Store (sistema de afiliados, migration 077).
// Quem chega por /<jogo>?ref=<codigo> guarda o código no aparelho por 30 dias;
// a compra daquele jogo leva o código ao checkout e o banco confere tudo
// (mesmo jogo, link ativo, não é o próprio creator). A área Creators do portal
// (illusionfight.com/creators) é outra coisa e não usa nada disto.
import { ORIGEM_LOJA } from '../../lib/storeHost.js'

const CHAVE = 'ldi-store-ref'
const VALIDADE = 30 * 24 * 3600 * 1000
export const CODIGO_REF = /^[a-f0-9]{10}$/
// Porcentagem padrão enquanto o estúdio não escolhe outra (Isaias, 20/12/2026).
export const PERCENTUAL_PADRAO = 10
export const PERCENTUAL_MAXIMO = 50

function ler() {
  try { return JSON.parse(localStorage.getItem(CHAVE) || '{}') || {} } catch { return {} }
}

/** Guarda o código do link para aquele jogo (o último link visitado vale). */
export function guardarRef(slug, codigo) {
  if (!slug || !CODIGO_REF.test(codigo || '')) return
  try {
    const todos = ler()
    todos[slug] = { codigo, em: Date.now() }
    localStorage.setItem(CHAVE, JSON.stringify(todos))
  } catch { /* aparelho sem armazenamento: segue sem o link */ }
}

/** Código ainda válido do jogo, ou null. */
export function refDoJogo(slug) {
  const item = ler()[slug]
  if (!item || !CODIGO_REF.test(item.codigo) || Date.now() - item.em > VALIDADE) return null
  return item.codigo
}

/** Endereço de divulgação do jogo para o creator, no idioma escolhido. */
export function linkDoCreator(slug, codigo, prefixo = '') {
  return `${ORIGEM_LOJA}${prefixo}/${slug}?ref=${codigo}`
}

/** Endereço do convite que o estúdio manda ao creator (junto com a chave). */
export function linkDoConvite(convite, prefixo = '') {
  return `${ORIGEM_LOJA}${prefixo}/creator?convite=${convite}`
}

/**
 * Divide o líquido de uma venda: a comissão sai das duas partes na mesma
 * proporção (igual ao banco, que arredonda para baixo cada fatia).
 */
export function dividirComCreator(liquido, parteEstudioPct, creatorPct) {
  const estudio = Math.round(liquido * parteEstudioPct / 100)
  const ldi = liquido - estudio
  const doEstudio = Math.floor(estudio * creatorPct / 100)
  const daLdi = Math.floor(ldi * creatorPct / 100)
  return { estudio: estudio - doEstudio, ldi: ldi - daLdi, creator: doEstudio + daLdi, doEstudio, daLdi }
}
