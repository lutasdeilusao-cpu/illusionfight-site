// A loja tem sua própria origem. O portal continua responsável pelas outras áreas.
export const ORIGEM_LOJA = 'https://store.illusionfight.com'
export const ORIGEM_PORTAL = 'https://illusionfight.com'
const host = typeof window === 'undefined' ? '' : window.location.hostname
export const NA_LOJA = host === 'store.illusionfight.com' || host === 'ldi-store.pages.dev' || host === 'store.localhost'
export const NO_PORTAL = ['illusionfight.com', 'www.illusionfight.com'].includes(host)
export const BASE_LOJA = NA_LOJA ? '' : '/ldi-store'
export function enderecoLoja(url) {
  const destino = new URL(ORIGEM_LOJA)
  destino.pathname = url.pathname.replace(/^(\/(?:pt|es))?\/(?:ldi-store|store)(?=\/|$)/, '$1') || '/'
  destino.search = url.search
  destino.hash = url.hash
  return destino.href
}

// O Supabase pode limpar o fragmento antes de carregar o formulário.
export const RECUPERANDO_SENHA = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash)

export function acessoLoja(pathname, pagina = 'login') {
  const caminho = (NA_LOJA ? '/ldi-store' + pathname : pathname).replace(/\/$/, '')
  if (!/^\/ldi-store(\/|$)/.test(caminho)) return '/' + pagina
  const sufixo = {
    '/ldi-store/criador': '?area=dev',
    '/ldi-store/carrinho': '?voltar=carrinho',
    '/ldi-store/desejos': '?voltar=desejos',
  }[caminho] || ''
  return BASE_LOJA + '/' + pagina + sufixo
}
