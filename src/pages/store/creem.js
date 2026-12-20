// Creem de verdade (modo de teste por enquanto): checkout pela RPC
// store_criar_checkout, posse gravada pela RPC creem_webhook (migration 074), vendas ao vivo no painel.
// Plano em docs/agentes/LOJA_LDI.md. Jogo sem produto no Creem segue simulado.
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

let cacheSlugs = null

/** Slugs publicados que já têm produto no Creem (checkout real). */
export function useCheckoutReal() {
  const [slugs, setSlugs] = useState(cacheSlugs || new Set())
  useEffect(() => {
    if (cacheSlugs) return
    let ativo = true
    supabase.from('store_jogos').select('slug').eq('status', 'publicado').not('creem_product_id', 'is', null)
      .then(({ data, error }) => {
        if (error) { console.warn('[LDI Store] checkout real', error.message); return }
        cacheSlugs = new Set((data || []).map(l => l.slug))
        if (ativo) setSlugs(cacheSlugs)
      })
    return () => { ativo = false }
  }, [])
  return slugs
}

/** Cria o checkout no Creem (RPC store_criar_checkout, migration 074) e devolve a URL (ou { erro }). */
export async function abrirCheckoutCreem(slug) {
  const { data, error } = await supabase.rpc('store_criar_checkout', { p_slug: slug })
  if (error || !data) {
    console.warn('[LDI Store] store_criar_checkout', error?.message)
    return { erro: error?.message || 'erro' }
  }
  return { url: data }
}

/** Jogos da conta (store_posse). Com `esperar`, consulta de novo até o jogo chegar. */
export function usePosse(userId, esperar = null) {
  const [posse, setPosse] = useState([])
  useEffect(() => {
    if (!userId) { setPosse([]); return }
    let ativo = true, timer = null, tentativas = 0
    const carregar = async () => {
      const { data, error } = await supabase.from('store_posse').select('jogo_slug, status, criado_em').eq('user_id', userId)
      if (!ativo) return
      if (error) console.warn('[LDI Store] posse', error.message)
      const lista = data || []
      setPosse(lista)
      if (esperar && !lista.some(p => p.jogo_slug === esperar && p.status === 'ativa') && ++tentativas < 30) timer = setTimeout(carregar, 2000)
    }
    carregar()
    return () => { ativo = false; clearTimeout(timer) }
  }, [userId, esperar])
  return posse
}

/** Pedidos do parceiro, atualizados ao vivo pelo Realtime (o RLS filtra). */
export function usePedidosAoVivo(userId, aoMudar) {
  const [pedidos, setPedidos] = useState([])
  useEffect(() => {
    if (!userId) return
    let ativo = true
    const carregar = () => supabase.from('store_pedidos').select('*').eq('parceiro_id', userId)
      .order('criado_em', { ascending: false }).limit(50)
      .then(({ data }) => { if (ativo) setPedidos(data || []) })
    carregar()
    const canal = supabase.channel(`store-pedidos-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_pedidos', filter: `parceiro_id=eq.${userId}` }, () => {
        carregar()
        aoMudar?.()
      })
      .subscribe()
    return () => { ativo = false; supabase.removeChannel(canal) }
  }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps
  return pedidos
}
