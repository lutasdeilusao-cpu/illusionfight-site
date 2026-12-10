import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { trackEvent } from '../lib/analytics'
import SocialBar from './SocialBar'
import logoCompletaPt from '../assets/images/logos/logo-completa-pt.png'
import logoCompletaEn from '../assets/images/logos/logo-completa-en.png'
import logoCompletaEs from '../assets/images/logos/logo-completa-es.png'
import './Footer.css'

// Marca completa (wordmark) — só o navbar usava logo até agora (a marca
// curta "LF"/"LDI"); o rodapé não tinha nenhuma imagem, só texto. Aqui
// entra a versão por extenso, por idioma.
const LOGO_COMPLETA = { pt: logoCompletaPt, en: logoCompletaEn, es: logoCompletaEs }

const routeMap = {
  'Histórias': '/historias/',
  'Stories': '/historias/',
  'Historias': '/historias/',
  'Apoiar o Projeto': '/assinar/',
  'Sobre o Autor': '/autor/',
  'Support the Project': '/assinar/',
  'About the Author': '/autor/',
  'Apoyar el Proyecto': '/assinar/',
  'Sobre el Autor': '/autor/',
  'Como funcionamos': '/custos/',
  'How it works': '/custos/',
  'Cómo funciona': '/custos/',
}

const externalMap = {
  'Newsletter': 'https://illusionfight.substack.com/subscribe',
}

export default function Footer({ hidden }) {
  const { t, locale } = useLanguage()
  const [openSections, setOpenSections] = useState(new Set())

  const colKeys = ['footer.columns.0', 'footer.columns.1', 'footer.columns.2']

  const toggleSection = (ci) => {
    setOpenSections(prev => {
      const next = new Set(prev)
      if (next.has(ci)) next.delete(ci); else next.add(ci)
      return next
    })
  }

  // Monta um quadro depois da página: telas em modo leitura (capa do Lendas,
  // leitor) ligam o modo no efeito delas, e sem essa espera o rodapé chegava a
  // criar o <img> da logo completa (127 KB) por um instante, baixado à toa
  // (relato de dev no LinkedIn, 10/12/2026).
  const [montado, setMontado] = useState(false)
  useEffect(() => { setMontado(true) }, [])

  if (hidden || !montado) return null

  return (
    <footer className="footer">
      <div className="container">
        <img className="footer__logo" src={LOGO_COMPLETA[locale] || LOGO_COMPLETA.pt} alt="Illusion Fight" />
        <div className="footer__grid">
          {colKeys.map((colKey, ci) => {
            const links = t(`${colKey}.links`)
            const isOpen = openSections.has(ci)
            return (
              <div key={ci} className="footer__col">
                <button className="footer__heading" onClick={() => toggleSection(ci)} aria-expanded={isOpen}>
                  {t(`${colKey}.title`)}
                  <span className={`footer__chevron${isOpen ? ' footer__chevron--open' : ''}`} />
                </button>
                <div className={`footer__list-wrap${isOpen ? ' footer__list-wrap--open' : ''}`}>
                  <ul className="footer__list">
                    {Array.isArray(links) && links.map((link, i) => {
                      const route = routeMap[link]
                      const external = externalMap[link]
                      return (
                        <li key={i}>
                          {route ? (
                            <Link to={route} onClick={() => setOpenSections(new Set())}>{link}</Link>
                          ) : external ? (
                            <a
                              href={external}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => link === 'Newsletter' && trackEvent('newsletter_click', { destination: external })}
                            >{link}</a>
                          ) : (
                            <a href="#">{link}</a>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>

        <SocialBar />

        <div className="footer__bottom">
          <p>{t('footer.copyright')}</p>
        </div>
      </div>
    </footer>
  )
}
