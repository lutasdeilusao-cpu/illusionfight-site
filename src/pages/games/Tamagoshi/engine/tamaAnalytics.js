import { platform } from '../../../../platform'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../../../lib/supabase'
import { TAMA_VERSION } from '../../../../config/version'

// Estatísticas de uso do app nativo: só roda no Android/iOS, nunca no site.
// Sem dado pessoal: install_id é um UUID aleatório do 1º uso, sem ligação com conta ou aparelho.
// Eventos vão em lote para a tabela public.app_events (INSERT anônimo).

const CHAVE_INSTALL = 'ldi_tama_install_id'
const FLUSH_MS = 30_000
const SESSAO_NOVA_APOS_MS = 30 * 60 * 1000
const MAX_FILA = 200
const MAX_LOTE = 50

let ativo = true
let iniciado = false
let fila = []
let enviando = false
let installId = null
let sessionId = null
let sessaoInicio = 0
let pausadoEm = 0

const nativo = () => platform.isNative

function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

function lerInstallId() {
  try {
    let id = localStorage.getItem(CHAVE_INSTALL)
    if (!id) {
      id = uuid()
      localStorage.setItem(CHAVE_INSTALL, id)
    }
    return id
  } catch {
    return uuid()
  }
}

function idiomaAtual() {
  let l = ''
  try { l = localStorage.getItem('ldi-locale') || '' } catch { /* sem storage */ }
  l = (l || navigator.language || 'pt').slice(0, 2).toLowerCase()
  return ['pt', 'en', 'es'].includes(l) ? l : 'en'
}

// Só números, booleanos e textos curtos de lista fechada (ids de pet, ação, jogo); nada de texto livre.
function limpar(params) {
  const out = {}
  for (const [k, v] of Object.entries(params || {})) {
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
    else if (typeof v === 'boolean') out[k] = v
    else if (typeof v === 'string') out[k] = v.slice(0, 40)
  }
  return out
}

function novaSessao() {
  sessionId = uuid()
  sessaoInicio = Date.now()
}

export function trackTama(event, params) {
  if (!nativo() || !ativo || !iniciado) return
  fila.push({
    app: 'tama',
    app_version: TAMA_VERSION,
    platform: platform.isIOS ? 'ios' : 'android',
    install_id: installId,
    session_id: sessionId,
    event,
    params: limpar(params),
    locale: idiomaAtual(),
    created_at: new Date().toISOString(),
  })
  if (fila.length > MAX_FILA) fila = fila.slice(-MAX_FILA)
}

export async function flushTama() {
  if (!nativo() || enviando || !fila.length) return
  enviando = true
  const lote = fila.slice(0, MAX_LOTE)
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/app_events`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(lote),
    })
    // Rede fora: mantém na fila. Recusa do servidor (4xx): descarta o lote pra não travar a fila.
    if (res.ok || (res.status >= 400 && res.status < 500)) fila = fila.slice(lote.length)
  } catch { /* sem rede: tenta no próximo ciclo */ }
  enviando = false
}

export function definirTamaAnalyticsAtivo(valor) {
  ativo = valor !== false
  if (!ativo) fila = []
}

function fecharSessao() {
  trackTama('session_end', { duracao_s: Math.round((Date.now() - sessaoInicio) / 1000) })
  flushTama()
}

// Chamar uma vez na montagem do jogo; devolve a função que desfaz tudo.
export function iniciarTamaAnalytics({ ativoInicial = true } = {}) {
  if (!nativo() || iniciado) return () => {}
  ativo = ativoInicial !== false
  installId = lerInstallId()
  novaSessao()
  iniciado = true
  trackTama('app_open', {})

  const timer = setInterval(flushTama, FLUSH_MS)
  const off = platform.lifecycle.onAppStateChange(({ isActive }) => {
    if (!isActive) {
      pausadoEm = Date.now()
      fecharSessao()
      return
    }
    if (pausadoEm && Date.now() - pausadoEm > SESSAO_NOVA_APOS_MS) {
      novaSessao()
      trackTama('app_open', {})
    } else {
      sessaoInicio = Date.now()
    }
    pausadoEm = 0
  })

  return () => {
    clearInterval(timer)
    off()
    iniciado = false
  }
}
