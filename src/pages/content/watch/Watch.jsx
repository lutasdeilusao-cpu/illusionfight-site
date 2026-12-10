import { useCallback, useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { trackEvent } from '../../../lib/analytics'
import { useLanguage } from '../../../context/LanguageContext'
import { chaveReacaoWatch, videos } from './watchVideos'
import Reacoes from '../../../components/Reacoes/Reacoes'
import WatchPlayer from './WatchPlayer'
import './Watch.css'

const POR_LOTE = 3
const CHAVE_SOM = 'ldi-watch-som'
// Depois da reação, convida pro canal (10/12/2026: o canal está perto de 1000 inscritos).
const CANAL_INSCREVER = 'https://www.youtube.com/@illusionfightIF?sub_confirmation=1'
const CHAVE_CANAL = 'ldi-watch-canal'

// 'inscreveu' fica pra sempre; 'agora_nao' vale só nesta visita.
function canalJaRespondido() {
  try {
    return localStorage.getItem(CHAVE_CANAL) === 'inscreveu' || sessionStorage.getItem(CHAVE_CANAL) === 'agora_nao'
  } catch { return false }
}

// O foco por toque na barra fixa pode puxar o scroll snap de volta ao início.
const manterEncaixe = event => event.preventDefault()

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
  const [convidarCanal, setConvidarCanal] = useState(null)
  const feed = useRef(null)
  const fim = useRef(null)
  const proporcoes = useRef(new Map())
  const focoAnterior = useRef(null)
  const mais = limite < videos.length
  const carregar = useCallback(() => setLimite(atual => Math.min(atual + POR_LOTE, videos.length)), [])
  const escolhaNoFoco = escolha && (escolha === foco || !window.IntersectionObserver)
  const tocando = abaVisivel ? (escolhaNoFoco ? escolha : auto ? foco : null) : null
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
        setEscolha(atual => atual === anterior ? null : atual)
      }
    }, { rootMargin: '-100px 0px -8px', threshold: [0, .5, .51, .65, .8, 1] })
    feed.current.querySelectorAll('[data-video]').forEach(tela => observador.observe(tela))
    return () => observador.disconnect()
  }, [limite])

  function assistir(event, id) {
    setEscolha(id)
    if (window.IntersectionObserver && foco !== id) {
      event.currentTarget.closest('.watch-video').scrollIntoView({ block: 'start' })
    }
  }

  function reagiu(videoId, reacao) {
    if (convidarCanal || canalJaRespondido()) return
    console.log(`[Watch] convite do canal: ${videoId} (${reacao})`)
    trackEvent('youtube_prompt_view', { placement: 'watch_reacao', video_id: videoId, reacao })
    setConvidarCanal(videoId)
  }

  function inscrever(videoId) {
    trackEvent('youtube_cta_click', { placement: 'watch_reacao', video_id: videoId })
    try { localStorage.setItem(CHAVE_CANAL, 'inscreveu') } catch { /* sem storage */ }
    setConvidarCanal(null)
  }

  function agoraNao(videoId) {
    trackEvent('youtube_prompt_dismiss', { placement: 'watch_reacao', video_id: videoId })
    try { sessionStorage.setItem(CHAVE_CANAL, 'agora_nao') } catch { /* sem storage */ }
    setConvidarCanal(null)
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
            <button type="button" className="watch-page__autoplay" aria-label={t('watch.autoplay')} aria-pressed={auto} onPointerDown={manterEncaixe} onClick={mudarAutoplay}>
              <span className="watch-page__autoplay-luz" aria-hidden="true" /> Autoplay
            </button>
            <button type="button" className="watch-page__som" aria-pressed={som} onPointerDown={manterEncaixe} onClick={mudarSom}>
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
                <Reacoes titulo={chaveReacaoWatch(video.id)} capitulo="video" idioma={locale} videoId={video.id} onReagir={reacao => reagiu(video.id, reacao)} />
                {convidarCanal === video.id && (
                  <aside className="watch-canal" role="status">
                    <p className="watch-canal__titulo">{t('watch.canal.titulo')}</p>
                    <p className="watch-canal__texto">{t('watch.canal.texto')}</p>
                    <div className="watch-canal__acoes">
                      <a href={CANAL_INSCREVER} target="_blank" rel="noopener noreferrer" className="if-btn if-btn--amber" onClick={() => inscrever(video.id)}>{t('watch.canal.inscrever')}</a>
                      <button type="button" className="if-btn if-btn--ghost" onClick={() => agoraNao(video.id)}>{t('watch.canal.agora_nao')}</button>
                    </div>
                  </aside>
                )}
                {/* Quem viu o vídeo vai pra história (10/12/2026: o Watch não levava a lugar nenhum). */}
                <Link to="/historias/lutas-de-ilusao/capitulo-01" className="watch-video__cta" onClick={() => trackEvent('watch_cta_click', { video_id: video.id })}>{t('watch.cta_ler')}</Link>
              </li>
            ))}
          </ul>
          {primeiro && <WatchPlayer inicial={primeiro} id={tocando} som={som} idioma={locale} feed={feed} player={player} onSom={lembrarSom} />}

          {mais && (
            <div className="watch-page__fim" ref={fim}>
              <button type="button" className="if-btn if-btn--ghost" onClick={carregar}>{t('watch.more')}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
