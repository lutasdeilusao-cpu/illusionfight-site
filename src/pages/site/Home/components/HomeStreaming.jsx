import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useRadio } from '../../../../components/RadioNina/RadioNinaContext'
import { PraVoce } from '../../../../components/Recomendacoes/Recomendacoes'
import { estaDisponivel, contoLiberado } from '../../../../config/site'
import { ADMIN_EMAILS } from '../../../../config/launch'
import { TRIAL_ACTIVE } from '../../../../config/trial'
import { trackEvent } from '../../../../lib/analytics'
import { emBeta, miniaturaCapitulo, tituloLegado } from '../../../../lib/webshard/catalogo'
import { capaDaMusica } from '../../../../lib/capaMusica'
import episodios from '../../../../data/episodios.json'
import musicas from '../../../../data/musicas.json'
import livroIndex from '../../../../data/historias/lutas-de-ilusao.json'
import contosIndex from '../../../../data/historias/contos.json'
import banner01 from '../../../../assets/images/banners/banner-01.webp'
import banner02 from '../../../../assets/images/banners/banner-02.webp'
import banner03 from '../../../../assets/images/banners/banner-03.webp'
import banner04 from '../../../../assets/images/banners/banner-04.webp'
import arteLendas from '../../../../assets/images/games/lendas.webp'
import arteTrunfo from '../../../../assets/images/games/supertrunfo.webp'
import capaContos from '../../../../assets/images/contos/capa-illusion-tales.webp'
import SocialBar from '../../../../components/SocialBar'
import ConviteConta from '../../../../components/ConviteConta/ConviteConta'
import WatchTeaser from '../../../content/watch/WatchTeaser'
import './HomeStreaming.css'

/* Inicial do celular no jeito de app de streaming: destaque de tela quase
   cheia que gira sozinho, chips de categoria e fileiras de cartazes que
   correm de lado. Só entra o que já dá pra ler, jogar ou ouvir. */

const TEMPO = 7000
const CHIPS = [
  { key: 'quadrinhos', rota: '/webtoon' },
  { key: 'watch', rota: '/watch', rotulo: 'nav.links.watch' },
  { key: 'jogos', rota: '/games' },
  { key: 'historias', rota: '/historias' },
  { key: 'musicas', rota: '/musicas' },
]
const DESTAQUES = [
  // Gangues na frente (10/12/2026): quem chega de fora (vaga no LinkedIn) vai
  // primeiro pros jogos — 42 de 276 abriram o Gangues, o mais visitado depois da home.
  { key: 'gangues', arte: banner03, rota: '/games/ldi-gangues', info: '/games' },
  // Quadrinho logo depois (10/12/2026): reaberto pro público, cap. 01 livre.
  { key: 'webshard', arte: banner02, rota: '/webtoon', info: '/webtoon' },
  { key: 'livro', arte: banner01, rota: '/historias/lutas-de-ilusao/capitulo-01', info: '/universos/lutas-de-ilusao' },
  { key: 'musicas', arte: banner04, rota: '/musicas', info: '/musicas' },
]
const JOGOS = [
  { key: 'gangues', nome: 'site.games.nomes.gangues', arte: banner03, rota: '/games/ldi-gangues' },
  { key: 'ldi', nome: 'site.games.nomes.ldi', arte: arteLendas, rota: '/games/ldi' },
  { key: 'toptrumps', nome: 'site.games.nomes.trumps', arte: arteTrunfo, rota: '/games/toptrumps' },
]

const capas = import.meta.glob('../../../../assets/images/livro/capitulo-*', { eager: true, import: 'default', query: '?url' })
const capaDe = id => Object.entries(capas).find(([caminho]) => caminho.includes(`/${id}.`))?.[1] || null

function Fileira({ titulo, rota, verTudo, children }) {
  return (
    <section className="hs-fileira">
      <header className="hs-fileira__topo">
        <h2>{titulo}</h2>
        {rota && <Link to={rota}>{verTudo} ›</Link>}
      </header>
      <div className="hs-fileira__trilho">{children}</div>
    </section>
  )
}

function Cartaz({ to, img, titulo, sub, selo, travado, onClick, quadrado }) {
  const conteudo = (
    <>
      <span className="hs-cartaz__img">
        {img ? <img src={img} alt="" loading="lazy" decoding="async" /> : <i aria-hidden="true">LDI</i>}
        {selo && <em className="hs-cartaz__selo">{selo}</em>}
      </span>
      <strong>{titulo}</strong>
      {sub && <small>{sub}</small>}
    </>
  )
  const classe = `hs-cartaz${quadrado ? ' hs-cartaz--quadrado' : ''}${travado ? ' is-travado' : ''}`
  if (travado) return <div className={classe}>{conteudo}</div>
  if (onClick) return <button type="button" className={classe} onClick={onClick}>{conteudo}</button>
  return <Link to={to} className={classe}>{conteudo}</Link>
}

function Destaque({ t, isAdmin }) {
  const itens = DESTAQUES
  const [ativo, setAtivo] = useState(0)
  const toque = useRef(null)
  useEffect(() => {
    const id = setTimeout(() => setAtivo(a => (a + 1) % itens.length), TEMPO)
    return () => clearTimeout(id)
  }, [ativo, itens.length])
  const idx = ativo % itens.length
  const d = itens[idx]
  const k = `home.stream.hero.${d.key}`

  const inicio = e => { toque.current = e.touches[0].clientX }
  const fim = e => {
    if (toque.current == null) return
    const dx = e.changedTouches[0].clientX - toque.current
    toque.current = null
    if (Math.abs(dx) < 45) return
    setAtivo(a => (a + (dx < 0 ? 1 : -1) + itens.length) % itens.length)
  }

  return (
    <section className="hs-hero" onTouchStart={inicio} onTouchEnd={fim} aria-roledescription="carousel">
      {itens.map((x, i) => (
        <img key={x.key} className={`hs-hero__arte${i === idx ? ' is-ativa' : ''}`} src={x.arte} alt=""
          loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : undefined} decoding="async" />
      ))}
      <div className="hs-hero__sombra" aria-hidden="true" />
      <div className="hs-hero__info" key={d.key}>
        <span className="hs-hero__selo">{t(`${k}.selo`)}</span>
        <h1 className="hs-hero__titulo">{t(`${k}.titulo`)}</h1>
        <p className="hs-hero__genero">{t(`${k}.genero`)}</p>
        <p className="hs-hero__sub">{t(`${k}.sub`)}</p>
        <div className="hs-hero__botoes">
          <Link to={d.rota} className="hs-btn hs-btn--play" onClick={() => trackEvent('home_stream_hero', { destaque: d.key })}>
            <span aria-hidden="true">▶</span> {t(`${k}.cta`)}
          </Link>
          <Link to={d.info} className="hs-btn hs-btn--info"><span aria-hidden="true">ⓘ</span> {t('home.stream.info')}</Link>
        </div>
        {/* Redes sociais logo abaixo dos botões: a pessoa vê de cara onde seguir. */}
        <div className="hs-hero__redes"><SocialBar size="medium" /></div>
      </div>
      <nav className="hs-hero__pontos">
        {itens.map((x, i) => (
          <button key={x.key} type="button" className={i === idx ? 'is-ativo' : ''} aria-label={t(`home.stream.hero.${x.key}.titulo`)} onClick={() => setAtivo(i)}>
            {i === idx && <span className="hs-hero__barra" />}
          </button>
        ))}
      </nav>
    </section>
  )
}

export default function HomeStreaming() {
  const { t, locale } = useLanguage()
  const { user, perfil, carregando } = useAuth()
  const { tocarKey, travaDe } = useRadio()
  const isAdmin = perfil?.is_admin === true || ADMIN_EMAILS.includes(user?.email || '')
  const auth = { user, perfil }
  const tk = locale === 'en' ? 'titulo_en' : locale === 'es' ? 'titulo_es' : 'titulo_pt'
  const tkHist = locale === 'en' ? 'titulo_en' : locale === 'es' ? 'titulo_es' : 'titulo'

  const eps = useMemo(() => episodios
    .filter(ep => ep.paginas > 0 && !ep.especial)
    .map(ep => ({ ep, livre: ep.sempre_livre || emBeta(ep) || estaDisponivel(ep, isAdmin, auth) || TRIAL_ACTIVE }))
    // liberados primeiro (do mais novo), os que ainda vão sair depois
    .sort((a, b) => (b.livre - a.livre) || (a.livre ? b.ep.numero - a.ep.numero : a.ep.numero - b.ep.numero)), [isAdmin, user, perfil])
  const ultimoLivre = eps.find(e => e.livre)?.ep.id

  const caps = livroIndex.filter(c => capaDe(c.id)).sort((a, b) => a.numero - b.numero).slice(0, 12)
  const livreCap = c => c.id === 'capitulo-01' || estaDisponivel(c, isAdmin, auth)
  const contoAberto = contosIndex.some(c => (c.capitulos || []).some(cap => contoLiberado(cap, isAdmin, auth)))
  const faixas = musicas.filter(m => m.arquivo)

  return (
    <div className="hs">
      <nav className="hs-chips" aria-label={t('home.meta_title')}>
        {CHIPS.map(c => <Link key={c.key} to={c.rota} onClick={() => trackEvent('home_stream_chip', { chip: c.key })}>{t(c.rotulo || `home.stream.chips.${c.key}`)}</Link>)}
      </nav>

      <Destaque t={t} isAdmin={isAdmin} />
      <WatchTeaser />
      {/* Convite de conta grátis pra quem não tem conta (10/12/2026: só 9% das visitas viam algum convite). */}
      {!carregando && !user && <ConviteConta placement="home_celular" chave="convite_conta_home" />}

      <div className="hs-pravoce"><PraVoce /></div>

      {eps.length > 0 && (
        <Fileira titulo={t('home.stream.row_webshard')} rota="/webtoon" verTudo={t('home.stream.ver_tudo')}>
          {eps.map(({ ep, livre }) => (
            <Cartaz key={ep.id} to={`/webtoon/${ep.id}`} img={miniaturaCapitulo(tituloLegado(), ep, locale)} travado={!livre}
              titulo={ep[tk] || ep.titulo_pt} sub={`${t('home.stream.ep')} ${String(ep.numero).padStart(2, '0')}`}
              selo={!livre ? t('home.stream.em_breve') : ep.id === ultimoLivre ? t('home.stream.novo') : null} />
          ))}
        </Fileira>
      )}

      <Fileira titulo={t('home.stream.row_jogos')} rota="/games" verTudo={t('home.stream.ver_tudo')}>
        {JOGOS.map(j => (
          <Cartaz key={j.key} to={j.rota} img={j.arte} titulo={t(j.nome)} selo={t('home.stream.gratis')} />
        ))}
      </Fileira>

      <Fileira titulo={t('home.stream.row_historias')} rota="/historias" verTudo={t('home.stream.ver_tudo')}>
        {contoAberto && <Cartaz to="/historias/contos" img={capaContos} titulo={t('pages.contos.linha_contos')} />}
        {caps.map(c => (
          <Cartaz key={c.id} to={`/historias/lutas-de-ilusao/${c.id}`} img={capaDe(c.id)} travado={!livreCap(c)}
            titulo={c[tkHist] || c.titulo} sub={`${t('home.stream.cap')} ${String(c.numero).padStart(2, '0')}`}
            selo={!livreCap(c) ? t('home.stream.em_breve') : null} />
        ))}
      </Fileira>

      {faixas.length > 0 && (
        <Fileira titulo={t('home.stream.row_musicas')} rota="/musicas" verTudo={t('home.stream.ver_tudo')}>
          {faixas.map(m => travaDe(m.arquivo)
            ? <Cartaz key={m.id} quadrado to="/musicas" img={capaDaMusica(m)} titulo={m.titulo} selo="🔒" />
            : <Cartaz key={m.id} quadrado img={capaDaMusica(m)} titulo={m.titulo} onClick={() => tocarKey(m.arquivo)} />)}
        </Fileira>
      )}
    </div>
  )
}
