import { useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import './TamaPrivacidade.css'

export default function TamaPrivacidade() {
  const { t } = useLanguage()
  const { hash } = useLocation()
  const secoes = t('tamaPrivacidade.secoes')
  const lista = Array.isArray(secoes) ? secoes : []

  // Âncora (#data-deletion) precisa funcionar mesmo com a página montando depois do hash.
  useEffect(() => {
    if (!hash || !lista.length) return
    document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash, lista.length])

  return (
    <>
      <Helmet>
        <title>{t('tamaPrivacidade.metaTitulo')}</title>
        <meta name="description" content={t('tamaPrivacidade.metaDescricao')} />
      </Helmet>

      <main className="tama-priv">
        <div className="container tama-priv__container">
          <h1 className="tama-priv__title">{t('tamaPrivacidade.titulo')}</h1>
          <p className="tama-priv__vigencia">{t('tamaPrivacidade.vigencia')}</p>
          <p className="tama-priv__text">{t('tamaPrivacidade.intro')}</p>

          <nav className="tama-priv__indice" aria-label={t('tamaPrivacidade.indice')}>
            <p className="tama-priv__indice-titulo">{t('tamaPrivacidade.indice')}</p>
            <ul className="tama-priv__indice-lista">
              {lista.map(s => (
                <li key={s.id}><a className="tama-priv__link" href={`#${s.id}`}>{s.titulo}</a></li>
              ))}
            </ul>
          </nav>

          {lista.map(s => (
            <section key={s.id} id={s.id} className="tama-priv__secao">
              <h2 className="tama-priv__h2">{s.titulo}</h2>
              {(s.p || []).map((par, i) => <p key={i} className="tama-priv__text">{par}</p>)}
              {s.li && (
                <ul className="tama-priv__lista">
                  {s.li.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              )}
            </section>
          ))}

          <Link className="tama-priv__voltar" to="/">{t('tamaPrivacidade.voltar')}</Link>
        </div>
      </main>
    </>
  )
}
