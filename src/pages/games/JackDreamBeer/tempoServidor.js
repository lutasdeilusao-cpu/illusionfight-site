export const TABELA_SAVES = 'jack_dream_beer_saves'

export async function agoraDoServidor(supabase, alternativa = Date.now) {
  try {
    const url = new URL(`${supabase.supabaseUrl.replace(/\/$/, '')}/rest/v1/${TABELA_SAVES}`)
    url.search = new URLSearchParams({ select: 'clock_at', limit: '0' })
    // O fetch autenticado do cliente preserva os cabeçalhos que o PostgREST JS descarta.
    const resposta = await supabase.fetch(url.toString(), {
      method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout?.(5000),
    })
    const agora = Date.parse(resposta.headers.get('Date'))
    if (resposta.ok && Number.isFinite(agora)) return agora
  } catch {
    // Sem conexão, usa a referência disponível no aparelho.
  }
  return alternativa()
}

export function criarRelogioServidor(agoraServidor) {
  const agoraLocal = Date.now()
  const deslocamento = agoraServidor - agoraLocal
  const inicio = performance.now()
  // O relógio monotônico preserva a referência mesmo se a hora do aparelho mudar.
  return () => agoraLocal + deslocamento + (performance.now() - inicio)
}
