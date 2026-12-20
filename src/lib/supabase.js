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

// O SDK compara expires_at com o relógio do aparelho. Se ele estiver adiantado,
// até uma sessão nova pode entrar num ciclo de renovação e atingir o limite da API.
// Use a duração informada pelo servidor só ao receber uma sessão nova. Nunca
// recalcule ao ler do storage, pois isso reiniciaria o prazo a cada F5.
async function fetchComRelogioLocal(input, init) {
  const url = typeof input === 'string' ? input : input.url || String(input)
  if (!url.startsWith(`${SUPABASE_URL}/auth/v1/`) ||
      !/\/(token|signup|verify)(\?|$)/.test(url)) return fetch(input, init)

  const inicio = Math.floor(Date.now() / 1000)
  const resposta = await fetch(input, init)
  if (!resposta.ok) return resposta
  const dados = await resposta.clone().json().catch(() => null)
  if (!dados?.access_token || !dados.refresh_token || !Number.isFinite(dados.expires_at) ||
      !Number.isFinite(dados.expires_in) || dados.expires_in <= 0) return resposta

  const expiraLocal = inicio + dados.expires_in
  if (Math.abs(expiraLocal - dados.expires_at) < 60) return resposta
  return Response.json({ ...dados, expires_at: expiraLocal }, { status: resposta.status })
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { fetch: fetchComRelogioLocal },
})
