// LDI Store: cria o checkout do Creem para um jogo (docs/agentes/LOJA_LDI.md).
// A chave do Creem fica só aqui (secret CREEM_API_KEY). CREEM_API_BASE aponta
// para o modo de teste (https://test-api.creem.io) até a loja abrir de verdade.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const API = Deno.env.get('CREEM_API_BASE') || 'https://test-api.creem.io'
const SITE = 'https://illusionfight.com'
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey',
}
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '')
    const { data: { user } } = await supabase.auth.getUser(token)
    if (!user) return resposta({ error: 'login' }, 401)

    const { slug } = await req.json()
    if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{1,60}$/.test(slug)) return resposta({ error: 'jogo inválido' }, 400)
    const { data: jogo } = await supabase.from('store_jogos').select('slug, creem_product_id, status')
      .eq('slug', slug).maybeSingle()
    if (!jogo?.creem_product_id || jogo.status !== 'publicado') return resposta({ error: 'jogo sem checkout' }, 400)

    const { data: posse } = await supabase.from('store_posse').select('status')
      .eq('user_id', user.id).eq('jogo_slug', slug).maybeSingle()
    if (posse?.status === 'ativa') return resposta({ error: 'ja_tem' }, 409)

    const r = await fetch(`${API}/v1/checkouts`, {
      method: 'POST',
      headers: { 'x-api-key': Deno.env.get('CREEM_API_KEY')!, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_id: jogo.creem_product_id,
        request_id: `${user.id}:${slug}:${Date.now()}`,
        success_url: `${SITE}/ldi-store/conta?compra=${slug}`,
        customer: { email: user.email },
        metadata: { user_id: user.id, slug },
      }),
    })
    const j = await r.json()
    if (!r.ok || !j.checkout_url) { console.error('[creem-checkout]', r.status, JSON.stringify(j)); return resposta({ error: 'creem' }, 502) }
    return resposta({ url: j.checkout_url })
  } catch (e) {
    console.error('[creem-checkout]', e)
    return resposta({ error: 'erro' }, 500)
  }
})
