import { useCallback, useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useLanguage } from '../../../context/LanguageContext'
import { canal, chaveReacaoWatch, videos } from './watchVideos'
import Reacoes from '../../../components/Reacoes/Reacoes'
import WatchPlayer from './WatchPlayer'
import './Watch.css'

const POR_LOTE = 3
const CHAVE_SOM = 'ldi-watch-som'

function somDaSessao() {
  try { return sessionStorage.getItem(CHAVE_SOM) === '1' } catch { return false }
}

export default function Watch() {
  const { t, locale } = useLanguage()
  const [limite, setLimite] = useState(POR_LOTE)
  const player = useRef(null)
  const [som, setSom] = useState(somDaSessao)
  const [primeiro, setPrimeiro] = useState(null)
  const [auto, setAuto] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [foco, setFoco] = useState(null)
  const [escolha, setEscolha] = useState(null)
  const [abaVisivel, setAbaVisivel] = useState(() => !document.hidden)
  const feed = useRef(null)
  const fim = useRef(null)
  const proporcoes = useRef(new Map())
  const focoAnterior = useRef(null)
  const mais = limite < videos.length
  const carregar = useCallback(() => setLimite(atual => Math.min(atual + POR_LOTE, videos.length)), [])
  const escolhaNoFoco = escolha?.id === foco || !window.IntersectionObserver
  const tocando = abaVisivel && (escolha && escolhaNoFoco
    ? (escolha.tocar ? escolha.id : null)
    : (auto ? foco : null))
  const lembrarSom = useCallback(ativo => {
    setSom(ativo)
    try { sessionStorage.setItem(CHAVE_SOM, ativo ? '1' : '0') } catch { /* sem storage */ }
  }, [])

  function mudarSom() {
    const ativo = !som
    const yt = player.current
    if (ativo) {
      if (yt?.getVolume() === 0) yt.setVolume(70)
      yt?.unMute()
      if (tocando && yt?.getPlayerState() === -1) yt.playVideo()
    } else yt?.mute()
    lembrarSom(ativo)
  }

  useEffect(() => {
    if (tocando) setPrimeiro(atual => atual || tocando)
  }, [tocando])

  useEffect(() => {
    const mudar = () => setAbaVisivel(!document.hidden)
    document.addEventListener('visibilitychange', mudar)
    return () => document.removeEventListener('visibilitychange', mudar)
  }, [])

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

  useEffect(() => {
    if (!window.IntersectionObserver) return
    const proporcao = proporcoes.current
    const observador = new IntersectionObserver(entradas => {
      for (const entrada of entradas) {
        proporcao.set(entrada.target.dataset.video, entrada.intersectionRatio)
      }
      // Um único player, e somente quando mais da metade dele está na tela.
      let id = null
      let maior = .5
      for (const [video, visivel] of proporcao) {
        if (visivel <= maior) continue
        id = video
        maior = visivel
      }
      const anterior = focoAnterior.current
      focoAnterior.current = id
      setFoco(id)
      if (anterior && anterior !== id) {
        setEscolha(atual => atual?.id === anterior ? null : atual)
      }
    }, { rootMargin: '-100px 0px -8px', threshold: [0, .5, .51, .65, .8, 1] })
    feed.current.querySelectorAll('[data-video]').forEach(tela => observador.observe(tela))
    return () => observador.disconnect()
  }, [limite])

  function assistir(event, id) {
    setEscolha({ id, tocar: true })
    if (window.IntersectionObserver && foco !== id) {
      event.currentTarget.closest('.watch-video').scrollIntoView({ block: 'start' })
    }
  }

  function mudarAutoplay() {
    setEscolha(null)
    setAuto(atual => !atual)
  }

  return (
    <div className="watch-page">
      <Helmet>
        <title>{t('watch.meta')}</title>
        <meta name="description" content={t('watch.description')} />
      </Helmet>
      <div className="watch-page__layout">
        <div className="watch-page__intro">
          <header className="watch-page__topo">
            <h1>Watch</h1>
            <p>{t('watch.description')}</p>
          </header>
          <div className="watch-page__controles">
            <button type="button" className="watch-page__autoplay" aria-label={t('watch.autoplay')} aria-pressed={auto} onClick={mudarAutoplay}>
              <span className="watch-page__autoplay-luz" aria-hidden="true" /> Autoplay
            </button>
            <button type="button" className="watch-page__som" aria-pressed={som} onClick={mudarSom}>
              <span aria-hidden="true">{som ? '🔊' : '🔇'}</span> {t(som ? 'watch.mute' : 'watch.unmute')}
            </button>
          </div>
        </div>

        <div className="watch-page__rolagem">
          <ul className="watch-feed" ref={feed}>
            {videos.slice(0, limite).map(video => (
              <li className="watch-video" key={video.id}>
                <div className="watch-video__tela" data-video={video.id} data-ativo={tocando === video.id || undefined}>
                  <button type="button" onClick={event => assistir(event, video.id)} aria-label={`${t('watch.play')}: ${video.title}`}>
                    <img src={video.capa} alt="" width="405" height="720" loading="lazy" decoding="async" />
                    <span className="watch-video__play" aria-hidden="true">▶</span>
                  </button>
                </div>
                <div className="watch-video__info">
                  <h2 lang="pt-BR">{video.title}</h2>
                  <div className="watch-video__acoes">
                    <a href={video.youtube} target="_blank" rel="noopener noreferrer">{t('watch.youtube')} ↗</a>
                    {tocando === video.id && (
                      <button type="button" onClick={() => setEscolha({ id: video.id, tocar: false })}>{t('watch.close')}</button>
                    )}
                  </div>
                  <Reacoes titulo={chaveReacaoWatch(video.id)} capitulo="video" idioma={locale} videoId={video.id} />
                </div>
              </li>
            ))}
          </ul>
          {primeiro && <WatchPlayer inicial={primeiro} id={tocando} som={som} idioma={locale} feed={feed} player={player} onSom={lembrarSom} />}

          <div className="watch-page__fim" ref={fim}>
            {mais
              ? <button type="button" className="if-btn if-btn--ghost" onClick={carregar}>{t('watch.more')}</button>
              : <a className="if-btn if-btn--ghost" href={canal} target="_blank" rel="noopener noreferrer">{t('watch.channel')} ↗</a>}
          </div>
        </div>
      </div>
    </div>
  )
}
