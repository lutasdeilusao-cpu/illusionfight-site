import { lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import { LOJA_FECHADA, NA_LOJA } from '../../lib/storeHost'
import { useAcessoLoja } from './acessoLoja'

const StoreEmBreve = lazy(() => import('./StoreEmBreve'))
// Abertas mesmo com a loja fechada: entrar (com recuperação de senha) e os textos legais.
const ABERTAS = /^\/(login|termos|privacidade)\/?$/

// Portão da loja fechada. Só existe no subdomínio e só com LOJA_FECHADA ligado.
export default function PortaoLoja({ children }) {
  if (!NA_LOJA || !LOJA_FECHADA) return children
  return <Portao>{children}</Portao>
}

function Portao({ children }) {
  const { pathname } = useLocation()
  const acesso = useAcessoLoja()
  if (ABERTAS.test(pathname)) return children
  if (acesso === 'carregando') return <div className="route-loading" aria-hidden="true" />
  if (acesso === 'fora') return <Suspense fallback={null}><StoreEmBreve /></Suspense>
  return children
}
