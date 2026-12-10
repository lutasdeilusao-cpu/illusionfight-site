import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useLanguage } from '../../../../../context/LanguageContext'
import { useAuth } from '../../../../../context/AuthContext'
import useGanguesTeclado from '../../hooks/useGanguesTeclado'
import { trackEvent } from '../../../../../lib/analytics'
import { jaConvidouNestaSessao, marcarConviteSessao } from '../../../../../lib/conviteSessao'
import './GanguesAvisoConta.css'

const CHAVE = 'ldi-gangues-aviso-conta'

/* Interior com ponto de descanso = birosca (na Feira, a pensão). */
export function ehBirosca(cena, interiorId) {
  const int = cena?.interiores?.[interiorId]
  return Boolean(int?.comodos?.some(c => c.pois?.some(p => (p.poi || cena.pois?.find(x => x.id === p.ref))?.tipo === 'descanso')))
}

/* Quem joga sem conta guarda a gangue só no navegador: oferece conta (que
   leva a gangue junto, ver store/ganguesConvidado.js) ao entrar numa birosca
   OU depois de 90 s na rua — só pra quem já está jogando de verdade.
   Uma vez por aba. */
const MS_NA_RUA = 90 * 1000 // era 3 min; 10/12 tarde: 37% de clique, muita gente saía antes
export default function GanguesAvisoConta({ ativo }) {
  const { t } = useLanguage()
  const { user, carregando } = useAuth()
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)

  useEffect(() => {
    if (!ativo || carregando || user) return
    try { if (sessionStorage.getItem(CHAVE)) return } catch { /* segue */ }
    if (jaConvidouNestaSessao()) return
    setAberto(true)
  }, [ativo, carregando, user])

  useEffect(() => {
    if (carregando || user) return
    const timer = setTimeout(() => {
      try { if (sessionStorage.getItem(CHAVE)) return } catch { /* segue */ }
      if (jaConvidouNestaSessao()) return
      setAberto(true)
    }, MS_NA_RUA)
    return () => clearTimeout(timer)
  }, [carregando, user])

  useEffect(() => { if (!aberto) return; marcarConviteSessao('gangues_jogo'); trackEvent('signup_prompt_view', { placement: 'gangues_jogo' }) }, [aberto])

  const fechar = () => {
    try { sessionStorage.setItem(CHAVE, '1') } catch { /* sem storage */ }
    setAberto(false)
  }
  const criar = () => { trackEvent('signup_cta_click', { placement: 'gangues_jogo' }); fechar(); navigate('/cadastro') }

  // Enter aperta o botão selecionado (useGanguesTeclado deixa o seletor mandar); Esc é "agora não".
  // O seletor nasce no "Agora não": o aviso aparece no meio do jogo (entrou na
  // birosca), e um Enter apertado no embalo não pode tirar o convidado do jogo.
  useGanguesTeclado({ escape: fechar }, aberto, 1)

  if (!aberto) return null
  return createPortal(
    <div className="gang-aviso-conta" onClick={fechar}>
      <motion.div className="gang-aviso-conta__card gk-painel" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={e => e.stopPropagation()}>
        <p className="gang-aviso-conta__titulo">{t('games.gangues.aviso_conta.titulo')}</p>
        <p className="gang-aviso-conta__texto">{t('games.gangues.aviso_conta.texto')}</p>
        <button className="gk-botao is-principal gang-aviso-conta__btn" onClick={criar}>{t('games.gangues.aviso_conta.criar')}</button>
        <button className="gk-botao gang-aviso-conta__depois" data-nav-inicio="" onClick={fechar}>{t('games.gangues.aviso_conta.depois')}</button>
      </motion.div>
    </div>,
    document.body,
  )
}
