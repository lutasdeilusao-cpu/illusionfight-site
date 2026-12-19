// jogo-build — devolve o endereço assinado da build WebGL de um jogo LDI.
// Entrada (logado): { jogo: 'tama' | 'lendas', variante: 'gratis' | 'premium' }
// Nível (mesma regra de src/lib/releaseAccess.js): logado = 'conta' joga a
// grátis; subscription_status active/trialing = 'elite' joga as duas.
// Saída: { base, versao, compressao, expira, arquivos: { loader, data, framework, wasm }, streamingAssets }
//   base = <JOGOS_WORKER_URL>/<exp>/<assinatura>/<jogo>/<variante>/<versao>
//   arquivo final = `${base}/${arquivos.x}`
// A assinatura é HMAC-SHA256(JOGOS_HMAC_SEGREDO, `${jogo}/${variante}/${exp}`)
// em base64url; o Worker workers/ldi-jogos confere com o mesmo segredo.
//
// Secrets: JOGOS_WORKER_URL (sem barra no fim), JOGOS_HMAC_SEGREDO.
// Opcionais: JOGOS_VALIDADE_MIN_HORAS (padrão 6), JOGOS_JANELA_HORAS (padrão 24).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { CORS, ehJogoWeb, json, tokenDaRequisicao } from '../_shared/jogosCatalogo.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
)

const WORKER_URL = (Deno.env.get('JOGOS_WORKER_URL') || '').replace(/\/+$/, '')
const SEGREDO = Deno.env.get('JOGOS_HMAC_SEGREDO') || ''
const HORA = 3600
const VALIDADE_MIN = Math.max(1, Number(Deno.env.get('JOGOS_VALIDADE_MIN_HORAS')) || 6) * HORA
const JANELA = Math.max(1, Number(Deno.env.get('JOGOS_JANELA_HORAS')) || 24) * HORA

const VARIANTES = new Set(['gratis', 'premium'])
const ASSINATURA_ATIVA = new Set(['active', 'trialing'])
const SEGMENTO = /^[A-Za-z0-9._-]+$/

function falha(motivo: string, mensagem: string, status = 400) {
  return json({ error: mensagem, motivo }, status)
}

function base64url(bytes: ArrayBuffer) {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function assinar(mensagem: string) {
  const chave = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(SEGREDO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  return base64url(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(mensagem)))
}

// O link vale no mínimo VALIDADE_MIN e termina numa borda fixa da JANELA
// (padrão: meia-noite UTC). Assim o endereço é o mesmo o dia inteiro e o
// navegador reaproveita do cache os arquivos grandes (o cache é por endereço).
function expiracao(agora = Math.floor(Date.now() / 1000)) {
  return Math.ceil((agora + VALIDADE_MIN) / JANELA) * JANELA
}

// "tama.wasm.br" ou "Build/tama.wasm.br" → "Build/tama.wasm.br"
function caminhoNaBuild(nome: unknown): string | null {
  if (typeof nome !== 'string' || !nome) return null
  const caminho = nome.includes('/') ? nome.replace(/^\/+/, '') : `Build/${nome}`
  return caminho.split('/').every(p => SEGMENTO.test(p) && p !== '.' && p !== '..') ? caminho : null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return falha('metodo', 'Método não permitido', 405)

  try {
    if (!WORKER_URL || !SEGREDO) return falha('nao_configurado', 'Jogos web ainda não configurados', 503)

    const token = tokenDaRequisicao(req)
    if (!token) return falha('sem_login', 'Não autenticado', 401)
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) return falha('sem_login', 'Não autenticado', 401)

    const { jogo, variante } = await req.json().catch(() => ({}))
    if (!ehJogoWeb(jogo)) return falha('jogo_invalido', 'Jogo inválido')
    if (!VARIANTES.has(variante)) return falha('variante_invalida', 'Variante inválida')

    if (variante === 'premium') {
      const { data: perfil } = await supabase
        .from('profiles')
        .select('subscription_status')
        .eq('id', user.id)
        .maybeSingle()
      const status = typeof perfil?.subscription_status === 'string' ? perfil.subscription_status.toLowerCase() : ''
      if (!ASSINATURA_ATIVA.has(status)) return falha('so_assinante', 'Versão só para assinantes', 403)
    }

    const resp = await fetch(`${WORKER_URL}/${jogo}/${variante}/atual.json`, { headers: { Accept: 'application/json' } })
    if (resp.status === 404) return falha('sem_build', 'Ainda não há build publicada', 404)
    if (!resp.ok) return falha('worker', `Worker respondeu ${resp.status}`, 502)
    const atual = await resp.json()

    const versao = typeof atual?.versao === 'string' && SEGMENTO.test(atual.versao) ? atual.versao : null
    const arquivos = {
      loader: caminhoNaBuild(atual?.loader),
      data: caminhoNaBuild(atual?.data),
      framework: caminhoNaBuild(atual?.framework),
      wasm: caminhoNaBuild(atual?.wasm),
    }
    if (!versao || Object.values(arquivos).some(v => !v)) return falha('atual_invalido', 'atual.json inválido', 502)

    const exp = expiracao()
    const assinatura = await assinar(`${jogo}/${variante}/${exp}`)
    const base = `${WORKER_URL}/${exp}/${assinatura}/${jogo}/${variante}/${versao}`

    return json({
      base,
      versao,
      compressao: typeof atual?.compressao === 'string' ? atual.compressao : null,
      expira: new Date(exp * 1000).toISOString(),
      arquivos,
      streamingAssets: `${base}/StreamingAssets`,
    })
  } catch (err) {
    console.error('[jogo-build]', err?.message)
    return falha('erro', err?.message || 'Erro', 400)
  }
})
