import { Helmet } from 'react-helmet-async'
import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import { PLATAFORMAS, jogoConsolePorSlug, trailerDoJogo } from './catalogo'
import '../Games.css'
import '../GamesEntrada.css'
import './Consoles.css'

// Página própria de cada jogo de console (/games/consoles/:slug): história,
// trailer do YouTube, os bicos, os pets, os números e onde o jogo vai sair.
// Os textos ficam em consoles.jogos.<chave> e a arte em catalogo.js.
export default function JogoConsole() {
  const { slug } = useParams()
  const { t, locale } = useLanguage()
  const jogo = jogoConsolePorSlug(slug)

  if (!jogo) {
    return (
      <div className="extras-page consoles-pagina">
        <Link to="/games/consoles/" className="games-voltar-area">{t('consoles.jogo.voltar_lista')}</Link>
        <p className="consoles-vazio">{t('consoles.jogo.nao_encontrado')}</p>
      </div>
    )
  }

  const k = (campo) => t(`consoles.jogos.${jogo.chave}.${campo}`)
  const lista = (campo) => { const v = k(campo); return Array.isArray(v) ? v : [] }
  const trailer = trailerDoJogo(jogo, locale)
  const notaTrailer = jogo.trailer[locale] ? '' : t('consoles.jogo.trailer_nota')
  const url = `https://illusionfight.com/games/consoles/${jogo.slug}`

  return (
    <>
      <Helmet>
        <title>{k('meta_title')}</title>
        <meta name="description" content={k('meta_desc')} />
        <meta property="og:title" content={k('meta_title')} />
        <meta property="og:description" content={k('meta_desc')} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={`https://img.youtube.com/vi/${trailer}/maxresdefault.jpg`} />
        <meta property="og:type" content="website" />
      </Helmet>
      <article className={`extras-page consoles-jogo consoles-jogo--${jogo.slug}`}>
        <Link to="/games/consoles/" className="games-voltar-area">{t('consoles.jogo.voltar_lista')}</Link>

        {/* A arte já traz o logo do jogo: ela é o título (uma vez só), e o texto vem embaixo, sem nada por cima da arte. */}
        <header className="consoles-jogo__hero">
          <h1 className="consoles-sr">{jogo.nome}</h1>
          <picture className="consoles-jogo__hero-arte">
            <source media="(min-width: 900px)" srcSet={jogo.arte.hero} />
            <img src={jogo.arte.capa} alt={jogo.nome} decoding="async" fetchPriority="high" width="720" height="720" />
          </picture>
          <div className="consoles-jogo__hero-info">
            <div className="consoles-jogo__hero-texto">
              <p className="if-eyebrow">{t('consoles.jogo.eyebrow', { ano: jogo.ano })}</p>
              <p className="consoles-jogo__tagline">{k('tagline')}</p>
              <span className="consoles-card__status">{k('status_card')}</span>
            </div>
            <div className="consoles-jogo__acoes">
              <a href="#trailer" className="if-btn if-btn--primary">▶ {t('consoles.jogo.ver_trailer')}</a>
              <a href="#plataformas" className="if-btn if-btn--ghost">{t('consoles.jogo.ver_plataformas')}</a>
            </div>
          </div>
        </header>

        <p className="consoles-jogo__lead">{k('lead')}</p>

        <section id="trailer" className="consoles-secao consoles-trailer">
          <h2 className="consoles-secao__titulo">{t('consoles.jogo.trailer_titulo')}</h2>
          <div className="consoles-trailer__video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailer}?rel=0`}
              title={`${jogo.nome} · ${t('consoles.jogo.trailer_titulo')}`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          {notaTrailer && <p className="consoles-trailer__nota">{notaTrailer}</p>}
        </section>

        <section className="consoles-secao consoles-historia">
          <h2 className="consoles-secao__titulo">{k('historia_titulo')}</h2>
          {lista('historia').map((par, i) => <p key={i}>{par}</p>)}
        </section>

        <section className="consoles-secao consoles-bicos">
          <h2 className="consoles-secao__titulo">{k('bicos_titulo')}</h2>
          <p className="consoles-secao__texto">{k('bicos_texto')}</p>
          <ul className="consoles-bicos__lista">
            {jogo.empregos.map(emp => (
              <li key={emp.id}>
                <img src={emp.arte} alt="" loading="lazy" decoding="async" width="224" height="224" />
                <b>{k(`empregos.${emp.id}.nome`)}</b>
                <span>{k(`empregos.${emp.id}.texto`)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="consoles-secao consoles-luxo">
          <h2 className="consoles-secao__titulo">{k('luxo_titulo')}</h2>
          <p className="consoles-secao__texto">{k('luxo_texto')}</p>
        </section>

        <section className="consoles-secao consoles-pets">
          <img className="consoles-pets__arte" src={jogo.arte.pets} alt="" loading="lazy" decoding="async" width="1100" height="733" />
          <div>
            <h2 className="consoles-secao__titulo">{k('pets_titulo')}</h2>
            <p className="consoles-secao__texto">{k('pets_texto')}</p>
          </div>
        </section>

        <section className="consoles-secao consoles-numeros">
          <h2 className="consoles-secao__titulo">{t('consoles.jogo.numeros_titulo')}</h2>
          <ul>
            {lista('numeros').map(item => <li key={item.n + item.t}><b>{item.n}</b><span>{item.t}</span></li>)}
          </ul>
          <p className="consoles-numeros__fecho">{k('fecho')}</p>
        </section>

        <section id="plataformas" className="consoles-secao consoles-plataformas">
          <h2 className="consoles-secao__titulo">{t('consoles.jogo.plataformas_titulo')}</h2>
          <p className="consoles-secao__texto">{t('consoles.jogo.plataformas_sub')}</p>
          <ul>
            {jogo.plataformas.map(p => (
              <li key={p.id} className={`consoles-plataforma consoles-plataforma--${p.status}`}>
                <b>{PLATAFORMAS[p.id]}</b>
                <span>{t(`consoles.status.${p.status}`)}</span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="consoles-jogo__rodape">
          <Link to="/games/consoles/" className="if-btn if-btn--amber">{t('consoles.jogo.voltar_lista')}</Link>
          <Link to="/games/web/" className="consoles-jogo__web">{t('consoles.jogo.web_cta')} →</Link>
        </footer>
      </article>
    </>
  )
}
