import { Link } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { trackEvent } from '../../../../lib/analytics'
import './LerAntesCta.css'

/** "Quer ler antes?" — só pra quem não tem conta: oferece a conta grátis
 *  (15 dias antes do público). A assinatura saiu daqui enquanto não abre
 *  (Isaias, 11/12/2026: "vamos vender o produto como 100% free"; QA-07/08).
 *  Quem tem conta ou assina não vê nada. */
export default function LerAntesCta({ nivel }) {
  const { t } = useLanguage()
  if (nivel !== 'publico') return null

  return (
    <aside className="ws-ler-antes">
      <span className="ws-ler-antes__eyebrow">{t('webShard.cascata.eyebrow')}</span>
      <p className="ws-ler-antes__texto">
        {t('webShard.cascata.texto_publico')}
      </p>
      <div className="ws-ler-antes__acoes">
        <Link to="/cadastro" className="if-btn if-btn--amber" onClick={() => trackEvent('signup_cta_click', { placement: 'webtoon_ler_antes' })}>{t('webShard.cascata.criar_conta')}</Link>
      </div>
    </aside>
  )
}
