// Peças visuais da LDI Store: moldura (barra de cima e abas do celular),
// card de jogo, preço, coração da lista de desejos e o player de mídia.
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import {
  ROTA_LOJA, capaDoJogo, embedDoYoutube, formatarPreco, idDoYoutube, logoDoJogo,
  nomeDoJogo, precoFinal, registrarEvento, textoDoJogo, useDesejos, definirUsuarioDaLoja,
} from './loja'

// ── Ícones (traço simples, herdam a cor do texto) ───────────────
const Icone = ({ d, cheio = false }) => (
  <svg className="ls-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={d} fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
export const ICONES = {
  casa: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  lupa: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm9 16-4.2-4.2',
  coracao: 'M12 20s-7-4.4-9.2-8.6C1.2 8.2 3 4.8 6.4 4.5c2-.2 3.9.9 5.6 3 1.7-2.1 3.6-3.2 5.6-3 3.4.3 5.2 3.7 3.6 6.9C19 15.6 12 20 12 20z',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c.8-3.6 4-6 8-6s7.2 2.4 8 6',
  play: 'M8 5.5v13l11-6.5z',
  filtro: 'M4 6h16M7 12h10M10 18h4',
  fechar: 'M6 6l12 12M18 6 6 18',
  seta: 'M15 5l-7 7 7 7',
  setaDir: 'M9 5l7 7-7 7',
  compartilhar: 'M12 4v11M7.5 8.5 12 4l4.5 4.5M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5',
}
export const Ico = ({ nome, cheio }) => <Icone d={ICONES[nome]} cheio={cheio} />

// ── Moldura da loja ─────────────────────────────────────────────
// Desktop: barra fina com marca, busca e atalhos. Celular: a mesma barra
// enxuta em cima e quatro abas embaixo, no alcance do polegar.
export function MolduraLoja({ children, aba, busca, onBusca, semBusca = false, classe = '' }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { lista } = useDesejos(user?.id)
  const navigate = useNavigate()
  useEffect(() => { definirUsuarioDaLoja(user?.id) }, [user?.id])

  const enviarBusca = (e) => {
    e.preventDefault()
    const q = new FormData(e.currentTarget).get('q') || ''
    if (onBusca) onBusca(String(q))
    else navigate(`${ROTA_LOJA}/buscar${q ? `?q=${encodeURIComponent(q)}` : ''}`)
    if (q) registrarEvento('busca', { params: { q: String(q).slice(0, 60) } })
  }

  return (
    <div className={`ls ${classe}`}>
      <header className="ls-barra">
        <div className="ls-barra__dentro">
          <Link to={ROTA_LOJA} className="ls-marca" aria-label={t('store.marca')}>
            <span className="ls-marca__linha"><span className="ls-marca__ldi">LDI</span><span className="ls-marca__store">Store</span></span>
            <span className="ls-marca__selo">{t('store.selo_marca')}</span>
          </Link>
          {!semBusca && (
            <form className="ls-busca" role="search" onSubmit={enviarBusca}>
              <Ico nome="lupa" />
              <input
                name="q"
                type="search"
                {...(onBusca ? { value: busca ?? '' } : { defaultValue: '' })}
                placeholder={t('store.busca.placeholder')}
                aria-label={t('store.busca.rotulo')}
                enterKeyHint="search"
                autoComplete="off"
                onChange={onBusca ? (e) => onBusca(e.target.value) : undefined}
              />
            </form>
          )}
          <nav className="ls-barra__links" aria-label={t('store.marca')}>
            <NavLink to={`${ROTA_LOJA}/buscar`} className="ls-barra__link">{t('store.vitrine.explorar')}</NavLink>
            <NavLink to={`${ROTA_LOJA}/desejos`} className="ls-barra__link ls-barra__desejos">
              <Ico nome="coracao" cheio={lista.length > 0} />
              <span>{t('store.nav.desejos')}</span>
              {lista.length > 0 && <b className="ls-contador">{lista.length}</b>}
            </NavLink>
          </nav>
        </div>
      </header>

      <div className="ls-conteudo">{children}</div>

      <nav className="ls-abas" aria-label={t('store.marca')}>
        <NavLink end to={ROTA_LOJA} className={`ls-aba${aba === 'inicio' ? ' is-on' : ''}`}><Ico nome="casa" /><span>{t('store.nav.inicio')}</span></NavLink>
        <NavLink to={`${ROTA_LOJA}/buscar`} className={`ls-aba${aba === 'buscar' ? ' is-on' : ''}`}><Ico nome="lupa" /><span>{t('store.nav.buscar')}</span></NavLink>
        <NavLink to={`${ROTA_LOJA}/desejos`} className={`ls-aba${aba === 'desejos' ? ' is-on' : ''}`}>
          <Ico nome="coracao" cheio={aba === 'desejos'} /><span>{t('store.nav.desejos')}</span>
          {lista.length > 0 && <b className="ls-contador">{lista.length}</b>}
        </NavLink>
        <NavLink to={user ? '/perfil' : '/login'} className="ls-aba"><Ico nome="pessoa" /><span>{t('store.nav.conta')}</span></NavLink>
      </nav>
    </div>
  )
}

// ── Preço ───────────────────────────────────────────────────────
export function Preco({ jogo, grande = false }) {
  const { t, locale } = useLanguage()
  const final = precoFinal(jogo)
  const classe = `ls-preco${grande ? ' ls-preco--grande' : ''}`
  if (final == null) return <span className={`${classe} ls-preco--sem`}>{jogo.situacao === 'em_breve' ? t('store.selo.em_breve') : t('store.preco.sem_preco')}</span>
  if (final === 0) return <span className={`${classe} ls-preco--gratis`}>{t('store.preco.gratis')}</span>
  return (
    <span className={classe}>
      {jogo.desconto > 0 && <b className="ls-preco__desconto">-{jogo.desconto}%</b>}
      <span className="ls-preco__valores">
        {jogo.desconto > 0 && <s className="ls-preco__de">{formatarPreco(jogo.preco, locale, jogo.moeda)}</s>}
        <span className="ls-preco__por">{formatarPreco(final, locale, jogo.moeda)}</span>
      </span>
    </span>
  )
}

// ── Coração da lista de desejos ─────────────────────────────────
export function BotaoDesejo({ jogo, origem, texto = false }) {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const { tem, alternar } = useDesejos(user?.id)
  const ativo = tem(jogo.slug)
  const rotulo = ativo ? t('store.jogo.desejo_tem') : t('store.jogo.desejo_add')
  return (
    <button
      type="button"
      className={`ls-desejo${ativo ? ' is-on' : ''}${texto ? ' ls-desejo--texto' : ''}`}
      aria-pressed={ativo}
      aria-label={`${rotulo}: ${nomeDoJogo(jogo, locale)}`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); alternar(jogo.slug, origem) }}
    >
      <Ico nome="coracao" cheio={ativo} />
      {texto && <span>{rotulo}</span>}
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
      {jogo.situacao === 'em_breve' && <span className="ls-selo">{t('store.selo.em_breve')}</span>}
      {jogo.situacao === 'acesso_antecipado' && <span className="ls-selo">{t('store.selo.acesso_antecipado')}</span>}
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

// ── Card de jogo ────────────────────────────────────────────────
export function CardJogo({ jogo, origem, prioridade = false }) {
  const { t, locale } = useLanguage()
  const tx = textoDoJogo(jogo, locale)
  return (
    <Link to={`${ROTA_LOJA}/${jogo.slug}`} className={`ls-card${jogo.exemplo ? ' ls-card--exemplo' : ''}`}>
      <span className="ls-card__midia">
        <Capa jogo={jogo} prioridade={prioridade} />
        <Selos jogo={jogo} />
        <BotaoDesejo jogo={jogo} origem={origem} />
      </span>
      <span className="ls-card__info">
        <span className="ls-card__nome">{nomeDoJogo(jogo, locale)}</span>
        <span className="ls-card__tagline">{tx.tagline}</span>
        <span className="ls-card__rodape">
          <span className="ls-card__generos">{(jogo.generos || []).slice(0, 2).map(g => t(`store.generos.${g}`)).join(' · ')}</span>
          <Preco jogo={jogo} />
        </span>
      </span>
    </Link>
  )
}

// ── Fileira que rola de lado (celular) e vira grade (desktop) ───
export function Fileira({ titulo, sub, rotulo, jogos, origem, acao }) {
  if (!jogos.length) return null
  return (
    <section className="ls-fileira">
      <header className="ls-fileira__topo">
        <div>
          {rotulo && <span className="ls-rotulo">{rotulo}</span>}
          <h2 className="ls-titulo">{titulo}</h2>
          {sub && <p className="ls-sub">{sub}</p>}
        </div>
        {acao}
      </header>
      <ul className="ls-fileira__lista">
        {jogos.map(j => <li key={j.slug}><CardJogo jogo={j} origem={origem} /></li>)}
      </ul>
    </section>
  )
}

// ── Player de mídia (trailer + imagens), estilo página da Steam ──
// O iframe do YouTube só nasce quando a pessoa toca: a página abre leve.
export function PlayerMidia({ jogo }) {
  const { t, locale } = useLanguage()
  const yt = idDoYoutube(jogo.youtube)
  const itens = [
    ...(yt ? [{ tipo: 'video', id: yt, thumb: capaDoJogo({ youtube: yt }) }] : []),
    ...(jogo.galeria || []).map(src => ({ tipo: 'imagem', src, thumb: src })),
  ]
  const [atual, setAtual] = useState(0)
  const [tocando, setTocando] = useState(false)
  const trilho = useRef(null)
  const item = itens[atual]
  const nome = nomeDoJogo(jogo, locale)

  const escolher = (i) => {
    setAtual(i)
    setTocando(false)
    registrarEvento('midia', { jogo: jogo.slug, params: { i } })
  }
  const tocar = () => { setTocando(true); registrarEvento('trailer', { jogo: jogo.slug }) }

  if (!item) return <div className="ls-player"><Capa jogo={jogo} prioridade /></div>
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
            <Capa jogo={jogo.capa ? jogo : { ...jogo, capa: item.thumb }} prioridade />
            <span className="ls-player__play"><Ico nome="play" cheio /></span>
          </button>
        )}
        {item.tipo === 'imagem' && <img className="ls-player__img" src={item.src} alt={t('store.jogo.midia', { n: atual + 1 })} decoding="async" />}
      </div>
      {itens.length > 1 && (
        <div className="ls-player__trilho" ref={trilho}>
          {itens.map((it, i) => (
            <button
              key={`${it.tipo}-${i}`}
              type="button"
              className={`ls-player__thumb${i === atual ? ' is-on' : ''}`}
              onClick={() => escolher(i)}
              aria-label={it.tipo === 'video' ? t('store.jogo.trailer') : t('store.jogo.midia', { n: i + 1 })}
              aria-current={i === atual}
            >
              <ImagemComReserva src={it.thumb} />
              {it.tipo === 'video' && <span className="ls-player__thumb-play"><Ico nome="play" cheio /></span>}
            </button>
          ))}
        </div>
      )}
      {!yt && <p className="ls-player__nota">{t('store.jogo.sem_trailer')}</p>}
    </div>
  )
}

function ImagemComReserva({ src }) {
  const [falhou, setFalhou] = useState(false)
  return falhou ? <span className="ls-thumb-reserva" aria-hidden="true" /> : <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFalhou(true)} />
}
