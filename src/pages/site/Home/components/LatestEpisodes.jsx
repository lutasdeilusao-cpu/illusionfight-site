import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { useScrollReveal } from '../../../../hooks/useScrollReveal'
import { useAuth } from '../../../../context/AuthContext'
import { estaDisponivel } from '../../../../config/site'
import { TRIAL_ACTIVE } from '../../../../config/trial'
import episodios from '../../../../data/episodios.json'
import { emBeta, miniaturaCapitulo, tituloLegado } from '../../../../lib/webshard/catalogo'
import HomeSectionHeading from './HomeSectionHeading'
import CarrosselLento from '../../../../components/CarrosselLento/CarrosselLento'
import './LatestEpisodes.css'
import { ADMIN_EMAILS } from '../../../../config/launch'

export default function LatestEpisodes() {
  const { t, locale } = useLanguage()
  const { user, perfil } = useAuth()
  const navigate = useNavigate()
  const ref = useScrollReveal()
  const isAdmin = perfil?.is_admin === true || ADMIN_EMAILS.includes(user?.email || '')

  const thumbnailFor = ep => miniaturaCapitulo(tituloLegado(), ep, locale)
  const tituloKey = locale === 'en' ? 'titulo_en' : locale === 'es' ? 'titulo_es' : 'titulo_pt'
  const descKey = locale === 'en' ? 'descricao_en' : locale === 'es' ? 'descricao_es' : 'descricao_pt'

  const featured = useMemo(() => {
    // Só capítulo que existe de verdade (tem páginas) — os marcadores "em
    // breve" sem arte apareciam como capa vazia na Home.
    const disponiveis = episodios
      .filter(ep => ep.paginas > 0)
      .filter(ep => ep.sempre_livre || emBeta(ep) || estaDisponivel(ep, isAdmin, { user, perfil }) || TRIAL_ACTIVE)
      .filter(ep => !ep.especial)
      .sort((a, b) => b.numero - a.numero)
    return disponiveis.slice(0, 3)
  }, [isAdmin, user, perfil])

  const lista = episodios.filter(ep => !featured.some(f => f.id === ep.id) && !ep.especial && ep.paginas > 0)
  const liberadoFeatured = featured.length > 0

  if (!isAdmin) return null

  return (
    <section ref={ref} className="episodes reveal" id="episodios">
      <div className="container">
        <HomeSectionHeading
          eyebrow={t('home.section_webtoon')}
          title={t('home.section_latest')}
          description={t('home.section_webtoon_hint')}
        />

        {liberadoFeatured && (
          <div className="episodes-featured">
            {featured.map(featured => <div
              key={featured.id}
              className={`episodes-featured-card${liberadoFeatured ? '' : ' episodes-featured-card--locked'}`}
              onClick={() => liberadoFeatured && navigate(`/webtoon/${featured.id}`)}
            >
              {thumbnailFor(featured)
                ? <img className="episodes-featured-img" src={thumbnailFor(featured)} alt={featured[tituloKey]} width="381" height="507" loading="lazy" decoding="async" />
                : <div className="episodes-featured-placeholder">{t('episodes.placeholder')}</div>}
              <div className="episodes-featured-overlay">
                <span className={`episodes-featured-badge${liberadoFeatured ? ' episodes-featured-badge--live' : ' episodes-featured-badge--soon'}`}>
                  {liberadoFeatured ? t('episodes.badge.free') : t('pages.webtoon.em_breve')}
                </span>
                <span className="episodes-featured-numero">EP. {String(featured.numero).padStart(2, '0')}</span>
                <h3 className="episodes-featured-titulo">{featured[tituloKey]}</h3>
                <p className="episodes-featured-desc">{featured[descKey]}</p>
                {liberadoFeatured && (
                  <button className="episodes-featured-btn" onClick={(e) => { e.stopPropagation(); navigate(`/webtoon/${featured.id}`) }}>
                    {t('episodes.featured_ler')}
                  </button>
                )}
              </div>
            </div>)}
          </div>
        )}

        {lista.length > 0 && <CarrosselLento trilhoClassName="episodes-list">
          {lista.map(ep => {
            const liberado = ep.sempre_livre || emBeta(ep) || estaDisponivel(ep, isAdmin, { user, perfil }) || TRIAL_ACTIVE
            const thumbnail = thumbnailFor(ep)
            return (
              <div
                key={ep.id}
                className={`episode-list-item${liberado ? '' : ' episode-list-item--locked'}`}
                onClick={() => liberado && navigate(`/webtoon/${ep.id}`)}
              >
                <div className="episode-list-thumb">
                  {thumbnail
                    ? <img src={thumbnail} alt={ep[tituloKey]} width="381" height="507" loading="lazy" decoding="async" />
                    : <div className="episode-list-thumb-placeholder" aria-hidden="true">LDI</div>}
                </div>
                <div className="episode-list-info">
                  <span className="episode-list-numero">EP. {String(ep.numero).padStart(2, '0')}</span>
                  <span className="episode-list-titulo">{ep[tituloKey]}</span>
                  <span className={`episode-list-status${liberado ? ' episode-list-status--live' : ' episode-list-status--soon'}`}>
                    {liberado ? t('episodes.badge.free') : t('pages.webtoon.em_breve')}
                  </span>
                </div>
              </div>
            )
          })}
        </CarrosselLento>}

        <div className="episodes__footer">
          <button className="btn btn--outline" onClick={() => navigate('/webtoon')}>{t('episodes.cta')}</button>
        </div>
      </div>
    </section>
  )
}
