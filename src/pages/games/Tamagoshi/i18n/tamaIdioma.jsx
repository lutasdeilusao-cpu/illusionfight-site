/* Idioma do Tama (7 idiomas: pt, en, es, ja, ko, zh-Hans, zh-Hant).
 *
 * O portal só fala pt/en/es; os asiáticos existem só dentro do Tama.
 * Regra: o idioma do jogo = escolha do jogador no menu (override guardado
 * no aparelho, só para os asiáticos) ou, sem override, o idioma do portal.
 * Os textos vêm de conteudo/i18n/<idioma>.json (gerado do Unity pelo
 * scripts/tama-sync.py) + i18n/web-<idioma>.json (chaves que só o web tem,
 * só para os 4 asiáticos; pt/en/es seguem com src/i18n/tama e games).
 * Fonte CJK sob demanda: so baixa quando o idioma ativo é asiático.
 */
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, useCallback } from 'react'
import { LanguageContext, useLanguage } from '../../../../context/LanguageContext'
import { tamaAsset } from '../engine/tamaAssets'
import fonteJa from '../fontes/tama-cjk-ja.woff2?url'
import fonteKo from '../fontes/tama-cjk-ko.woff2?url'
import fonteHans from '../fontes/tama-cjk-zh-Hans.woff2?url'
import fonteHant from '../fontes/tama-cjk-zh-Hant.woff2?url'
import rotJa from '../fontes/tama-rotulo-ja.woff2?url'
import rotKo from '../fontes/tama-rotulo-ko.woff2?url'
import rotHans from '../fontes/tama-rotulo-zh-Hans.woff2?url'
import rotHant from '../fontes/tama-rotulo-zh-Hant.woff2?url'

export const TAMA_IDIOMAS = [
  { code: 'pt', nativo: 'Português', curto: 'PT' },
  { code: 'en', nativo: 'English', curto: 'EN' },
  { code: 'es', nativo: 'Español', curto: 'ES' },
  { code: 'ja', nativo: '日本語', curto: '日本語' },
  { code: 'ko', nativo: '한국어', curto: '한국어' },
  { code: 'zh-Hans', nativo: '简体中文', curto: '简体' },
  { code: 'zh-Hant', nativo: '繁體中文', curto: '繁體' },
]
const DO_PORTAL = ['pt', 'en', 'es']
const ASIATICOS = ['ja', 'ko', 'zh-Hans', 'zh-Hant']
const CHAVE = 'ldi-tama-idioma'

const DICIONARIOS = {
  pt: () => import('../conteudo/i18n/pt.json'),
  en: () => import('../conteudo/i18n/en.json'),
  es: () => import('../conteudo/i18n/es.json'),
  ja: () => import('../conteudo/i18n/ja.json'),
  ko: () => import('../conteudo/i18n/ko.json'),
  'zh-Hans': () => import('../conteudo/i18n/zh-Hans.json'),
  'zh-Hant': () => import('../conteudo/i18n/zh-Hant.json'),
}
const WEB = {
  ja: () => import('./web-ja.json'),
  ko: () => import('./web-ko.json'),
  'zh-Hans': () => import('./web-zh-Hans.json'),
  'zh-Hant': () => import('./web-zh-Hant.json'),
}
const FONTES = { ja: fonteJa, ko: fonteKo, 'zh-Hans': fonteHans, 'zh-Hant': fonteHant }
// família própria por idioma; o CSS (.t2-lang-xx) a coloca à frente da pilha
export const FAMILIA_CJK = { ja: 'LDI Tama JA', ko: 'LDI Tama KO', 'zh-Hans': 'LDI Tama SC', 'zh-Hant': 'LDI Tama TC' }
// fontinhas só com o nome do idioma, p/ o seletor não virar tofu antes da fonte cheia
const ROTULOS = { ja: rotJa, ko: rotKo, 'zh-Hans': rotHans, 'zh-Hant': rotHant }
function carregarRotulos() {
  if (typeof FontFace === 'undefined') return
  Object.entries(ROTULOS).forEach(([code, url]) => {
    const nome = `LDI Tama Rotulo ${code}`
    if (carregadas.has(nome)) return
    carregadas.add(nome)
    new FontFace(nome, `url(${url}) format('woff2')`, { weight: '100 900', display: 'swap' })
      .load().then((f) => document.fonts.add(f)).catch(() => carregadas.delete(nome))
  })
}
const LANG_HTML = { ja: 'ja', ko: 'ko', 'zh-Hans': 'zh-Hans', 'zh-Hant': 'zh-Hant' }

/* ── override do jogador (fora do React, p/ o menu e o provider conversarem) ── */
const carregadas = new Set()
const ouvintes = new Set()
function lerOverride() {
  try {
    const v = localStorage.getItem(CHAVE)
    return ASIATICOS.includes(v) ? v : null
  } catch { return null }
}
let overrideAtual = lerOverride()
function setOverride(code) {
  overrideAtual = ASIATICOS.includes(code) ? code : null
  try {
    if (overrideAtual) localStorage.setItem(CHAVE, overrideAtual)
    else localStorage.removeItem(CHAVE)
  } catch { /* sem storage */ }
  ouvintes.forEach((f) => f())
}
const assinar = (f) => { ouvintes.add(f); return () => ouvintes.delete(f) }
const lerSnap = () => overrideAtual

/** Idioma ativo do Tama + como trocá-lo (pt/en/es também trocam o do portal). */
export function useTamaIdioma() {
  const ctx = useContext(TamaIdiomaContext)
  return ctx
}
const TamaIdiomaContext = createContext({ idioma: 'pt', escolher: () => {}, ehAsiatico: false })

function carregarFonte(code) {
  const url = FONTES[code]
  if (!url || carregadas.has(code) || typeof FontFace === 'undefined') return Promise.resolve()
  carregadas.add(code)
  const face = new FontFace(FAMILIA_CJK[code], `url(${url}) format('woff2')`, { weight: '100 900', display: 'swap' })
  return face.load().then((f) => { document.fonts.add(f) }).catch(() => { carregadas.delete(code) })
}

function substituir(txt, vars) {
  if (!vars || typeof txt !== 'string') return txt
  let r = txt
  Object.entries(vars).forEach(([k, v]) => { r = r.replace(new RegExp(`\\{\\{?${k}\\}?\\}`, 'g'), v) })
  return r
}
function buscar(obj, path) {
  const partes = path.replace(/\[(\d+)\]/g, '.$1').split('.')
  let acc = obj
  for (const k of partes) {
    if (acc == null) return undefined
    acc = acc[/^\d+$/.test(k) ? parseInt(k, 10) : k]
  }
  return acc
}
function mesclar(a, b) {
  const r = { ...a }
  for (const k of Object.keys(b)) {
    r[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? mesclar(r[k] || {}, b[k]) : b[k]
  }
  return r
}

export function TamaIdiomaProvider({ children }) {
  const portal = useLanguage()
  const override = useSyncExternalStore(assinar, lerSnap, () => null)
  const idioma = override || (DO_PORTAL.includes(portal.locale) ? portal.locale : 'en')
  useEffect(() => {
    carregarRotulos()
    // botões do seletor = arte da Unity (UI/botao-normal, UI/botao-foco), 9-slice no CSS
    const raiz = document.documentElement.style
    for (const [v, n] of [['botao', 'UI/botao-normal'], ['foco', 'UI/botao-foco']]) {
      const u = tamaAsset(n)
      if (u) raiz.setProperty(`--tid-${v}`, `url("${u}")`)
    }
  }, [])
  const [dados, setDados] = useState({ idioma: null, dic: null })

  useEffect(() => {
    let ativo = true
    const pedidos = [DICIONARIOS[idioma]().then((m) => m.default)]
    if (WEB[idioma]) pedidos.push(WEB[idioma]().then((m) => m.default))
    Promise.all([...pedidos, carregarFonte(idioma)]).then(([base, web]) => {
      if (ativo) setDados({ idioma, dic: web ? mesclar(web, base) : base })
    })
    return () => { ativo = false }
  }, [idioma])

  // pt-BR do <html> segue o portal; dentro do Tama o idioma do jogo manda
  useEffect(() => {
    if (!ASIATICOS.includes(idioma)) return undefined
    const antes = document.documentElement.lang
    document.documentElement.lang = LANG_HTML[idioma]
    return () => { document.documentElement.lang = antes }
  }, [idioma])

  const portalT = portal.t
  const { dic } = dados
  const t = useCallback((path, vars) => {
    const v = dic ? buscar(dic, path) : undefined
    if (v == null) return portalT(path, vars)
    return typeof v === 'string' ? substituir(v, vars) : v
  }, [dic, portalT])

  const escolher = useCallback((code) => {
    if (DO_PORTAL.includes(code)) {
      setOverride(null)
      portal.changeLocale(code)
    } else {
      setOverride(code)
    }
  }, [portal])

  const valor = useMemo(() => ({ ...portal, locale: idioma, t }), [portal, idioma, t])
  const info = useMemo(() => ({ idioma, escolher, ehAsiatico: ASIATICOS.includes(idioma) }), [idioma, escolher])

  // enquanto o dicionário do idioma novo não chega, não mostra chaves cruas
  if (dados.idioma !== idioma) return null

  return (
    <TamaIdiomaContext.Provider value={info}>
      <LanguageContext.Provider value={valor}>
        <div className={`t2-lang-root t2-lang-${idioma}`} lang={LANG_HTML[idioma] || idioma}>{children}</div>
      </LanguageContext.Provider>
    </TamaIdiomaContext.Provider>
  )
}
