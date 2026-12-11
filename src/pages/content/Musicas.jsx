import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useLanguage } from '../../context/LanguageContext'
import { Link } from 'react-router-dom'
import { useRadio } from '../../components/RadioNina/RadioNinaContext'
import musicas from '../../data/musicas.json'
import { platformIconMap } from '../../components/PlatformIcons'
import { capaDaMusica, capaDaFaixa } from '../../lib/capaMusica'
import arteRadio from '../../assets/images/characters/nina-radio.webp'
import ninaImg from '../../assets/images/characters/nina-balloon.png'
import { LAUNCH_ANO, semDataMarcada } from '../../config/launch'
import './Musicas.css'

/* /musicas — a área de música do portal, com a Rádio Nina dentro (redesign
   completo de 01/10/2026, no padrão do WEB SHARD e de Histórias):
   1. o herói é a RÁDIO: a arte da banda sangrando na coluna, um play e começa;
      tocando, vira o painel "no ar" com equalizador, faixa e controles;
   2. o lançamento em destaque;
   3. a discografia — lista de faixas (tocar na linha = toca na rádio; no "⋯"
      = "onde ouvir", as plataformas);
   4. o que só existe na rádio — lista numerada no padrão do drawer.
   O tocador é o MESMO da barra (useRadio, components/RadioNina). */

const capaDe = i => capaDaMusica(musicas[i])
const mmss = s => (!Number.isFinite(s) || s < 0 ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`)
const num = i => String(i + 1).padStart(2, '0')

function Equalizador({ ativo }) {
  return <span className={`mu-eq${ativo ? ' is-on' : ''}`} aria-hidden="true"><i /><i /><i /><i /></span>
}

/** Folha "onde ouvir" de uma música: capa, tocar na rádio e as plataformas. */
// Data no formato curto do idioma (dd/mm/aaaa).
const dataCurta = (iso, locale) => new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR', { timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))
// Quando libera: o dia, ou "no lançamento, em 2027" enquanto a data é só reserva (QA-05).
const textoLibera = (iso, locale, t) => (semDataMarcada(iso)
  ? t('pages.musicas.trava_libera_lancamento', { ano: LAUNCH_ANO })
  : t('pages.musicas.trava_libera', { data: dataCurta(iso, locale) }))

/** Cadeado de música da T1 ainda exclusiva de assinante. */
function Cadeado({ trava, t, locale }) {
  return (
    <div className="mu-cadeado">
      <strong>🔒 {t('pages.musicas.trava_titulo')}</strong>
      <span>{textoLibera(trava.liberaEm, locale, t)}</span>
      <Link to="/assinar" className="if-btn if-btn--amber">{t('pages.musicas.trava_assinar')}</Link>
    </div>
  )
}

function OndeOuvir({ musica, capa, tocando, onTocar, onFechar, t, trava, locale }) {
  useEffect(() => {
    const esc = e => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onFechar])
  return (
    <div className="mu-folha" role="dialog" aria-modal="true" aria-label={musica.titulo}>
      <button type="button" className="mu-folha__fundo" onClick={onFechar} aria-label={t('pages.musicas.fechar')} />
      <div className="mu-folha__card">
        <div className="mu-folha__topo">
          <img src={capa} alt="" width="64" height="96" />
          <div>
            <span className="if-eyebrow">{t('pages.musicas.onde_ouvir')}</span>
            <strong>{musica.titulo}</strong>
            <small>{musica.artista}{musica.ano ? ` · ${musica.ano}` : ''}</small>
          </div>
        </div>
        {trava && <Cadeado trava={trava} t={t} locale={locale} />}
        {musica.arquivo && !trava && (
          <button type="button" className="if-btn if-btn--amber mu-folha__tocar" onClick={onTocar}>
            {tocando ? `⏸ ${t('pages.musicas.pausar')}` : `▶ ${t('pages.musicas.tocar_radio')}`}
          </button>
        )}
        <ul className="mu-folha__lista">
          {musica.plataformas.map((p, i) => {
            const Icon = platformIconMap[p.icone]
            return (
              <li key={p.nome}>
                <a className="if-item" href={p.url} target="_blank" rel="noopener noreferrer">
                  <span className="if-item__index">{num(i)}</span>
                  {Icon && <span className="mu-folha__icone"><Icon /></span>}
                  <span className="mu-folha__nome">{t('pages.musicas.ouvir_em', { nome: p.nome })}</span>
                  <span className="mu-folha__seta" aria-hidden="true">↗</span>
                </a>
              </li>
            )
          })}
        </ul>
        <button type="button" className="if-btn if-btn--ghost mu-folha__fechar" onClick={onFechar}>{t('pages.musicas.fechar')}</button>
      </div>
    </div>
  )
}

export default function Musicas() {
  const { t, locale } = useLanguage()
  const { estado, tocando, faixaAtual, tempo, duracao, pool, garantirPool, ligar, alternar, pular, tocarKey, seek, travaDe, travadas } = useRadio()
  const [aberta, setAberta] = useState(null) // índice da música na folha "onde ouvir"

  useEffect(() => { garantirPool() }, [garantirPool])

  const arquivos = useMemo(() => new Set(musicas.map(m => m.arquivo).filter(Boolean)), [])
  const soNaRadio = useMemo(() => pool.filter(f => !arquivos.has(f.key)), [pool, arquivos])
  const soNaRadioTravadas = useMemo(() => travadas.filter(f => !arquivos.has(f.key)), [travadas, arquivos])
  // QA-06: o total da rádio é a soma das partes que a página mostra.
  const lancadasNaRadio = pool.length - soNaRadio.length
  const destaque = musicas[0]

  const noAr = estado !== 'oculto' && Boolean(faixaAtual)
  const pct = duracao > 0 ? (tempo / duracao) * 100 : 0
  const eDaVez = key => Boolean(key) && faixaAtual?.key === key
  const tocandoEsta = key => eDaVez(key) && tocando
  const tocar = key => (eDaVez(key) ? alternar() : tocarKey(key))
  const tituloNoAr = faixaAtual?.ad ? t('pages.musicas.publicidade') : faixaAtual?.titulo

  return (
    <>
      <Helmet>
        <title>{t('pages.musicas.meta_title')}</title>
        <meta name="description" content={t('pages.musicas.meta_desc')} />
        <meta property="og:title" content={t('pages.musicas.meta_title')} />
        <meta property="og:description" content={t('pages.musicas.meta_desc')} />
        <meta property="og:url" content="https://illusionfight.com/musicas" />
        <meta property="og:image" content="https://illusionfight.com/og/musicas.jpg" />
        <meta property="og:type" content="website" />
        <link rel="alternate" hrefLang="pt" href="https://illusionfight.com/musicas" />
        <link rel="alternate" hrefLang="en" href="https://illusionfight.com/musicas" />
        <link rel="alternate" hrefLang="es" href="https://illusionfight.com/musicas" />
      </Helmet>

      <div className="mu">
        <div className="container">
          <header className="mu__cabeca">
            <span className="if-eyebrow">{t('pages.musicas.eyebrow')}</span>
            <h1 className="mu__h1">{t('pages.musicas.titulo')}</h1>
            <p className="mu__sub">{t('musicas.subtitle')}</p>
          </header>

          {/* ── 1. A Rádio Nina ── */}
          <section className={`mu-radio${noAr ? ' is-no-ar' : ''}${tocando ? ' is-tocando' : ''}`} aria-label={t('pages.musicas.radio_titulo')}>
            <div className="mu-radio__arte">
              <img src={arteRadio} alt="" fetchPriority="high" decoding="async" />
            </div>
            <div className="mu-radio__conteudo">
              <span className="mu-radio__selo">
                <Equalizador ativo={tocando} />
                {tocando ? t('pages.musicas.no_ar') : t('pages.musicas.radio_titulo')}
              </span>
              <h2 className="mu-radio__nome">{noAr ? tituloNoAr : t('pages.musicas.radio_titulo')}</h2>
              {noAr ? (
                <>
                  <div className="mu-radio__barra">
                    <div className="mu-radio__fill" style={{ '--pct': `${pct}%` }} />
                    <input type="range" min="0" max={duracao || 0} step="1" value={tempo} onChange={e => seek(Number(e.target.value))} aria-label={t('pages.musicas.posicao')} />
                  </div>
                  <div className="mu-radio__tempo"><span>{mmss(tempo)}</span><span>{mmss(duracao)}</span></div>
                  <div className="mu-radio__controles">
                    <button type="button" className="mu-radio__btn" onClick={() => pular(-1, 'user')} aria-label={t('pages.musicas.anterior')}>⏮</button>
                    <button type="button" className="mu-radio__btn mu-radio__btn--play" onClick={alternar} aria-label={tocando ? t('pages.musicas.pausar') : t('pages.musicas.tocar')}>{tocando ? '⏸' : '▶'}</button>
                    <button type="button" className="mu-radio__btn" onClick={() => pular(1, 'user')} aria-label={t('pages.musicas.proxima')}>⏭</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mu-radio__texto">{t('pages.musicas.radio_chamada')}</p>
                  <p className="mu-radio__meta">{pool.length
                    ? t('pages.musicas.radio_sub_partes', { n: pool.length, l: lancadasNaRadio, e: soNaRadio.length })
                    : t('pages.musicas.radio_sub', { n: '…' })}</p>
                  <div className="mu-radio__acoes">
                    <button type="button" className="if-btn if-btn--primary" onClick={() => ligar('musicas')}>▶ {t('pages.musicas.ligar_radio')}</button>
                    <a href="#discografia" className="if-btn if-btn--ghost">{t('pages.musicas.ver_lancamentos')}</a>
                  </div>
                </>
              )}
              <img className="mu-radio__nina" src={ninaImg} alt="" width="84" height="84" aria-hidden="true" />
            </div>
          </section>

          {/* ── 2. Lançamento em destaque ── */}
          {destaque && (
            <section className="mu__secao">
              <div className="mu__secao-cabeca">
                <span className="if-eyebrow">{t('pages.musicas.destaque_eyebrow')}</span>
                <h2 className="mu__h2">{t('pages.musicas.destaque')}</h2>
              </div>
              <article className={`mu-destaque if-panel${eDaVez(destaque.arquivo) ? ' is-ativa' : ''}${travaDe(destaque.arquivo) ? ' is-travada' : ''}`} style={{ '--mu-cor': destaque.cor }}>
                <button type="button" className="mu-destaque__capa" onClick={() => (travaDe(destaque.arquivo) ? setAberta(0) : destaque.arquivo && tocar(destaque.arquivo))} aria-label={`${t('pages.musicas.tocar')} ${destaque.titulo}`}>
                  <img src={capaDe(0)} alt="" width="300" height="450" />
                  <span className="mu-destaque__play" aria-hidden="true">{travaDe(destaque.arquivo) ? '🔒' : tocandoEsta(destaque.arquivo) ? '⏸' : '▶'}</span>
                </button>
                <div className="mu-destaque__info">
                  <span className="if-badge if-badge--amber">{destaque.ano}</span>
                  <h3>{destaque.titulo}</h3>
                  <small>{destaque.artista}</small>
                  {travaDe(destaque.arquivo) && <Cadeado trava={travaDe(destaque.arquivo)} t={t} locale={locale} />}
                  <div className="mu-plataformas">
                    {destaque.plataformas.map(p => {
                      const Icon = platformIconMap[p.icone]
                      return <a key={p.nome} href={p.url} target="_blank" rel="noopener noreferrer" title={p.nome} aria-label={t('pages.musicas.ouvir_em', { nome: p.nome })}>{Icon ? <Icon /> : p.nome}</a>
                    })}
                  </div>
                </div>
              </article>
            </section>
          )}

          {/* ── 3. Discografia ── */}
          <section className="mu__secao" id="discografia">
            <div className="mu__secao-cabeca">
              <span className="if-eyebrow">{t('pages.musicas.discografia_eyebrow', { n: musicas.length })}</span>
              <h2 className="mu__h2">{t('pages.musicas.discografia')}</h2>
              <p className="mu__hint">{t('pages.musicas.discografia_hint')}</p>
            </div>
            <ol className="mu-faixas">
              {musicas.map((m, i) => {
                const trava = travaDe(m.arquivo)
                return (
                  <li key={m.id} className={`mu-faixa${eDaVez(m.arquivo) ? ' is-ativa' : ''}${m.arquivo ? '' : ' is-fora'}${trava ? ' is-travada' : ''}`}>
                    <button type="button" className="mu-faixa__tocar" onClick={() => (m.arquivo && !trava ? tocar(m.arquivo) : setAberta(i))} aria-label={m.arquivo && !trava ? `${t('pages.musicas.tocar')} ${m.titulo}` : `${t('pages.musicas.onde_ouvir')} ${m.titulo}`}>
                      <span className="mu-faixa__num" aria-hidden="true">
                        {trava ? '🔒' : tocandoEsta(m.arquivo) ? <Equalizador ativo /> : <><b>{i + 1}</b><i>▶</i></>}
                      </span>
                      <img className="mu-faixa__capa" src={capaDe(i)} alt="" width="48" height="72" loading="lazy" decoding="async" />
                      <span className="mu-faixa__texto">
                        <strong>{m.titulo}</strong>
                        <small>{m.arquivo ? m.artista : t('pages.musicas.so_plataformas')}</small>
                      </span>
                    </button>
                    <button type="button" className="mu-faixa__mais" onClick={() => setAberta(i)} aria-label={`${t('pages.musicas.onde_ouvir')} ${m.titulo}`}>⋯</button>
                  </li>
                )
              })}
            </ol>
          </section>

          {/* ── 4. Só na Rádio Nina ── */}
          {(soNaRadio.length > 0 || soNaRadioTravadas.length > 0) && (
            <section className="mu__secao">
              <div className="mu__secao-cabeca">
                <span className="if-eyebrow">{t('pages.musicas.exclusivas_eyebrow_n', { n: soNaRadio.length, b: soNaRadioTravadas.length })}</span>
                <h2 className="mu__h2">{t('pages.musicas.so_na_radio')}</h2>
                <p className="mu__hint">{t('pages.musicas.so_na_radio_dica')}</p>
              </div>
              <ol className="mu-faixas">
                {soNaRadio.map((f, i) => (
                  <li key={f.key} className={`mu-faixa${eDaVez(f.key) ? ' is-ativa' : ''}`}>
                    <button type="button" className="mu-faixa__tocar" onClick={() => tocar(f.key)} aria-label={`${t('pages.musicas.tocar')} ${f.titulo}`}>
                      <span className="mu-faixa__num" aria-hidden="true">{tocandoEsta(f.key) ? <Equalizador ativo /> : <><b>{i + 1}</b><i>▶</i></>}</span>
                      <img className="mu-faixa__capa" src={capaDaFaixa(f.key)} alt="" width="48" height="72" loading="lazy" decoding="async" />
                      <span className="mu-faixa__texto">
                        <strong>{f.titulo}</strong>
                        <small>{t('pages.musicas.radio_titulo')}</small>
                      </span>
                    </button>
                  </li>
                ))}
                {soNaRadioTravadas.map(f => (
                  <li key={f.key} className="mu-faixa is-travada">
                    <Link to="/assinar" className="mu-faixa__tocar">
                      <span className="mu-faixa__num" aria-hidden="true">🔒</span>
                      <img className="mu-faixa__capa" src={capaDaFaixa(f.key)} alt="" width="48" height="72" loading="lazy" decoding="async" />
                      <span className="mu-faixa__texto">
                        <strong>{f.titulo}</strong>
                        <small>{textoLibera(travaDe(f.key)?.liberaEm || '2099-01-01', locale, t)}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <p className="mu__seo">{t('pages.musicas.seo')}</p>
        </div>
      </div>

      {aberta != null && musicas[aberta] && (
        <OndeOuvir
          musica={musicas[aberta]}
          capa={capaDe(aberta)}
          tocando={tocandoEsta(musicas[aberta].arquivo)}
          onTocar={() => tocar(musicas[aberta].arquivo)}
          trava={travaDe(musicas[aberta].arquivo)}
          locale={locale}
          onFechar={() => setAberta(null)}
          t={t}
        />
      )}
    </>
  )
}
