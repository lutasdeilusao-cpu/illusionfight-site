import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { trackEvent } from '../../lib/analytics'
import { useLanguage } from '../../context/LanguageContext'
import './ConviteConta.css'

/** Convite de conta grátis, só pra quem não tem conta: a leitura é livre; a
 *  conta grátis dá os capítulos novos antes do público e o aviso por e-mail.
 *  `placement` vai em todo evento, pra saber qual convite converte.
 *  Fim do capítulo conta a visualização ao montar (como sempre contou); nos
 *  outros lugares só conta quando metade do cartão aparece na tela (10/12/2026). */
export default function ConviteConta({ placement = 'fim_capitulo', chave = 'convite_conta' }) {
  const { t } = useLanguage()
  const ref = useRef(null)

  useEffect(() => {
    if (placement === 'fim_capitulo' || !window.IntersectionObserver) {
      console.log(`[ConviteConta] visto: ${placement}`)
      trackEvent('signup_prompt_view', { placement })
      return
    }
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return
      observador.disconnect()
      console.log(`[ConviteConta] visto: ${placement}`)
      trackEvent('signup_prompt_view', { placement })
    }, { threshold: 0.5 })
    observador.observe(ref.current)
    return () => observador.disconnect()
  }, [placement])

  return (
    <aside className={`convite-conta convite-conta--${placement}`} ref={ref}>
      <div className="convite-conta__card">
        <span className="convite-conta__eyebrow">{t(`${chave}.eyebrow`)}</span>
        <p className="convite-conta__titulo">{t(`${chave}.titulo`)}</p>
        <ul className="convite-conta__lista">
          {['item1', 'item2', 'item3'].map(k => <li key={k}>{t(`${chave}.${k}`)}</li>)}
        </ul>
        <p className="convite-conta__texto">{t(`${chave}.texto`)}</p>
        <div className="convite-conta__acoes">
          <Link to="/cadastro" className="if-btn if-btn--amber" onClick={() => trackEvent('signup_cta_click', { placement })}>{t(`${chave}.criar`)}</Link>
          <Link to="/login" className="if-btn if-btn--ghost" onClick={() => trackEvent('signup_login_click', { placement })}>{t(`${chave}.entrar`)}</Link>
        </div>
      </div>
    </aside>
  )
}
