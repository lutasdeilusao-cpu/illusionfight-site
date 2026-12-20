// LDI Store: recebe os avisos do Creem, confere a assinatura e grava pedido e posse.
// Secrets: CREEM_WEBHOOK_SECRET. Idempotente pelo id do pedido do Creem.
// Taxas (docs/agentes/LOJA_LDI.md): 3,9% + 40¢, mais 2% quando há split;
// o parceiro fica com (100 - comissao_ldi)% do líquido.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const MODO = (Deno.env.get('CREEM_API_BASE') || 'https://test-api.creem.io').includes('test-api') ? 'teste' : 'real'

async function assinaturaOk(corpo: string, assinatura: string | null) {
  if (!assinatura) return false
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(Deno.env.get('CREEM_WEBHOOK_SECRET')!),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(corpo)))
  const hex = [...sig].map(b => b.toString(16).padStart(2, '0')).join('')
  if (hex.length !== assinatura.length) return false
  let dif = 0
  for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ assinatura.charCodeAt(i)
  return dif === 0
}

async function pago(obj: any) {
  const order = obj.order || {}
  const meta = obj.metadata || {}
  const slug = meta.slug, userId = meta.user_id
  if (!order.id || !slug) { console.warn('[creem-webhook] sem pedido ou jogo', obj.id); return }
  const { data: jogo } = await supabase.from('store_jogos').select('parceiro_id').eq('slug', slug).maybeSingle()
  let comissao = 100
  if (jogo?.parceiro_id) {
    const { data: p } = await supabase.from('store_parceiros').select('comissao_ldi').eq('user_id', jogo.parceiro_id).maybeSingle()
    comissao = p?.comissao_ldi ?? 10
  }
  const bruto = order.amount_paid ?? order.amount ?? 0
  const imposto = order.tax_amount ?? 0
  const base = bruto - imposto
  const taxa = Math.ceil(base * 0.039) + 40 + (jogo?.parceiro_id ? Math.round(base * 0.02) : 0)
  const liquido = Math.max(0, base - taxa)
  const parceiro = jogo?.parceiro_id ? Math.round(liquido * (100 - comissao) / 100) : 0
  const { data: pedido, error } = await supabase.from('store_pedidos').upsert({
    creem_order_id: order.id, creem_product_id: obj.product?.id ?? order.product ?? null,
    jogo_slug: slug, parceiro_id: jogo?.parceiro_id ?? null, user_id: userId ?? null,
    moeda: String(order.currency || 'USD').toUpperCase(), bruto_centavos: bruto, imposto_centavos: imposto,
    taxa_centavos: taxa, ldi_centavos: liquido - parceiro, parceiro_centavos: parceiro,
    status: 'pago', pais: obj.customer?.country ?? null, modo: MODO,
  }, { onConflict: 'creem_order_id' }).select('id').maybeSingle()
  if (error) throw error
  if (userId) {
    const { error: e2 } = await supabase.from('store_posse').upsert({
      user_id: userId, jogo_slug: slug, origem: 'compra', pedido_id: pedido?.id ?? null, status: 'ativa',
    }, { onConflict: 'user_id,jogo_slug' })
    if (e2) throw e2
  }
}

async function devolvido(obj: any, status: 'reembolsado' | 'estornado') {
  const orderId = obj.order?.id || obj.transaction?.order || obj.order
  if (!orderId || typeof orderId !== 'string') return
  const { data: pedido } = await supabase.from('store_pedidos').update({ status }).eq('creem_order_id', orderId)
    .select('id, user_id, jogo_slug').maybeSingle()
  if (pedido?.user_id) await supabase.from('store_posse')
    .update({ status: status === 'reembolsado' ? 'reembolsada' : 'estornada' })
    .eq('user_id', pedido.user_id).eq('jogo_slug', pedido.jogo_slug)
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok')
  const corpo = await req.text()
  if (!(await assinaturaOk(corpo, req.headers.get('creem-signature')))) {
    console.warn('[creem-webhook] assinatura inválida')
    return new Response('assinatura', { status: 401 })
  }
  try {
    const ev = JSON.parse(corpo)
    console.log('[creem-webhook]', ev.eventType, ev.id)
    if (ev.eventType === 'checkout.completed') await pago(ev.object)
    else if (ev.eventType === 'refund.created') await devolvido(ev.object, 'reembolsado')
    else if (ev.eventType === 'dispute.created') await devolvido(ev.object, 'estornado')
    return new Response('ok')
  } catch (e) {
    console.error('[creem-webhook]', e)
    return new Response('erro', { status: 500 })
  }
})
