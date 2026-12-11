export const TAMA_LOCALES = ['pt', 'en', 'es', 'ja', 'ko', 'zh-Hans', 'zh-Hant']

const IDIOMAS_BASE = ['pt', 'en', 'es', 'ja', 'ko']
const REGIOES_TRADICIONAIS = ['TW', 'HK', 'MO']

export function normalizarLocaleTama(locale) {
  if (typeof locale !== 'string') return null
  const [language, ...subtags] = locale.trim().replaceAll('_', '-').split('-')
  const code = language?.toLowerCase()
  if (IDIOMAS_BASE.includes(code)) return code
  if (code !== 'zh') return null

  const script = subtags.find((part) => /^(hans|hant)$/i.test(part))?.toLowerCase()
  if (script === 'hans') return 'zh-Hans'
  if (script === 'hant') return 'zh-Hant'

  const region = subtags.find((part) => /^[a-z]{2}$/i.test(part))?.toUpperCase()
  return REGIOES_TRADICIONAIS.includes(region) ? 'zh-Hant' : 'zh-Hans'
}

export function resolverLocaleTama(locale, override) {
  const preferencia = normalizarLocaleTama(override)
  return preferencia || normalizarLocaleTama(locale) || 'en'
}
