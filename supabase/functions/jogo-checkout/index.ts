// jogo-checkout — compra avulsa dentro da versão web grátis de um jogo LDI.
// Entrada (logado): { jogo: 'tama' | 'lendas', produto: '<id do catálogo>', locale?: 'pt' | 'en' | 'es' }
// Saída: { url } da Stripe Checkout (mode payment, preço inline em BRL, sem
// Price ID no painel) ou { error, motivo }.
// O pagamento vira linha em jogo_compras pelo stripe-webhook (metadata.tipo === 'jogo');
// o jogo entrega pelo window.LDIPortal (jogo_entregas / jogo_confirmar_entrega).
import Stripe from 'https://esm.sh/stripe@14'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  CORS, NOME_JOGO, aVenda, ehJogoWeb, json, produtoDoCatalogo, tokenDaRequisicao,
} from '../_shared/jogosCatalogo.ts'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'))
const supabase = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
)

const SITE_URL = 'https://illusionfight.com'
// Raiz do site é inglês; /pt e /es são os outros idiomas (src/lib/idiomaUrl.js).
const PREFIXO = { pt: '/pt', es: '/es', en: '' }
const LOCALE_STRIPE = { pt: 'pt-BR', es: 'es', en: 'en' }

function falha(motivo: string, mensagem: string, status = 400) {
  return json({ error: mensagem, motivo }, status)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return falha('metodo', 'Método não permitido', 405)

  try {
    const token = tokenDaRequisicao(req)
    if (!token) return falha('sem_login', 'Não autenticado', 401)
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return falha('sem_login', 'Não autenticado', 401)

    const corpo = await req.json().catch(() => ({}))
    const { jogo, produto } = corpo
    const locale = ['pt', 'en', 'es'].includes(corpo.locale) ? corpo.locale : 'pt'

    if (!ehJogoWeb(jogo)) return falha('jogo_invalido', 'Jogo inválido')
    const item = produtoDoCatalogo(jogo, produto)
    if (!item) return falha('produto_invalido', 'Produto inválido')
    if (!aVenda(item)) return falha('fora_de_venda', 'Produto fora de venda')

    // Permanente: uma vez por conta.
    if (item.unico === 'permanente') {
      const { data: jaTem, error } = await supabase
        .from('jogo_compras')
        .select('id')
        .eq('user_id', user.id)
        .eq('jogo', jogo)
        .eq('produto', item.produto)
        .limit(1)
        .maybeSingle()
      if (error) throw error
      if (jaTem) return falha('ja_comprado', 'Produto já comprado')
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id, nome')
      .eq('id', user.id)
      .maybeSingle()

    let customerId = profile?.stripe_customer_id

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: profile?.nome || '',
        metadata: { supabase_user_id: user.id },
      })
      customerId = customer.id
      await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
    }

    // Tudo em texto: metadata do Stripe só guarda string.
    const metadata = {
      tipo: 'jogo',
      supabase_user_id: user.id,
      jogo,
      produto: item.produto,
      quantidade: String(item.quantidade),
      variante: 'gratis',
    }
    const volta = `${SITE_URL}${PREFIXO[locale]}/jogar/${jogo}`

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      client_reference_id: user.id,
      payment_method_types: ['card'],
      mode: 'payment',
      locale: LOCALE_STRIPE[locale],
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'brl',
          unit_amount: item.centavos,
          product_data: {
            name: `${NOME_JOGO[jogo]}: ${item.nome}`,
            metadata: { jogo, produto: item.produto },
          },
        },
      }],
      success_url: `${volta}?checkout=ok`,
      cancel_url: `${volta}?checkout=cancelado`,
      metadata,
      payment_intent_data: { metadata },
    })

    return json({ url: session.url })
  } catch (err) {
    console.error('[jogo-checkout]', err?.message)
    return falha('erro', err?.message || 'Erro', 400)
  }
})
