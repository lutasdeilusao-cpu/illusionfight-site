import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { trackEvent } from '../../lib/analytics'
import { PLATAFORMAS, JOGOS_CONSOLE } from './consoles/catalogo'
import arteTrunfo from '../../assets/images/games/supertrunfo.webp'
import trinca from './Gangues/assets/personagens/trinca/corpo-frente.webp'
import navalha from './Gangues/assets/personagens/navalha/corpo-frente.webp'
import marreta from './Gangues/assets/personagens/marreta/corpo-frente.webp'
import './Games.css'
import './GamesEntrada.css'

// Entrada da área de games: a pessoa escolhe entre os jogos web (grátis, jogue
// agora) e os jogos de console (2027). Cada lado leva pra sua vitrine:
// /games/web (os jogos da Temporada 1) e /games/consoles (a linha de console).
const LUTADORES = [navalha, trinca, marreta]
const DESTAQUE_CONSOLE = JOGOS_CONSOLE[0]

export default function Games() {
  const { t } = useLanguage()
  const e = (k) => t(`site.games.entrada.${k}`)
  const itensWeb = t('site.games.entrada.web.itens')

  return (
    <>
      <Helmet>
        <title>{t('site.games.meta_title')}</title>
        <meta name="description" content={t('site.games.meta_desc')} />
        <meta property="og:title" content={t('site.games.meta_title')} />
        <meta property="og:description" content={t('site.games.meta_desc')} />
        <meta property="og:url" content="https://illusionfight.com/games" />
        <meta property="og:image" content="https://illusionfight.com/og/games.jpg" />
        <meta property="og:type" content="website" />
      </Helmet>
      <div className="extras-page games-entrada">
        <header className="games-hero">
          <p className="if-eyebrow">{e('eyebrow')}</p>
          <h1 className="games-hero__titulo">{e('titulo')}</h1>
          <p className="games-hero__sub">{e('sub')}</p>
        </header>

        <div className="games-entrada__portas">
          <Link
            to="/games/web/"
            className="games-porta games-porta--web"
            onClick={() => trackEvent('games_entrada_click', { destino: 'web' })}
          >
            <img className="games-porta__fundo" src={arteTrunfo} alt="" decoding="async" width="1024" height="1536" />
            <div className="games-porta__arte games-porta__arte--lutadores" aria-hidden="true">
              {LUTADORES.map((src, i) => <img key={i} src={src} alt="" decoding="async" />)}
            </div>
            <div className="games-porta__info">
              <span className="games-porta__selo games-porta__selo--gratis">{e('web.badge')}</span>
              <span className="games-porta__sub">{e('web.sub')}</span>
              <h2 className="games-porta__titulo">{e('web.titulo')}</h2>
              <p className="games-porta__texto">{e('web.texto')}</p>
              {Array.isArray(itensWeb) && (
                <ul className="games-porta__itens">{itensWeb.map(item => <li key={item}>{item}</li>)}</ul>
              )}
              <span className="if-btn if-btn--primary games-porta__cta">{e('web.cta')}</span>
            </div>
          </Link>

          <Link
            to="/games/consoles/"
            className="games-porta games-porta--consoles"
            onClick={() => trackEvent('games_entrada_click', { destino: 'consoles' })}
          >
            <picture className="games-porta__fundo">
              <source media="(min-width: 900px)" srcSet={DESTAQUE_CONSOLE.arte.hero} />
              <img src={DESTAQUE_CONSOLE.arte.heroVertical} alt="" decoding="async" width="720" height="1280" />
            </picture>
            <div className="games-porta__info">
              <span className="games-porta__selo games-porta__selo--ano">{e('consoles.badge')}</span>
              <span className="games-porta__sub">{e('consoles.sub')}</span>
              <h2 className="games-porta__titulo">{e('consoles.titulo')}</h2>
              <p className="games-porta__texto">{e('consoles.texto')}</p>
              <ul className="games-porta__plataformas">
                {Object.entries(PLATAFORMAS).map(([id, nome]) => <li key={id}>{nome}</li>)}
              </ul>
              <span className="games-porta__destaque">{e('consoles.destaque')}</span>
              <span className="if-btn if-btn--amber games-porta__cta">{e('consoles.cta')}</span>
            </div>
          </Link>
        </div>
      </div>
    </>
  )
}
