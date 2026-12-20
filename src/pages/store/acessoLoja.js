// Portão da LDI Store fechada (LOJA_FECHADA em lib/storeHost.js).
// Quem vê: admin do site ou convidado da loja (migration 078, store_acesso()).
// Quem compra (checkout de teste): só admin.
// Atenção: isto é um portão de TELA. O pacote do site continua público no
// Cloudflare; o fechamento de verdade é o Cloudflare Access (docs/ldi-store/SEGURANCA.md).
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

// Uma consulta por conta e por visita: cada botão de compra usa este hook.
let consulta = { id: null, promessa: null }
function papelDaConta(id) {
  if (consulta.id !== id) {
    // Sem a migration 078 a função não existe: o erro vira "fora", nunca "liberado".
    consulta = { id, promessa: supabase.rpc('store_acesso').then(({ data, error }) => {
      if (error) console.warn('[LDI Store] store_acesso indisponível:', error.code)
      return error ? null : data
    }) }
  }
  return consulta.promessa
}

// 'carregando' | 'admin' | 'convidado' | 'fora'
export function useAcessoLoja() {
  // adminReal ignora o "ver como usuário" do portal: senão o admin ficaria preso fora da loja.
  const { user, carregando, adminReal } = useAuth()
  const adminLocal = adminReal === true
  const [doBanco, setDoBanco] = useState({ id: null, papel: null })
  useEffect(() => {
    if (!user || adminLocal) return
    let ativo = true
    papelDaConta(user.id).then(papel => { if (ativo) setDoBanco({ id: user.id, papel }) })
    return () => { ativo = false }
  }, [user, adminLocal])
  if (carregando) return 'carregando'
  if (!user) return 'fora'
  if (adminLocal) return 'admin'
  if (doBanco.id !== user.id) return 'carregando'
  return doBanco.papel === 'admin' ? 'admin' : doBanco.papel === 'convidado' ? 'convidado' : 'fora'
}

// Aviso de "loja teste" para qualquer clique de compra de quem não é admin.
const EVENTO = 'ldi-loja-beta'
export const avisarLojaBeta = () => window.dispatchEvent(new Event(EVENTO))
export function useAvisoLojaBeta() {
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    const abrir = () => setAberto(true)
    window.addEventListener(EVENTO, abrir)
    return () => window.removeEventListener(EVENTO, abrir)
  }, [])
  return [aberto, () => setAberto(false)]
}
// true = pode seguir com a compra. false = mostrou o aviso e parou.
export function useCompraLiberada() {
  const acesso = useAcessoLoja()
  return () => {
    if (acesso === 'admin') return true
    avisarLojaBeta()
    return false
  }
}
