import RodapeLoja from './RodapeLoja'
import { LOJA_FECHADA, NA_LOJA, acessoLoja } from '../../lib/storeHost'
import { useAvisoLojaBeta, useCompraLiberada } from './acessoLoja'
// Peças visuais da LDI Store: moldura (barra de cima, abas do celular e rodapé),
// card de jogo com preço à vista, preço com economia, relógio de oferta,
// coração da lista de desejos, botão do carrinho e o player de mídia.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { CamadaJogo, SeloNivel, useEstouro } from './efeitos'
import { useAuth } from '../../context/AuthContext'
import {
  LOJA_BETA, ROTA_LOJA, capaDoJogo, descontoAtivo, precoExibido, embedDoYoutube, formatarPreco, idDoYoutube, logoDoJogo, miniDaArte,
  nomeDoJogo, registrarEvento, tempoAte, textoDoJogo, useCarrinho, useDesejos, definirUsuarioDaLoja, vendavel,
} from './loja'

// ── Ícones (traço simples, herdam a cor do texto) ───────────────
export const ICONES = {
  casa: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  lupa: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm9 16-4.2-4.2',
  coracao: 'M12 20s-7-4.4-9.2-8.6C1.2 8.2 3 4.8 6.4 4.5c2-.2 3.9.9 5.6 3 1.7-2.1 3.6-3.2 5.6-3 3.4.3 5.2 3.7 3.6 6.9C19 15.6 12 20 12 20z',
  codigo: 'M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
  video: 'M3 5h13v14H3zM16 10l6-4v12l-6-4z',
  sair: 'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c.8-3.6 4-6 8-6s7.2 2.4 8 6',
  carrinho: 'M3 4h2l2.4 11h10.2L20 7H6.3M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  play: 'M8 5.5v13l11-6.5z',
  filtro: 'M4 6h16M7 12h10M10 18h4',
  fechar: 'M6 6l12 12M18 6 6 18',
  seta: 'M15 5l-7 7 7 7',
  setaDir: 'M9 5l7 7-7 7',
  compartilhar: 'M12 4v11M7.5 8.5 12 4l4.5 4.5M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5',
  baixar: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14',
  relogio: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  escudo: 'M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z',
  check: 'M5 12.5l4.2 4.2L19 7',
  mais: 'M12 5v14M5 12h14',
  som: 'M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 4.3v2a6 6 0 0 1 0 11.4v2a8 8 0 0 0 0-15.4z',
  mudo: 'M4 9v6h4l5 4V5L8 9H4zm12 .5 5 5m0-5-5 5',
  pausa: 'M8 5v14M16 5v14',
  chave: 'M14 10a4 4 0 1 1-1.2-2.8L21 15v3h-3v-2h-2v-2h-2zM8 10h.01',
  controle: 'M7 9v4M5 11h4m6-1h.01M18 12h.01M6.5 6h11A4.5 4.5 0 0 1 22 10.5v1.2a4.3 4.3 0 0 1-7.6 2.8L13.5 13h-3l-.9 1.5A4.3 4.3 0 0 1 2 11.7v-1.2A4.5 4.5 0 0 1 6.5 6z',
}
export const Ico = ({ nome, cheio = false }) => (
  <svg className="ls-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={ICONES[nome]} fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

// ── Moldura da loja ─────────────────────────────────────────────
// Desktop: barra com marca, seções, busca e ícones (desejos, carrinho, conta).
// Celular: a mesma barra enxuta em cima e quatro abas embaixo, no polegar.
export function MolduraLoja({ children, aba, busca, onBusca, semBusca = false, classe = '' }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { lista: desejos } = useDesejos(user?.id)
  const { lista: carrinho } = useCarrinho()
  const { pathname, search } = useLocation()
  // NavLink ignora a query: sem isto, Ofertas e Explorar tudo acendiam juntos em /buscar.
  const emOfertas = new URLSearchParams(search).get('preco') === 'promocao'
  const acesso = t(user ? 'store.acesso.area' : 'site.login.entrar')
  const navigate = useNavigate()
  const [avisoBeta, fecharAvisoBeta] = useAvisoLojaBeta()
  useEffect(() => { definirUsuarioDaLoja(user?.id) }, [user?.id])

  const enviarBusca = (e) => {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget).get('q') || '')
    if (onBusca) onBusca(q)
    else navigate(`${ROTA_LOJA}/buscar${q ? `?q=${encodeURIComponent(q)}` : ''}`)
    if (q) registrarEvento('busca', { params: { q: q.slice(0, 60) } })
  }

  return (
    <div className={`ls ${NA_LOJA ? '' : 'ls--portal'} ${classe}`}>
      {(LOJA_BETA || LOJA_FECHADA) && (
        <p className="ls-beta" role="note"><b>{t('store.beta.selo')}</b><span>{t('store.beta.texto')}</span></p>
      )}
      <header className="ls-barra">
        <div className="ls-barra__dentro">
          {/* A logo leva ao início da própria loja (pedido do Isaias, 20/12; antes ia ao portal). */}
          <Link to={ROTA_LOJA || '/'} className="ls-marca" aria-label={t('store.marca')}>
            <span className="ls-marca__ldi">{t('store.campos.marca')}</span>
            <span className="ls-marca__store">{t('store.campos.store')}</span>
          </Link>
          <nav className="ls-barra__secoes" aria-label={t('store.marca')}>
            <NavLink end to={ROTA_LOJA || '/'} className="ls-barra__link">{t('store.nav.inicio')}</NavLink>
            <NavLink to={`${ROTA_LOJA}/buscar?preco=promocao`} className={({ isActive }) => `ls-barra__link${isActive && emOfertas ? ' active' : ''}`}>{t('store.nav.ofertas')}</NavLink>
            <NavLink to={`${ROTA_LOJA}/buscar`} className={({ isActive }) => `ls-barra__link${isActive && !emOfertas ? ' active' : ''}`}>{t('store.vitrine.explorar')}</NavLink>
            <NavLink to={`${ROTA_LOJA}/launcher`} className="ls-barra__link">{t('store.nav.launcher')}</NavLink>
            <NavLink to={`${ROTA_LOJA}/envie-seu-jogo`} className="ls-barra__link ls-barra__link--dev">{t('store.nav.envie')}</NavLink>
          </nav>
          {!semBusca && (
            <form className="ls-busca" role="search" onSubmit={enviarBusca}>
              <Ico nome="lupa" />
              <input
                name="q"
                type="search"
                {...(onBusca ? { value: busca ?? '' } : { defaultValue: busca || '' })}
                placeholder={t('store.nav.buscar')}
                aria-label={t('store.busca.rotulo')}
                enterKeyHint="search"
                autoComplete="off"
                onChange={onBusca ? (e) => onBusca(e.target.value) : undefined}
              />
            </form>
          )}
          <div className="ls-barra__icones">
            <NavLink to={`${ROTA_LOJA}/desejos`} className="ls-icone-link" aria-label={t('store.nav.desejos')}>
              <Ico nome="coracao" cheio={desejos.length > 0} />
              {desejos.length > 0 && <b className="ls-contador">{desejos.length}</b>}
            </NavLink>
            <NavLink to={`${ROTA_LOJA}/carrinho`} className="ls-icone-link" aria-label={t('store.nav.carrinho')}>
              <Ico nome="carrinho" />
              {carrinho.length > 0 && <b className="ls-contador ls-contador--cta">{carrinho.length}</b>}
            </NavLink>
            <NavLink className="ls-icone-link ls-icone-link--conta" to={acessoLoja(pathname)} title={acesso} aria-label={acesso}>
              <Ico nome="pessoa" />
            </NavLink>
            <SeloNivel />
          </div>
        </div>
      </header>

      <div className="ls-conteudo">{children}</div>
      <CamadaJogo />
      {avisoBeta && <AvisoLojaBeta fechar={fecharAvisoBeta} />}

      <RodapeLoja />

      <nav className="ls-abas" aria-label={t('store.marca')}>
        <NavLink end to={ROTA_LOJA || '/'} className={`ls-aba${aba === 'inicio' ? ' is-on' : ''}`}><Ico nome="casa" /><span>{t('store.nav.inicio')}</span></NavLink>
        <NavLink to={`${ROTA_LOJA}/buscar`} className={`ls-aba${aba === 'buscar' ? ' is-on' : ''}`}><Ico nome="lupa" /><span>{t('store.nav.buscar')}</span></NavLink>
        <NavLink to={`${ROTA_LOJA}/desejos`} className={`ls-aba${aba === 'desejos' ? ' is-on' : ''}`}>
          <Ico nome="coracao" cheio={aba === 'desejos'} /><span>{t('store.nav.desejos')}</span>
          {desejos.length > 0 && <b className="ls-contador">{desejos.length}</b>}
        </NavLink>
        <NavLink to={`${ROTA_LOJA}/carrinho`} className={`ls-aba${aba === 'carrinho' ? ' is-on' : ''}`}>
          <Ico nome="carrinho" /><span>{t('store.nav.carrinho')}</span>
          {carrinho.length > 0 && <b className="ls-contador ls-contador--cta">{carrinho.length}</b>}
        </NavLink>
      </nav>
    </div>
  )
}

// ── Preço ───────────────────────────────────────────────────────
// Pesquisa da Baymard: preço grande, desconto colado nele, mostrando a % e o
// quanto economiza. Aqui: selo -X%, preço cheio riscado e o preço de agora.
export function Preco({ jogo, grande = false, economiaVisivel = false, moeda: escolhida }) {
  const { t, locale } = useLanguage()
  const [revisao, atualizar] = useState(0)
  const fim = jogo.promoAte
  useEffect(() => {
    const ms = Date.parse(fim) - Date.now()
    if (!(ms > 0)) return
    const timer = setTimeout(() => atualizar(Date.now()), Math.min(ms + 50, 2_147_483_647))
    return () => clearTimeout(timer)
  }, [fim, revisao])
  const { final, cheio, desconto: d, moeda, tipo } = precoExibido(jogo, locale, escolhida)
  const classe = `ls-preco${grande ? ' ls-preco--grande' : ''}`
  if (final == null) return <span className={`${classe} ls-preco--sem`}>{jogo.situacao === 'em_breve' ? t('store.selo.em_breve') : t('store.preco.sem_preco')}</span>
  if (final === 0) return <span className={`${classe} ls-preco--gratis`}>{t('store.preco.gratis')}</span>
  return (
    <span className={classe}>
      {d > 0 && <b className="ls-preco__desconto">-{d}%</b>}
      <span className="ls-preco__valores">
        {tipo && <small className="ls-preco__origem">{t(`store.preco.${tipo}`)}</small>}
        {d > 0 && <s className="ls-preco__de">{formatarPreco(cheio, locale, moeda)}</s>}
        <span className="ls-preco__por">{formatarPreco(final, locale, moeda)}</span>
        {economiaVisivel && d > 0 && <span className="ls-preco__economia">{t('store.preco.economize', { valor: formatarPreco(cheio - final, locale, moeda) })}</span>}
      </span>
    </span>
  )
}

// ── Relógio da oferta (só quando há prazo de verdade) ───────────
export function Relogio({ ate, compacto = false, proxima = false }) {
  const { t } = useLanguage()
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setAgora(Date.now()), 30000); return () => clearInterval(id) }, [])
  const r = tempoAte(ate, agora)
  if (!r) return null
  const texto = r.d > 0 ? t('store.oferta.dias', { d: r.d, h: r.h }) : t('store.oferta.horas', { h: r.h, m: r.m })
  return (
    <span className={`ls-relogio${compacto ? ' ls-relogio--compacto' : ''}`}>
      <Ico nome="relogio" />
      {compacto ? texto : t(proxima ? 'store.vitrine.ofertas_prazo' : 'store.oferta.termina', { tempo: texto })}
    </span>
  )
}

// ── Coração da lista de desejos ─────────────────────────────────
export function BotaoDesejo({ jogo, origem, texto = false }) {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const { tem, alternar } = useDesejos(user?.id)
  const ativo = tem(jogo.slug)
  const [estouro, estourar] = useEstouro('rosa')
  const rotulo = ativo ? t('store.jogo.desejo_tem') : t('store.jogo.desejo_add')
  return (
    <button
      type="button"
      className={`ls-desejo${ativo ? ' is-on' : ''}${texto ? ' ls-desejo--texto' : ''}`}
      aria-pressed={ativo}
      aria-label={`${rotulo}: ${nomeDoJogo(jogo, locale)}`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (!ativo) estourar(); alternar(jogo.slug, origem) }}
    >
      <Ico nome="coracao" cheio={ativo} />
      {estouro}
      {texto && <span>{rotulo}</span>}
    </button>
  )
}

// ── Carrinho ────────────────────────────────────────────────────
// Na vitrine de revisão, os exemplos entram no carrinho só para testar o fluxo:
// o carrinho avisa que são exemplos e o pagamento ainda não existe (Creem).
export function BotaoCarrinho({ jogo, origem, compacto = false, classe = '' }) {
  const { t } = useLanguage()
  const { tem, por } = useCarrinho()
  const navigate = useNavigate()
  const [estouro, estourar] = useEstouro('ciano')
  const liberada = useCompraLiberada()
  if (!vendavel(jogo)) return null
  const dentro = tem(jogo.slug)
  const clicar = (e) => {
    e.preventDefault(); e.stopPropagation()
    if (!liberada()) return
    if (dentro) navigate(`${ROTA_LOJA}/carrinho`)
    else { estourar(); por([jogo.slug], origem) }
  }
  if (compacto) {
    return (
      <button type="button" className={`ls-mini-carrinho${dentro ? ' is-on' : ''} ${classe}`} onClick={clicar}
        aria-label={dentro ? t('store.carrinho.no_carrinho') : t('store.carrinho.adicionar')}>
        <Ico nome={dentro ? 'check' : 'carrinho'} />
        {estouro}
      </button>
    )
  }
  return (
    <button type="button" className={`if-btn ls-btn-carrinho${dentro ? ' is-on' : ''} ${classe}`} onClick={clicar}>
      <Ico nome={dentro ? 'check' : 'carrinho'} />
      <span>{dentro ? t('store.carrinho.ver') : t('store.carrinho.adicionar')}</span>
      {estouro}
    </button>
  )
}

// ── Selos ───────────────────────────────────────────────────────
export function Selos({ jogo }) {
  const { t } = useLanguage()
  return (
    <span className="ls-selos">
      {jogo.exemplo && <span className="ls-selo ls-selo--exemplo">{t('store.selo.exemplo')}</span>}
      {jogo.origem === 'ldi' && <span className="ls-selo ls-selo--ldi">{t('store.selo.ldi')}</span>}
      {jogo.origem === 'parceiro' && <span className="ls-selo ls-selo--parceiro">{t('store.selo.parceiro')}</span>}
      {jogo.demo && <span className="ls-selo ls-selo--demo">{t('store.selo.demo')}</span>}
      {jogo.situacao === 'em_breve' && <span className="ls-selo">{t('store.selo.em_breve')}</span>}
    </span>
  )
}

// ── Capa com reserva (a miniatura do YouTube pode não carregar) ─
export function Capa({ jogo, alta = false, prioridade = false }) {
  const { locale } = useLanguage()
  const [falhou, setFalhou] = useState(false)
  const src = alta && jogo.capaAlta ? jogo.capaAlta : capaDoJogo(jogo)
  const logo = logoDoJogo(jogo, locale)
  return (
    <span className={`ls-capa${alta ? ' ls-capa--alta' : ''}`}>
      {src && !falhou
        ? <img src={src} alt="" loading={prioridade ? 'eager' : 'lazy'} decoding="async" fetchPriority={prioridade ? 'high' : 'auto'} onError={() => setFalhou(true)} />
        : <span className="ls-capa__reserva" aria-hidden="true">{nomeDoJogo(jogo, locale)}</span>}
      {logo && <img className="ls-capa__logo" src={logo} alt="" loading="lazy" decoding="async" />}
    </span>
  )
}

// ── Card de jogo: arte, selos, preço à vista e compra em 1 toque ─
export function CardJogo({ jogo, origem, prioridade = false }) {
  const { t, locale } = useLanguage()
  const tx = textoDoJogo(jogo, locale)
  const d = descontoAtivo(jogo)
  const etiquetas = origem === 'fileira_ldi'
    ? jogo.plataformas.slice(0, 4).map(p => t(`store.plataformas.${p}`))
    : (jogo.generos || []).slice(0, 3).map(g => t(`store.generos.${g}`))
  return (
    <Link to={`${ROTA_LOJA}/${jogo.slug}`} className={`ls-card${jogo.exemplo ? ' ls-card--exemplo' : ''}${d ? ' ls-card--oferta' : ''}`}>
      <span className="ls-card__midia">
        <Capa jogo={jogo} prioridade={prioridade} />
        <Selos jogo={jogo} />
        <BotaoDesejo jogo={jogo} origem={origem} />
        {d > 0 && jogo.promoAte && <span className="ls-card__relogio"><Relogio ate={jogo.promoAte} compacto /></span>}
      </span>
      <span className="ls-card__info">
        <span className="ls-card__nome">{nomeDoJogo(jogo, locale)}</span>
        <span className="ls-card__tagline">{tx.tagline}</span>
        <span className="ls-card__generos">{etiquetas.join(' · ')}</span>
        <span className="ls-card__compra">
          <Preco jogo={jogo} />
          {vendavel(jogo)
            ? <BotaoCarrinho jogo={jogo} origem={origem} compacto />
            : <span className="ls-mini-carrinho ls-card__acao" title={t('store.banner.cta_ver')} aria-hidden="true"><Ico nome="controle" /></span>}
        </span>
      </span>
    </Link>
  )
}

// ── Fileira: rola de lado no celular, vira grade no desktop ─────
export function Fileira({ titulo, sub, rotulo, jogos, origem, acao, extra, classe = '' }) {
  if (!jogos.length) return null
  return (
    <section className={`ls-fileira ${classe}`}>
      <header className="ls-fileira__topo">
        <div>
          {rotulo && <span className="ls-rotulo">{rotulo}</span>}
          <h2 className="ls-titulo">{titulo}</h2>
          {sub && <p className="ls-sub">{sub}</p>}
        </div>
        <div className="ls-fileira__acao">{extra}{acao}</div>
      </header>
      <ul className="ls-fileira__lista">
        {jogos.map(j => <li key={j.slug}><CardJogo jogo={j} origem={origem} /></li>)}
      </ul>
    </section>
  )
}

// ── Aviso curto (toast): "pacote no carrinho", "link copiado" ──
// avisar({ texto, link: { to, texto } }) · some sozinho depois de uns segundos.
export function useAviso() {
  const [aviso, setAviso] = useState(null)
  useEffect(() => {
    if (!aviso) return undefined
    const id = setTimeout(() => setAviso(null), 3600)
    return () => clearTimeout(id)
  }, [aviso])
  const avisar = useCallback((a) => setAviso({ ...a, n: Date.now() }), [])
  const Aviso = useCallback(() => (aviso ? (
    <p className="ls-toast" role="status">
      <span>{aviso.texto}</span>
      {aviso.link && <Link className="ls-toast__link" to={aviso.link.to}>{aviso.link.texto}</Link>}
    </p>
  ) : null), [aviso])
  return [Aviso, avisar]
}

// ── Player de mídia (trailer + imagens), estilo página da Steam ──
// O iframe do YouTube só nasce quando a pessoa toca: a página abre leve.
// O Safari toca HLS nativamente. Nos demais navegadores, baixar o player
// somente após o clique e liberar a transmissão ao trocar de mídia.
function TrailerHls({ item }) {
  const { t } = useLanguage()
  const ref = useRef(null)
  const [falhou, falhar] = useState(false)
  useEffect(() => {
    if (falhou) return
    const video = ref.current
    let ativo = true
    let hls
    const erro = () => { if (ativo) falhar(true) }
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = item.src
    } else {
      import('hls.js').then(({ default: Hls }) => {
        if (!ativo) return
        if (!Hls.isSupported()) return erro()
        hls = new Hls({ maxBufferLength: 20, capLevelToPlayerSize: true })
        hls.on(Hls.Events.ERROR, (_, info) => { if (info.fatal) erro() })
        hls.loadSource(item.src)
        hls.attachMedia(video)
      }).catch(erro)
    }
    return () => { ativo = false; hls?.destroy() }
  }, [item.src, falhou])
  if (falhou) return (
    <button type="button" className="ls-player__poster" onClick={() => falhar(false)}>
      <img className="ls-player__img" src={item.thumb} alt="" />
      <span className="ls-player__rotulo">{t('store.machick.repetir')}</span>
    </button>
  )
  return <video ref={ref} className="ls-player__img" poster={item.thumb} autoPlay playsInline controls aria-label={item.nome} onError={() => falhar(true)} />
}

export function PlayerMidia({ jogo }) {
  const { t, locale } = useLanguage()
  const yt = idDoYoutube(jogo.youtube)
  const itens = [
    ...(yt ? [{ tipo: 'video', id: yt, thumb: capaDoJogo({ youtube: yt }) }] : []),
    ...(jogo.trailers || []).map(tr => ({ tipo: 'hls', src: tr.hls, thumb: tr.capa, nome: tr.titulo ? t(tr.titulo) : tr.nome })),
    ...(jogo.videos || []).map(src => ({ tipo: 'arquivo', src, thumb: jogo.slug === 'machick-2' ? src.replace('.webm', '.poster.avif') : jogo.capa })),
    ...(jogo.galeria || []).map(src => ({ tipo: 'imagem', src, thumb: miniDaArte(src) })),
  ]
  const [atual, setAtual] = useState(0)
  const [tocando, setTocando] = useState(false)
  const item = itens[atual]
  const nome = nomeDoJogo(jogo, locale)

  const escolher = (i) => { setAtual(i); setTocando(false); registrarEvento('midia', { jogo: jogo.slug, params: { i } }) }
  const tocar = () => { setTocando(true); registrarEvento('trailer', { jogo: jogo.slug }) }

  if (!item) return <div className="ls-player"><div className="ls-player__palco"><Capa jogo={jogo} prioridade /></div></div>
  return (
    <div className="ls-player">
      <div className="ls-player__palco">
        {item.tipo === 'video' && tocando && (
          <iframe
            src={embedDoYoutube(item.id)}
            title={`${nome} · ${t('store.jogo.trailer')}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
        {item.tipo === 'video' && !tocando && (
          <button type="button" className="ls-player__poster" onClick={tocar} aria-label={`${t('store.jogo.tocar')}: ${nome}`}>
            <Capa jogo={jogo.capa ? { ...jogo, logo: null } : { ...jogo, capa: item.thumb, logo: null }} prioridade />
            <span className="ls-player__play"><Ico nome="play" cheio /></span>
            <span className="ls-player__rotulo">{t('store.jogo.tocar')}</span>
          </button>
        )}
        {item.tipo === 'imagem' && <img className="ls-player__img" src={item.src} alt={t('store.jogo.midia', { n: atual + 1 })} decoding="async" />}
        {item.tipo === 'hls' && (tocando
          ? <TrailerHls key={item.src} item={item} />
          : <button type="button" className="ls-player__poster" onClick={tocar} aria-label={`${t('store.jogo.tocar')}: ${item.nome}`}>
              <img className="ls-player__img" src={item.thumb} alt="" decoding="async" />
              <span className="ls-player__play"><Ico nome="play" cheio /></span>
              <span className="ls-player__rotulo">{item.nome}</span>
            </button>
        )}
        {item.tipo === 'arquivo' && <video key={item.src} className="ls-player__img" src={item.src} poster={item.thumb} autoPlay muted loop playsInline controls onPlay={() => registrarEvento('trailer', { jogo: jogo.slug })} />}
      </div>
      {itens.length > 1 && (
        <div className="ls-player__trilho">
          {itens.map((it, i) => (
            <button key={`${it.tipo}-${i}`} type="button" className={`ls-player__thumb${i === atual ? ' is-on' : ''}`} onClick={() => escolher(i)}
              aria-label={it.tipo === 'video' || it.tipo === 'hls' ? (it.nome || t('store.jogo.trailer')) : t('store.jogo.midia', { n: i + 1 })} aria-current={i === atual}>
              <ImagemComReserva src={it.thumb} />
              {(it.tipo === 'video' || it.tipo === 'arquivo' || it.tipo === 'hls') && <span className="ls-player__thumb-play"><Ico nome="play" cheio /></span>}
            </button>
          ))}
        </div>
      )}
      {/* Saída garantida: se o player embutido não puder tocar (bloqueio do navegador, rede da empresa), abre no YouTube. */}
      {item.tipo === 'video' && (
        <a className="ls-player__youtube" href={`https://www.youtube.com/watch?v=${item.id}`} target="_blank" rel="noopener noreferrer"
          onClick={() => registrarEvento('trailer', { jogo: jogo.slug, params: { youtube: true } })}>
          <Ico nome="play" cheio />{t('store.jogo.no_youtube')}
        </a>
      )}
      {!yt && !jogo.videos?.length && !jogo.trailers?.length && <p className="ls-player__nota">{t('store.jogo.sem_trailer')}</p>}
    </div>
  )
}

function ImagemComReserva({ src }) {
  const [falhou, setFalhou] = useState(false)
  return falhou ? <span className="ls-thumb-reserva" aria-hidden="true" /> : <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFalhou(true)} />
}

// ── Faixa de garantias (o que dá segurança pra comprar) ─────────
export function Garantias() {
  const { t } = useLanguage()
  const itens = [['baixar', 'sem_drm'], ['coracao', 'dev90'], ['controle', 'demo'], ['relogio', 'reembolso']]
  return (
    <ul className="ls-garantias">
      {itens.map(([ico, k]) => (
        <li key={k}><Ico nome={ico} /><span><b>{t(`store.garantias.${k}`)}</b>{t(`store.garantias.${k}_sub`)}</span></li>
      ))}
    </ul>
  )
}

// ── Para onde vai o dinheiro: 90% para quem fez o jogo ──────────
// Comparativo com números públicos (fontes em docs/agentes/LOJA_LDI.md):
// Steam fica com 30% (faixa padrão) e cobra US$ 100 por jogo (Steam Direct);
// Nintendo eShop, 30% (número da imprensa; a Nintendo não publica o contrato).
// A Epic fica de fora até o Isaias decidir (0% no primeiro US$ 1 mi por ano).
const COMPARATIVO = [['ldi', 90, 'gratis'], ['steam', 70, 'us100'], ['nintendo', 70, 'contrato']]
// Modelo da loja: a LDI fica com 10% depois de impostos e taxas; o estúdio, com 90%.
// A comparação usa só o número público (a fatia padrão de 30% das grandes lojas).
export function ParteDoDev({ estudio }) {
  const { t } = useLanguage()
  return (
    <div className="ls-parte">
      <p className="ls-parte__titulo"><Ico nome="coracao" cheio /> {t('store.parte.titulo', { estudio })}</p>
      <div className="ls-parte__barra" role="img" aria-label={t('store.parte.rotulo')}>
        <span className="ls-parte__dev">{t('store.parte.dev')}</span>
        <span className="ls-parte__ldi">{t('store.parte.ldi')}</span>
      </div>
      <table className="ls-parte__comparar">
        <caption>{t('store.parte.comparar')}</caption>
        <tbody>
          {COMPARATIVO.map(([loja, dev, taxa]) => (
            <tr key={loja} className={loja === 'ldi' ? 'is-ldi' : ''}>
              <th scope="row">{t(`store.parte.lojas.${loja}`)}</th>
              <td>{t('store.parte.fica', { pct: dev })}</td>
              <td>{t(`store.parte.taxa.${taxa}`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="ls-parte__nota">{t('store.parte.nota')}</p>
    </div>
  )
}

// Aviso de loja teste: aparece em qualquer clique de compra de quem não é admin.
function AvisoLojaBeta({ fechar }) {
  const { t } = useLanguage()
  const botao = useRef(null)
  useEffect(() => {
    botao.current?.focus()
    const tecla = (e) => { if (e.key === 'Escape') fechar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [fechar])
  return (
    <div className="ls-aviso-beta" onClick={fechar}>
      <div className="ls-aviso-beta__caixa" role="alertdialog" aria-modal="true" aria-labelledby="ls-aviso-beta-titulo" onClick={(e) => e.stopPropagation()}>
        <h2 id="ls-aviso-beta-titulo">{t('store.beta.aviso.titulo')}</h2>
        <p>{t('store.beta.aviso.texto')}</p>
        <button ref={botao} type="button" className="if-btn if-btn--primary" onClick={fechar}>{t('store.beta.aviso.ok')}</button>
      </div>
    </div>
  )
}
