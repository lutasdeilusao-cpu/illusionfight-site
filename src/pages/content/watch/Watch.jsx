import { useCallback, useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useLanguage } from '../../../context/LanguageContext'
import { canal, videos } from './watchVideos'
import './Watch.css'

const POR_LOTE = 3
const focarPlayer = frame => frame?.focus({ preventScroll: true })

export default function Watch() {
  const { t, locale } = useLanguage()
  const [limite, setLimite] = useState(POR_LOTE)
  const [tocando, setTocando] = useState(null)
  const fim = useRef(null)
  const mais = limite < videos.length
  const carregar = useCallback(() => setLimite(atual => Math.min(atual + POR_LOTE, videos.length)), [])

  useEffect(() => {
    if (!mais || !fim.current || !window.IntersectionObserver) return
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return
      observador.disconnect()
      carregar()
    }, { rootMargin: '180px 0px' })
    observador.observe(fim.current)
    return () => observador.disconnect()
  }, [limite, mais, carregar])

  return (
    <div className="watch-page">
      <Helmet>
        <title>{t('watch.meta')}</title>
        <meta name="description" content={t('watch.description')} />
      </Helmet>
      <header className="watch-page__topo">
        <h1>Watch</h1>
        <p>{t('watch.description')}</p>
      </header>

      <ul className="watch-feed">
        {videos.slice(0, limite).map(video => (
          <li className="watch-video" key={video.id}>
            <div className="watch-video__tela">
              {tocando === video.id ? (
                <iframe
                  title={video.title}
                  src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0&hl=${locale}`}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  ref={focarPlayer}
                />
              ) : (
                <button type="button" onClick={() => setTocando(video.id)} aria-label={`${t('watch.play')}: ${video.title}`}>
                  <img src={video.capa} alt="" width="405" height="720" loading="lazy" decoding="async" />
                  <span className="watch-video__play" aria-hidden="true">▶</span>
                </button>
              )}
            </div>
            <div className="watch-video__info">
              <h2 lang="pt-BR">{video.title}</h2>
              <div className="watch-video__acoes">
                <a href={video.youtube} target="_blank" rel="noopener noreferrer">{t('watch.youtube')} ↗</a>
                {tocando === video.id && <button type="button" onClick={() => setTocando(null)}>{t('watch.close')}</button>}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="watch-page__fim" ref={fim}>
        {mais
          ? <button type="button" className="if-btn if-btn--ghost" onClick={carregar}>{t('watch.more')}</button>
          : <a className="if-btn if-btn--ghost" href={canal} target="_blank" rel="noopener noreferrer">{t('watch.channel')} ↗</a>}
      </div>
    </div>
  )
}
