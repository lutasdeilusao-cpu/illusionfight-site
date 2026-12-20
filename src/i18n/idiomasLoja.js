export const IDIOMAS_LOJA = ['en', 'pt', 'es', 'fr', 'ja', 'ko', 'zh-Hans', 'zh-Hant']
export const langHtml = id => id === 'pt' ? 'pt-BR' : id
export const prefixo = id => id === 'en' ? '' : '/' + id.toLowerCase()

export function idiomaChines(tag) {
  if (/-hans\b/i.test(tag)) return 'zh-Hans'
  return /-(hant|tw|hk|mo)\b/i.test(tag) ? 'zh-Hant' : 'zh-Hans'
}
