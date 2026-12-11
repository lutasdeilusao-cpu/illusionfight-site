import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import './NotFound.css'

/* 404 (QA-16, relatório da Fernanda, 10/12/2026): antes voltava sozinha pra
   home em 5 segundos — pouco tempo pra ler, e a abertura cobria o texto.
   Agora a página fica até a pessoa escolher pra onde ir. */
const DESTINOS = [
  { to: '/', chave: 'pages.notFound.ir_home' },
  { to: '/webtoon/', chave: 'pages.notFound.ir_quadrinhos' },
  { to: '/games/', chave: 'pages.notFound.ir_games' },
  { to: '/historias/', chave: 'pages.notFound.ir_historias' },
]

export default function NotFound() {
  const { t } = useLanguage()

  return (
    <>
      <Helmet>
        <meta name="robots" content="noindex" />
        <title>{t('pages.notFound.titulo')}</title>
      </Helmet>

      <section className="not-found">
        <div className="container not-found__container">
          <h1 className="not-found__code">404</h1>
          <p className="not-found__message">{t('pages.notFound.mensagem')}</p>
          <p className="not-found__countdown">{t('pages.notFound.escolha')}</p>
          <nav className="not-found__links" aria-label={t('pages.notFound.escolha')}>
            {DESTINOS.map((d, i) => (
              <Link key={d.to} to={d.to} className={i === 0 ? 'not-found__cta' : 'not-found__cta not-found__cta--ghost'}>
                {t(d.chave)}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </>
  )
}
