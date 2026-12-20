import { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { trackEvent, updateAnalyticsConsent } from '../lib/analytics'
import './CookieBanner.css'

export default function CookieBanner() {
  const { t } = useLanguage()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const accepted = localStorage.getItem('ldi-cookies-accepted')
    if (!accepted) setVisible(true)
  }, [])

  // Avisa as telas de altura fixa (inicial do celular) que o aviso ocupa o rodapé.
  useEffect(() => {
    document.documentElement.classList.toggle('ldi-cookie-on', visible)
    return () => document.documentElement.classList.remove('ldi-cookie-on')
  }, [visible])

  const handleAccept = () => {
    localStorage.setItem('ldi-cookies-accepted', 'true')
    updateAnalyticsConsent(true)
    trackEvent('analytics_consent_granted', { consent_source: 'cookie_banner' })
    setVisible(false)
  }

  // Recusar tem que ser tão fácil quanto aceitar (LGPD/GDPR): grava a escolha
  // e mantém a análise desligada (analytics.js só liga com 'true').
  const handleReject = () => {
    localStorage.setItem('ldi-cookies-accepted', 'false')
    updateAnalyticsConsent(false)
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="cookie-banner">
      <p className="cookie-banner-text">
        {t('cookie.text')}
      </p>
      <div className="cookie-banner-acoes">
        <button className="cookie-banner-btn cookie-banner-btn--sec" data-analytics-id="cookie_reject" onClick={handleReject}>
          {t('cookie.reject')}
        </button>
        <button className="cookie-banner-btn" data-analytics-id="cookie_accept" onClick={handleAccept}>
          {t('cookie.accept')}
        </button>
      </div>
    </div>
  )
}
