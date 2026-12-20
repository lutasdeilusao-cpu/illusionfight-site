import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { refDoJogo } from './afiliados'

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

export async function abrirCheckoutCreem(slug, oferta, locale) {
  const ref = refDoJogo(slug)
  const {data,error} = await supabase.functions.invoke('store',{body:{action:'checkout',locale,slug,...oferta,...(ref ? { ref } : {})}})
  return error ? {erro:error.message} : data
}

/** Jogos da conta (store_posse). Com `esperar`, consulta de novo até o jogo chegar. */
export function usePosse(userId, esperar = null) {
  const [posse, setPosse] = useState([])
  useEffect(() => {
    if (!userId) { setPosse([]); return }
    let ativo = true, timer = null, tentativas = 0
    const carregar = async () => {
      const { data, error } = await supabase.from('store_posse').select('jogo_slug, status, criado_em,user_id').eq('user_id', userId)
      if (!ativo) return
      if (error) console.warn('[LDI Store] posse', error.message)
      const lista = data || []
      setPosse(lista)
      if (esperar && !lista.some(p => p.jogo_slug === esperar && p.status === 'ativa') && ++tentativas < 30) timer = setTimeout(carregar, 2000)
    }
    carregar()
    return () => { ativo = false; clearTimeout(timer) }
  }, [userId, esperar])
  return posse.filter(p => p.user_id === userId)
}

/** Pedidos do parceiro, atualizados ao vivo pelo Realtime (o RLS filtra). */
export function usePedidosAoVivo(userId, inicio) {
  const [estado, setEstado] = useState({ pedidos: [], carregando: true })
  const [revisao, atualizar] = useState(0)
  useEffect(() => {
    if (!userId) return
    let ativo = true, versao = 0
    const carregar = async () => {
      const atual = ++versao
      const pedidos = []
      // Ordenação estável quando duas compras chegam no mesmo instante.
      for (let de = 0; ativo && atual === versao; de += 500) {
        const { data, error } = await supabase.from('store_pedidos')
          .select('id,criado_em,jogo_slug,parceiro_id,modo,moeda,status,pais,bruto_centavos,imposto_centavos,taxa_centavos,ldi_centavos,parceiro_centavos,creator_centavos,creator_percentual,afiliado_id')
          .eq('parceiro_id', userId).gte('criado_em', inicio)
          .order('criado_em', { ascending: false }).order('id').range(de, de + 499)
        if (!ativo || atual !== versao) return
        if (error) { setEstado({ pedidos: [], erro: true }); return }
        pedidos.push(...data)
        if (data.length < 500) break
      }
      if (ativo && atual === versao) setEstado({ pedidos })
    }
    carregar()
    const canal = supabase.channel('store-pedidos-' + userId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_pedidos', filter: 'parceiro_id=eq.' + userId }, carregar)
      .subscribe(status => { if (status === 'SUBSCRIBED') carregar() })
    window.addEventListener('focus', carregar)
    return () => {
      ativo = false
      window.removeEventListener('focus', carregar)
      supabase.removeChannel(canal)
    }
  }, [userId, inicio, revisao])
  return { ...estado, carregando: Boolean(userId && estado.carregando), tentar: () => atualizar(n => n + 1) }
}
