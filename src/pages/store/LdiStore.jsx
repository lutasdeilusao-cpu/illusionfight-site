// LDI Store: a vitrine (/ldi-store) e a busca com filtros (/ldi-store/buscar).
// Celular primeiro: abas embaixo, banner que desliza com o dedo, filtros numa
// gaveta que sobe de baixo. No desktop vira barra lateral e grade.
// Decisões de venda (preço à vista, botão preso, recomendações) com as fontes
// em docs/agentes/LOJA_LDI.md, "Por que a loja é assim".
import { useEffect, useMemo, useRef, useState } from 'react'
import { VitrineCupons } from './Cupons'
import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { BANNERS, GENEROS, MODOS, PLATAFORMAS } from './catalogo'
import { BotaoDesejo, CardJogo, Capa, Fileira, Garantias, Ico, MolduraLoja, Preco, Relogio } from './componentes'
import {
  DURACAO_CLIPE, FAIXAS_PRECO, FILTROS_VAZIOS, ORDENS, ROTA_LOJA, capaDoJogo, clipeDoJogo, descontoAtivo, embedDoClipe, filtrar, filtrosAtivos, logoDoJogo,
  nomeDoJogo, precoFinal, registrarEvento, textoDoJogo, useCarrinho, useCatalogo, useDesejos, vendavel,
} from './loja'
import { MissoesHoje } from './efeitos'
import { jogosJogados, useJogador } from './jogador'
import './LdiStore.css'

export default function LdiStore({ modo = 'vitrine' }) {
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const temExemplo = jogos.some(j => j.exemplo)

  useEffect(() => { if (modo === 'vitrine') registrarEvento('vitrine', { idioma: locale }) }, [modo, locale])

  return (
    <>
      <Helmet>
        <title>{modo === 'buscar' ? `${t('store.busca.rotulo')} · ${t('store.marca')}` : t('store.meta_title')}</title>
        <meta name="description" content={t('store.meta_desc')} />
        <meta property="og:title" content={t('store.meta_title')} />
        <meta property="og:description" content={t('store.meta_desc')} />
        <meta property="og:url" content={window.location.origin + window.location.pathname} />
        {temExemplo && <meta name="robots" content="noindex" />}
      </Helmet>
      {modo === 'buscar' ? <Busca jogos={jogos} temExemplo={temExemplo} /> : <Vitrine jogos={jogos} temExemplo={temExemplo} />}
    </>
  )
}

function AvisoExemplo() {
  const { t } = useLanguage()
  return <p className="ls-aviso" role="note">{t('store.aviso_exemplo')}</p>
}

// ── Vitrine ─────────────────────────────────────────────────────
// Ordem pensada pra vender: banner de divulgação, garantias, ofertas com prazo,
// os da casa, recomendados pelo gosto da pessoa, novidades, faixas de preço.
function Ofertas({ jogos, prazo }) {
  const { t } = useLanguage()
  const trilho = useRef(null)
  const [indice, selecionar] = useState(0)
  const atual = Math.min(indice, jogos.length - 1)
  const esquerda = jogos[0]
  const direita = jogos.find(j => j !== esquerda && !j.exemplo) || jogos[1]
  const fim = Number.isFinite(prazo) ? new Date(prazo).toISOString() : null
  function acompanhar() {
    const lista = trilho.current
    if (lista.children.length < 2 || lista.scrollWidth <= lista.clientWidth) return
    const passo = lista.children[1].offsetLeft - lista.children[0].offsetLeft
    selecionar(Math.max(0, Math.round(lista.scrollLeft / passo)))
  }
  function avancar(delta) {
    const lista = trilho.current
    const passo = lista.children[1].offsetLeft - lista.children[0].offsetLeft
    const i = (atual + delta + jogos.length) % jogos.length
    lista.scrollTo({ left: i * passo, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return (
    <section className="ls-fileira ls-fileira--ofertas" aria-labelledby="ofertas-titulo">
      <header className="ls-ofertas">
        <div className="ls-ofertas__artes" aria-hidden="true">
          {[esquerda, direita].map((j, i) => j && <img key={i} alt="" loading="lazy" src={j.galeria?.[0] || capaDoJogo(j)} />)}
        </div>
        <h2 id="ofertas-titulo">{t('store.vitrine.ofertas')}</h2>
        <strong className="ls-ofertas__max">
          <span>{t('store.vitrine.ofertas_ate')}</span>
          <b>{descontoAtivo(esquerda)}%</b>
          <span>{t('store.vitrine.ofertas_off')}</span>
        </strong>
        {fim && <Relogio ate={fim} proxima />}
        <Link className="ls-ofertas__link" to={`${ROTA_LOJA}/buscar?preco=promocao`}>
          {t('store.vitrine.ofertas_todas')} <Ico nome="setaDir" />
        </Link>
      </header>
      <ul className="ls-fileira__lista" ref={trilho} onScroll={acompanhar}>
        {jogos.map(j => <li key={j.slug}><CardJogo jogo={j} origem="fileira_ofertas" /></li>)}
      </ul>
      {jogos.length > 1 && (
        <div className="ls-ofertas__nav">
          <button type="button" aria-label={t('store.vitrine.anterior')} onClick={() => avancar(-1)}><Ico nome="seta" /></button>
          <span aria-live="polite">{atual + 1} / {jogos.length}</span>
          <button type="button" aria-label={t('store.vitrine.proximo')} onClick={() => avancar(1)}><Ico nome="setaDir" /></button>
        </div>
      )}
    </section>
  )
}

function Vitrine({ jogos, temExemplo }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { lista: desejos } = useDesejos(user?.id)
  const { lista: carrinho } = useCarrinho()
  const jogador = useJogador()
  const ldi = jogos.filter(j => j.origem === 'ldi')
  const ofertas = jogos.filter(j => descontoAtivo(j) > 0).sort((a, b) => descontoAtivo(b) - descontoAtivo(a))
  const salvosEmOferta = ofertas.filter(j => desejos.includes(j.slug))
  // Atualiza a vitrine quando uma oferta expira com a aba aberta.
  const [revisao, atualizar] = useState(0)
  const prazo = Math.min(...ofertas.filter(j => j.promoAte).map(j => Date.parse(j.promoAte)))
  useEffect(() => {
    if (!Number.isFinite(prazo)) return
    const id = setTimeout(() => atualizar(n => n + 1), Math.min(2147483647, prazo - Date.now() + 50))
    return () => clearTimeout(id)
  }, [prazo, revisao])
  const novidades = [...jogos].filter(j => j.origem !== 'ldi').sort((a, b) => String(b.lancamento).localeCompare(String(a.lancamento))).slice(0, 8)
  const ate30 = jogos.filter(j => { const p = precoFinal(j); return p > 0 && p <= 3000 })
  const gratis = jogos.filter(j => precoFinal(j) === 0)

  // Recomendados: gêneros do que a pessoa guardou ou pôs no carrinho; sem isso, os destaques.
  const recomendados = useMemo(() => {
    // Gostos: favoritos marcados na conta, demos jogadas, desejos e carrinho.
    const base = [...jogosJogados(jogador), ...desejos, ...carrinho].map(s => jogos.find(j => j.slug === s)).filter(Boolean)
    const gostos = new Set([...(jogador.favoritos || []), ...base.flatMap(j => j.generos || [])])
    const ja = new Set(base.map(j => j.slug))
    const lista = gostos.size
      ? jogos.filter(j => !ja.has(j.slug)).map(j => ({ j, n: (j.generos || []).filter(g => gostos.has(g)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).map(x => x.j)
      : jogos.filter(j => j.destaque && j.origem !== 'ldi')
    return lista.slice(0, 4)
  }, [jogos, desejos, carrinho, jogador])

  return (
    <MolduraLoja aba="inicio">
      <BannerPrincipal jogos={jogos} />
      <VitrineCupons />
      <FiltroRapido jogos={jogos} />
      {salvosEmOferta.length > 0 && (
        <Fileira titulo={t('store.escolha.ofertas')} jogos={salvosEmOferta} origem="ofertas_desejos"
          acao={<Link className="ls-link" to={`${ROTA_LOJA}/desejos`}>{t('store.desejos.titulo')}</Link>} />
      )}

      {ofertas.length > 0 && <Ofertas jogos={ofertas} prazo={prazo} />}

      <MissoesHoje compacto />
      <Fileira classe="ls-fileira--ldi" rotulo={t('store.vitrine.ldi_rotulo')}
        titulo={t('store.vitrine.ldi')} sub={t('store.vitrine.ldi_sub')} jogos={ldi} origem="fileira_ldi" />

      <Fileira rotulo={t('store.vitrine.recomendados_rotulo')} titulo={t('store.vitrine.recomendados')}
        sub={desejos.length || carrinho.length || jogador.favoritos?.length || jogosJogados(jogador).length ? t('store.vitrine.recomendados_sub_gosto') : t('store.vitrine.recomendados_sub')}
        jogos={recomendados} origem="fileira_recomendados" />

      <Fileira rotulo={t('store.vitrine.novidades_rotulo')} titulo={t('store.vitrine.novidades')} jogos={novidades} origem="fileira_novidades"
        acao={<Link className="ls-link" to={`${ROTA_LOJA}/buscar?ordem=lancamento`}>{t('store.vitrine.ver_tudo')}</Link>} />

      <nav className="ls-generos-grade" aria-label={t('store.filtros.genero')}>
        <h2 className="ls-titulo">{t('store.vitrine.por_genero')}</h2>
        <ul>
          {GENEROS.map(g => <li key={g}><Link to={`${ROTA_LOJA}/buscar?genero=${g}`} className={`ls-genero ls-genero--${g}`}>{t(`store.generos.${g}`)}</Link></li>)}
        </ul>
      </nav>

      <Fileira rotulo={t('store.vitrine.ate30_rotulo')} titulo={t('store.vitrine.ate30')} jogos={ate30} origem="fileira_ate30"
        acao={<Link className="ls-link" to={`${ROTA_LOJA}/buscar?preco=ate30&ordem=menor_preco`}>{t('store.vitrine.ver_tudo')}</Link>} />
      <Fileira titulo={t('store.vitrine.gratis')} jogos={gratis} origem="fileira_gratis" />

      <section className="ls-manifesto">
        <span className="ls-rotulo">{t('store.vitrine.manifesto_rotulo')}</span>
        <h2 className="ls-manifesto__titulo">{t('store.vitrine.manifesto_titulo')}</h2>
        <p className="ls-manifesto__texto">{t('store.vitrine.manifesto')}</p>
      </section>
      <Garantias />
      {temExemplo && <AvisoExemplo />}
      <section className="ls-convite-dev">
        <div className="ls-convite-dev__texto">
          <span className="ls-rotulo">{t('store.vitrine.dev_rotulo')}</span>
          <h2 className="ls-titulo">{t('store.vitrine.dev_titulo')}</h2>
          <p>{t('store.vitrine.dev_texto')}</p>
          <Link to={`${ROTA_LOJA}/painel-demo`} className="ls-link">{t('store.vitrine.dev_painel')}</Link>
        </div>
        <div className="ls-convite-dev__cta">
          <h3>{t('store.vitrine.criador_titulo')}</h3>
          <p>{t('store.vitrine.criador_texto')}</p>
          <Link to={`${ROTA_LOJA}/envie-seu-jogo`} className="if-btn if-btn--primary">{t('store.vitrine.criador_cta')}</Link>
        </div>
      </section>
    </MolduraLoja>
  )
}

// "Só quero ver": um toque e a loja mostra só jogos de luta, de estratégia...
// Pedido do Isaias (20/12) e Baymard (filtros por tema visíveis, não escondidos).
// Mostra só gêneros que têm jogo, do que tem mais para o que tem menos.
function FiltroRapido({ jogos, atual, onEscolher }) {
  const { t } = useLanguage()
  const conta = GENEROS.map(g => [g, jogos.filter(j => (j.generos || []).includes(g)).length]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  const item = (g, n, rotulo) => {
    const on = atual === g
    const cls = `ls-rapido__chip${on ? ' is-on' : ''}${g ? ` ls-genero--${g}` : ''}`
    const conteudo = <>{rotulo}{n != null && <small>{n}</small>}</>
    return onEscolher
      ? <button key={g || 'todos'} type="button" className={cls} aria-pressed={on} onClick={() => onEscolher(g)}>{conteudo}</button>
      : <Link key={g || 'todos'} to={g ? `${ROTA_LOJA}/buscar?genero=${g}` : `${ROTA_LOJA}/buscar`} className={cls}>{conteudo}</Link>
  }
  return (
    <nav className="ls-rapido" aria-label={t('store.vitrine.so_quero')}>
      <span className="ls-rapido__rotulo">{t('store.vitrine.so_quero')}</span>
      <div className="ls-rapido__trilho">
        {item('', null, t('store.vitrine.tudo'))}
        {!onEscolher && <Link className="ls-rapido__chip ls-rapido__demo" to={`${ROTA_LOJA}/buscar?demoDisponivel=1`}><Ico nome="controle" />{t('store.escolha.demo')}</Link>}
        {conta.map(([g, n]) => item(g, n, t(`store.generos.${g}`)))}
      </div>
    </nav>
  )
}

// Banner principal: a entrada da loja toca GAMEPLAY. Cada jogo manda um clipe
// de 15 s feito para isso (regras em "Envie seu jogo"); o banner passa um por
// um, em ordem aleatória a cada visita. Se a pessoa marcou gêneros favoritos na
// conta, só entram jogos desses gêneros (quando houver). Algoritmo de verdade,
// por preferência e histórico, fica para quando houver contas suficientes.
// Só o slide da vez carrega vídeo (a página continua leve). Toca mudo; o botão
// de som religa o clipe com áudio. Na prévia do claude.ai o YouTube não carrega
// (window.__LDI_PREVIA): mostra a arte em movimento no lugar do vídeo.
function BannerPrincipal({ jogos }) {
  const { t, locale } = useLanguage()
  const jogador = useJogador()
  const [semente] = useState(() => Math.random())
  const slides = useMemo(() => {
    const comVitrine = jogos.filter(j => clipeDoJogo(j) || j.galeria?.length)
    const favs = jogador.favoritos || []
    const doGosto = favs.length ? comVitrine.filter(j => (j.generos || []).some(g => favs.includes(g))) : []
    const base = doGosto.length ? doGosto : comVitrine
    // embaralha de forma estável nesta visita
    const fixos = comVitrine.filter(j => j.fixoNoBanner)
    const resto = base.filter(j => !j.fixoNoBanner).map((j, i) => ({ j, k: Math.sin((i + 1) * 9301 * (semente + 0.1)) })).sort((a, b) => a.k - b.k).map(x => x.j)
    return [...fixos, ...resto].slice(0, 8)
  }, [jogos, jogador.favoritos, semente])
  const [atual, setAtual] = useState(0)
  const [som, setSom] = useState(false)
  const [pausado, setPausado] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const toque = useRef(null)
  const semEmbed = typeof window !== 'undefined' && window.__LDI_PREVIA
  const n = slides.length
  const ir = (i) => { setAtual((i + n) % n); setSom(false) }

  useEffect(() => {
    if (pausado || n < 2) return undefined
    const id = setTimeout(() => ir(atual + 1), DURACAO_CLIPE * 1000)
    return () => clearTimeout(id)
  }, [atual, pausado, n])

  if (!n) return null
  const j = slides[Math.min(atual, n - 1)]
  const clipe = clipeDoJogo(j)
  const tx = textoDoJogo(j, locale)
  const logo = logoDoJogo(j, locale)
  const marcado = BANNERS.find(b => b.jogo === j.slug)
  const selo = marcado ? marcado.selo : descontoAtivo(j) > 0 ? 'oferta' : 'gameplay'

  return (
    <section className="ls-banner ls-banner--video" aria-label={t('store.vitrine.destaque')}
      onTouchStart={(e) => { toque.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (toque.current ?? 0); if (Math.abs(dx) > 50) ir(atual + (dx < 0 ? 1 : -1)) }}>
      <div className="ls-banner__palco" key={j.slug}>
        <span className="ls-banner__poster"><Capa jogo={{ ...j, logo: null }} prioridade /></span>
        {clipe && !semEmbed && !pausado && (
          clipe.tipo === 'video'
            ? <video className="ls-banner__video" src={clipe.src} autoPlay muted={!som} playsInline loop={false} />
            : <iframe key={som ? 'som' : 'mudo'} className="ls-banner__video" src={embedDoClipe(clipe.id, clipe.inicio, som)} title={`${nomeDoJogo(j, locale)}`} allow="autoplay; encrypted-media" tabIndex={-1} />
        )}
        <span className="ls-banner__veu" aria-hidden="true" />
      </div>

      <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-banner__info" onClick={() => registrarEvento('vitrine', { jogo: j.slug, origem: 'banner_video' })}>
        <span className="ls-banner__selo">{t(`store.banner.${selo}`)}</span>
        {logo && !j.capaTemLogo
          ? <img className="ls-banner__logo" src={logo} alt={nomeDoJogo(j, locale)} />
          : <span className="ls-banner__nome">{nomeDoJogo(j, locale)}</span>}
        <span className="ls-banner__tagline">{tx.tagline}</span>
        <span className="ls-banner__compra">
          <Preco jogo={j} grande />
          {j.promoAte && descontoAtivo(j) > 0 && <Relogio ate={j.promoAte} compacto />}
        </span>
        <span className="ls-banner__botoes">
          <span className="if-btn if-btn--primary ls-banner__cta">{vendavel(j) ? t('store.banner.cta_comprar') : precoFinal(j) === 0 ? t('store.jogo.jogar') : t('store.banner.cta_ver')}</span>
          <BotaoDesejo jogo={j} origem="banner" />
        </span>
      </Link>

      <div className="ls-banner__controles">
        {clipe && !semEmbed && !pausado && (
          <button type="button" className="ls-banner__som" onClick={() => setSom(x => !x)} aria-pressed={som}>
            <Ico nome={som ? 'som' : 'mudo'} />{som ? t('store.vitrine.som_on') : t('store.vitrine.som_off')}
          </button>
        )}
        <button type="button" className="ls-banner__som" onClick={() => setPausado(x => !x)} aria-pressed={pausado}>
          <Ico nome={pausado ? 'play' : 'pausa'} cheio={pausado} />{pausado ? t('store.vitrine.continuar') : t('store.vitrine.pausar')}
        </button>
        {semEmbed && <span className="ls-banner__aviso">{t('store.vitrine.gameplay_previa')}</span>}
      </div>

      {n > 1 && (
        <div className="ls-banner__fila" role="tablist">
          {slides.map((s2, i) => (
            <button key={s2.slug} type="button" role="tab" className={`ls-banner__mini${i === atual ? ' is-on' : ''}`} onClick={() => ir(i)}
              aria-label={t('store.vitrine.slide', { nome: nomeDoJogo(s2, locale) })} aria-selected={i === atual}>
              <Capa jogo={{ ...s2, logo: null }} />
              <span className="ls-banner__mini-nome">{nomeDoJogo(s2, locale)}</span>
              {i === atual && <span key={`${atual}-${pausado}`} className={`ls-banner__progresso${pausado ? ' is-parado' : ''}`} />}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

// ── Busca com filtros ───────────────────────────────────────────
function lerFiltros(params) {
  return {
    ...FILTROS_VAZIOS,
    busca: params.get('q') || '',
    generos: params.getAll('genero').filter(g => GENEROS.includes(g)),
    preco: FAIXAS_PRECO.includes(params.get('preco')) ? params.get('preco') : '',
    plataformas: params.getAll('plataforma').filter(p => PLATAFORMAS.includes(p)),
    modos: params.getAll('modo').filter(m => MODOS.includes(m)),
    demo: params.get('demoDisponivel') === '1',
    ptbr: params.get('pt') === '1',
    ordem: ORDENS.includes(params.get('ordem')) ? params.get('ordem') : 'relevancia',
  }
}
function paraParams(f) {
  const p = new URLSearchParams()
  if (f.busca) p.set('q', f.busca)
  f.generos.forEach(g => p.append('genero', g))
  if (f.preco) p.set('preco', f.preco)
  f.plataformas.forEach(x => p.append('plataforma', x))
  f.modos.forEach(m => p.append('modo', m))
  if (f.demo) p.set('demoDisponivel', '1')
  if (f.ptbr) p.set('pt', '1')
  if (f.ordem !== 'relevancia') p.set('ordem', f.ordem)
  return p
}

function Busca({ jogos, temExemplo }) {
  const { t, locale } = useLanguage()
  const [params, setParams] = useSearchParams()
  const f = useMemo(() => lerFiltros(params), [params])
  const [gaveta, setGaveta] = useState(false)
  const resultado = useMemo(() => filtrar(jogos, f, locale), [jogos, f, locale])
  const ativos = filtrosAtivos(f)

  const mudar = (parcial) => {
    const novo = { ...f, ...parcial }
    setParams(paraParams(novo), { replace: true })
    if (!('busca' in parcial)) {
      const params = Object.fromEntries(Object.entries(parcial).map(([k, v]) => [k, String(v).slice(0, 40)]))
      // A missão só conta gêneros recém-selecionados.
      if (parcial.generos) params.genero = parcial.generos.filter(g => !f.generos.includes(g)).join(',')
      registrarEvento('filtro', { params })
    }
  }
  const alternarEm = (campo, valor) => mudar({ [campo]: f[campo].includes(valor) ? f[campo].filter(x => x !== valor) : [...f[campo], valor] })
  const limpar = () => mudar({ ...FILTROS_VAZIOS, busca: f.busca })

  useEffect(() => {
    if (!gaveta) return
    const fechar = (e) => { if (e.key === 'Escape') setGaveta(false) }
    document.addEventListener('keydown', fechar)
    document.documentElement.classList.add('ls-travado')
    return () => { document.removeEventListener('keydown', fechar); document.documentElement.classList.remove('ls-travado') }
  }, [gaveta])

  const painel = (
    <div className="ls-filtros__corpo">
      <Grupo titulo={t('store.filtros.genero')}>
        {GENEROS.map(g => <Chip key={g} ativo={f.generos.includes(g)} onClick={() => alternarEm('generos', g)}>{t(`store.generos.${g}`)}</Chip>)}
      </Grupo>
      <Grupo titulo={t('store.filtros.preco')}>
        {FAIXAS_PRECO.map(p => <Chip key={p} ativo={f.preco === p} onClick={() => mudar({ preco: f.preco === p ? '' : p })}>{t(`store.filtros.faixas.${p}`)}</Chip>)}
      </Grupo>
      <Grupo titulo={t('store.filtros.plataforma')}>
        {PLATAFORMAS.map(p => <Chip key={p} ativo={f.plataformas.includes(p)} onClick={() => alternarEm('plataformas', p)}>{t(`store.plataformas.${p}`)}</Chip>)}
      </Grupo>
      <Grupo titulo={t('store.filtros.modo')}>
        {MODOS.map(m => <Chip key={m} ativo={f.modos.includes(m)} onClick={() => alternarEm('modos', m)}>{t(`store.modos.${m}`)}</Chip>)}
      </Grupo>
      <Grupo titulo={t('store.escolha.testar')}>
        <Chip ativo={f.demo} onClick={() => mudar({ demo: !f.demo })}>{t('store.escolha.demo')}</Chip>
      </Grupo>
      <Grupo titulo={t('store.filtros.idioma')}>
        <Chip ativo={f.ptbr} onClick={() => mudar({ ptbr: !f.ptbr })}>{t('store.filtros.ptbr')}</Chip>
      </Grupo>
    </div>
  )

  return (
    <MolduraLoja aba="buscar" busca={f.busca} onBusca={(q) => mudar({ busca: q })} classe="ls--busca">
      {temExemplo && <AvisoExemplo />}
      <div className="ls-busca-pagina">
        <aside className="ls-filtros ls-filtros--lateral" aria-label={t('store.filtros.titulo')}>
          <div className="ls-filtros__topo">
            <h2 className="ls-filtros__titulo">{t('store.filtros.titulo')}</h2>
            {ativos > 0 && <button type="button" className="ls-link" onClick={limpar}>{t('store.filtros.limpar')}</button>}
          </div>
          {painel}
        </aside>

        <div className="ls-resultados">
          <div className="ls-resultados__barra">
            <button type="button" className="ls-botao-filtro" onClick={() => setGaveta(true)} aria-haspopup="dialog">
              <Ico nome="filtro" /> {t('store.filtros.abrir')}{ativos > 0 && <b className="ls-contador">{ativos}</b>}
            </button>
            <p className="ls-resultados__n" aria-live="polite">
              {resultado.length === 1 ? t('store.vitrine.resultado_um') : t('store.vitrine.resultados', { n: resultado.length })}
            </p>
            <label className="ls-ordem">
              <span>{t('store.filtros.ordem')}</span>
              <select value={f.ordem} onChange={(e) => mudar({ ordem: e.target.value })}>
                {ORDENS.map(o => <option key={o} value={o}>{t(`store.filtros.ordens.${o}`)}</option>)}
              </select>
            </label>
          </div>

          <FiltroRapido jogos={jogos} atual={f.generos.length === 1 ? f.generos[0] : f.generos.length ? null : ''} onEscolher={(g) => mudar({ generos: g ? [g] : [] })} />

          {ativos > 0 && (
            <div className="ls-ativos">
              {f.generos.map(g => <Chip key={g} ativo removivel onClick={() => alternarEm('generos', g)}>{t(`store.generos.${g}`)}</Chip>)}
              {f.preco && <Chip ativo removivel onClick={() => mudar({ preco: '' })}>{t(`store.filtros.faixas.${f.preco}`)}</Chip>}
              {f.plataformas.map(p => <Chip key={p} ativo removivel onClick={() => alternarEm('plataformas', p)}>{t(`store.plataformas.${p}`)}</Chip>)}
              {f.modos.map(m => <Chip key={m} ativo removivel onClick={() => alternarEm('modos', m)}>{t(`store.modos.${m}`)}</Chip>)}
              {f.demo && <Chip ativo removivel onClick={() => mudar({ demo: false })}>{t('store.escolha.demo')}</Chip>}
              {f.ptbr && <Chip ativo removivel onClick={() => mudar({ ptbr: false })}>{t('store.filtros.ptbr')}</Chip>}
            </div>
          )}

          {resultado.length ? (
            <ul className="ls-grade">
              {resultado.map((j, i) => <li key={j.slug}><CardJogo jogo={j} origem="busca" prioridade={i < 4} /></li>)}
            </ul>
          ) : (
            <div className="ls-vazio">
              <p>{t('store.vitrine.nada')}</p>
              <button type="button" className="if-btn if-btn--ghost" onClick={() => mudar({ ...FILTROS_VAZIOS })}>{t('store.vitrine.nada_acao')}</button>
            </div>
          )}
        </div>
      </div>

      {gaveta && (
        <div className="ls-gaveta" role="dialog" aria-modal="true" aria-label={t('store.filtros.titulo')}>
          <button type="button" className="ls-gaveta__fundo" aria-label={t('store.filtros.fechar')} onClick={() => setGaveta(false)} />
          <div className="ls-gaveta__folha">
            <span className="ls-gaveta__alca" aria-hidden="true" />
            <div className="ls-filtros__topo">
              <h2 className="ls-filtros__titulo">{t('store.filtros.titulo')}</h2>
              <button type="button" className="ls-icone-botao" onClick={() => setGaveta(false)} aria-label={t('store.filtros.fechar')}><Ico nome="fechar" /></button>
            </div>
            <label className="ls-ordem ls-ordem--gaveta">
              <span>{t('store.filtros.ordem')}</span>
              <select value={f.ordem} onChange={(e) => mudar({ ordem: e.target.value })}>
                {ORDENS.map(o => <option key={o} value={o}>{t(`store.filtros.ordens.${o}`)}</option>)}
              </select>
            </label>
            {painel}
            <div className="ls-gaveta__acoes">
              <button type="button" className="if-btn if-btn--ghost" onClick={limpar} disabled={!ativos}>{t('store.filtros.limpar')}</button>
              <button type="button" className="if-btn if-btn--primary" onClick={() => setGaveta(false)}>{t('store.filtros.aplicar', { n: resultado.length })}</button>
            </div>
          </div>
        </div>
      )}
    </MolduraLoja>
  )
}

function Grupo({ titulo, children }) {
  return (
    <fieldset className="ls-grupo">
      <legend>{titulo}</legend>
      <div className="ls-grupo__chips">{children}</div>
    </fieldset>
  )
}
function Chip({ ativo, onClick, children, removivel = false }) {
  return (
    <button type="button" className={`ls-chip${ativo ? ' is-on' : ''}`} aria-pressed={ativo} onClick={onClick}>
      {children}{removivel && <Ico nome="fechar" />}
    </button>
  )
}
