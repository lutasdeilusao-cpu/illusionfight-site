// Página de venda de cada jogo (/ldi-store/:slug), pensada pra vender:
// preço grande no topo com desconto e prazo, compra em um toque, demo no
// navegador, "compre junto", mais do mesmo estúdio e jogos parecidos.
// No celular a compra fica numa barra presa embaixo, acima das abas.
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { usePosse } from './creem'
import { AvaliacoesSteam, ExtrasMachick, GuiaMachick } from './Machick'
import { VitrineCupons } from './Cupons'
import { Helmet } from 'react-helmet-async'
import { useCompraLiberada } from './acessoLoja'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { guardarRef } from './afiliados'
import { useLanguage } from '../../context/LanguageContext'
import { BotaoCarrinho, BotaoDesejo, Capa, CardJogo, Ico, MolduraLoja, ParteDoDev, PlayerMidia, Preco, Relogio, Selos, useAviso } from './componentes'
import {
  moedaDaLoja, salvarMoeda, ROTA_LOJA, compraSimulada, miniDaArte, capaDoJogo, descontoAtivo, formatarPreco, idDoYoutube, jogoPorSlug, nomeDoJogo, pacoteDe, precoDoPacote,
  precoFinal, registrarEvento, textoDoJogo, urlDaDemo, useCarrinho, useCatalogo, vendavel,
} from './loja'
import './LdiStore.css'
import './SimuladorFinanceiro.css'

export default function StoreJogo() {
  const { slug } = useParams()
  const { user } = useAuth()
  const adquirido = usePosse(user?.id).some(p => p.jogo_slug === slug && p.status === 'ativa')
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const jogo = jogoPorSlug(jogos, slug)
  const { por, tem } = useCarrinho()
  const compraLiberada = useCompraLiberada()
  const navigate = useNavigate()
  const [Aviso, avisar] = useAviso()
  const [preferida, selecionar] = useState()
  const moeda = preferida?.locale === locale ? preferida.codigo : moedaDaLoja(locale)
  const escolherMoeda = codigo => {
    selecionar({ locale, codigo })
    salvarMoeda(locale, codigo)
  }

  // Link de creator (?ref=codigo): guarda para a compra deste jogo e tira da barra de endereço.
  const [params, definirParams] = useSearchParams()
  const ref = params.get('ref')
  useEffect(() => {
    if (!ref) return
    guardarRef(slug, ref)
    const resto = new URLSearchParams(params)
    resto.delete('ref')
    definirParams(resto, { replace: true })
  }, [ref, slug]) // eslint-disable-line react-hooks/exhaustive-deps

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
        <Helmet><title>{t('store.nao_encontrada.titulo')} · {t('store.marca')}</title><meta name="robots" content="noindex" /></Helmet>
        <div className="ls-vazio">
          <p>{t('store.jogo.nao_encontrado')}</p>
          <Link to={ROTA_LOJA || '/'} className="if-btn if-btn--ghost">{t('store.jogo.voltar')}</Link>
        </div>
      </MolduraLoja>
    )
  }

  const nome = nomeDoJogo(jogo, locale)
  const tx = textoDoJogo(jogo, locale)
  // Artes do jogo para os banners da página: galeria, depois capa.
  const artes = [...(jogo.galeria || []), jogo.capa].filter(Boolean)
  // Capturas de tela de verdade (as artes largas do jogo), para a galeria.
  const capturas = (jogo.galeria || []).filter(src => /\/ss_|1920x1080|unsplash/.test(src))
  const arte = (i) => (artes.length ? artes[i % artes.length] : null)
  const precos = jogo.precosRegionais
  const final = precoFinal(jogo)
  const d = descontoAtivo(jogo)
  const url = window.location.origin + window.location.pathname
  const yt = idDoYoutube(jogo.youtube)
  const imagemOg = yt ? `https://i.ytimg.com/vi/${yt}/maxresdefault.jpg` : capaDoJogo(jogo)
  const machick = jogo.slug === 'machick-2'
  const demo = urlDaDemo(jogo)
  const pacote = pacoteDe(jogo.slug)
  const pac = pacote ? precoDoPacote(pacote, jogos) : null

  // Comprar agora = põe no carrinho e já leva pra lá.
  const comprarAgora = () => {
    if (!compraLiberada()) return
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
    if (!compraLiberada()) return
    por(pacote.jogos, 'compre_junto')
    avisar({ texto: t('store.junto.adicionado'), link: { to: `${ROTA_LOJA}/carrinho`, texto: t('store.carrinho.ver') } })
  }

  // A demo da LDI abre no próprio portal; a do parceiro, na página da demo (domínio isolado).
  // Demo é obrigatória para entrar na boutique (20/12). Na prévia, jogo sem build abre a demo simulada.
  const destinoDemo = demo ? (demo.startsWith('/') ? demo : `${ROTA_LOJA}/${jogo.slug}/demo`) : (!machick && compraSimulada() ? `${ROTA_LOJA}/${jogo.slug}/demo` : null)
  const botaoDemo = (classe = '') => (destinoDemo
    ? <Link to={destinoDemo} className={`if-btn ls-btn-demo ${classe}`} onClick={jogarDemo}><Ico nome="controle" /><span>{t(demo ? 'store.jogo.demo_cta' : 'store.demo.simulada')}</span></Link>
    : null)

  // Ação principal: comprar (pago), jogar (grátis) ou guardar na lista (em breve).
  const emBreve = !vendavel(jogo) && final !== 0
  let principal
  if (adquirido) principal = <Link className="if-btn if-btn--primary ls-cta" to={ROTA_LOJA + '/conta'}>{t('store.conta.biblioteca')}</Link>
  else if (vendavel(jogo)) principal = <button type="button" className="if-btn if-btn--primary ls-cta" onClick={comprarAgora}>{t('store.jogo.comprar_agora')}</button>
  else if (final === 0 && jogo.jogarNoSite) principal = <Link to={jogo.jogarNoSite} className="if-btn if-btn--primary ls-cta" onClick={jogarDemo}>{t('store.jogo.jogar')}</Link>
  else principal = <BotaoDesejo jogo={jogo} origem="cta" texto />

  const classificacao = jogo.classificacao === 'L' ? t('store.jogo.classificacao_l') : t('store.jogo.classificacao_n', { n: jogo.classificacao })
  const detalhes = [
    [t('store.jogo.estudio'), `${jogo.estudio}${jogo.pais ? ` · ${jogo.pais}` : ''}`],
    jogo.publicadoras?.length ? [t('store.jogo.publicadoras'), jogo.publicadoras.join(', ')] : null,
    [t('store.jogo.lancamento'), jogo.situacao === 'em_breve'
      ? (jogo.lancadoEm ? t('store.jogo.em_breve_aqui') : [t('store.jogo.situacao.em_breve'), dataLegivel(jogo.lancamento, locale)].filter(Boolean).join(' · '))
      : dataLegivel(jogo.lancamento, locale)],
    jogo.lancadoEm ? [t('store.jogo.lancado_pc'), dataLegivel(jogo.lancadoEm, locale)] : null,
    [t('store.jogo.plataformas'), (jogo.plataformas || []).map(p => t(`store.plataformas.${p}`)).join(', ')],
    [t('store.jogo.modos'), (jogo.modos || []).map(m => t(`store.modos.${m}`)).join(', ')],
    [t('store.jogo.idiomas'), [
      (jogo.idiomas || []).map(i => t(`store.idiomas.${i}`)).join(', '),
      jogo.idiomasTotal > (jogo.idiomas || []).length ? t('store.jogo.idiomas_mais', { n: jogo.idiomasTotal - (jogo.idiomas || []).length }) : '',
    ].filter(Boolean).join(' ')],
    jogo.controle ? [t('store.jogo.controle'), t(`store.jogo.controle_${jogo.controle}`)] : null,
    [t('store.jogo.classificacao'), classificacao],
  ].filter(Boolean).filter(([, v]) => v)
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
          <Link to={ROTA_LOJA || '/'}><Ico nome="seta" /> {t('store.jogo.voltar')}</Link>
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
                {precos && (
                  <div className="ls-moedas" role="group" aria-label={t('store.preco.moeda')}>
                    {Object.keys(precos).map(codigo => (
                      <button key={codigo} type="button" aria-pressed={codigo === moeda} onClick={() => escolherMoeda(codigo)}>{codigo}</button>
                    ))}
                  </div>
                )}
                <Preco jogo={jogo} grande economiaVisivel moeda={moeda} />
                {d > 0 && jogo.promoAte && <Relogio ate={jogo.promoAte} />}
                {jogo.exemplo && final > 0 && <span className="ls-compra__nota">{t('store.preco.ilustrativo')}</span>}
                {jogo.precoNoJogo > 0 && <span className="ls-compra__nota">{t('store.preco.no_jogo', { preco: formatarPreco(jogo.precoNoJogo, locale) })}</span>}
              </div>
              {machick && <AvaliacoesSteam />}
              <div className="ls-compra__botoes">
                {principal}
                {!adquirido && <BotaoCarrinho jogo={jogo} origem="pagina" />}
                {jogo.oferta && <p className="ls-aviso">{t('store.segura.teste')} {t('store.segura.build')}</p>}
                {vendavel(jogo) && (!precos || moeda === 'BRL') && <VitrineCupons jogo={jogo} />}
                {(jogo.aceitaCupons === true || (jogo.aceitaCupons == null && jogo.origem === 'ldi')) && <p className="ls-cupom-autorizado">{t('store.cupons.autorizado')}</p>}
                {botaoDemo()}
                {temPc && !machick && <Link to={`${ROTA_LOJA}/launcher`} className="if-btn ls-btn-launcher"><Ico nome="baixar" /><span>{t('store.jogo.baixar_launcher')}</span></Link>}
                <div className="ls-compra__menores">
                  {principal.type !== BotaoDesejo && <BotaoDesejo jogo={jogo} origem="pagina" texto />}
                  <button type="button" className="ls-icone-botao ls-icone-botao--texto" onClick={compartilhar}><Ico nome="compartilhar" /><span>{t('store.jogo.compartilhar')}</span></button>
                </div>
              </div>
              {!machick && <ul className="ls-compra__garantias">
                <li><Ico nome="baixar" />{t('store.jogo.sem_drm')}</li>
                <li><Ico nome="relogio" />{t('store.jogo.reembolso')}</li>
              </ul>}
              {!machick && jogo.origem !== 'ldi' && <ParteDoDev estudio={jogo.estudio} />}
            </div>
            <p className="ls-compra__tagline">{tx.tagline}</p>
            <ul className="ls-tags">
              {(jogo.generos || []).map(g => <li key={g}><Link to={`${ROTA_LOJA}/buscar?genero=${g}`}>{t(`store.generos.${g}`)}</Link></li>)}
            </ul>
          </aside>
        </div>

        {/* Compre junto: dois jogos com desconto extra (pacote do estúdio ou da LDI). */}
        {!machick && <RaioXDecisao jogo={jogo} temDemo={Boolean(demo)} />}
        {!machick && jogo.origem !== 'ldi' && vendavel(jogo) && <ExtratoTransparente jogo={jogo} />}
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
          {capturas.length >= 6 && <a href="#galeria">{t('store.jogo.galeria')}</a>}
          {machick && <a href="#steam">{t('store.machick.recursos')}</a>}
          <a href="#detalhes">{t('store.jogo.detalhes')}</a>
          {(doEstudio.length > 0 || parecidos.length > 0) && <a href="#mais">{t('store.jogo.mais')}</a>}
        </nav>

        {/* Sobre: texto ao lado de uma arte grande do jogo. */}
        {machick ? <GuiaMachick jogo={jogo} /> : <section id="sobre" className="ls-jogo-sobre">
          <div className="ls-jogo-sobre__texto">
            <span className="ls-rotulo">{t('store.jogo.sobre_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.jogo.sobre')}</h2>
            {(tx.sobre || []).map((p, i) => <p key={i} className={i === 0 ? 'ls-jogo-sobre__abre' : ''}>{p}</p>)}
            {tx.curadoria && (
              <blockquote className="ls-jogo-curadoria"><b>{t('store.jogo.curadoria')}</b>{tx.curadoria}</blockquote>
            )}
          </div>
          {arte(1) && <figure className="ls-jogo-sobre__arte"><img src={arte(1)} alt="" loading="lazy" decoding="async" /></figure>}
        </section>}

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

        {/* Galeria completa: todas as capturas, abrem em tela cheia. */}
        {capturas.length >= 6 && <GaleriaJogo capturas={capturas} nome={nome} slug={jogo.slug} />}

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

        {machick && <ExtrasMachick />}
        <section id="detalhes" className="ls-jogo-detalhes">
          <header><span className="ls-rotulo">{t('store.jogo.detalhes_rotulo')}</span><h2 className="ls-titulo">{t('store.jogo.detalhes')}</h2></header>
          <dl className="ls-jogo-detalhes__grade">
            {detalhes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {jogo.requisitos && (
            <div className="ls-jogo-requisitos">
              <h3>{t('store.jogo.requisitos')}</h3>
              <dl>
                {['so', 'cpu', 'ram', 'video', 'espaco'].filter(k => jogo.requisitos[k]).map(k => (
                  <div key={k}><dt>{t(`store.jogo.req_${k}`)}</dt><dd>{jogo.requisitos[k]}</dd></div>
                ))}
              </dl>
            </div>
          )}
          {jogo.autorizado && <p className="ls-jogo-credito">{t('store.jogo.credito_parceiro', { estudio: jogo.estudio })}</p>}
          {!machick && <ul className="ls-garantias ls-jogo-detalhes__garantias">
            <li><Ico nome="baixar" /><span><b>{t('store.garantias.sem_drm')}</b>{t('store.garantias.sem_drm_sub')}</span></li>
            <li><Ico nome="relogio" /><span><b>{t('store.garantias.reembolso')}</b>{t('store.garantias.reembolso_sub')}</span></li>
            <li><Ico nome="controle" /><span><b>{t('store.garantias.demo')}</b>{t('store.garantias.demo_sub')}</span></li>
            <li><Ico nome="coracao" cheio /><span><b>{t('store.garantias.dev90')}</b>{t('store.garantias.dev90_sub')}</span></li>
          </ul>}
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
          <Preco jogo={jogo} moeda={moeda} />
        </div>
        <BotaoDesejo jogo={jogo} origem="barra" />
        {emBreve && destinoDemo ? botaoDemo('ls-cta') : principal}
      </div>

      <Aviso />
    </MolduraLoja>
  )
}

// Data AAAA-MM-DD no jeito de cada idioma ("10 de set. de 2025"); ano sozinho fica como está.
function dataLegivel(valor, locale) {
  // Só ano e mês (ex.: 2027-02): mostra "fev. de 2027" em vez do texto cru.
  if (valor && /^\d{4}-\d{2}$/.test(valor)) {
    const [a, m] = valor.split('-').map(Number)
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(a, m - 1, 1))
  }
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor
  const [a, m, d] = valor.split('-').map(Number)
  const loc = locale
  return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(a, m - 1, d))
}

// Galeria em grade; um toque abre a captura em tela cheia, com setas e teclado.
function GaleriaJogo({ capturas, nome, slug }) {
  const { t } = useLanguage()
  const [aberta, setAberta] = useState(-1)
  const total = capturas.length
  const ir = (passo) => setAberta(i => (i + passo + total) % total)

  useEffect(() => {
    if (aberta < 0) return undefined
    const tecla = (e) => {
      if (e.key === 'Escape') setAberta(-1)
      if (e.key === 'ArrowRight') ir(1)
      if (e.key === 'ArrowLeft') ir(-1)
    }
    window.addEventListener('keydown', tecla)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = antes }
  }, [aberta]) // eslint-disable-line react-hooks/exhaustive-deps

  const abrir = (i) => { setAberta(i); registrarEvento('midia', { jogo: slug, params: { i, galeria: true } }) }

  return (
    <section id="galeria" className="ls-jogo-galeria">
      <header><span className="ls-rotulo">{t('store.jogo.galeria_rotulo', { n: total })}</span><h2 className="ls-titulo">{t('store.jogo.galeria')}</h2></header>
      <ul>
        {capturas.map((src, i) => (
          <li key={src} className={i === 0 ? 'is-grande' : ''}>
            <button type="button" onClick={() => abrir(i)} aria-label={t('store.jogo.midia', { n: i + 1 })}>
              <img src={i === 0 ? src : miniDaArte(src)} alt="" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
      {aberta >= 0 && (
        <div className="ls-galeria-tela" role="dialog" aria-modal="true" aria-label={`${nome} · ${t('store.jogo.galeria')}`} onClick={() => setAberta(-1)}>
          <img src={capturas[aberta]} alt={t('store.jogo.midia', { n: aberta + 1 })} onClick={e => e.stopPropagation()} />
          <button type="button" className="ls-galeria-tela__seta is-antes" onClick={e => { e.stopPropagation(); ir(-1) }} aria-label={t('store.jogo.anterior')}>‹</button>
          <button type="button" className="ls-galeria-tela__seta is-depois" onClick={e => { e.stopPropagation(); ir(1) }} aria-label={t('store.jogo.proxima')}>›</button>
          <button type="button" className="ls-galeria-tela__fechar" onClick={() => setAberta(-1)} aria-label={t('store.jogo.fechar')}>×</button>
          <span className="ls-galeria-tela__conta">{aberta + 1} / {total}</span>
        </div>
      )}
    </section>
  )
}

// Raio-X de decisão rápida + estimativa local de compatibilidade (sem enviar dados).
function RaioXDecisao({ jogo, temDemo }) {
  const { t } = useLanguage()
  const [check, setCheck] = useState(null)
  const testarAparelho = () => {
    let gl2 = false
    try { gl2 = Boolean(document.createElement('canvas').getContext('webgl2')) } catch { gl2 = false }
    const ram = typeof navigator !== 'undefined' && navigator.deviceMemory ? `~${navigator.deviceMemory} GB RAM` : null
    setCheck({ ok: gl2, det: [gl2 ? 'WebGL 2' : 'WebGL 2 ×', ram].filter(Boolean).join(' · ') })
  }
  return (
    <section className="ls-decisao" aria-label={t('store.decisao.rotulo')}>
      <div className="ls-decisao__topo">
        <div><span className="ls-rotulo">{t('store.decisao.rotulo')}</span><h2 className="ls-titulo">{t('store.decisao.titulo')}</h2></div>
      </div>
      <ul className="ls-decisao__grade">
        <li className="ls-decisao__item"><small><Ico nome="relogio" />{t('store.decisao.duracao')}</small><b>{jogo.duracao || t('store.decisao.duracao_padrao')}</b></li>
        <li className="ls-decisao__item"><small><Ico nome="controle" />{t('store.decisao.controle')}</small><b>{jogo.controle ? t(`store.jogo.controle_${jogo.controle}`) : t('store.decisao.controle_ok')}</b></li>
        <li className="ls-decisao__item"><small><Ico nome="baixar" />{t('store.decisao.posse')}</small><b>{t('store.decisao.posse_ok')}</b></li>
        <li className="ls-decisao__item"><small><Ico nome="escudo" />{t('store.decisao.teste')}</small><b>{temDemo ? t('store.decisao.teste_demo') : t('store.decisao.teste_reembolso')}</b></li>
      </ul>
      {jogo.plataformas?.includes('web') && <div className="ls-decisao__check">
        {check ? (
          <div className={`ls-decisao__check-res${check.ok ? '' : ' is-aviso'}`} role="status">
            <b><Ico nome={check.ok ? 'check' : 'escudo'} />{t(check.ok ? 'store.decisao.check_ok' : 'store.decisao.check_aviso')}</b>
            <small>{t('store.decisao.check_det', { det: check.det })}</small>
          </div>
        ) : <span className="ls-decisao__check-res">{t('store.decisao.check_sub')}</span>}
        <button type="button" className="if-btn if-btn--ghost" onClick={testarAparelho}><Ico nome="controle" /><span>{t('store.decisao.check_btn')}</span></button>
      </div>}
    </section>
  )
}

const CANAIS_FIN = ['br_pix', 'br_cartao', 'us_creem', 'eu_creem']
function calcularCanal(canal, precoBrlCentavos) {
  const baseBrl = precoBrlCentavos > 0 ? precoBrlCentavos : 2500
  if (canal === 'br_pix') {
    const taxa = Math.round(baseBrl * 0.012), liq = Math.max(0, baseBrl - taxa), dev = Math.round(liq * 0.9)
    return { moeda: 'BRL', bruto: baseBrl, taxaPix: taxa, liq, dev, ldi: liq - dev, steam: Math.round(baseBrl * 0.7) }
  }
  if (canal === 'br_cartao') {
    const taxa = Math.round(baseBrl * 0.0399) + 39, liq = Math.max(0, baseBrl - taxa), dev = Math.round(liq * 0.9)
    return { moeda: 'BRL', bruto: baseBrl, taxaCartao: taxa, liq, dev, ldi: liq - dev, steam: Math.round(baseBrl * 0.7) }
  }
  if (canal === 'us_creem') {
    const bruto = Math.max(199, Math.round(baseBrl / 500) * 100 - 1)
    const taxaCreem = Math.ceil(bruto * 0.039) + 40, taxaSplit = Math.round(bruto * 0.02), liq = Math.max(0, bruto - taxaCreem - taxaSplit), dev = Math.round(liq * 0.9)
    return { moeda: 'USD', bruto, taxaCreem, taxaSplit, fixo: 'US$ 0,40', liq, dev, ldi: liq - dev, steam: Math.round(bruto * 0.7) }
  }
  const bruto = Math.max(299, Math.round(baseBrl / 420) * 100 - 1), iva = bruto - Math.round(bruto / 1.21), semIva = bruto - iva
  const taxaCreem = Math.ceil(semIva * 0.039) + 40, taxaSplit = Math.round(semIva * 0.02), liq = Math.max(0, semIva - taxaCreem - taxaSplit), dev = Math.round(liq * 0.9)
  return { moeda: 'EUR', bruto, iva, taxaCreem, taxaSplit, fixo: '€ 0,40', liq, dev, ldi: liq - dev, steam: Math.round(semIva * 0.7) }
}

function ExtratoTransparente({ jogo }) {
  const { t, locale } = useLanguage()
  const [canal, setCanal] = useState('br_pix')
  const c = calcularCanal(canal, precoFinal(jogo))
  const fmt = (v) => formatarPreco(v, locale, c.moeda)
  return (
    <section className="ls-fin" aria-label={t('store.financeiro.rotulo')}>
      <header className="ls-fin__topo"><span className="ls-rotulo">{t('store.financeiro.rotulo')}</span><h2 className="ls-titulo">{t('store.financeiro.titulo')}</h2><p className="ls-sub">{t('store.financeiro.sub')}</p></header>
      <div className="ls-fin__canais" role="tablist">
        {CANAIS_FIN.map(id => <button key={id} type="button" role="tab" aria-selected={canal === id} className={`ls-fin__canal${canal === id ? ' is-on' : ''}`} onClick={() => setCanal(id)}>{t(`store.financeiro.canais.${id}`)}</button>)}
      </div>
      <dl className="ls-fin__extrato">
        <div><dt>{t('store.financeiro.linhas.pago')}</dt><dd>{fmt(c.bruto)}</dd></div>
        {c.iva > 0 && <div className="is-taxa"><dt>{t('store.financeiro.linhas.imposto_mor')}</dt><dd>-{fmt(c.iva)}</dd></div>}
        {canal === 'us_creem' && <div className="is-taxa"><dt>{t('store.financeiro.linhas.imposto_fora')}</dt><dd>+0</dd></div>}
        {c.taxaPix > 0 && <div className="is-taxa"><dt>{t('store.financeiro.linhas.taxa_pix')}</dt><dd>-{fmt(c.taxaPix)}</dd></div>}
        {c.taxaCartao > 0 && <div className="is-taxa"><dt>{t('store.financeiro.linhas.taxa_cartao_br')}</dt><dd>-{fmt(c.taxaCartao)}</dd></div>}
        {c.taxaCreem > 0 && <div className="is-taxa"><dt>{t('store.financeiro.linhas.taxa_creem', { fixo: c.fixo })}</dt><dd>-{fmt(c.taxaCreem)}</dd></div>}
        {c.taxaSplit > 0 && <div className="is-taxa"><dt>{t('store.financeiro.linhas.taxa_split')}</dt><dd>-{fmt(c.taxaSplit)}</dd></div>}
        <div className="is-liquido"><dt>{t('store.financeiro.linhas.liquido')}</dt><dd>{fmt(c.liq)}</dd></div>
        <div className="is-dev"><dt><b>{t('store.financeiro.linhas.dev90', { estudio: jogo.estudio })}</b></dt><dd>{fmt(c.dev)}</dd></div>
        <div className="is-ldi"><dt>{t('store.financeiro.linhas.ldi10')}</dt><dd>{fmt(c.ldi)}</dd></div>
        <div className="is-steam"><dt>{t('store.financeiro.linhas.comparativo_steam', { valor: fmt(c.steam) })}</dt><dd>70%</dd></div>
      </dl>
      <p className="ls-fin__nota">{t('store.financeiro.nota')}</p>
    </section>
  )
}
