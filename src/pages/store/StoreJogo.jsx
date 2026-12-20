// Página de venda de cada jogo (/ldi-store/:slug), no espírito da Steam:
// trailer e imagens em cima, compra à mão, detalhes e jogos parecidos.
// No celular a compra fica numa barra presa embaixo, logo acima das abas.
import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { BotaoDesejo, CardJogo, Ico, MolduraLoja, PlayerMidia, Preco, Selos } from './componentes'
import {
  ROTA_LOJA, capaDoJogo, formatarPreco, idDoYoutube, jogoPorSlug, nomeDoJogo, precoFinal,
  registrarEvento, textoDoJogo, useCatalogo,
} from './loja'
import './LdiStore.css'

export default function StoreJogo() {
  const { slug } = useParams()
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const jogo = jogoPorSlug(jogos, slug)
  const [aviso, setAviso] = useState('')

  useEffect(() => { if (jogo) registrarEvento('visita', { jogo: jogo.slug, idioma: locale, origem: document.referrer ? new URL(document.referrer).hostname : null }) }, [jogo?.slug]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!aviso) return; const id = setTimeout(() => setAviso(''), 3200); return () => clearTimeout(id) }, [aviso])

  const parecidos = useMemo(() => {
    if (!jogo) return []
    return jogos
      .filter(j => j.slug !== jogo.slug)
      .map(j => ({ j, n: (j.generos || []).filter(g => jogo.generos?.includes(g)).length }))
      .filter(x => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map(x => x.j)
  }, [jogos, jogo])

  if (!jogo) {
    return (
      <MolduraLoja>
        <div className="ls-vazio">
          <p>{t('store.jogo.nao_encontrado')}</p>
          <Link to={ROTA_LOJA} className="if-btn if-btn--ghost">{t('store.jogo.voltar')}</Link>
        </div>
      </MolduraLoja>
    )
  }

  const nome = nomeDoJogo(jogo, locale)
  const tx = textoDoJogo(jogo, locale)
  const final = precoFinal(jogo)
  const url = `https://illusionfight.com${ROTA_LOJA}/${jogo.slug}`
  const yt = idDoYoutube(jogo.youtube)
  const imagemOg = yt ? `https://i.ytimg.com/vi/${yt}/maxresdefault.jpg` : capaDoJogo(jogo)

  const comprar = () => {
    registrarEvento('comprar', { jogo: jogo.slug })
    setAviso(t('store.jogo.comprar_em_breve'))
  }
  const compartilhar = async () => {
    registrarEvento('compartilhar', { jogo: jogo.slug })
    try {
      if (navigator.share) await navigator.share({ title: nome, text: tx.tagline, url })
      else { await navigator.clipboard.writeText(url); setAviso(t('store.jogo.copiado')) }
    } catch { /* cancelou */ }
  }

  // A ação principal muda com o jogo: exemplo trava, jogo web joga, jogo pago compra.
  let principal
  if (jogo.exemplo) principal = <button type="button" className="if-btn ls-cta ls-cta--travado" disabled>{t('store.jogo.exemplo_botao')}</button>
  else if (jogo.jogarNoSite && final === 0) principal = <Link to={jogo.jogarNoSite} className="if-btn if-btn--primary ls-cta" onClick={() => registrarEvento('jogar', { jogo: jogo.slug })}>{t('store.jogo.jogar')}</Link>
  else if (final > 0) principal = <button type="button" className="if-btn if-btn--primary ls-cta" onClick={comprar}>{t('store.jogo.comprar')}</button>
  else principal = <BotaoDesejo jogo={jogo} origem="cta" texto />
  const secundario = !jogo.exemplo && jogo.jogarNoSite && final !== 0
    ? <Link to={jogo.jogarNoSite} className="if-btn if-btn--ghost ls-cta" onClick={() => registrarEvento('jogar', { jogo: jogo.slug })}>{t('store.jogo.jogar_gratis')}</Link>
    : null

  const classificacao = jogo.classificacao === 'L' ? t('store.jogo.classificacao_l') : t('store.jogo.classificacao_n', { n: jogo.classificacao })
  const detalhes = [
    [t('store.jogo.estudio'), `${jogo.estudio}${jogo.pais ? ` · ${jogo.pais}` : ''}`],
    [t('store.jogo.lancamento'), jogo.situacao === 'em_breve' ? `${t('store.jogo.situacao.em_breve')} · ${jogo.lancamento}` : jogo.lancamento],
    [t('store.jogo.plataformas'), (jogo.plataformas || []).map(p => t(`store.plataformas.${p}`)).join(', ')],
    [t('store.jogo.modos'), (jogo.modos || []).map(m => t(`store.modos.${m}`)).join(', ')],
    [t('store.jogo.idiomas'), (jogo.idiomas || []).map(i => t(`store.idiomas.${i}`)).join(', ')],
    [t('store.jogo.classificacao'), classificacao],
  ].filter(([, v]) => v)

  return (
    <MolduraLoja classe="ls--jogo">
      <Helmet>
        <title>{`${nome} · ${t('store.marca')}`}</title>
        <meta name="description" content={tx.tagline} />
        <meta property="og:title" content={`${nome} · ${t('store.marca')}`} />
        <meta property="og:description" content={tx.tagline} />
        <meta property="og:url" content={url} />
        {imagemOg && <meta property="og:image" content={imagemOg} />}
        {jogo.exemplo && <meta name="robots" content="noindex" />}
      </Helmet>

      <article className="ls-pagina">
        <nav className="ls-trilha" aria-label={t('store.jogo.voltar')}>
          <Link to={ROTA_LOJA}><Ico nome="seta" /> {t('store.jogo.voltar')}</Link>
        </nav>

        {jogo.exemplo && (
          <aside className="ls-exemplo" role="note">
            <b>{t('store.jogo.exemplo_titulo')}</b>
            <span>{t('store.jogo.exemplo_texto', { nome, estudio: jogo.estudio })}</span>
          </aside>
        )}

        <header className="ls-pagina__topo">
          <Selos jogo={jogo} />
          <h1 className="ls-pagina__nome">{nome}</h1>
          <p className="ls-pagina__estudio">{t('store.jogo.por', { estudio: jogo.estudio })}</p>
        </header>

        <div className="ls-pagina__grade">
          <div className="ls-pagina__midia"><PlayerMidia jogo={jogo} /></div>

          <aside className="ls-compra">
            <p className="ls-compra__tagline">{tx.tagline}</p>
            <ul className="ls-tags">
              {(jogo.generos || []).map(g => <li key={g}><Link to={`${ROTA_LOJA}/buscar?genero=${g}`}>{t(`store.generos.${g}`)}</Link></li>)}
            </ul>
            <div className="ls-compra__caixa">
              <div className="ls-compra__preco">
                <Preco jogo={jogo} grande />
                {jogo.exemplo && final > 0 && <span className="ls-compra__nota">{t('store.preco.ilustrativo')}</span>}
                {jogo.precoNoJogo > 0 && <span className="ls-compra__nota">{t('store.preco.no_jogo', { preco: formatarPreco(jogo.precoNoJogo, locale) })}</span>}
              </div>
              <div className="ls-compra__botoes">
                {principal}
                {secundario}
                <div className="ls-compra__menores">
                  {!(principal?.type === BotaoDesejo) && <BotaoDesejo jogo={jogo} origem="pagina" texto />}
                  <button type="button" className="ls-icone-botao ls-icone-botao--texto" onClick={compartilhar}><Ico nome="compartilhar" /><span>{t('store.jogo.compartilhar')}</span></button>
                </div>
              </div>
              {!jogo.exemplo && <p className="ls-compra__drm">{t('store.jogo.sem_drm')}</p>}
            </div>
          </aside>
        </div>

        <div className="ls-pagina__texto">
          <section className="ls-bloco">
            <h2 className="ls-titulo">{t('store.jogo.sobre')}</h2>
            {(tx.sobre || []).map((p, i) => <p key={i}>{p}</p>)}
            {tx.recursos?.length > 0 && (
              <>
                <h3 className="ls-bloco__sub">{t('store.jogo.recursos')}</h3>
                <ul className="ls-recursos">{tx.recursos.map(r => <li key={r}>{r}</li>)}</ul>
              </>
            )}
          </section>
          <section className="ls-bloco ls-bloco--detalhes">
            <h2 className="ls-titulo">{t('store.jogo.detalhes')}</h2>
            <dl className="ls-detalhes">
              {detalhes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>
        </div>

        {parecidos.length > 0 && (
          <section className="ls-fileira">
            <header className="ls-fileira__topo"><h2 className="ls-titulo">{t('store.jogo.parecidos')}</h2></header>
            <ul className="ls-fileira__lista">{parecidos.map(j => <li key={j.slug}><CardJogo jogo={j} origem="parecidos" /></li>)}</ul>
          </section>
        )}
      </article>

      {/* Barra de compra do celular: sempre à mão do polegar. */}
      <div className="ls-barra-compra">
        <div className="ls-barra-compra__preco">
          <span className="ls-barra-compra__nome">{nome}</span>
          <Preco jogo={jogo} />
        </div>
        <BotaoDesejo jogo={jogo} origem="barra" />
        {principal?.type === BotaoDesejo && secundario ? secundario : principal}
      </div>

      {aviso && <p className="ls-toast" role="status">{aviso}</p>}
    </MolduraLoja>
  )
}
