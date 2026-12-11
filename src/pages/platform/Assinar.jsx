import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import './Assinar.css'

// /assinar (Isaias, 11/12/2026): "nesse momento, vamos vender o produto como
// 100% free". Planos, preços, doação e PIX saíram da página (QA-07); a
// assinatura fica só como aviso de "em breve". Os planos continuam em
// data/planos.json e o checkout em lib/stripe.js pra quando ela for lançada.
export default function Assinar() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const itens = t('assinar.itens')
  const lista = Array.isArray(itens) ? itens : []

  return (
    <>
      <Helmet>
        <title>{t('pages.helmet.assinar')}</title>
        <meta name="description" content={t('pages.assinar.og_desc')} />
        <meta property="og:title" content={t('pages.assinar.og_title')} />
        <meta property="og:description" content={t('pages.assinar.og_desc')} />
        <meta property="og:url" content="https://illusionfight.com/assinar" />
        <meta property="og:image" content="https://illusionfight.com/og/home.jpg" />
        <meta property="og:type" content="website" />
      </Helmet>

      <section className="assinar-hero">
        <div className="assinar-hero__scanlines" />
        <div className="container">
          <p className="assinar-hero__eyebrow">{t('assinar.eyebrow')}</p>
          <h1 className="assinar-hero__title">{t('assinar.titulo')}</h1>
          <p className="assinar-hero__subtitle">{t('assinar.subtitulo')}</p>
        </div>
      </section>

      <section className="assinar-plans">
        <div className="container">
          <h2 className="assinar-gratis__titulo">{t('assinar.itens_titulo')}</h2>
          <div className="assinar-plans__grid assinar-plans__grid--gratis">
            {lista.map(item => (
              <div key={item.to} className="assinar-card assinar-card--gratis">
                <h3 className="assinar-card__name">{item.titulo}</h3>
                <p className="assinar-gratis__texto">{item.texto}</p>
                <Link to={item.to} className="assinar-card__cta assinar-card__cta--outline">{item.cta}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {!user && (
        <section className="assinar-conta">
          <div className="container">
            <div className="assinar-newsletter__box">
              <h2 className="assinar-newsletter__title">{t('assinar.conta.titulo')}</h2>
              <p className="assinar-newsletter__desc">{t('assinar.conta.texto')}</p>
              <Link to="/cadastro" className="assinar-newsletter__btn">{t('assinar.conta.cta')}</Link>
            </div>
          </div>
        </section>
      )}

      <section className="assinar-em-breve">
        <div className="container">
          <div className="assinar-em-breve__box">
            <span className="assinar-em-breve__selo">{t('assinar.em_breve.selo')}</span>
            <h2 className="assinar-em-breve__titulo">{t('assinar.em_breve.titulo')}</h2>
            <p className="assinar-em-breve__texto">{t('assinar.em_breve.texto')}</p>
          </div>
        </div>
      </section>

      <section className="assinar-newsletter">
        <div className="container">
          <div className="assinar-newsletter__box">
            <div className="assinar-newsletter__header">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <polyline points="2,4 12,13 22,4" />
              </svg>
              <h2 className="assinar-newsletter__title">{t('assinar.apoiar.titulo')}</h2>
            </div>
            <p className="assinar-newsletter__desc">{t('assinar.apoiar.texto')}</p>
            <p className="assinar-newsletter__desc">{t('newsletter.descricao')}</p>
            <a
              href="https://illusionfight.substack.com/subscribe"
              target="_blank"
              rel="noopener noreferrer"
              className="assinar-newsletter__btn"
            >
              {t('newsletter.botao')}
            </a>
            <p className="assinar-newsletter__gratis">{t('newsletter.gratis')}</p>
            <Link to="/custos" className="assinar-gratis__custos">{t('assinar.custosBtn')}</Link>
          </div>
        </div>
      </section>
    </>
  )
}
