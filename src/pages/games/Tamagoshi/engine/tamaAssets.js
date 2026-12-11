// Resolve arte do Tama no R2: site/tama/art/<Pasta>/<arquivo>.webp (caminho idêntico ao da Unity,
// sem Glifos). Gerado por scripts/tama-sync.py; o manifesto (md5) vira cache-buster.
import { SITE_CDN } from '../../../../lib/siteCdn'
import manifesto from '../conteudo/manifesto.json'

export const TAMA_ART_BASE = `${SITE_CDN}/tama/art/`

/** Mapas web antigos -> nome da Unity (mapear aqui, nunca duplicar arquivo). */
const ALIAS = Object.freeze({})

function normalizar(caminho) {
  let c = String(caminho || '').replace(/^\/+/, '').replace(/\.(png|webp)$/i, '')
  if (ALIAS[c]) c = ALIAS[c]
  return `${c}.webp`
}

export function tamaAssetExiste(caminho) {
  return Boolean(manifesto.arquivos[normalizar(caminho)])
}

/** tamaAsset('Cenarios/comodo-cozinha-dia') -> URL do R2 (com ?v=md5 curto). null se não existir. */
export function tamaAsset(caminho) {
  const chave = normalizar(caminho)
  const info = manifesto.arquivos[chave]
  if (!info) {
    if (import.meta.env?.DEV) console.warn('[tamaAsset] fora do manifesto:', caminho)
    return null
  }
  if (import.meta.env?.DEV) return `/__tama-art/${chave}`
  return `${TAMA_ART_BASE}${chave}?v=${String(info.md5).slice(0, 8)}`
}
