// A loja vive só em store.illusionfight.com (a rota /ldi-store do portal foi
// desligada em 10.488.36 e só redireciona pra cá). O portal cuida do resto.
export const ORIGEM_LOJA = 'https://store.illusionfight.com'
export const ORIGEM_PORTAL = 'https://illusionfight.com'
const host = typeof window === 'undefined' ? '' : window.location.hostname
export const NA_LOJA = host === 'store.illusionfight.com' || host === 'ldi-store.pages.dev' || host === 'store.localhost'
export const NO_PORTAL = ['illusionfight.com', 'www.illusionfight.com'].includes(host)
export const BASE_LOJA = ''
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
  if (!NA_LOJA) return '/' + pagina
  const sufixo = {
    '/criador': '?area=dev',
    '/creator': '?area=creator',
    '/carrinho': '?voltar=carrinho',
    '/desejos': '?voltar=desejos',
  }[pathname.replace(/(.)\/$/, '$1')] || ''
  return '/' + pagina + sufixo
}

// Loja fechada (beta privado, pedido do Isaias em 20/12/2026): só admin ou convidado
// da loja (migration 078) vê. Quando true: portão na tela (PortaoLoja), noindex,
// sem sitemap/IndexNow e prévia de link genérica (scripts/store-pages.mjs).
// Para reabrir: false, build e deploy. Ver docs/ldi-store/README.md.
export const LOJA_FECHADA = true
