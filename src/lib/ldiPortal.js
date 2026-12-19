/* ══════════════════════════════════════════════════════════════
   Ponte entre a build WebGL (Unity) de um jogo LDI e o portal.

   A página /jogar/:jogo cria window.LDIPortal ANTES de carregar o
   loader da Unity; o plugin Assets/Plugins/WebGL/LDIPortal.jslib de
   cada jogo lê esse objeto. Formato fixado no contrato
   (docs/agentes/JOGOS_WEB.md):

     versao, jogo, variante, usuario {id, nome},
     saves {chave: texto}         (já baixados: leitura síncrona)
     salvar(chave, texto)         (cache + nuvem com debounce; não bloqueia)
     apagar(chave)
     catalogo()                   Promise<[{produto, nome, preco_texto, preco_centavos, moeda}]>
     comprar(produto)             Promise<{ok, motivo?}>  (abre o checkout do Stripe noutra aba)
     entregas()                   Promise<[{id, produto, quantidade}]>
     confirmarEntrega(id)         Promise<{ok}>
     aoVoltarDoCheckout(fn)

   Saves: tabela jogo_saves (migration 071), uma linha por chave.
   Compras: Edge Function jogo-checkout; entrega pelas RPCs
   jogo_entregas / jogo_confirmar_entrega.
   ══════════════════════════════════════════════════════════════ */
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase'
import { assertExternalPurchasesAllowed } from './runtimePlatform'
import { CATALOGO_JOGOS_WEB, MOEDA_JOGOS_WEB, produtoAVenda } from '../data/jogosWebCatalogo'

export const LDI_PORTAL_VERSAO = 1

const ESPERA_SALVAR_MS = 1500      // debounce: junta gravações seguidas
const ESPERA_MAXIMA_MS = 10000     // gravação contínua sobe pelo menos a cada 10 s
const CHECKOUT_VALE_MS = 30 * 60 * 1000
const CANAL_CHECKOUT = 'ldi-jogos-checkout'
const LIMITE_KEEPALIVE = 60 * 1024 // fetch keepalive aceita até 64 KB no total
const LOCALE_NUMERO = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }

// Mesma chave que o cliente do Supabase usa no localStorage (ver lib/supabase.js):
// na saída da página não dá tempo de pedir o token de forma assíncrona.
const CHAVE_SESSAO = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
function tokenGuardado() {
  try { return JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null')?.access_token || null } catch { return null }
}

// Erro de Edge Function: o corpo traz { error, motivo }.
async function motivoDoErro(error) {
  try {
    const corpo = await error?.context?.json?.()
    if (corpo?.motivo) return corpo.motivo
  } catch { /* corpo não é JSON */ }
  return 'erro'
}

/** Endereço assinado da build (Edge Function jogo-build). */
export async function pedirBuild(jogo, variante) {
  const { data, error } = await supabase.functions.invoke('jogo-build', { body: { jogo, variante } })
  if (error) {
    const e = new Error('jogo-build falhou')
    e.motivo = await motivoDoErro(error)
    throw e
  }
  return data
}

/** Saves da nuvem desta conta para o jogo/variante, como { chave: texto }. */
export async function carregarSaves(jogo, variante, userId) {
  const { data, error } = await supabase
    .from('jogo_saves')
    .select('chave, texto')
    .eq('user_id', userId)
    .eq('jogo', jogo)
    .eq('variante', variante)
  if (error) throw error
  const saves = {}
  for (const linha of data || []) saves[linha.chave] = linha.texto
  return saves
}

/** Avisa a aba do jogo que o checkout terminou (página de volta do Stripe). */
export function avisarFimDoCheckout(jogo, resultado) {
  try {
    const canal = new BroadcastChannel(CANAL_CHECKOUT)
    canal.postMessage({ jogo, resultado })
    canal.close()
  } catch { /* navegador sem BroadcastChannel: a aba do jogo pega pelo foco */ }
}

/**
 * Cria window.LDIPortal.
 * opcoes:
 *   jogo, variante, usuario {id, nome}, saves {chave: texto}, locale
 *   pedirClique(url)  → Promise<boolean>: o navegador bloqueou a aba nova; a
 *                       página mostra um botão e resolve true se abriu.
 *   textoAbrindo      → texto da aba em branco enquanto o checkout carrega.
 *   aoEstadoSalvar(estado) → 'salvando' | 'salvo' | 'erro' (indicador opcional)
 * Devolve { portal, encerrar() }.
 */
export function criarLDIPortal(opcoes) {
  const { jogo, variante, usuario, locale = 'pt', pedirClique, textoAbrindo = '…', aoEstadoSalvar } = opcoes
  const saves = { ...(opcoes.saves || {}) }

  // ── Saves ───────────────────────────────────────────────────────
  const pendentes = new Map()   // chave → texto (null = apagar)
  let timer = null
  let primeiroPendente = 0
  let gravando = false
  let falhas = 0
  let encerrado = false

  const estado = (e) => { try { aoEstadoSalvar?.(e) } catch { /* indicador é opcional */ } }

  function agendar(ms = ESPERA_SALVAR_MS) {
    if (encerrado) return
    clearTimeout(timer)
    if (!primeiroPendente) primeiroPendente = Date.now()
    const restante = ESPERA_MAXIMA_MS - (Date.now() - primeiroPendente)
    timer = setTimeout(gravar, Math.max(0, Math.min(ms, restante)))
  }

  function separar(lote) {
    const linhas = []
    const apagar = []
    for (const [chave, texto] of lote) {
      if (texto === null) apagar.push(chave)
      else linhas.push({ user_id: usuario.id, jogo, variante, chave, texto })
    }
    return { linhas, apagar }
  }

  async function gravar() {
    clearTimeout(timer)
    timer = null
    if (gravando) { agendar(); return }
    if (!pendentes.size) { primeiroPendente = 0; return }
    gravando = true
    const lote = new Map(pendentes)
    pendentes.clear()
    primeiroPendente = 0
    estado('salvando')
    try {
      const { linhas, apagar } = separar(lote)
      if (linhas.length) {
        const { error } = await supabase.from('jogo_saves').upsert(linhas, { onConflict: 'user_id,jogo,variante,chave' })
        if (error) throw error
      }
      if (apagar.length) {
        const { error } = await supabase.from('jogo_saves').delete()
          .eq('user_id', usuario.id).eq('jogo', jogo).eq('variante', variante).in('chave', apagar)
        if (error) throw error
      }
      falhas = 0
      estado('salvo')
    } catch (err) {
      console.error('[LDIPortal] falha ao salvar na nuvem:', err?.message || err)
      // Devolve o lote sem passar por cima do que chegou durante a gravação.
      for (const [chave, texto] of lote) if (!pendentes.has(chave)) pendentes.set(chave, texto)
      falhas++
      estado('erro')
    } finally {
      gravando = false
    }
    if (pendentes.size) agendar(falhas ? Math.min(60000, 2000 * 2 ** (falhas - 1)) : ESPERA_SALVAR_MS)
  }

  // Página saindo (aba fechando, app indo pro fundo): sobe o que falta na hora,
  // síncrono e com keepalive (termina mesmo com a página fechada).
  function gravarSaindo() {
    if (!pendentes.size) return
    const token = tokenGuardado()
    if (!token) return
    const { linhas, apagar } = separar(pendentes)
    const cabecalhos = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    if (linhas.length) {
      const corpo = JSON.stringify(linhas)
      fetch(`${SUPABASE_URL}/rest/v1/jogo_saves?on_conflict=user_id,jogo,variante,chave`, {
        method: 'POST',
        keepalive: corpo.length < LIMITE_KEEPALIVE,
        headers: { ...cabecalhos, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: corpo,
      }).catch(() => {})
    }
    if (apagar.length) {
      const lista = apagar.map(c => `"${c.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`).join(',')
      const filtro = `user_id=eq.${usuario.id}&jogo=eq.${encodeURIComponent(jogo)}&variante=eq.${variante}&chave=in.(${encodeURIComponent(lista)})`
      fetch(`${SUPABASE_URL}/rest/v1/jogo_saves?${filtro}`, { method: 'DELETE', keepalive: true, headers: cabecalhos }).catch(() => {})
    }
    // Se a página continuar viva (só foi pro fundo), a gravação normal confirma depois.
  }

  // ── Volta do checkout ───────────────────────────────────────────
  const aoVoltar = new Set()
  let checkoutAte = 0
  let ultimoAviso = 0

  function avisarVolta(forcar = false) {
    if (!forcar && Date.now() > checkoutAte) return
    if (Date.now() - ultimoAviso < 1500) return
    ultimoAviso = Date.now()
    for (const fn of aoVoltar) {
      try { fn() } catch (err) { console.error('[LDIPortal] aoVoltarDoCheckout:', err) }
    }
  }

  const aoFocar = () => avisarVolta()
  const aoMudarVisibilidade = () => {
    if (document.visibilityState === 'visible') avisarVolta()
    else gravarSaindo()
  }
  const aoSair = () => gravarSaindo()
  window.addEventListener('focus', aoFocar)
  window.addEventListener('pagehide', aoSair)
  document.addEventListener('visibilitychange', aoMudarVisibilidade)

  let canal = null
  try {
    canal = new BroadcastChannel(CANAL_CHECKOUT)
    canal.onmessage = (ev) => { if (ev?.data?.jogo === jogo) avisarVolta(true) }
  } catch { /* sem BroadcastChannel: fica o foco */ }

  // ── Loja ────────────────────────────────────────────────────────
  const itensDaLoja = () => (variante === 'gratis' ? (CATALOGO_JOGOS_WEB[jogo] || []).filter(i => produtoAVenda(i)) : [])

  async function abrirCheckout(produto) {
    if (variante !== 'gratis') return { ok: false, motivo: 'variante_sem_loja' }
    try { assertExternalPurchasesAllowed() } catch { return { ok: false, motivo: 'indisponivel' } }
    if (!itensDaLoja().some(i => i.produto === produto)) return { ok: false, motivo: 'produto_invalido' }

    // A aba abre JÁ (ainda dentro do toque/clique do jogador) e recebe o
    // endereço quando o servidor responder; senão o navegador bloqueia.
    let aba = null
    try { aba = window.open('about:blank', '_blank') } catch { aba = null }
    if (aba) {
      try {
        aba.opener = null
        aba.document.title = textoAbrindo
        aba.document.body.textContent = textoAbrindo
      } catch { /* aba já noutro endereço */ }
    }

    const { data, error } = await supabase.functions.invoke('jogo-checkout', { body: { jogo, produto, locale } })
    if (error || !data?.url) {
      try { aba?.close() } catch { /* ignora */ }
      return { ok: false, motivo: error ? await motivoDoErro(error) : 'erro' }
    }

    checkoutAte = Date.now() + CHECKOUT_VALE_MS
    if (aba && !aba.closed) {
      aba.location.href = data.url
      return { ok: true }
    }
    const abriu = pedirClique ? await pedirClique(data.url) : false
    return abriu ? { ok: true } : { ok: false, motivo: 'popup_bloqueado' }
  }

  // ── O objeto do contrato ────────────────────────────────────────
  const portal = {
    versao: LDI_PORTAL_VERSAO,
    jogo,
    variante,
    usuario: { id: usuario.id, nome: usuario.nome || '' },
    saves,

    salvar(chave, texto) {
      if (encerrado || typeof chave !== 'string' || !chave) return
      const valor = typeof texto === 'string' ? texto : String(texto ?? '')
      saves[chave] = valor
      pendentes.set(chave, valor)
      agendar()
    },

    apagar(chave) {
      if (encerrado || typeof chave !== 'string' || !chave) return
      delete saves[chave]
      pendentes.set(chave, null)
      agendar()
    },

    async catalogo() {
      const formato = new Intl.NumberFormat(LOCALE_NUMERO[locale] || 'pt-BR', { style: 'currency', currency: MOEDA_JOGOS_WEB })
      return itensDaLoja().map(i => ({
        produto: i.produto,
        nome: i.nome[locale] || i.nome.pt,
        // espaço comum no lugar do espaço fixo do Intl: fonte do jogo pode não ter o glifo
        preco_texto: formato.format(i.centavos / 100).replace(/[\u00a0\u202f]/g, ' '),
        preco_centavos: i.centavos,
        moeda: MOEDA_JOGOS_WEB,
      }))
    },

    async comprar(produto) {
      try {
        return await abrirCheckout(produto)
      } catch (err) {
        console.error('[LDIPortal] comprar:', err)
        return { ok: false, motivo: 'erro' }
      }
    },

    async entregas() {
      const { data, error } = await supabase.rpc('jogo_entregas', { p_jogo: jogo, p_variante: variante })
      if (error) {
        console.error('[LDIPortal] entregas:', error.message)
        return []
      }
      return (data || []).map(l => ({ id: l.id, produto: l.produto, quantidade: l.quantidade }))
    },

    async confirmarEntrega(id) {
      const { data, error } = await supabase.rpc('jogo_confirmar_entrega', { p_id: id })
      if (error) {
        console.error('[LDIPortal] confirmarEntrega:', error.message)
        return { ok: false }
      }
      return { ok: data?.ok === true }
    },

    aoVoltarDoCheckout(fn) {
      if (typeof fn !== 'function') return () => {}
      aoVoltar.add(fn)
      return () => aoVoltar.delete(fn)
    },
  }

  window.LDIPortal = portal

  async function encerrar() {
    if (encerrado) return
    window.removeEventListener('focus', aoFocar)
    window.removeEventListener('pagehide', aoSair)
    document.removeEventListener('visibilitychange', aoMudarVisibilidade)
    try { canal?.close() } catch { /* ignora */ }
    aoVoltar.clear()
    await gravar()
    if (pendentes.size) gravarSaindo()
    encerrado = true
    clearTimeout(timer)
    if (window.LDIPortal === portal) delete window.LDIPortal
  }

  return { portal, encerrar }
}

/** Carrega o loader da Unity (uma tag <script>); resolve quando createUnityInstance existir. */
export function carregarScript(url) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = url
    tag.async = true
    tag.dataset.ldiJogo = '1'
    tag.onload = () => resolve(tag)
    tag.onerror = () => { tag.remove(); reject(new Error('loader da Unity não carregou')) }
    document.body.appendChild(tag)
  })
}
