// LDI Store: a vitrine (/ldi-store) e a busca com filtros (/ldi-store/buscar).
// Celular primeiro: abas embaixo, carrossel que desliza com o dedo, filtros
// numa gaveta que sobe de baixo. No desktop vira barra lateral e grade.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { GENEROS, MODOS, PLATAFORMAS } from './catalogo'
import { BotaoDesejo, CardJogo, Capa, Fileira, Ico, MolduraLoja, Preco, Selos } from './componentes'
import {
  FAIXAS_PRECO, FILTROS_VAZIOS, ORDENS, ROTA_LOJA, filtrar, filtrosAtivos, logoDoJogo,
  nomeDoJogo, registrarEvento, textoDoJogo, useCatalogo,
} from './loja'
import './LdiStore.css'

export default function LdiStore({ modo = 'vitrine' }) {
  const { t, locale } = useLanguage()
  const jogos = useCatalogo()
  const temExemplo = jogos.some(j => j.exemplo)

  useEffect(() => { if (modo === 'vitrine') registrarEvento('vitrine', { idioma: locale }) }, [modo, locale])

  return (
    <>
      <Helmet>
        <title>{t('store.meta_title')}</title>
        <meta name="description" content={t('store.meta_desc')} />
        <meta property="og:title" content={t('store.meta_title')} />
        <meta property="og:description" content={t('store.meta_desc')} />
        <meta property="og:url" content={`https://illusionfight.com${ROTA_LOJA}`} />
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
function Vitrine({ jogos, temExemplo }) {
  const { t } = useLanguage()
  const destaques = jogos.filter(j => j.destaque)
  const ldi = jogos.filter(j => j.origem === 'ldi')
  const indies = jogos.filter(j => j.origem !== 'ldi')
  const promo = jogos.filter(j => j.desconto > 0)
  const gratis = jogos.filter(j => j.preco === 0)

  return (
    <MolduraLoja aba="inicio">
      {temExemplo && <AvisoExemplo />}
      <Carrossel jogos={destaques} />

      <nav className="ls-generos" aria-label={t('store.filtros.genero')}>
        {GENEROS.map(g => (
          <Link key={g} to={`${ROTA_LOJA}/buscar?genero=${g}`} className="ls-chip">{t(`store.generos.${g}`)}</Link>
        ))}
      </nav>

      <section className="ls-fileira ls-fileira--ldi">
        <header className="ls-fileira__topo">
          <div>
            <span className="ls-rotulo">{t('store.vitrine.ldi_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.vitrine.ldi')}</h2>
            <p className="ls-sub">{t('store.vitrine.ldi_sub')}</p>
          </div>
        </header>
        <ul className="ls-ldi">
          {ldi.map(j => <li key={j.slug}><CardLargo jogo={j} /></li>)}
        </ul>
      </section>

      <Fileira
        rotulo={t('store.vitrine.indies_rotulo')}
        titulo={t('store.vitrine.indies')}
        sub={t('store.vitrine.indies_sub')}
        jogos={indies}
        origem="fileira_indies"
        acao={<Link className="ls-link" to={`${ROTA_LOJA}/buscar`}>{t('store.vitrine.ver_tudo')}</Link>}
      />
      <Fileira rotulo={t('store.vitrine.promocao_rotulo')} titulo={t('store.vitrine.promocao')} jogos={promo} origem="fileira_promocao"
        acao={<Link className="ls-link" to={`${ROTA_LOJA}/buscar?preco=promocao`}>{t('store.vitrine.ver_tudo')}</Link>} />
      <Fileira titulo={t('store.vitrine.gratis')} jogos={gratis} origem="fileira_gratis" />

      <section className="ls-manifesto">
        <div>
          <span className="ls-rotulo">{t('store.vitrine.manifesto_rotulo')}</span>
          <h2 className="ls-titulo">{t('store.vitrine.manifesto_titulo')}</h2>
          <p>{t('store.vitrine.manifesto')}</p>
        </div>
        <div className="ls-manifesto__criador">
          <h3>{t('store.vitrine.criador_titulo')}</h3>
          <p>{t('store.vitrine.criador_texto')}</p>
          <Link to={`${ROTA_LOJA}/criador`} className="if-btn if-btn--ghost">{t('store.vitrine.criador_cta')}</Link>
        </div>
      </section>
    </MolduraLoja>
  )
}

// Carrossel de destaques: desliza com o dedo (scroll-snap nativo, sem lib);
// no desktop ganha setas e pontinhos e passa sozinho até a pessoa mexer.
function Carrossel({ jogos }) {
  const { t, locale } = useLanguage()
  const trilho = useRef(null)
  const [atual, setAtual] = useState(0)
  const [parado, setParado] = useState(false)

  const ir = (i) => {
    const el = trilho.current
    if (!el) return
    const n = (i + jogos.length) % jogos.length
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' })
  }
  useEffect(() => {
    if (parado || jogos.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => ir(atual + 1), 7000)
    return () => clearInterval(id)
  })

  if (!jogos.length) return null
  return (
    <section className="ls-carrossel" aria-roledescription="carousel" aria-label={t('store.vitrine.destaque')}
      onPointerEnter={() => setParado(true)} onPointerLeave={() => setParado(false)} onTouchStart={() => setParado(true)} onFocusCapture={() => setParado(true)}>
      <ul className="ls-carrossel__trilho" ref={trilho}
        onScroll={(e) => setAtual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {jogos.map((j, i) => {
          const tx = textoDoJogo(j, locale)
          const logo = logoDoJogo(j, locale)
          return (
            <li key={j.slug} className="ls-carrossel__item" aria-roledescription="slide" aria-hidden={i !== atual}>
              <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-heroi" tabIndex={i === atual ? 0 : -1}>
                <span className="ls-heroi__midia"><Capa jogo={{ ...j, logo: null }} prioridade={i === 0} /></span>
                <span className="ls-heroi__info">
                  <Selos jogo={j} />
                  {logo && !j.capaTemLogo
                    ? <img className="ls-heroi__logo" src={logo} alt={nomeDoJogo(j, locale)} />
                    : <span className="ls-heroi__nome">{nomeDoJogo(j, locale)}</span>}
                  <span className="ls-heroi__tagline">{tx.tagline}</span>
                  <span className="ls-heroi__generos">{(j.generos || []).map(g => t(`store.generos.${g}`)).join(' · ')}</span>
                  <span className="ls-heroi__compra">
                    <Preco jogo={j} grande />
                    <BotaoDesejo jogo={j} origem="carrossel" />
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {jogos.length > 1 && (
        <div className="ls-carrossel__controles">
          <button type="button" className="ls-carrossel__seta" onClick={() => ir(atual - 1)} aria-label={t('store.vitrine.anterior')}><Ico nome="seta" /></button>
          <div className="ls-carrossel__pontos">
            {jogos.map((j, i) => (
              <button key={j.slug} type="button" className={`ls-ponto${i === atual ? ' is-on' : ''}`} onClick={() => ir(i)}
                aria-label={t('store.vitrine.slide', { nome: nomeDoJogo(j, locale) })} aria-current={i === atual} />
            ))}
          </div>
          <button type="button" className="ls-carrossel__seta" onClick={() => ir(atual + 1)} aria-label={t('store.vitrine.proximo')}><Ico nome="setaDir" /></button>
        </div>
      )}
    </section>
  )
}

function CardLargo({ jogo }) {
  const { t, locale } = useLanguage()
  const tx = textoDoJogo(jogo, locale)
  return (
    <Link to={`${ROTA_LOJA}/${jogo.slug}`} className="ls-largo">
      <span className="ls-largo__midia"><Capa jogo={jogo} /></span>
      <span className="ls-largo__info">
        <span className="ls-card__nome">{nomeDoJogo(jogo, locale)}</span>
        <span className="ls-card__tagline">{tx.tagline}</span>
        <span className="ls-card__rodape">
          <span className="ls-card__generos">{(jogo.plataformas || []).slice(0, 3).map(p => t(`store.plataformas.${p}`)).join(' · ')}</span>
          <Preco jogo={jogo} />
        </span>
      </span>
      <BotaoDesejo jogo={jogo} origem="fileira_ldi" />
    </Link>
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
    if (!('busca' in parcial)) registrarEvento('filtro', { params: Object.fromEntries(Object.entries(parcial).map(([k, v]) => [k, String(v).slice(0, 40)])) })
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

          {ativos > 0 && (
            <div className="ls-ativos">
              {f.generos.map(g => <Chip key={g} ativo removivel onClick={() => alternarEm('generos', g)}>{t(`store.generos.${g}`)}</Chip>)}
              {f.preco && <Chip ativo removivel onClick={() => mudar({ preco: '' })}>{t(`store.filtros.faixas.${f.preco}`)}</Chip>}
              {f.plataformas.map(p => <Chip key={p} ativo removivel onClick={() => alternarEm('plataformas', p)}>{t(`store.plataformas.${p}`)}</Chip>)}
              {f.modos.map(m => <Chip key={m} ativo removivel onClick={() => alternarEm('modos', m)}>{t(`store.modos.${m}`)}</Chip>)}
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
