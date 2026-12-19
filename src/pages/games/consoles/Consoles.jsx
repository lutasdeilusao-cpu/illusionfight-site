import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../context/LanguageContext'
import { trackEvent } from '../../../lib/analytics'
import { JOGOS_CONSOLE, PLATAFORMAS } from './catalogo'
import '../Games.css'
import '../GamesEntrada.css'
import './Consoles.css'

// Vitrine dos jogos de console (/games/consoles). Um cartão por jogo do
// catálogo, cada um levando pra página própria do jogo. A linha de 2027 cresce
// só com itens novos em catalogo.js.
export default function Consoles() {
  const { t } = useLanguage()

  return (
    <>
      <Helmet>
        <title>{t('consoles.meta_title')}</title>
        <meta name="description" content={t('consoles.meta_desc')} />
        <meta property="og:title" content={t('consoles.meta_title')} />
        <meta property="og:description" content={t('consoles.meta_desc')} />
        <meta property="og:url" content="https://illusionfight.com/games/consoles" />
        <meta property="og:type" content="website" />
      </Helmet>
      <div className="extras-page consoles-pagina">
        <Link to="/games/" className="games-voltar-area">{t('consoles.voltar_area')}</Link>
        <header className="games-hero">
          <p className="if-eyebrow">{t('consoles.lista.eyebrow')}</p>
          <h1 className="games-hero__titulo">{t('consoles.lista.titulo')}</h1>
          <p className="games-hero__sub consoles-hero__sub">{t('consoles.lista.sub')}</p>
          <p className="extras-seo-intro">{t('consoles.lista.intro')}</p>
        </header>

        <ul className="consoles-lista">
          {JOGOS_CONSOLE.map(jogo => {
            const k = (campo) => t(`consoles.jogos.${jogo.chave}.${campo}`)
            return (
              <li key={jogo.slug}>
                <Link
                  to={`/games/consoles/${jogo.slug}/`}
                  className="consoles-card"
                  onClick={() => trackEvent('console_game_click', { game_id: jogo.slug })}
                >
                  <img className="consoles-card__capa" src={jogo.arte.capa} alt="" decoding="async" width="720" height="720" />
                  <div className="consoles-card__info">
                    <span className="consoles-card__status">{k('status_card')}</span>
                    {/* o logo já está na capa: o nome fica só para leitor de tela e busca */}
                    <h2 className="consoles-sr">{jogo.nome}</h2>
                    <p className="consoles-card__tagline">{k('tagline')}</p>
                    <ul className="consoles-chips">
                      {jogo.plataformas.map(p => <li key={p.id}>{PLATAFORMAS[p.id]}</li>)}
                    </ul>
                    <span className="if-btn if-btn--amber consoles-card__cta">{t('consoles.lista.conhecer')}</span>
                  </div>
                </Link>
              </li>
            )
          })}
          <li className="consoles-em-breve">
            <span className="consoles-em-breve__ano">2027</span>
            <h2>{t('consoles.lista.em_breve_titulo')}</h2>
            <p>{t('consoles.lista.em_breve_texto')}</p>
          </li>
        </ul>

        <aside className="consoles-web">
          <span className="games-porta__selo games-porta__selo--gratis">{t('site.games.entrada.web.badge')}</span>
          <h2>{t('consoles.lista.web_titulo')}</h2>
          <p>{t('consoles.lista.web_texto')}</p>
          <Link to="/games/web/" className="if-btn if-btn--primary">{t('consoles.lista.web_cta')}</Link>
        </aside>
      </div>
    </>
  )
}
