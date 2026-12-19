// ════════════════════════════════════════════════════════════════════
// FASE 2: AINDA NÃO USADA. Nenhum jogo nem página chama esta função hoje.
// Entra quando o APK tiver login na conta do portal (save na nuvem). Não
// fazer deploy antes disso; ver docs/agentes/JOGOS_WEB.md.
// ════════════════════════════════════════════════════════════════════
//
// jogo-play-verificar — confere uma compra da Google Play e grava em jogo_compras.
// Entrada (logado): { jogo: 'tama' | 'lendas', produto: '<id do catálogo>',
//                     token: '<purchaseToken da Play>', ja_entregue?: boolean }
//   ja_entregue = true quando o APK já creditou a compra no save (aí a linha
//   entra como entregue e a versão web não credita de novo).
// Confere na Google Play Developer API (purchases.products.get) que a compra
// existe, é desse produto e está paga (purchaseState 0). Grava com origem
// 'play' e referencia 'play:<orderId>' (idempotente: o mesmo token não vale duas vezes).
// Se a compra trouxer obfuscatedExternalAccountId, ele tem que ser o id da
// conta logada (o APK manda o user id do Supabase ao comprar).
//
// Secrets:
//   GOOGLE_PLAY_SERVICE_ACCOUNT  JSON inteiro da chave da service account
//                                (com acesso à API Android Publisher no Play Console)
//   GOOGLE_PLAY_PACOTE_TAMA      nome do pacote do APK do Tama (ex.: com.empresa.lditama)
//   GOOGLE_PLAY_PACOTE_LENDAS    nome do pacote do APK do Lendas
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { CORS, ehJogoWeb, json, produtoDoCatalogo, tokenDaRequisicao } from '../_shared/jogosCatalogo.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
)

const PACOTE = {
  tama: Deno.env.get('GOOGLE_PLAY_PACOTE_TAMA') || '',
  lendas: Deno.env.get('GOOGLE_PLAY_PACOTE_LENDAS') || '',
}
const ESCOPO = 'https://www.googleapis.com/auth/androidpublisher'

function falha(motivo: string, mensagem: string, status = 400) {
  return json({ ok: false, error: mensagem, motivo }, status)
}

function base64url(dados: ArrayBuffer | Uint8Array | string) {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : new Uint8Array(dados)
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function pemParaBytes(pem: string) {
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0))
}

// Token de acesso OAuth da service account (JWT RS256 → oauth2.googleapis.com/token).
let tokenCache: { valor: string, ate: number } | null = null
async function tokenGoogle() {
  if (tokenCache && tokenCache.ate > Date.now() + 60_000) return tokenCache.valor
  const conta = JSON.parse(Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT') || 'null')
  if (!conta?.client_email || !conta?.private_key) throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT ausente ou inválido')

  const agora = Math.floor(Date.now() / 1000)
  const cabecalho = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const corpo = base64url(JSON.stringify({
    iss: conta.client_email,
    scope: ESCOPO,
    aud: 'https://oauth2.googleapis.com/token',
    iat: agora,
    exp: agora + 3600,
  }))
  const chave = await crypto.subtle.importKey(
    'pkcs8', pemParaBytes(conta.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'],
  )
  const assinatura = base64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chave, new TextEncoder().encode(`${cabecalho}.${corpo}`)))

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${cabecalho}.${corpo}.${assinatura}`,
    }),
  })
  const dados = await resp.json()
  if (!resp.ok || !dados.access_token) throw new Error(`OAuth do Google falhou (${resp.status})`)
  tokenCache = { valor: dados.access_token, ate: Date.now() + (dados.expires_in || 3600) * 1000 }
  return tokenCache.valor
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return falha('metodo', 'Método não permitido', 405)

  try {
    const tokenUsuario = tokenDaRequisicao(req)
    if (!tokenUsuario) return falha('sem_login', 'Não autenticado', 401)
    const { data: { user }, error: authError } = await supabase.auth.getUser(tokenUsuario)
    if (authError || !user) return falha('sem_login', 'Não autenticado', 401)

    const { jogo, produto, token, ja_entregue } = await req.json().catch(() => ({}))
    if (!ehJogoWeb(jogo)) return falha('jogo_invalido', 'Jogo inválido')
    const item = produtoDoCatalogo(jogo, produto)
    if (!item) return falha('produto_invalido', 'Produto inválido')
    if (typeof token !== 'string' || token.length < 10 || token.length > 4096) return falha('token_invalido', 'Token inválido')
    if (!PACOTE[jogo]) return falha('nao_configurado', 'Pacote da Play não configurado', 503)

    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(PACOTE[jogo])}`
      + `/purchases/products/${encodeURIComponent(item.produto)}/tokens/${encodeURIComponent(token)}`
    const resp = await fetch(url, { headers: { Authorization: `Bearer ${await tokenGoogle()}` } })
    if (resp.status === 404 || resp.status === 410) return falha('compra_nao_encontrada', 'Compra não encontrada na Play')
    if (!resp.ok) return falha('play', `Play respondeu ${resp.status}`, 502)
    const compra = await resp.json()

    // purchaseState: 0 comprado, 1 cancelado, 2 pendente
    if (compra.purchaseState !== 0) return falha('nao_paga', 'Compra não está paga')
    if (compra.obfuscatedExternalAccountId && compra.obfuscatedExternalAccountId !== user.id) {
      return falha('outra_conta', 'Compra feita por outra conta')
    }

    const referencia = `play:${compra.orderId || token}`
    const { error } = await supabase.from('jogo_compras').upsert({
      user_id: user.id,
      jogo,
      variante: 'gratis',
      produto: item.produto,
      quantidade: Number(compra.quantity) > 0 ? Number(compra.quantity) : item.quantidade,
      origem: 'play',
      referencia,
      valor_centavos: null,   // purchases.products.get não traz o preço pago
      moeda: null,            // idem (regionCode é o país, não a moeda)
      entregue_em: ja_entregue === true ? new Date().toISOString() : null,
    }, { onConflict: 'referencia', ignoreDuplicates: true })
    if (error) throw error

    return json({ ok: true, referencia })
  } catch (err) {
    console.error('[jogo-play-verificar]', err?.message)
    return falha('erro', err?.message || 'Erro', 400)
  }
})
