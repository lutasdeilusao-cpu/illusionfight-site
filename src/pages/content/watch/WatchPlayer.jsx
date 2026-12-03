import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { trackEvent } from '../../../lib/analytics'
import { videos } from './watchVideos'

let api

function carregarApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (api) return api

  api = new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT)
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      api = null
      script.remove()
      reject(new Error('YouTube IFrame API indisponível'))
    }
    document.head.append(script)
  })
  return api
}

const catalogo = new Map(videos.map(video => [video.id, video]))

export default function WatchPlayer({ inicial, id, som, idioma, feed, player, onSom }) {
  const caixa = useRef(null)
  const estado = useRef({ id, som, onSom })
  const [pronto, setPronto] = useState(false)
  const [falhou, setFalhou] = useState(false)

  useLayoutEffect(() => {
    estado.current = { id, som, onSom }
  }, [id, som, onSom])

  useLayoutEffect(() => {
    if (!id) return
    const tela = feed.current.querySelector(`[data-video="${id}"]`)
    const elemento = caixa.current
    if (!tela || !elemento) return
    const medir = () => {
      elemento.style.setProperty('--watch-player-top', `${tela.offsetTop}px`)
      elemento.style.setProperty('--watch-player-height', `${tela.clientHeight}px`)
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(feed.current)
    observador.observe(tela)
    return () => observador.disconnect()
  }, [id, feed])

  useEffect(() => {
    setPronto(false)
    setFalhou(false)
    let vivo = true
    let instancia
    const elemento = caixa.current

    carregarApi().then(YT => {
      if (!vivo) return
      const iframe = document.createElement('iframe')
      const src = new URL(`https://www.youtube-nocookie.com/embed/${inicial}`)
      src.search = new URLSearchParams({
        enablejsapi: 1, playsinline: 1, rel: 0, hl: idioma, origin: location.origin,
      })
      iframe.src = src.href
      iframe.referrerPolicy = 'strict-origin-when-cross-origin'
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
      iframe.allowFullscreen = true
      iframe.title = 'YouTube'
      elemento.append(iframe)
      instancia = new YT.Player(iframe, { events: {
        onReady: ({ target }) => {
          if (!vivo) return
          player.current = target
          setPronto(true)
        },
      } })
    }).catch(() => { if (vivo) setFalhou(true) })

    return () => {
      vivo = false
      player.current = null
      instancia?.destroy()
      elemento.replaceChildren()
    }
  }, [idioma, inicial, player])

  useEffect(() => {
    const yt = player.current
    if (!pronto || !yt) return
    const video = catalogo.get(id)
    if (!video) {
      yt.pauseVideo()
      return
    }

    const dados = { video_id: id, video_title: video.title, page_path: location.pathname }
    let tempo = 0
    let marcou = false
    let anterior = null

    const registrarTempo = () => {
      const segundos = Math.floor(tempo)
      if (!segundos) return
      trackEvent('watch_time', { ...dados, seconds: segundos })
      tempo -= segundos
    }

    const iframe = yt.getIframe()
    iframe.title = video.title
    if (estado.current.som) yt.unMute()
    else yt.mute()
    yt.loadVideoById(id)

    const amostrar = () => {
      if (player.current !== yt || document.hidden || yt.getPlayerState() !== 1 || !yt.getVideoUrl()?.includes(`v=${id}`)) {
        anterior = null
        return
      }
      const posicao = yt.getCurrentTime()
      const delta = posicao - (anterior ?? (marcou ? posicao : 0))
      if (!marcou) {
        trackEvent('watch_play', dados)
        marcou = true
      }
      if (delta > 0 && delta <= 2.5) tempo += delta
      anterior = posicao
      if (tempo >= 10) registrarTempo()
      const ouvindo = !yt.isMuted() && yt.getVolume() > 0
      if (estado.current.som !== ouvindo) estado.current.onSom(ouvindo)
    }
    const timer = setInterval(amostrar, 500)
    window.addEventListener('pagehide', registrarTempo, { capture: true })

    return () => {
      clearInterval(timer)
      window.removeEventListener('pagehide', registrarTempo, { capture: true })
      amostrar()
      registrarTempo()
    }
  }, [id, player, pronto])

  return <div ref={caixa} className="watch-player" hidden={!id || falhou} />
}
