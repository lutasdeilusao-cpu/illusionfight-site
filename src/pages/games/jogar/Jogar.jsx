import { useCallback, useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { useLanguage } from '../../../context/LanguageContext'
import { resolveAccessLevel } from '../../../lib/releaseAccess'
import { guardarVoltaPosLogin } from '../../../lib/creatorConvite'
import { jogoWeb } from '../../../data/jogosWebCatalogo'
import {
  avisarFimDoCheckout, carregarSaves, carregarScript, criarLDIPortal, pedirBuild,
} from '../../../lib/ldiPortal'
import '../Games.css'
import '../GamesEntrada.css'
import './Jogar.css'

// /jogar/:jogo — versão web (Unity WebGL) dos jogos LDI dentro do portal.
// Exige login. Conta grátis joga a variante 'gratis' (versão de celular, com a
// loja paga pelo Stripe); assinante (elite) escolhe entre 'premium' (versão do
// Switch, tudo liberado) e 'gratis'. Fluxo e contrato: docs/agentes/JOGOS_WEB.md.

const MOTIVOS_CONHECIDOS = new Set(['sem_build', 'nao_configurado', 'so_assinante'])

function ehIPhone() {
  const ua = navigator.userAgent || ''
  return /iPhone|iPod/.test(ua)
}
function abertoDaTelaInicial() {
  return navigator.standalone === true
    || window.matchMedia?.('(display-mode: standalone)').matches
    || window.matchMedia?.('(display-mode: fullscreen)').matches
}
function telaCheiaSuportada() {
  return Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled)
}
function elementoEmTelaCheia() {
  return document.fullscreenElement || document.webkitFullscreenElement || null
}

export default function Jogar() {
  const { jogo: slug } = useParams()
  const [busca] = useSearchParams()
  const { pathname } = useLocation()
  const { user, perfil, carregando } = useAuth()
  const { t, locale } = useLanguage()
  const j = (k, vars) => t(`consoles.jogar.${k}`, vars)

  const jogo = jogoWeb(slug)
  const checkout = busca.get('checkout')
  const nivel = resolveAccessLevel(user, perfil)

  const [fase, setFase] = useState('escolher')        // escolher | carregando | jogando | erro
  const [variante, setVariante] = useState(null)
  const [progresso, setProgresso] = useState(0)
  const [erro, setErro] = useState(null)
  const [salvamento, setSalvamento] = useState(null)  // salvando | salvo | erro
  const [telaCheia, setTelaCheia] = useState(false)
  const [clique, setClique] = useState(null)          // { url, resolver } quando o navegador bloqueia a aba do checkout

  const palcoRef = useRef(null)
  const canvasRef = useRef(null)
  const instanciaRef = useRef(null)
  const portalRef = useRef(null)
  const scriptRef = useRef(null)
  const vivoRef = useRef(true)

  // Sem conta: depois do login/cadastro, volta pra cá.
  useEffect(() => {
    if (!carregando && !user && jogo) guardarVoltaPosLogin(pathname)
  }, [carregando, user, jogo, pathname])

  // Esta aba é a volta do Stripe: avisa a aba do jogo e não abre outro jogo aqui.
  useEffect(() => {
    if (jogo && (checkout === 'ok' || checkout === 'cancelado')) avisarFimDoCheckout(jogo.slug, checkout)
  }, [jogo, checkout])

  useEffect(() => {
    const aoMudar = () => setTelaCheia(Boolean(elementoEmTelaCheia()))
    document.addEventListener('fullscreenchange', aoMudar)
    document.addEventListener('webkitfullscreenchange', aoMudar)
    return () => {
      document.removeEventListener('fullscreenchange', aoMudar)
      document.removeEventListener('webkitfullscreenchange', aoMudar)
    }
  }, [])

  // Saindo da página: fecha a Unity, sobe os saves pendentes e tira a ponte.
  useEffect(() => {
    vivoRef.current = true
    return () => {
      vivoRef.current = false
      try { instanciaRef.current?.Quit?.() } catch { /* já fechada */ }
      instanciaRef.current = null
      portalRef.current?.encerrar()
      portalRef.current = null
      scriptRef.current?.remove()
      scriptRef.current = null
    }
  }, [])

  const pedirClique = useCallback((url) => new Promise((resolver) => {
    setClique({ url, resolver })
  }), [])

  const responderClique = (abrir) => {
    if (!clique) return
    if (abrir) window.open(clique.url, '_blank', 'noopener')
    clique.resolver(abrir)
    setClique(null)
  }

  const focarJogo = () => canvasRef.current?.focus({ preventScroll: true })

  async function iniciar(escolhida) {
    if (!jogo || !user || fase === 'carregando') return
    setVariante(escolhida)
    setFase('carregando')
    setProgresso(0)
    setErro(null)
    try {
      const [build, saves] = await Promise.all([
        pedirBuild(jogo.slug, escolhida),
        carregarSaves(jogo.slug, escolhida, user.id),
      ])
      if (!vivoRef.current) return

      // A ponte nasce ANTES do loader da Unity (contrato).
      portalRef.current = criarLDIPortal({
        jogo: jogo.slug,
        variante: escolhida,
        usuario: { id: user.id, nome: perfil?.nome || '' },
        saves,
        locale,
        pedirClique,
        textoAbrindo: j('abrindo_pagamento'),
        aoEstadoSalvar: (e) => { if (vivoRef.current) setSalvamento(e) },
      })

      scriptRef.current = await carregarScript(`${build.base}/${build.arquivos.loader}`)
      if (!vivoRef.current) return
      if (typeof window.createUnityInstance !== 'function') throw new Error('createUnityInstance ausente')

      const instancia = await window.createUnityInstance(canvasRef.current, {
        dataUrl: `${build.base}/${build.arquivos.data}`,
        frameworkUrl: `${build.base}/${build.arquivos.framework}`,
        codeUrl: `${build.base}/${build.arquivos.wasm}`,
        streamingAssetsUrl: build.streamingAssets,
        companyName: 'Lutas de Ilusao',
        productName: jogo.nome,
        productVersion: build.versao,
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        matchWebGLCanvasToWindow: false,
        // O cache é o do navegador (o Worker manda Cache-Control imutável por
        // versão); sem cópia extra da build no IndexedDB a cada link novo.
        cacheControl: () => 'no-store',
        showBanner: (msg, tipo) => (tipo === 'error' ? console.error : console.warn)('[Unity]', msg),
      }, (p) => { if (vivoRef.current) setProgresso(p) })

      if (!vivoRef.current) { try { instancia.Quit() } catch { /* ignora */ } return }
      instanciaRef.current = instancia
      setFase('jogando')
      requestAnimationFrame(focarJogo)
    } catch (err) {
      console.error('[Jogar] não abriu o jogo:', err)
      if (!vivoRef.current) return
      setErro(MOTIVOS_CONHECIDOS.has(err?.motivo) ? err.motivo : 'geral')
      setFase('erro')
    }
  }

  async function alternarTelaCheia() {
    const palco = palcoRef.current
    if (!palco) return
    try {
      if (elementoEmTelaCheia()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      else await (palco.requestFullscreen || palco.webkitRequestFullscreen).call(palco)
    } catch (err) {
      console.warn('[Jogar] tela cheia:', err?.message)
    }
    focarJogo()
  }

  // Volta pra escolha de versão: recarrega a página (a Unity não se desmonta limpa).
  const trocarVersao = () => window.location.assign(window.location.pathname)

  const titulo = jogo ? j('meta_title', { jogo: jogo.nome }) : j('nao_encontrado')
  const cabecalho = (
    <Helmet>
      <title>{titulo}</title>
      <meta name="description" content={j('meta_desc')} />
      <meta name="robots" content="noindex" />
    </Helmet>
  )

  if (!jogo) {
    return (
      <div className="extras-page jogar-pagina">
        {cabecalho}
        <Link to="/games" className="games-voltar-area">{j('voltar')}</Link>
        <p className="jogar-aviso">{j('nao_encontrado')}</p>
      </div>
    )
  }

  if (checkout === 'ok' || checkout === 'cancelado') {
    const ok = checkout === 'ok'
    return (
      <div className="extras-page jogar-pagina">
        {cabecalho}
        <section className="jogar-cartao">
          <h1 className="jogar-cartao__titulo">{j(ok ? 'checkout_ok_titulo' : 'checkout_cancelado_titulo')}</h1>
          <p>{j(ok ? 'checkout_ok_texto' : 'checkout_cancelado_texto')}</p>
          <div className="jogar-cartao__acoes">
            <button type="button" className="if-btn if-btn--primary" onClick={() => window.close()}>{j('fechar_aba')}</button>
            <Link to={`/jogar/${jogo.slug}`} className="if-btn if-btn--ghost">{j('jogar_aqui')}</Link>
          </div>
        </section>
      </div>
    )
  }

  if (carregando || (user && !perfil)) {
    return <div className="extras-page jogar-pagina">{cabecalho}<p className="jogar-aviso">{j('preparando')}</p></div>
  }

  if (!user) {
    return (
      <div className="extras-page jogar-pagina">
        {cabecalho}
        <Link to={jogo.pagina} className="games-voltar-area">{j('voltar')}</Link>
        <section className="jogar-cartao">
          <h1 className="jogar-cartao__titulo">{jogo.nome}</h1>
          <p>{j('precisa_login')}</p>
          <div className="jogar-cartao__acoes">
            <Link to="/login" className="if-btn if-btn--primary">{j('entrar')}</Link>
            <Link to="/cadastro" className="if-btn if-btn--ghost">{j('criar_conta')}</Link>
          </div>
        </section>
      </div>
    )
  }

  const elite = nivel === 'elite'
  const mostrarPalco = fase === 'carregando' || fase === 'jogando'

  return (
    <div className="extras-page jogar-pagina">
      {cabecalho}
      <div className="jogar-barra">
        <Link to={jogo.pagina} className="games-voltar-area">{j('voltar')}</Link>
        {variante && <span className="jogar-barra__variante">{j(`variante_${variante}`)}</span>}
        <span className={`jogar-barra__salvo jogar-barra__salvo--${salvamento || 'nada'}`} aria-live="polite">
          {salvamento ? j(`salvamento_${salvamento}`) : ''}
        </span>
        {fase === 'jogando' && telaCheiaSuportada() && (
          <button type="button" className="if-btn if-btn--ghost jogar-barra__botao" onClick={alternarTelaCheia}>
            {j(telaCheia ? 'sair_tela_cheia' : 'tela_cheia')}
          </button>
        )}
        {elite && fase !== 'escolher' && (
          <button type="button" className="if-btn if-btn--ghost jogar-barra__botao" onClick={trocarVersao}>{j('trocar_versao')}</button>
        )}
      </div>

      {fase === 'escolher' && (
        <section className="jogar-cartao">
          <h1 className="jogar-cartao__titulo">{jogo.nome}</h1>
          {elite ? (
            <div className="jogar-versoes">
              <button type="button" className="jogar-versao jogar-versao--premium" onClick={() => iniciar('premium')}>
                <strong>{j('versao_premium')}</strong>
                <span>{j('versao_premium_desc')}</span>
              </button>
              <button type="button" className="jogar-versao" onClick={() => iniciar('gratis')}>
                <strong>{j('versao_gratis')}</strong>
                <span>{j('versao_gratis_desc')}</span>
              </button>
            </div>
          ) : (
            <>
              <p>{j('versao_gratis_desc')}</p>
              <div className="jogar-cartao__acoes">
                <button type="button" className="if-btn if-btn--primary" onClick={() => iniciar('gratis')}>{j('jogar')}</button>
              </div>
              <p className="jogar-cartao__nota">{j('assinante_premium')} <Link to="/assinar">{j('ver_assinatura')}</Link></p>
            </>
          )}
          <p className="jogar-cartao__nota">{j('controles')}</p>
          {ehIPhone() && !abertoDaTelaInicial() && <p className="jogar-iphone">{j('iphone_tela_inicial')}</p>}
        </section>
      )}

      {fase === 'erro' && (
        <section className="jogar-cartao" role="alert">
          <p>{j(`erro_${erro}`)}</p>
          <div className="jogar-cartao__acoes">
            <button type="button" className="if-btn if-btn--primary" onClick={trocarVersao}>{j('tentar_de_novo')}</button>
          </div>
        </section>
      )}

      {mostrarPalco && (
        <div ref={palcoRef} className={`jogar-palco${telaCheia ? ' jogar-palco--cheia' : ''}`}>
          <canvas
            ref={canvasRef}
            id="unity-canvas"
            className="jogar-canvas"
            tabIndex={0}
            aria-label={jogo.nome}
            onPointerDown={focarJogo}
            onContextMenu={(e) => e.preventDefault()}
          />
          {fase === 'carregando' && (
            <div className="jogar-carregando">
              <p>{j('carregando', { pct: Math.round(progresso * 100) })}</p>
              <progress className="jogar-carregando__barra" value={progresso} max={1} />
            </div>
          )}
        </div>
      )}

      {fase === 'jogando' && ehIPhone() && !abertoDaTelaInicial() && <p className="jogar-iphone">{j('iphone_tela_inicial')}</p>}

      {clique && (
        <div className="jogar-popup" role="dialog" aria-modal="true" aria-labelledby="jogar-popup-titulo">
          <div className="jogar-cartao">
            <h2 id="jogar-popup-titulo" className="jogar-cartao__titulo">{j('popup_titulo')}</h2>
            <p>{j('popup_texto')}</p>
            <div className="jogar-cartao__acoes">
              <button type="button" className="if-btn if-btn--primary" onClick={() => responderClique(true)}>{j('popup_abrir')}</button>
              <button type="button" className="if-btn if-btn--ghost" onClick={() => responderClique(false)}>{j('cancelar')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
