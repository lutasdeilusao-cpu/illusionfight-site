// Creators da LDI Store (sistema de afiliados, migration 077), lado do estúdio.
// O estúdio decide a porcentagem de cada jogo (padrão 10%), abre ou fecha o
// jogo para creators e pode convidar um creator específico com o link de
// convite, junto com a chave. A comissão sai das duas partes na mesma
// proporção. Isto não tem nada a ver com a área Creators do portal.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { supabase } from '../../lib/supabase'
import { prefixo } from '../../i18n/idiomasLoja'
import { Kpi, dinheiro } from './painel'
import { Miniatura } from './VendasParceiro'
import { PERCENTUAL_MAXIMO, PERCENTUAL_PADRAO, dividirComCreator, linkDoConvite, linkDoCreator } from './afiliados'

export function CampoCreator({ rotulo, ajuda, children }) {
  return (
    <label className="lp-campo">
      <span className="lp-campo__rotulo">{rotulo}</span>
      {children}
      {ajuda && <span className="lp-campo__ajuda">{ajuda}</span>}
    </label>
  )
}

/** Botão que copia um texto e avisa por 2 s. */
export function BotaoCopiar({ texto, rotulo }) {
  const { t } = useLanguage()
  const [ok, setOk] = useState(false)
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 2000) } catch { setOk(false) }
  }
  return <button type="button" className={`lp-mini${ok ? ' lp-mini--ok' : ''}`} onClick={copiar}>{ok ? t('store.creators.copiado') : (rotulo || t('store.creators.copiar'))}</button>
}

/** Conta da divisão, ao vivo: o que sai do estúdio, da LDI e vai para o creator. */
export function ExemploDivisao({ percentual, parteEstudio, moeda = 'USD' }) {
  const { t, locale } = useLanguage()
  const liquido = 1000
  const d = dividirComCreator(liquido, parteEstudio, percentual)
  const f = (c) => dinheiro(c, locale, moeda)
  return (
    <div className="lc-divisao" aria-live="polite">
      <p className="lc-divisao__titulo">{t('store.creators.exemplo', { valor: f(liquido) })}</p>
      <ul>
        <li><span>{t('store.creators.estudio')}</span><b>{f(d.estudio)}</b><small>−{f(d.doEstudio)}</small></li>
        <li><span>{t('store.creators.ldi')}</span><b>{f(d.ldi)}</b><small>−{f(d.daLdi)}</small></li>
        <li className="is-creator"><span>{t('store.creators.creator')}</span><b>{f(d.creator)}</b><small>{percentual}%</small></li>
      </ul>
    </div>
  )
}

const DEMO_AFILIADOS = [
  { id: 'd1', jogo_slug: 'machick-2', nome: 'Canal Pixel Raro', email: 'pixelraro@example.com', origem: 'convite', codigo: 'a1b2c3d4e5', percentual: 20, proprio: true, status: 'ativo', vendas: 38, comissao: 7790, moeda: 'USD' },
  { id: 'd2', jogo_slug: 'machick-2', nome: 'Joga Junto', email: null, origem: 'link', codigo: 'f6a7b8c9d0', percentual: 10, proprio: false, status: 'ativo', vendas: 12, comissao: 1230, moeda: 'USD' },
  { id: 'd3', jogo_slug: 'machick-2', nome: null, email: 'convite@example.com', origem: 'convite', codigo: '0a1b2c3d4e', convite: '0123456789abcdef0123456789abcdef', percentual: 15, proprio: true, status: 'convidado', vendas: 0, comissao: 0, moeda: 'USD' },
]

/** Aba "Creators" do painel do estúdio. */
export function CreatorsDoEstudio({ jogos, parte, demo, parceiroId }) {
  const { t, locale } = useLanguage()
  const px = prefixo(locale)
  const slugs = useMemo(() => jogos.map(j => j.slug), [jogos])
  const [regras, setRegras] = useState({})
  const [lista, setLista] = useState(demo ? DEMO_AFILIADOS : null)
  const [erro, setErro] = useState('')
  const [jogoAtual, setJogoAtual] = useState(slugs[0] || '')
  const nomeDe = (slug) => jogos.find(j => j.slug === slug)?.dados?.nome || slug

  const carregar = useCallback(async () => {
    if (demo) { setRegras(Object.fromEntries(slugs.map(s => [s, { percentual: PERCENTUAL_PADRAO, aberto: true }]))); return }
    const [{ data: cfg }, { data: afs, error }] = await Promise.all([
      slugs.length ? supabase.from('store_creator_config').select('jogo_slug,percentual,aberto').in('jogo_slug', slugs) : { data: [] },
      supabase.rpc('store_dev_afiliados', parceiroId ? { p_parceiro: parceiroId } : {}),
    ])
    if (error) { console.warn('[LDI Store] creators', error.message); setErro(t('store.creators.erro_carregar')); setLista([]); return }
    const base = Object.fromEntries(slugs.map(s => [s, { percentual: PERCENTUAL_PADRAO, aberto: true }]))
    for (const c of cfg || []) base[c.jogo_slug] = { percentual: c.percentual, aberto: c.aberto }
    setRegras(base)
    setLista(afs || [])
  }, [demo, slugs, parceiroId, t])
  useEffect(() => { carregar() }, [carregar])

  const total = (lista || []).reduce((a, l) => ({ vendas: a.vendas + (l.vendas || 0), comissao: a.comissao + (l.comissao || 0) }), { vendas: 0, comissao: 0 })
  const moeda = (lista || [])[0]?.moeda || 'USD'
  const ativos = (lista || []).filter(l => l.status === 'ativo').length

  if (!jogos.length) return <div className="lp-secao"><p className="lp-vazio">{t('store.creators.sem_jogos')}</p></div>

  return (
    <div className="lp-secao lc">
      <header className="lc-intro">
        <h2 className="ls-titulo">{t('store.creators.titulo_dev')}</h2>
        <p className="lp-nota">{t('store.creators.intro_dev')}</p>
      </header>
      <div className="lp-kpis">
        <Kpi rotulo={t('store.creators.kpi_ativos')} valor={ativos} />
        <Kpi rotulo={t('store.creators.kpi_vendas')} valor={total.vendas} />
        <Kpi rotulo={t('store.creators.kpi_comissao')} valor={dinheiro(total.comissao, locale, moeda)} tom="ok" />
      </div>
      {erro && <p className="lp-nota lp-nota--alerta">{erro}</p>}

      <RegraDoJogo jogos={jogos} jogoAtual={jogoAtual} setJogoAtual={setJogoAtual} regra={regras[jogoAtual]} parte={parte} demo={demo}
        onSalvo={(r) => setRegras(x => ({ ...x, [jogoAtual]: r }))} />

      <ConvidarCreator jogoAtual={jogoAtual} nome={nomeDe(jogoAtual)} regra={regras[jogoAtual]} demo={demo} px={px} onConvidado={carregar} />

      <section className="lc-lista">
        <h3 className="lc-subtitulo">{t('store.creators.lista')}</h3>
        {lista === null && <p className="lp-vazio">{t('store.criador.carregando')}</p>}
        {lista?.length === 0 && <p className="lp-vazio">{t('store.creators.lista_vazia')}</p>}
        {lista?.length > 0 && (
          <ul className="lc-afiliados">
            {lista.map(a => <LinhaAfiliado key={a.id} a={a} nomeJogo={nomeDe(a.jogo_slug)} px={px} demo={demo} onMudou={carregar} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

function RegraDoJogo({ jogos, jogoAtual, setJogoAtual, regra, parte, demo, onSalvo }) {
  const { t } = useLanguage()
  const [f, setF] = useState(regra || { percentual: PERCENTUAL_PADRAO, aberto: true })
  const [msg, setMsg] = useState('')
  useEffect(() => { if (regra) setF(regra) }, [regra, jogoAtual])
  const salvar = async (e) => {
    e.preventDefault()
    setMsg('')
    const percentual = Math.max(0, Math.min(PERCENTUAL_MAXIMO, Math.round(Number(f.percentual) || 0)))
    if (!demo) {
      const { error } = await supabase.rpc('store_creator_regra', { p_jogo: jogoAtual, p_percentual: percentual, p_aberto: !!f.aberto })
      if (error) { setMsg(t('store.creators.erro_salvar')); return }
    }
    onSalvo({ percentual, aberto: !!f.aberto })
    setMsg(t('store.creators.salvo'))
  }
  return (
    <form className="lp-form lc-regra" onSubmit={salvar}>
      <h3 className="lc-subtitulo">{t('store.creators.regra_titulo')}</h3>
      <div className="lp-linha">
        <CampoCreator rotulo={t('store.creators.jogo')}>
          <select value={jogoAtual} onChange={e => setJogoAtual(e.target.value)}>
            {jogos.map(j => <option key={j.slug} value={j.slug}>{j.dados?.nome || j.slug}</option>)}
          </select>
        </CampoCreator>
        <CampoCreator rotulo={t('store.creators.percentual')} ajuda={t('store.creators.percentual_ajuda', { max: PERCENTUAL_MAXIMO })}>
          <input type="number" min="0" max={PERCENTUAL_MAXIMO} step="1" inputMode="numeric" value={f.percentual}
            onChange={e => setF(x => ({ ...x, percentual: e.target.value }))} />
        </CampoCreator>
      </div>
      <label className="lc-check">
        <input type="checkbox" checked={!!f.aberto} onChange={e => setF(x => ({ ...x, aberto: e.target.checked }))} />
        <span><b>{t('store.creators.aberto')}</b>{t('store.creators.aberto_ajuda')}</span>
      </label>
      <ExemploDivisao percentual={Math.max(0, Math.min(PERCENTUAL_MAXIMO, Number(f.percentual) || 0))} parteEstudio={parte} />
      <div className="lp-form__acoes">
        <button type="submit" className="if-btn if-btn--primary">{t('store.creators.salvar')}</button>
        {msg && <p className="lp-msg" role="status">{msg}</p>}
      </div>
    </form>
  )
}

function ConvidarCreator({ jogoAtual, nome, regra, demo, px, onConvidado }) {
  const { t } = useLanguage()
  const [f, setF] = useState({ email: '', nome: '', percentual: '' })
  const [feito, setFeito] = useState(null)
  const [erro, setErro] = useState('')
  const enviar = async (e) => {
    e.preventDefault()
    setErro(''); setFeito(null)
    const percentual = f.percentual === '' ? null : Math.max(0, Math.min(PERCENTUAL_MAXIMO, Math.round(Number(f.percentual) || 0)))
    let convite = 'fedcba9876543210fedcba9876543210'
    if (!demo) {
      const { data, error } = await supabase.rpc('store_afiliado_convidar', { p_jogo: jogoAtual, p_email: f.email.trim(), p_percentual: percentual, p_nome: f.nome.trim() || null })
      if (error) { setErro(t('store.creators.erro_convite')); return }
      convite = data.convite
    }
    setFeito({ link: linkDoConvite(convite, px), email: f.email.trim() })
    setF({ email: '', nome: '', percentual: '' })
    onConvidado()
  }
  return (
    <form className="lp-form lc-convite" onSubmit={enviar}>
      <h3 className="lc-subtitulo">{t('store.creators.convite_titulo', { jogo: nome })}</h3>
      <p className="lp-nota">{t('store.creators.convite_texto')}</p>
      <div className="lp-linha">
        <CampoCreator rotulo={t('store.creators.email')}>
          <input type="email" required maxLength={200} autoComplete="off" value={f.email} onChange={e => setF(x => ({ ...x, email: e.target.value }))} />
        </CampoCreator>
        <CampoCreator rotulo={t('store.creators.nome')}>
          <input maxLength={80} value={f.nome} onChange={e => setF(x => ({ ...x, nome: e.target.value }))} />
        </CampoCreator>
        <CampoCreator rotulo={t('store.creators.percentual_proprio')} ajuda={t('store.creators.percentual_proprio_ajuda', { pct: regra?.percentual ?? PERCENTUAL_PADRAO })}>
          <input type="number" min="0" max={PERCENTUAL_MAXIMO} step="1" inputMode="numeric" placeholder={String(regra?.percentual ?? PERCENTUAL_PADRAO)}
            value={f.percentual} onChange={e => setF(x => ({ ...x, percentual: e.target.value }))} />
        </CampoCreator>
      </div>
      <div className="lp-form__acoes">
        <button type="submit" className="if-btn if-btn--primary" disabled={!jogoAtual}>{t('store.creators.gerar_convite')}</button>
      </div>
      {erro && <p className="lp-nota lp-nota--alerta" role="alert">{erro}</p>}
      {feito && (
        <div className="lc-link" role="status">
          <p>{t('store.creators.convite_pronto', { email: feito.email })}</p>
          <code>{feito.link}</code>
          <BotaoCopiar texto={feito.link} />
        </div>
      )}
    </form>
  )
}

function LinhaAfiliado({ a, nomeJogo, px, demo, onMudou }) {
  const { t, locale } = useLanguage()
  const [pct, setPct] = useState(a.proprio ? String(a.percentual) : '')
  const [ocupado, setOcupado] = useState(false)
  const mudar = async (campos) => {
    if (demo) return
    setOcupado(true)
    const { error } = await supabase.rpc('store_afiliado_atualizar', { p_id: a.id, ...campos })
    setOcupado(false)
    if (error) console.warn('[LDI Store] creator', error.message)
    onMudou()
  }
  const salvarPct = () => mudar(pct === '' ? { p_seguir_jogo: true } : { p_percentual: Math.max(0, Math.min(PERCENTUAL_MAXIMO, Math.round(Number(pct) || 0))) })
  return (
    <li className="lc-afiliado">
      <span className="lp-jogo__capa"><Miniatura jogo={{ slug: a.jogo_slug }} /></span>
      <div className="lc-afiliado__info">
        <b>{a.nome || a.email || t('store.creators.sem_nome')}</b>
        <span className="lp-sub-celula">{nomeJogo} · {t(`store.creators.origem_${a.origem}`)}{a.email && a.nome ? ` · ${a.email}` : ''}</span>
        <span className={`lp-status lc-status--${a.status}`}>{t(`store.creators.status_${a.status}`)}</span>
      </div>
      <dl className="lc-afiliado__numeros">
        <div><dt>{t('store.creators.percentual')}</dt><dd>{a.percentual}%{!a.proprio && <small> {t('store.creators.do_jogo')}</small>}</dd></div>
        <div><dt>{t('store.creators.kpi_vendas')}</dt><dd>{a.vendas}</dd></div>
        <div><dt>{t('store.creators.kpi_comissao')}</dt><dd>{dinheiro(a.comissao, locale, a.moeda || 'USD')}</dd></div>
      </dl>
      <div className="lp-acoes lc-afiliado__acoes">
        {a.status === 'convidado' && a.convite && <BotaoCopiar texto={linkDoConvite(a.convite, px)} rotulo={t('store.creators.copiar_convite')} />}
        {a.status === 'ativo' && <BotaoCopiar texto={linkDoCreator(a.jogo_slug, a.codigo, px)} rotulo={t('store.creators.copiar_link')} />}
        <input className="lc-pct" type="number" min="0" max={PERCENTUAL_MAXIMO} inputMode="numeric" aria-label={t('store.creators.percentual_proprio')}
          placeholder={t('store.creators.do_jogo')} value={pct} onChange={e => setPct(e.target.value)} />
        <button type="button" className="lp-mini" disabled={ocupado} onClick={salvarPct}>{t('store.creators.salvar')}</button>
        {a.status === 'ativo' && <button type="button" className="lp-mini lp-mini--alerta" disabled={ocupado} onClick={() => mudar({ p_status: 'encerrado' })}>{t('store.creators.encerrar')}</button>}
        {a.status === 'encerrado' && (a.aceito_em || demo) && <button type="button" className="lp-mini" disabled={ocupado} onClick={() => mudar({ p_status: 'ativo' })}>{t('store.creators.reativar')}</button>}
      </div>
    </li>
  )
}
