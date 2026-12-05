// Logo oficial do jogo por idioma: LDI LENDAS (pt), LDI LEYENDAS (es), IF LEGENDS (en).
import logoPt from './assets/ui/logo-pt.webp'
import logoEs from './assets/ui/logo-es.webp'
import logoEn from './assets/ui/logo-en.webp'

export const logoDoJogo = locale => ({ en: logoEn, es: logoEs }[String(locale || '').slice(0, 2)] || logoPt)
