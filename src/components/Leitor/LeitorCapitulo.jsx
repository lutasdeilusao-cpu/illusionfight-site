import { useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import ReactMarkdown from 'react-markdown'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useReader } from '../../context/ReaderContext'
import { useBarraAutoOculta } from '../../hooks/useBarraAutoOculta'
import ConviteConta from '../ConviteConta/ConviteConta'
import { jaConvidouNestaSessao, marcarConviteSessao } from '../../lib/conviteSessao'
import LeitorBarra from './LeitorBarra'
import LeitorAjustes from './LeitorAjustes'
import LeitorFim from './LeitorFim'
import { leitorMarkdown, semTituloDoArquivo } from './leitorMarkdown'
import { useLeitorPreferencias } from './useLeitorPreferencias'
import { useProgressoLeitura, minutosDeLeitura } from './useProgressoLeitura'
import { registrarAbertura, registrarLeitura } from '../../lib/historias/historico'
import { RecomendacaoFim } from '../Recomendacoes/Recomendacoes'
import { trackEvent } from '../../lib/analytics'
import './LeitorCapitulo.css'

/* O LEITOR de capítulo de texto do site — um só pra linha principal, contos
   e obras (30/09/2026; antes eram três cópias de ~200 linhas cada). A página
   de cada tipo só resolve o dado (qual .md, quem pode ler, próximo e anterior)
   e entrega aqui. Aqui é só apresentação: barra, cabeçalho, texto, ajustes e
   o fim com reações.

   Props:
     md            texto do capítulo (markdown)
     carregando    ainda buscando o .md
     naoEncontrado capítulo inexistente ou não liberado
     eyebrow       "CONTOS DE ILUSÃO"
     obra          nome da história (vai na barra e no cabeçalho)
     numero        "03" | null
     titulo        título do capítulo
     tituloAba     <title> da página
     onVoltar      volta pro índice
     indice        { rota, rotulo }
     anterior / proximo   { rota, titulo, numero, resumo } | null
     reacoes       { titulo, capitulo } — chave das reações (ver lib/webshard/reacoes)
     isAdmin, semConta   (semConta = visitante: lê tudo e vê o convite de conta no fim)
     sentinelRef   ref opcional no fim do texto (conquista de leitura completa)
     historia      o título do catálogo (lib/historias/catalogo) — histórico e recomendação
     capId         id do capítulo aberto
     completa      este é o último capítulo que a história TEM
     idioma */
export default function LeitorCapitulo({
  md = '', carregando, naoEncontrado, eyebrow, obra, numero, titulo, tituloAba,
  onVoltar, indice, anterior, proximo, reacoes, isAdmin, semConta, sentinelRef, idioma,
  historia, capId, completa,
}) {
  const { t } = useLanguage()
  const { setReaderMode } = useReader()
  const prefs = useLeitorPreferencias()
  const [ajustes, setAjustes] = useState(false)
  const { visivel } = useBarraAutoOculta()
  const textoRef = useRef(null)

  useEffect(() => { setReaderMode(true); return () => setReaderMode(false) }, [setReaderMode])

  const corpo = useMemo(() => semTituloDoArquivo(md), [md])
  const minutos = useMemo(() => minutosDeLeitura(corpo), [corpo])
  const pct = useProgressoLeitura(textoRef, corpo)

  // Histórico de leitura (base das recomendações): abriu → "continuar lendo";
  // passou de 95% do texto → capítulo lido (e história terminada, se era o último).
  useEffect(() => { if (historia && capId) registrarAbertura(historia, capId) }, [historia, capId])
  const lidoRef = useRef(null)
  useEffect(() => {
    if (!historia || !capId || carregando || pct < 95 || lidoRef.current === capId) return
    lidoRef.current = capId
    registrarLeitura(historia, capId, completa)
  }, [historia, capId, completa, carregando, pct])

  // Convite no MEIO da leitura, só pra visitante sem conta (10/12/2026: a
  // maioria saía antes do fim e nunca via o convite do fim do capítulo).
  // Aparece ao passar de 35%, uma vez por aba.
  const [meioAberto, setMeioAberto] = useState(false)
  useEffect(() => {
    if (!semConta || carregando || pct < 35) return
    try { if (sessionStorage.getItem('ldi-leitor-meio-convite')) return; sessionStorage.setItem('ldi-leitor-meio-convite', '1') } catch { return }
    if (jaConvidouNestaSessao()) return // um convite por sessão (10/12/2026)
    marcarConviteSessao('meio_capitulo')
    setMeioAberto(true)
    trackEvent('signup_prompt_view', { placement: 'meio_capitulo' })
  }, [semConta, carregando, pct])

  if (naoEncontrado) {
    return (
      <main className="leitor leitor--vazio">
        <Helmet><title>{t('pages.helmet.capitulo_nao_encontrado')}</title></Helmet>
        <p className="leitor-vazio__texto">{t('pages.livro.nao_encontrado')}</p>
        <Link to={indice.rota} className="leitor-vazio__link">{indice.rotulo}</Link>
      </main>
    )
  }

  return (
    <main className={`leitor leitor--fonte-${prefs.fonte} leitor--espaco-${prefs.espaco}`} style={{ '--leitor-tamanho': `${prefs.tamanho}px` }}>
      <Helmet><title>{tituloAba}</title></Helmet>
      <LeitorBarra visivel={visivel || ajustes} onVoltar={onVoltar} rotulo={numero ? `${t('pages.leitor.cap')} ${numero}` : eyebrow} nome={obra} pct={pct} onAjustes={() => setAjustes(true)} />

      <header className="leitor-cabeca">
        <span className="leitor-cabeca__eyebrow">{eyebrow}</span>
        <span className="leitor-cabeca__obra">{obra}</span>
        {numero && <span className="leitor-cabeca__numero" aria-hidden="true">{numero}</span>}
        <h1 className="leitor-cabeca__titulo">{titulo}</h1>
        <span className="leitor-cabeca__meta">{carregando ? '…' : t('pages.leitor.minutos', { n: minutos })}</span>
      </header>

      <article className="leitor-texto" ref={textoRef}>
        <ReactMarkdown components={leitorMarkdown}>{corpo}</ReactMarkdown>
        {sentinelRef && <div ref={sentinelRef} className="leitor-texto__sentinela" />}
      </article>

      {!carregando && (
        <LeitorFim reacoes={reacoes} idioma={idioma} isAdmin={isAdmin} proximo={proximo} anterior={anterior} indice={indice} />
      )}
      {/* Acabou o que tem pra ler desta história: recomenda a próxima (Isaias, 30/09/2026). */}
      {!carregando && semConta && <ConviteConta />}
      {!carregando && !proximo && historia && <RecomendacaoFim historia={historia} completa={completa} />}

      {meioAberto && (
        <aside className="leitor-meio-convite" role="status">
          <p>{t('pages.leitor.meio_convite')}</p>
          <Link to="/cadastro" className="if-btn if-btn--amber" onClick={() => { trackEvent('signup_cta_click', { placement: 'meio_capitulo' }); setMeioAberto(false) }}>{t('pages.leitor.meio_criar')}</Link>
          <button type="button" className="leitor-meio-convite__x" aria-label={t('pages.leitor.meio_fechar')} onClick={() => setMeioAberto(false)}>×</button>
        </aside>
      )}

      <LeitorAjustes aberto={ajustes} onFechar={() => setAjustes(false)} prefs={prefs} />
    </main>
  )
}
