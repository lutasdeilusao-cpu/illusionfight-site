import { IDIOMAS_LOJA } from './idiomasLoja'
import { NA_LOJA } from '../lib/storeHost'
/* ══════════════════════════════════════════════════════════════
   i18n — carregamento por idioma e por área

   Antes os três idiomas inteiros entravam no bundle (~356K) para
   servir um. Agora o visitante baixa só o núcleo do idioma dele
   (~50K) e as áreas pesadas chegam quando ele entra nelas.

   • core      → navegação, home, histórias, conta, loja. Sempre.
   • games     → strings de dentro dos jogos (inclui pp e toptrumps).
   • lendas    → Lendas do LDI (/games/ldi), JSON só dele: lendas/<lang>.json.
   • consoles  → jogos de console (/games/consoles e a página de cada jogo).
   • store     → LDI Store (store.illusionfight.com; /ldi-store só redireciona).
   • creators  → área Creator (/creators).
   • prototype → laboratório.

   Gangues continua à parte, em gangues-<lang>.json, carregado por
   useGanguesI18n() — é grande e só interessa a quem abre o jogo.
   ══════════════════════════════════════════════════════════════ */

const CORE = {
  pt: () => import('./core/pt.json'),
  es: () => import('./core/es.json'),
  en: () => import('./core/en.json'),
}

const AREAS = {
  games: {
    pt: () => import('./games/pt.json'),
    es: () => import('./games/es.json'),
    en: () => import('./games/en.json'),
  },
  lendas: {
    pt: () => import('./lendas/pt.json'),
    es: () => import('./lendas/es.json'),
    en: () => import('./lendas/en.json'),
  },
  consoles: {
    pt: () => import('./consoles/pt.json'),
    es: () => import('./consoles/es.json'),
    en: () => import('./consoles/en.json'),
  },
  tama: {
    pt: () => import('./tama/pt.json'),
    es: () => import('./tama/es.json'),
    en: () => import('./tama/en.json'),
  },
  store: {
    pt: () => import('./store/pt.json'),
    es: () => import('./store/es.json'),
    en: () => import('./store/en.json'),
  },
  creators: {
    pt: () => import('./creators/pt.json'),
    es: () => import('./creators/es.json'),
    en: () => import('./creators/en.json'),
  },
  prototype: {
    pt: () => import('./prototype/pt.json'),
    es: () => import('./prototype/es.json'),
    en: () => import('./prototype/en.json'),
  },
}

export const LOCALES_DISPONIVEIS = NA_LOJA ? IDIOMAS_LOJA : Object.keys(CORE)

async function pacoteLoja(id) {
  const loja = await import(`./store/${id}.json`)
  if (!CORE[id]) return loja.default
  const [core, creators] = await Promise.all([CORE[id](), AREAS.creators[id]()])
  return { ...core.default, ...creators.default, ...loja.default }
}

function completar(base, local) {
  const dados = { ...base, ...local }
  for (const k of Object.keys(base)) {
    if (local[k] && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      dados[k] = completar(base[k], local[k])
    }
  }
  return dados
}

/** Núcleo do idioma. Resolve para 'pt' se pedirem um idioma que não existe. */
export async function carregarCore(locale) {
  if (NA_LOJA) {
    const [base, local] = await Promise.all([pacoteLoja('en'), pacoteLoja(locale)])
    return locale === 'en' ? base : completar(base, local)
  }
  const load = CORE[locale] || CORE.pt
  return (await load()).default
}

/** Área sob demanda. Devolve null quando a área/idioma não existe. */
export async function carregarArea(area, locale) {
  const confronto = area === 'confronto'
  const porIdioma = AREAS[confronto ? 'games' : area]
  if (!porIdioma) return null
  const load = porIdioma[locale] || porIdioma.pt
  const base = (await load()).default
  if (!confronto) return base

  const { default: interfaceConfronto } = await import('../pages/games/TopTrumps/confronto/conteudo/interface.json')
  const rotulos = Object.fromEntries(Object.entries(interfaceConfronto).map(([chave, textos]) => [chave, textos[locale] ?? textos.pt]))
  return {
    ...base,
    games: {
      ...base.games,
      toptrumps: {
        ...base.games.toptrumps,
        cf: { ...base.games.toptrumps.cf, ...rotulos },
      },
    },
  }
}

/** Qual área a rota atual precisa — null quando o núcleo já basta.
 *  O catálogo /games usa site.games.*, que mora no núcleo; só as
 *  telas de dentro (/games/algum-jogo) precisam do pedaço pesado. */
export function areaDaRota(pathname) {
  if (NA_LOJA) return null
  if (pathname.startsWith('/creators')) return 'creators'
  if (/^\/games\/toptrumps(\/(confronto|v2))?\/?$/.test(pathname)) return 'confronto'
  if (pathname.startsWith('/games/ldi-arena')) return 'prototype'
  if (/^\/games\/ldi(\/|$)/.test(pathname)) return 'lendas'
  if (/^\/games\/tamagoshi(\/|$)/.test(pathname)) return 'tama'
  // Vitrine dos jogos web: só usa site.games.* do núcleo.
  if (/^\/games\/web\/?$/.test(pathname)) return null
  // Jogos de console (lista e página de cada jogo): JSON leve só deles.
  if (/^\/games\/consoles(\/|$)/.test(pathname)) return 'consoles'
  if (/^\/games\/./.test(pathname)) return 'games'
  if (pathname.startsWith('/lab') || pathname.startsWith('/prototype')) return 'prototype'
  // LDI Store (vitrine, páginas de jogo, desejos e painéis): JSON só dela.
  if (/^\/(ldi-store|store)(\/|$)/.test(pathname)) return 'store'
  return null
}

export const LOCALE_LABELS = {
  ...(NA_LOJA && { fr: 'FR', ja: 'JA', ko: 'KO', 'zh-Hans': '简', 'zh-Hant': '繁' }),
  pt: 'PT',
  es: 'ES',
  en: 'EN',
}
