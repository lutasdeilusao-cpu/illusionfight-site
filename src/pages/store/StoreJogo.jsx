// Página de venda de cada jogo (/ldi-store/:slug), pensada pra vender:
// preço grande no topo com desconto e prazo, compra em um toque, demo no
// navegador, "compre junto", mais do mesmo estúdio e jogos parecidos.
// No celular a compra fica numa barra presa embaixo, acima das abas.
import { useEffect, useMemo } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { BotaoCarrinho, BotaoDesejo, Capa, CardJogo, Ico, MolduraLoja, ParteDoDev, PlayerMidia, Preco, Relogio, Selos, useAviso } from './componentes'
import {
  ROTA_LOJA, compraSimulada, capaDoJogo, descontoAtivo, formatarPreco, idDoYoutube, jogoPorSlug, nomeDoJogo, pacoteDe, precoDoPacote,
  precoFinal, registrarEvento, textoDoJogo, urlDaDemo, useCarrinho, useCatalogo, vendavel,
} from './loja'
import './LdiStore.css'

export default function StoreJogo() {
  const { slug } = useParams()
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const jogo = jogoPorSlug(jogos, slug)
  const { por, tem } = useCarrinho()
  const navigate = useNavigate()
  const [Aviso, avisar] = useAviso()

  useEffect(() => {
    if (jogo) registrarEvento('visita', { jogo: jogo.slug, idioma: locale, origem: document.referrer ? new URL(document.referrer).hostname : null })
  }, [jogo?.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const { doEstudio, parecidos } = useMemo(() => {
    if (!jogo) return { doEstudio: [], parecidos: [] }
    const outros = jogos.filter(j => j.slug !== jogo.slug)
    const doEstudio = outros.filter(j => j.estudio === jogo.estudio)
    const parecidos = outros
      .filter(j => j.estudio !== jogo.estudio)
      .map(j => ({ j, n: (j.generos || []).filter(g => jogo.generos?.includes(g)).length }))
      .filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 4).map(x => x.j)
    return { doEstudio, parecidos }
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
  // Artes do jogo para os banners da página: galeria, depois capa.
  const artes = [...(jogo.galeria || []), jogo.capa].filter(Boolean)
  const arte = (i) => (artes.length ? artes[i % artes.length] : null)
  const final = precoFinal(jogo)
  const d = descontoAtivo(jogo)
  const url = `https://illusionfight.com${ROTA_LOJA}/${jogo.slug}`
  const yt = idDoYoutube(jogo.youtube)
  const imagemOg = yt ? `https://i.ytimg.com/vi/${yt}/maxresdefault.jpg` : capaDoJogo(jogo)
  const demo = urlDaDemo(jogo)
  const pacote = pacoteDe(jogo.slug)
  const pac = pacote ? precoDoPacote(pacote, jogos) : null

  // Comprar agora = põe no carrinho e já leva pra lá.
  const comprarAgora = () => {
    registrarEvento('comprar', { jogo: jogo.slug })
    por([jogo.slug], 'comprar_agora')
    navigate(`${ROTA_LOJA}/carrinho`)
  }
  const jogarDemo = () => registrarEvento('jogar', { jogo: jogo.slug, params: { demo: true } })
  const compartilhar = async () => {
    registrarEvento('compartilhar', { jogo: jogo.slug })
    try {
      if (navigator.share) await navigator.share({ title: nome, text: tx.tagline, url })
      else { await navigator.clipboard.writeText(url); avisar({ texto: t('store.jogo.copiado') }) }
    } catch { /* cancelou */ }
  }
  const levarPacote = () => {
    por(pacote.jogos, 'compre_junto')
    avisar({ texto: t('store.junto.adicionado'), link: { to: `${ROTA_LOJA}/carrinho`, texto: t('store.carrinho.ver') } })
  }

  // A demo da LDI abre no próprio portal; a do parceiro, na página da demo (domínio isolado).
  // Demo é obrigatória para entrar na boutique (20/12). Na prévia, jogo sem build abre a demo simulada.
  const destinoDemo = demo ? (demo.startsWith('/') ? demo : `${ROTA_LOJA}/${jogo.slug}/demo`) : (compraSimulada() ? `${ROTA_LOJA}/${jogo.slug}/demo` : null)
  const botaoDemo = (classe = '') => (destinoDemo
    ? <Link to={destinoDemo} className={`if-btn ls-btn-demo ${classe}`} onClick={jogarDemo}><Ico nome="controle" /><span>{t('store.jogo.demo_cta')}</span></Link>
    : null)

  // Ação principal: comprar (pago), jogar (grátis) ou guardar na lista (em breve).
  const emBreve = !vendavel(jogo) && final !== 0
  let principal
  if (vendavel(jogo)) principal = <button type="button" className="if-btn if-btn--primary ls-cta" onClick={comprarAgora}>{t('store.jogo.comprar_agora')}</button>
  else if (final === 0 && jogo.jogarNoSite) principal = <Link to={jogo.jogarNoSite} className="if-btn if-btn--primary ls-cta" onClick={jogarDemo}>{t('store.jogo.jogar')}</Link>
  else principal = <BotaoDesejo jogo={jogo} origem="cta" texto />

  const classificacao = jogo.classificacao === 'L' ? t('store.jogo.classificacao_l') : t('store.jogo.classificacao_n', { n: jogo.classificacao })
  const detalhes = [
    [t('store.jogo.estudio'), `${jogo.estudio}${jogo.pais ? ` · ${jogo.pais}` : ''}`],
    [t('store.jogo.lancamento'), jogo.situacao === 'em_breve' ? `${t('store.jogo.situacao.em_breve')} · ${jogo.lancamento}` : jogo.lancamento],
    [t('store.jogo.plataformas'), (jogo.plataformas || []).map(p => t(`store.plataformas.${p}`)).join(', ')],
    [t('store.jogo.modos'), (jogo.modos || []).map(m => t(`store.modos.${m}`)).join(', ')],
    [t('store.jogo.idiomas'), (jogo.idiomas || []).map(i => t(`store.idiomas.${i}`)).join(', ')],
    [t('store.jogo.classificacao'), classificacao],
  ].filter(([, v]) => v)
  const temPc = (jogo.plataformas || []).some(p => ['windows', 'mac', 'linux'].includes(p))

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
        {/* Fundo de cinema: a arte do jogo, desfocada, atrás do topo da página. */}
        {arte(0) && <div className="ls-jogo-fundo" aria-hidden="true"><img src={arte(0)} alt="" /></div>}
        <nav className="ls-trilha" aria-label={t('store.jogo.voltar')}>
          <Link to={ROTA_LOJA}><Ico nome="seta" /> {t('store.jogo.voltar')}</Link>
          {jogo.generos?.[0] && <><span aria-hidden="true">/</span><Link to={`${ROTA_LOJA}/buscar?genero=${jogo.generos[0]}`}>{t(`store.generos.${jogo.generos[0]}`)}</Link></>}
        </nav>

        {jogo.exemplo && (
          <aside className="ls-exemplo" role="note">
            <b>{t('store.jogo.exemplo_titulo')}</b>
            <span>{t('store.jogo.exemplo_texto', { nome, estudio: jogo.estudio })}</span>
          </aside>
        )}

        <div className="ls-pagina__grade">
          <div className="ls-pagina__esquerda">
            <header className="ls-pagina__topo">
              <Selos jogo={jogo} />
              <h1 className="ls-pagina__nome">{nome}</h1>
              <p className="ls-pagina__estudio">{t('store.jogo.por', { estudio: jogo.estudio })}</p>
            </header>
            <div className="ls-pagina__midia"><PlayerMidia jogo={jogo} /></div>
          </div>

          {/* Caixa de compra: o preço é a primeira coisa que se vê (Baymard). */}
          <aside className="ls-compra">
            <div className="ls-compra__caixa">
              <div className="ls-compra__preco">
                <Preco jogo={jogo} grande economiaVisivel />
                {d > 0 && jogo.promoAte && <Relogio ate={jogo.promoAte} />}
                {jogo.exemplo && final > 0 && <span className="ls-compra__nota">{t('store.preco.ilustrativo')}</span>}
                {jogo.precoNoJogo > 0 && <span className="ls-compra__nota">{t('store.preco.no_jogo', { preco: formatarPreco(jogo.precoNoJogo, locale) })}</span>}
              </div>
              <div className="ls-compra__botoes">
                {principal}
                <BotaoCarrinho jogo={jogo} origem="pagina" />
                {botaoDemo()}
                {temPc && <Link to={`${ROTA_LOJA}/launcher`} className="if-btn ls-btn-launcher"><Ico nome="baixar" /><span>{t('store.jogo.baixar_launcher')}</span></Link>}
                <div className="ls-compra__menores">
                  {principal.type !== BotaoDesejo && <BotaoDesejo jogo={jogo} origem="pagina" texto />}
                  <button type="button" className="ls-icone-botao ls-icone-botao--texto" onClick={compartilhar}><Ico nome="compartilhar" /><span>{t('store.jogo.compartilhar')}</span></button>
                </div>
              </div>
              <ul className="ls-compra__garantias">
                <li><Ico nome="baixar" />{t('store.jogo.sem_drm')}</li>
                <li><Ico nome="relogio" />{t('store.jogo.reembolso')}</li>
              </ul>
              {jogo.origem !== 'ldi' && <ParteDoDev estudio={jogo.estudio} />}
            </div>
            <p className="ls-compra__tagline">{tx.tagline}</p>
            <ul className="ls-tags">
              {(jogo.generos || []).map(g => <li key={g}><Link to={`${ROTA_LOJA}/buscar?genero=${g}`}>{t(`store.generos.${g}`)}</Link></li>)}
            </ul>
          </aside>
        </div>

        {/* Compre junto: dois jogos com desconto extra (pacote do estúdio ou da LDI). */}
        {pac && pac.itens.length > 1 && (
          <section className="ls-junto">
            <header>
              <span className="ls-rotulo">{t('store.junto.rotulo')}</span>
              <h2 className="ls-titulo">{t('store.junto.titulo')}</h2>
            </header>
            <div className="ls-junto__corpo">
              <ul className="ls-junto__itens">
                {pac.itens.map((j, i) => (
                  <li key={j.slug}>
                    {i > 0 && <span className="ls-junto__mais" aria-hidden="true"><Ico nome="mais" /></span>}
                    <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-junto__item">
                      <Capa jogo={j} />
                      <span className="ls-junto__nome">{nomeDoJogo(j, locale)}</span>
                      <Preco jogo={j} />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="ls-junto__total">
                <span className="ls-junto__extra">{t('store.junto.extra', { pct: pacote.desconto })}</span>
                <s className="ls-preco__de">{formatarPreco(pac.cheio, locale)}</s>
                <b className="ls-junto__valor">{formatarPreco(pac.total, locale)}</b>
                <span className="ls-preco__economia">{t('store.preco.economize', { valor: formatarPreco(pac.cheio - pac.total, locale) })}</span>
                <button type="button" className="if-btn if-btn--primary" onClick={levarPacote} disabled={pacote.jogos.every(tem)}>
                  {pacote.jogos.every(tem) ? t('store.junto.ja') : t('store.junto.levar', { n: pac.itens.length })}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Navegação da página: pula direto para cada parte. */}
        <nav className="ls-jogo-secoes" aria-label={nome}>
          <a href="#sobre">{t('store.jogo.sobre')}</a>
          {tx.recursos?.length > 0 && <a href="#destaques">{t('store.jogo.recursos')}</a>}
          <a href="#detalhes">{t('store.jogo.detalhes')}</a>
          {(doEstudio.length > 0 || parecidos.length > 0) && <a href="#mais">{t('store.jogo.mais')}</a>}
        </nav>

        {/* Sobre: texto ao lado de uma arte grande do jogo. */}
        <section id="sobre" className="ls-jogo-sobre">
          <div className="ls-jogo-sobre__texto">
            <span className="ls-rotulo">{t('store.jogo.sobre_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.jogo.sobre')}</h2>
            {(tx.sobre || []).map((p, i) => <p key={i} className={i === 0 ? 'ls-jogo-sobre__abre' : ''}>{p}</p>)}
            {tx.curadoria && (
              <blockquote className="ls-jogo-curadoria"><b>{t('store.jogo.curadoria')}</b>{tx.curadoria}</blockquote>
            )}
          </div>
          {arte(1) && <figure className="ls-jogo-sobre__arte"><img src={arte(1)} alt="" loading="lazy" decoding="async" /></figure>}
        </section>

        {/* Destaques: cada recurso vira um cartão com arte. */}
        {tx.recursos?.length > 0 && (
          <section id="destaques" className="ls-jogo-destaques">
            <header><span className="ls-rotulo">{t('store.jogo.recursos_rotulo')}</span><h2 className="ls-titulo">{t('store.jogo.recursos')}</h2></header>
            <ul>
              {tx.recursos.map((r, i) => (
                <li key={r} className="ls-jogo-destaque">
                  {arte(i + 2) && <img src={arte(i + 2)} alt="" loading="lazy" decoding="async" />}
                  <span className="ls-jogo-destaque__n">{String(i + 1).padStart(2, '0')}</span>
                  <b>{r}</b>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Faixa de arte: respiro visual com a frase do jogo e a demo à mão. */}
        <section className="ls-jogo-faixa">
          {arte(0) && <img src={arte(0)} alt="" loading="lazy" decoding="async" />}
          <div className="ls-jogo-faixa__texto">
            <p>{tx.tagline}</p>
            <div className="ls-jogo-faixa__botoes">
              {destinoDemo && botaoDemo()}
              {!destinoDemo && principal}
            </div>
          </div>
        </section>

        <section id="detalhes" className="ls-jogo-detalhes">
          <header><span className="ls-rotulo">{t('store.jogo.detalhes_rotulo')}</span><h2 className="ls-titulo">{t('store.jogo.detalhes')}</h2></header>
          <dl className="ls-jogo-detalhes__grade">
            {detalhes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <ul className="ls-garantias ls-jogo-detalhes__garantias">
            <li><Ico nome="baixar" /><span><b>{t('store.garantias.sem_drm')}</b>{t('store.garantias.sem_drm_sub')}</span></li>
            <li><Ico nome="relogio" /><span><b>{t('store.garantias.reembolso')}</b>{t('store.garantias.reembolso_sub')}</span></li>
            <li><Ico nome="controle" /><span><b>{t('store.garantias.demo')}</b>{t('store.garantias.demo_sub')}</span></li>
            <li><Ico nome="coracao" cheio /><span><b>{t('store.garantias.dev90')}</b>{t('store.garantias.dev90_sub')}</span></li>
          </ul>
        </section>

        <div id="mais" />
        {doEstudio.length > 0 && (
          <section className="ls-fileira">
            <header className="ls-fileira__topo"><div><span className="ls-rotulo">{jogo.estudio}</span><h2 className="ls-titulo">{t('store.jogo.do_estudio')}</h2></div></header>
            <ul className="ls-fileira__lista">{doEstudio.map(j => <li key={j.slug}><CardJogo jogo={j} origem="do_estudio" /></li>)}</ul>
          </section>
        )}
        {parecidos.length > 0 && (
          <section className="ls-fileira">
            <header className="ls-fileira__topo"><div><span className="ls-rotulo">{t('store.jogo.parecidos_rotulo')}</span><h2 className="ls-titulo">{t('store.jogo.parecidos')}</h2></div></header>
            <ul className="ls-fileira__lista">{parecidos.map(j => <li key={j.slug}><CardJogo jogo={j} origem="parecidos" /></li>)}</ul>
          </section>
        )}
      </article>

      {/* Barra de compra do celular: preço e botão sempre no polegar. */}
      <div className="ls-barra-compra">
        <div className="ls-barra-compra__preco">
          <span className="ls-barra-compra__nome">{nome}</span>
          <Preco jogo={jogo} />
        </div>
        <BotaoDesejo jogo={jogo} origem="barra" />
        {emBreve && destinoDemo ? botaoDemo('ls-cta') : principal}
      </div>

      <Aviso />
    </MolduraLoja>
  )
}
