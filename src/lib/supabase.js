import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://dvxfrzixtetdzmdrzkpx.supabase.co'
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_mchBnTZ8DNOJvsVdIPrgqw_DSFHXBa0'

// Gravação com a página saindo (aba fechando, app indo pro fundo): o cliente
// do Supabase busca o token de forma assíncrona antes do fetch, e a página
// some antes disso. Aqui a requisição sai na hora, síncrona, com o token já
// guardado no navegador e keepalive (termina mesmo com a página fechada;
// corpo de no máximo 64 KB).
const CHAVE_SESSAO = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
export function atualizarSaindo(tabela, id, corpo) {
  let token = null
  try { token = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null')?.access_token } catch { /* sem sessão */ }
  if (!token) return false
  fetch(`${SUPABASE_URL}/rest/v1/${tabela}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    keepalive: true,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(corpo),
  }).catch(() => {})
  return true
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
