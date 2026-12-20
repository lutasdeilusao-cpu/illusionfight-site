// Conta do comprador (/ldi-store/conta): nível e XP, missões que nunca pedem
// dinheiro, conquistas, gêneros favoritos, novidades com demo para testar e a
// biblioteca. Na prévia (modo demonstração) é a conta de teste, com compra
// simulada; no site, sem login, o progresso fica neste aparelho.
import { useEffect, useMemo, useState } from 'react'
import { RecibosCreemDemo } from './CreemDemo'
import { supabase } from '../../lib/supabase'
import { usePosse } from './creem'
import { VitrineCupons } from './Cupons'
import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { GENEROS } from './catalogo'
import { BotaoDesejo, Capa, Ico, MolduraLoja, Preco, Selos } from './componentes'
import { MissoesHoje } from './efeitos'
import { LOJA_BETA, ROTA_LOJA, clipeDoJogo, compraSimulada, emModoDemo, nomeDoJogo, registrarEvento, textoDoJogo, urlDaDemo, useCarrinho, useCatalogo, useDesejos } from './loja'
import { CONQUISTAS, MISSOES, XP_POR_COMPRA, alternarFavorito, jogosJogados, nivelDe, useJogador, zerarJogador } from './jogador'
import './LdiStore.css'
import './SimuladorFinanceiro.css'

const COMO_GANHAR = [['desejo_add', 10], ['trailer', 5], ['jogar', 15], ['filtro', 3], ['compartilhar', 10], ['compra', XP_POR_COMPRA]]

export default function StoreConta() {
  const { t, locale } = useLanguage()
  const { user, perfil } = useAuth()
  const demo = emModoDemo()
  const s = useJogador()
  const n = nivelDe(s.xp)
  const jogos = useCatalogo()
  const { lista: desejos } = useDesejos(user?.id)
  const nome = demo ? t('store.conta.teste_nome') : (perfil?.username || perfil?.nome || t('store.conta.visitante'))

  // Novidades para você: gêneros favoritos; sem favoritos, o que jogou ou guardou.
  const gostos = useMemo(() => {
    if (s.favoritos?.length) return new Set(s.favoritos)
    const base = [...jogosJogados(s), ...desejos].map(sl => jogos.find(j => j.slug === sl)).filter(Boolean)
    return new Set(base.flatMap(j => j.generos || []))
  }, [s, desejos, jogos])
  const novidades = useMemo(() => jogos
    .filter(j => !s.biblioteca.some(b => b.slug === j.slug) && (j.generos || []).some(g => gostos.has(g)))
    .sort((a, b) => String(b.lancamento).localeCompare(String(a.lancamento))).slice(0, 3), [jogos, s.biblioteca, gostos])
  // Compra real (Creem): o pagamento volta com ?compra=<slug> e a posse chega pelo webhook.
  const [params] = useSearchParams()
  const esperando = params.get('compra')
  const posse = usePosse(user?.id, esperando)
  const [baixando, baixar] = useState(null)
  const [falhou, falhar] = useState(false)
  async function baixarJogo(slug) {
    baixar(slug)
    falhar(false)
    try {
      const { data, error } = await supabase.functions.invoke('store', { body: { action: 'download', slug } })
      if (error || !data?.url) throw Error()
      window.location.assign(data.url)
    } catch { falhar(true) }
    finally { baixar(null) }
  }
  const ativas = posse.filter(p => p.status === 'ativa')
  const chegou = esperando && ativas.some(p => p.jogo_slug === esperando)
  const { tirar } = useCarrinho()
  useEffect(() => { if (chegou) tirar(esperando) }, [chegou, esperando]) // eslint-disable-line react-hooks/exhaustive-deps
  const reais = ativas.map(p => ({ slug: p.jogo_slug, em: p.criado_em, real: true }))
  const biblioteca = (demo ? [...reais, ...s.biblioteca.filter(b => !reais.some(r => r.slug === b.slug))] : reais)
    .map(b => ({ ...b, jogo: jogos.find(j => j.slug === b.slug) })).filter(b => b.jogo)

  return (
    <MolduraLoja semBusca classe="ls--conta">
      <Helmet><title>{`${t('store.conta.titulo')} · ${t('store.marca')}`}</title><meta name="robots" content="noindex" /></Helmet>

      {(demo || LOJA_BETA) && (
        <p className="ls-aviso ls-conta__aviso">
          {t('store.conta.teste_aviso')}{' '}
          <button type="button" className="ls-link" onClick={zerarJogador}>{t('store.conta.zerar')}</button>
        </p>
      )}

      <section className="ls-perfil">
        <div className="ls-perfil__avatar" aria-hidden="true">{nome.slice(0, 1).toUpperCase()}</div>
        <div className="ls-perfil__info">
          <span className="ls-rotulo">{t('store.conta.rotulo')}</span>
          <h1 className="ls-pagina__nome">{nome}</h1>
          <p className="ls-perfil__titulo">{t('store.jogador.nivel_n', { nivel: n.nivel })} · {t(`store.jogador.titulos.${n.titulo}`)}</p>
          <div className="ls-perfil__xp">
            <span className="ls-perfil__barra"><i style={{ '--p': `${n.pct}%` }} /></span>
            <small>{t('store.conta.falta', { xp: n.falta, nivel: n.nivel + 1 })}</small>
          </div>
        </div>
        <dl className="ls-perfil__numeros">
          <div><dt>XP</dt><dd>{s.xp}</dd></div>
          <div><dt>{t('store.conta.jogos')}</dt><dd>{biblioteca.length}</dd></div>
          <div><dt>{t('store.conta.conquistas')}</dt><dd>{s.conquistas.length}/{CONQUISTAS.length}</dd></div>
        </dl>
        {!user && !demo && (
          <p className="ls-perfil__entrar">{t('store.conta.sem_login')} <Link to={ROTA_LOJA ? '/ldi-store/login' : '/login'} className="ls-link">{t('store.conta.entrar')}</Link></p>
        )}
      </section>

      <MissoesHoje />

      <ul className="ls-passaporte">
        <li><small>{t('store.descoberta.passaporte_jogados')}</small><b>{jogosJogados(s).length}</b></li>
        <li><small>{t('store.descoberta.passaporte_tempo')}</small><b>{Math.floor(Object.values(s.demoSeg || {}).reduce((a, b) => a + b, 0) / 60)} min</b></li>
        <li><small>{t('store.descoberta.passaporte_generos')}</small><b>{(s.generos || []).length}/{GENEROS.length}</b></li>
        <li><small>{t('store.descoberta.passaporte_desejos')}</small><b>{desejos.length}</b></li>
      </ul>

      <VitrineCupons />
      <FilaDescoberta jogos={jogos} />

      <section className="ls-bloco-jogo">
        <header className="ls-fileira__topo">
          <div>
            <span className="ls-rotulo">{t('store.conta.missoes_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.conta.missoes')}</h2>
            <p className="ls-sub">{t('store.conta.missoes_sub')}</p>
          </div>
        </header>
        <ul className="ls-missoes">
          {MISSOES.map(m => {
            const feita = s.missoes?.some(x => x.id === m.id)
            const atual = Math.min(m.meta, m.progresso(s))
            return (
              <li key={m.id} className={`ls-missao${feita ? ' is-feita' : ''}`}>
                <span className="ls-missao__ico"><Ico nome={feita ? 'check' : m.ico} /></span>
                <span className="ls-missao__texto">
                  <b>{t(`store.jogador.missoes.${m.id}.nome`)}</b>
                  <small>{t(`store.jogador.missoes.${m.id}.como`)}</small>
                  <span className="ls-missao__barra"><i style={{ '--p': `${(atual / m.meta) * 100}%` }} /></span>
                </span>
                <span className="ls-missao__xp">{feita ? t('store.conta.feita') : `${atual}/${m.meta}`}<small>+{m.xp} XP</small></span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="ls-bloco-jogo">
        <header className="ls-fileira__topo">
          <div>
            <span className="ls-rotulo">{t('store.conta.para_voce_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.conta.para_voce')}</h2>
            <p className="ls-sub">{t('store.conta.favoritos_sub')}</p>
          </div>
        </header>
        <div className="ls-grupo__chips ls-favoritos">
          {GENEROS.map(g => {
            const on = s.favoritos?.includes(g)
            return <button key={g} type="button" className={`ls-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => alternarFavorito(g)}>{on && <Ico nome="check" />}{t(`store.generos.${g}`)}</button>
          })}
        </div>
        {novidades.length ? (
          <ul className="ls-anuncios">
            {novidades.map(j => {
              const g = (j.generos || []).find(x => gostos.has(x))
              return (
                <li key={j.slug} className="ls-anuncio">
                  <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-anuncio__capa"><Capa jogo={j} /></Link>
                  <div className="ls-anuncio__texto">
                    <span className="ls-anuncio__selo">{t('store.conta.saiu', { genero: t(`store.generos.${g}`) })}</span>
                    <b>{nomeDoJogo(j, locale)}</b>
                    <span>{textoDoJogo(j, locale).tagline}</span>
                    <div className="ls-anuncio__botoes">
                      {urlDaDemo(j) && <Link to={j.demo?.rota || `${ROTA_LOJA}/${j.slug}/demo`} className="if-btn if-btn--primary ls-btn-demo"><Ico nome="controle" />{t('store.conta.testar_demo')}</Link>}
                      <Link to={`${ROTA_LOJA}/${j.slug}`} className="ls-link">{t('store.conta.ver_jogo')}</Link>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : <p className="ls-sub">{t('store.conta.sem_novidades')}</p>}
      </section>

      <section className="ls-bloco-jogo">
        <header className="ls-fileira__topo">
          <div>
            <span className="ls-rotulo">{t('store.conta.conquistas_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.conta.conquistas')}</h2>
          </div>
        </header>
        <ul className="ls-conquistas">
          {CONQUISTAS.map(c => {
            const tem = s.conquistas.some(x => x.id === c.id)
            return (
              <li key={c.id} className={`ls-conquista${tem ? ' is-on' : ''}`}>
                <span className="ls-conquista__ico"><Ico nome={c.ico} cheio={tem && (c.ico === 'coracao' || c.ico === 'play')} /></span>
                <b>{t(`store.jogador.conquistas.${c.id}.nome`)}</b>
                <small>{t(`store.jogador.conquistas.${c.id}.como`)}</small>
                <span className="ls-conquista__xp">+{c.xp} XP</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="ls-bloco-jogo">
        <header className="ls-fileira__topo">
          <div>
            <span className="ls-rotulo">{t('store.conta.biblioteca_rotulo')}</span>
            <h2 className="ls-titulo">{t('store.conta.biblioteca')}</h2>
            {demo && <p className="ls-sub">{t('store.conta.biblioteca_simulada')}</p>}
          </div>
        </header>
        {esperando && <p className="ls-aviso" role="status">{t(chegou ? 'store.creem.real.chegou' : 'store.creem.real.confirmando')}</p>}
        {demo && <RecibosCreemDemo recibos={s.recibosDemo} />}
        {falhou && <p role="alert">{t('store.segura.erro')}</p>}
        {biblioteca.length ? (
          <ul className="ls-desejos__lista">
            {biblioteca.map(({ jogo, em, real }) => (
              <li key={jogo.slug} className="ls-desejo-item ls-biblioteca-item">
                <Link to={`${ROTA_LOJA}/${jogo.slug}`} className="ls-desejo-item__link">
                  <span className="ls-desejo-item__capa"><Capa jogo={jogo} /></span>
                  <span className="ls-desejo-item__info">
                    <Selos jogo={jogo} />
                    <span className="ls-card__nome">{nomeDoJogo(jogo, locale)}</span>
                    <span className="ls-card__generos">{t('store.conta.comprado_em', { data: new Date(em).toLocaleDateString(locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR') })}</span>
                    {real && <span className="ls-card__generos">{t('store.creem.real.selo')}</span>}
                  </span>
                </Link>
                <button type="button" className="if-btn if-btn--ghost ls-biblioteca-item__baixar" disabled={!real || !!baixando} onClick={() => baixarJogo(jogo.slug)}><Ico nome="baixar" />{t(real ? 'store.segura.baixar' : 'store.conta.baixar_em_breve')}</button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="ls-vazio">
            <span className="ls-vazio__coracao"><Ico nome="controle" /></span>
            <p>{t('store.conta.biblioteca_vazia')}</p>
            <Link to={ROTA_LOJA || '/'} className="if-btn if-btn--ghost">{t('store.carrinho.ver_ofertas')}</Link>
          </div>
        )}
      </section>

      <section className="ls-bloco-jogo ls-como-xp">
        <h2 className="ls-titulo">{t('store.conta.como_ganhar')}</h2>
        <ul>{COMO_GANHAR.map(([k, xp]) => <li key={k}><span>{t(`store.conta.ganhos.${k}`)}</span><b>+{xp} XP</b></li>)}</ul>
        <p className="ls-sub">{t('store.conta.sem_gastar')}</p>
      </section>

      <section className="ls-convite-dev ls-conta__dev">
        <div className="ls-convite-dev__texto">
          <span className="ls-rotulo">{t('store.conta.dev_rotulo')}</span>
          <h2 className="ls-titulo">{t('store.conta.dev_titulo')}</h2>
          <p>{t('store.conta.dev_texto')}</p>
        </div>
        <div className="ls-convite-dev__cta">
          <Link to={`${ROTA_LOJA}/painel-demo`} className="if-btn if-btn--primary">{t('store.conta.dev_cta')}</Link>
          {demo && <Link to={`${ROTA_LOJA}/criador`} className="ls-link">{t('store.conta.dev_criador')}</Link>}
          {demo && <Link to={`${ROTA_LOJA}/central`} className="ls-link">{t('store.conta.central')}</Link>}
        </div>
      </section>
    </MolduraLoja>
  )
}

function FilaDescoberta({ jogos }) {
  const { t, locale } = useLanguage()
  const [idx, setIdx] = useState(0)
  if (!jogos.length) return null
  const j = jogos[idx % jogos.length]
  const clipe = clipeDoJogo(j)
  const tx = textoDoJogo(j, locale)
  const realDemo = urlDaDemo(j)
  const demoHref = realDemo ? (realDemo.startsWith('/') ? realDemo : `${ROTA_LOJA}/${j.slug}/demo`) : (j.slug !== 'machick-2' && compraSimulada() ? `${ROTA_LOJA}/${j.slug}/demo` : null)
  const proximo = () => {
    const prox = (idx + 1) % jogos.length
    setIdx(prox)
    registrarEvento('visita', { jogo: jogos[prox].slug, origem: 'fila_descoberta', idioma: locale })
  }

  return (
    <section className="ls-radar" aria-label={t('store.descoberta.titulo')}>
      <header className="ls-fileira__topo">
        <div>
          <span className="ls-rotulo">{t('store.descoberta.rotulo')}</span>
          <h2 className="ls-titulo">{t('store.descoberta.titulo')}</h2>
          <p className="ls-sub">{t('store.descoberta.sub')}</p>
        </div>
      </header>
      <div className="ls-radar__palco" key={j.slug}>
        <div className="ls-radar__midia">
          {clipe?.tipo === 'video'
            ? <video src={clipe.src} poster={j.capa} autoPlay muted loop playsInline />
            : <Capa jogo={j} />}
        </div>
        <div className="ls-radar__info">
          <Selos jogo={j} />
          <h3 className="ls-titulo">{nomeDoJogo(j, locale)}</h3>
          <p className="ls-sub">{tx.tagline}</p>
          <Preco jogo={j} economiaVisivel />
          <div className="ls-radar__acoes">
            {demoHref && <Link to={demoHref} className="if-btn ls-btn-demo" onClick={() => registrarEvento('jogar', { jogo: j.slug, params: { demo: true } })}>
              <Ico nome="controle" /><span>{t(realDemo ? 'store.conta.testar_demo' : 'store.demo.simulada')}</span>
            </Link>}
            <Link to={`${ROTA_LOJA}/${j.slug}`} className="if-btn if-btn--ghost">{t('store.conta.ver_jogo')}</Link>
            <BotaoDesejo jogo={j} origem="fila_descoberta" texto />
            <button type="button" className="if-btn if-btn--primary" onClick={proximo}>
              <span>{t('store.descoberta.proximo', { atual: (idx % jogos.length) + 1, total: jogos.length })}</span>
              <Ico nome="setaDir" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
