// Área de creator da LDI Store (/creator): sistema de afiliados da loja.
// O creator cria o perfil, gera o próprio link de cada jogo aberto para
// creators e acompanha vendas e ganhos por cópia. Também aceita o convite que
// um estúdio mandou (/creator?convite=...). É separada da área Creators do
// portal (illusionfight.com/creators), que é outra coisa.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { prefixo } from '../../i18n/idiomasLoja'
import { MolduraLoja } from './componentes'
import { Kpi, dinheiro } from './painel'
import { Miniatura } from './VendasParceiro'
import { BotaoCopiar, CampoCreator } from './creators'
import { linkDoCreator } from './afiliados'
import { emModoDemo } from './loja'
import { deBanco, janela, naJanela, paraSimular, porDia, simular, somar, agrupar } from './financeiro'
import { AvisoSimulacao, Caminho, ComoCalculamos, GraficoVendas, Kpis, SeletorFonte, Tabela, TabelaVendas, useFormatos } from './Extrato'
import './LdiStore.css'

const CONVITE = /^[a-f0-9]{32}$/

const DEMO = {
  creator: { nome: 'Canal Pixel Raro', canal: 'https://www.youtube.com/@exemplo' },
  jogos: [
    { jogo_slug: 'machick-2', nome: 'Machick 2', codigo: 'a1b2c3d4e5', percentual: 20, status: 'ativo', moeda: 'USD', preco: 699, vendas: 38, reembolsos: 1, ganhos: 7790, origem: 'convite' },
    { jogo_slug: 'ldi-tama', nome: 'LDI Tama', codigo: 'b2c3d4e5f6', percentual: 10, status: 'ativo', moeda: 'USD', preco: 999, vendas: 6, reembolsos: 0, ganhos: 520, origem: 'link' },
  ],
  disponiveis: [{ jogo_slug: 'ldi-lendas', nome: 'LDI Lendas', percentual: 10, moeda: 'USD', preco: 0 }],
}

export default function StoreCreator() {
  const { t, locale } = useLanguage()
  const { user, carregando } = useAuth()
  const [params, definirParams] = useSearchParams()
  const convite = CONVITE.test(params.get('convite') || '') ? params.get('convite') : null
  const demo = emModoDemo()
  const [estado, setEstado] = useState({ fase: 'carregando' })

  const carregar = useCallback(async () => {
    if (demo) { setEstado({ fase: 'ok', ...DEMO }); return }
    if (carregando) return
    if (!user) { setEstado({ fase: 'sem_login' }); return }
    const { data, error } = await supabase.rpc('store_creator_painel')
    if (error) { console.warn('[LDI Store] creator', error.message); setEstado({ fase: 'erro' }); return }
    setEstado({ fase: 'ok', ...data })
  }, [demo, user, carregando])
  useEffect(() => { carregar() }, [carregar])

  const px = prefixo(locale)
  const voltarConvite = convite ? '&convite=' + convite : ''

  return (
    <MolduraLoja semBusca classe="ls--painel ls--creator">
      <Helmet>
        <title>{t('store.creators.meta_title')}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="lp lc">
        <header className="lp-topo lc-topo">
          <span className="ls-rotulo">{t('store.creators.rotulo')}</span>
          <h1 className="ls-pagina__nome">{t('store.creators.titulo')}</h1>
          <p className="ls-sub">{t('store.creators.sub')}</p>
        </header>
        {demo && <p className="ls-aviso">{t('store.criador.demo')}</p>}

        {estado.fase === 'carregando' && <p className="lp-vazio">{t('store.criador.carregando')}</p>}
        {estado.fase === 'erro' && <p className="lp-nota lp-nota--alerta">{t('store.creators.erro_carregar')}</p>}
        {estado.fase === 'sem_login' && (
          <>
            <ComoFunciona />
            <div className="lp-portao">
              <p>{t(convite ? 'store.creators.convite_entrar' : 'store.creators.entrar_texto')}</p>
              <Link to={'/cadastro?area=creator' + voltarConvite} className="if-btn if-btn--primary">{t('store.creators.criar_conta')}</Link>
              <Link to={'/login?area=creator' + voltarConvite} className="ls-link">{t('store.creators.ja_tenho')}</Link>
            </div>
          </>
        )}
        {estado.fase === 'ok' && (
          <>
            {convite && <AceitarConvite convite={convite} nomeAtual={estado.creator?.nome} demo={demo}
              onAceito={() => { const p = new URLSearchParams(params); p.delete('convite'); definirParams(p, { replace: true }); carregar() }} />}
            {!estado.creator && !convite && <Perfil demo={demo} onSalvo={carregar} />}
            {estado.creator && <PainelDoCreator dados={estado} px={px} demo={demo} onMudou={carregar} />}
          </>
        )}
      </section>
    </MolduraLoja>
  )
}

function ComoFunciona() {
  const { t } = useLanguage()
  return (
    <ol className="lc-passos">
      {[1, 2, 3].map(n => (
        <li key={n}><span>{n}</span><b>{t(`store.creators.passo${n}`)}</b><p>{t(`store.creators.passo${n}_texto`)}</p></li>
      ))}
    </ol>
  )
}

function Perfil({ demo, onSalvo, atual }) {
  const { t } = useLanguage()
  const [f, setF] = useState({ nome: atual?.nome || '', canal: atual?.canal || '' })
  const [erro, setErro] = useState('')
  const salvar = async (e) => {
    e.preventDefault()
    setErro('')
    const canal = f.canal.trim()
    if (canal && !/^https:\/\/\S{3,300}$/.test(canal)) { setErro(t('store.creators.canal_erro')); return }
    if (!demo) {
      const { error } = await supabase.rpc('store_creator_perfil', { p_nome: f.nome.trim(), p_canal: canal || null })
      if (error) { setErro(t('store.creators.erro_salvar')); return }
    }
    onSalvo()
  }
  return (
    <form className="lp-form lc-perfil" onSubmit={salvar}>
      {!atual && <ComoFunciona />}
      <h2 className="ls-titulo">{t(atual ? 'store.creators.perfil_editar' : 'store.creators.perfil_titulo')}</h2>
      <div className="lp-linha">
        <CampoCreator rotulo={t('store.creators.perfil_nome')} ajuda={t('store.creators.perfil_nome_ajuda')}>
          <input required maxLength={80} value={f.nome} onChange={e => setF(x => ({ ...x, nome: e.target.value }))} />
        </CampoCreator>
        <CampoCreator rotulo={t('store.creators.perfil_canal')} ajuda={t('store.creators.perfil_canal_ajuda')}>
          <input type="url" inputMode="url" placeholder="https://" maxLength={300} value={f.canal} onChange={e => setF(x => ({ ...x, canal: e.target.value }))} />
        </CampoCreator>
      </div>
      <div className="lp-form__acoes"><button type="submit" className="if-btn if-btn--primary">{t('store.creators.perfil_salvar')}</button></div>
      {erro && <p className="lp-nota lp-nota--alerta" role="alert">{erro}</p>}
    </form>
  )
}

function AceitarConvite({ convite, nomeAtual, demo, onAceito }) {
  const { t } = useLanguage()
  const [f, setF] = useState({ nome: nomeAtual || '', canal: '' })
  const [erro, setErro] = useState('')
  const aceitar = async (e) => {
    e.preventDefault()
    setErro('')
    if (!demo) {
      const { error } = await supabase.rpc('store_creator_aceitar', { p_convite: convite, p_nome: f.nome.trim(), p_canal: f.canal.trim() || null })
      if (error) { setErro(/estúdio não pode/.test(error.message) ? t('store.creators.erro_proprio') : t('store.creators.erro_aceitar')); return }
    }
    onAceito()
  }
  return (
    <form className="lp-form lc-aceitar" onSubmit={aceitar}>
      <h2 className="ls-titulo">{t('store.creators.convite_aceitar_titulo')}</h2>
      <p className="lp-nota">{t('store.creators.convite_aceitar_texto')}</p>
      <div className="lp-linha">
        <CampoCreator rotulo={t('store.creators.perfil_nome')}>
          <input required maxLength={80} value={f.nome} onChange={e => setF(x => ({ ...x, nome: e.target.value }))} />
        </CampoCreator>
        <CampoCreator rotulo={t('store.creators.perfil_canal')} ajuda={t('store.creators.perfil_canal_ajuda')}>
          <input type="url" inputMode="url" placeholder="https://" maxLength={300} value={f.canal} onChange={e => setF(x => ({ ...x, canal: e.target.value }))} />
        </CampoCreator>
      </div>
      <div className="lp-form__acoes"><button type="submit" className="if-btn if-btn--primary">{t('store.creators.convite_aceitar')}</button></div>
      {erro && <p className="lp-nota lp-nota--alerta" role="alert">{erro}</p>}
    </form>
  )
}

function PainelDoCreator({ dados, px, demo, onMudou }) {
  const { t, locale } = useLanguage()
  const [editando, setEditando] = useState(false)
  const jogos = dados.jogos || []
  const moeda = jogos[0]?.moeda || 'USD'
  const total = useMemo(() => jogos.reduce((a, j) => ({ vendas: a.vendas + j.vendas, ganhos: a.ganhos + (j.ganhos || 0) }), { vendas: 0, ganhos: 0 }), [jogos])

  return (
    <>
      <div className="lc-perfil-topo">
        <span className="lc-avatar" aria-hidden="true">{dados.creator.nome.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()}</span>
        <div>
          <b>{dados.creator.nome}</b>
          {dados.creator.canal && <a className="ls-link" href={dados.creator.canal} target="_blank" rel="noopener noreferrer">{dados.creator.canal.replace(/^https:\/\//, '')}</a>}
        </div>
        <button type="button" className="lp-mini" onClick={() => setEditando(x => !x)}>{t('store.creators.perfil_editar')}</button>
      </div>
      {editando && <Perfil demo={demo} atual={dados.creator} onSalvo={() => { setEditando(false); onMudou() }} />}

      <div className="lp-kpis lc-kpis">
        <Kpi rotulo={t('store.creators.kpi_jogos')} valor={jogos.filter(j => j.status === 'ativo').length} />
        <Kpi rotulo={t('store.creators.kpi_vendas')} valor={total.vendas} />
        <Kpi rotulo={t('store.creators.kpi_ganhos')} valor={dinheiro(total.ganhos, locale, moeda)} tom="ok" />
        <Kpi rotulo={t('store.creators.kpi_por_copia')} valor={dinheiro(total.vendas ? Math.round(total.ganhos / total.vendas) : 0, locale, moeda)} />
      </div>

      <VendasDoCreator jogos={jogos} demo={demo} />

      <section className="lc-lista">
        <h2 className="ls-titulo">{t('store.creators.meus_links')}</h2>
        {jogos.length === 0 && <p className="lp-vazio">{t('store.creators.sem_links')}</p>}
        <ul className="lc-cards">
          {jogos.map(j => <CardLink key={j.jogo_slug} j={j} px={px} />)}
        </ul>
      </section>

      <Disponiveis lista={dados.disponiveis || []} demo={demo} onGerado={onMudou} />
      <p className="lp-nota">{t('store.creators.regras')}</p>
    </>
  )
}

function CardLink({ j, px }) {
  const { t, locale } = useLanguage()
  const link = linkDoCreator(j.jogo_slug, j.codigo, px)
  const porCopia = j.vendas ? Math.round((j.ganhos || 0) / j.vendas) : 0
  return (
    <li className={`lc-card${j.status !== 'ativo' ? ' is-off' : ''}`}>
      <span className="lc-card__capa"><Miniatura jogo={{ slug: j.jogo_slug }} /></span>
      <div className="lc-card__corpo">
        <div className="lc-card__topo">
          <b>{j.nome}</b>
          <span className={`lp-status lc-status--${j.status}`}>{t(`store.creators.status_${j.status}`)}</span>
        </div>
        <p className="lc-card__pct">{t('store.creators.voce_ganha', { pct: j.percentual })}</p>
        {j.status === 'ativo' && (
          <div className="lc-link">
            <code>{link}</code>
            <BotaoCopiar texto={link} rotulo={t('store.creators.copiar_link')} />
          </div>
        )}
        <dl className="lc-afiliado__numeros">
          <div><dt>{t('store.creators.kpi_vendas')}</dt><dd>{j.vendas}</dd></div>
          <div><dt>{t('store.creators.kpi_por_copia')}</dt><dd>{dinheiro(porCopia, locale, j.moeda || 'USD')}</dd></div>
          <div><dt>{t('store.creators.kpi_ganhos')}</dt><dd>{dinheiro(j.ganhos || 0, locale, j.moeda || 'USD')}</dd></div>
        </dl>
        {j.reembolsos > 0 && <p className="lp-sub-celula">{t('store.creators.reembolsos', { n: j.reembolsos })}</p>}
      </div>
    </li>
  )
}

function Disponiveis({ lista, demo, onGerado }) {
  const { t } = useLanguage()
  const [ocupado, setOcupado] = useState('')
  const [erro, setErro] = useState('')
  const gerar = async (slug) => {
    setErro(''); setOcupado(slug)
    if (!demo) {
      const { error } = await supabase.rpc('store_creator_gerar_link', { p_jogo: slug })
      if (error) setErro(t('store.creators.erro_gerar'))
    }
    setOcupado('')
    onGerado()
  }
  if (!lista.length) return null
  return (
    <section className="lc-lista">
      <h2 className="ls-titulo">{t('store.creators.disponiveis')}</h2>
      <p className="lp-nota">{t('store.creators.disponiveis_texto')}</p>
      <ul className="lc-disponiveis">
        {lista.map(j => (
          <li key={j.jogo_slug}>
            <span className="lp-jogo__capa"><Miniatura jogo={{ slug: j.jogo_slug }} /></span>
            <span className="lc-disponiveis__info"><b>{j.nome}</b><small>{t('store.creators.voce_ganha', { pct: j.percentual })}</small></span>
            <button type="button" className="if-btn if-btn--primary" disabled={!!ocupado} onClick={() => gerar(j.jogo_slug)}>
              {t('store.creators.gerar_link')}
            </button>
          </li>
        ))}
      </ul>
      {erro && <p className="lp-nota lp-nota--alerta" role="alert">{erro}</p>}
    </section>
  )
}

// Cada venda que veio dos links do creator: quando, jogo, país, valor e quanto ele ganhou.
// Enquanto a loja é beta, a fonte "Simulação" mostra vendas de exemplo com as regras públicas.
function VendasDoCreator({ jogos, demo }) {
  const { t, dinheiro } = useFormatos()
  const [reais, setReais] = useState([])
  const [escolhida, setFonte] = useState('')
  const [periodo, setPeriodo] = useState(30)
  const [codigo, setCodigo] = useState('')
  useEffect(() => {
    if (demo) return
    supabase.rpc('store_creator_vendas', { p_dias: 180 }).then(({ data, error }) => {
      if (error) { console.warn('[LDI Store] extrato do creator', error.message); return }
      setReais((data || []).map(p => ({ ...deBanco(p, { nomeDe: () => p.nome }), creatorNome: '' })))
    })
  }, [demo])
  const simuladas = useMemo(() => simular(jogos.map(j => paraSimular({ slug: j.jogo_slug, nome: j.nome, parceiro_id: 'estudio', creatorPct: j.percentual, preco: j.preco, moeda: j.moeda })),
    180, 'creator', { chanceCreator: 1, volume: 0.35 }), [jogos])
  const fonte = escolhida || (reais.some(v => v.modo === 'real') ? 'real' : 'simulacao')
  const daFonte = fonte === 'simulacao' ? simuladas : reais.filter(v => v.modo === fonte)
  const moedas = [...new Set(daFonte.map(v => v.moeda))].sort()
  const moeda = moedas.includes(codigo) ? codigo : moedas.includes('USD') ? 'USD' : moedas[0] || 'USD'
  const base = daFonte.filter(v => v.moeda === moeda)
  const atual = base.filter(v => naJanela(v, janela(periodo)))
  const total = somar(atual)
  const K = 'store.extrato.'
  return (
    <section className="lc-lista vp">
      <h2 className="ls-titulo">{t(K + 'creator_titulo')}</h2>
      <div className="vp-tools">
        <SeletorFonte valor={fonte} onTrocar={setFonte} />
        {moedas.length > 1 && <label>{t('store.vp.moeda')}<select value={moeda} onChange={(e) => setCodigo(e.target.value)}>{moedas.map(m => <option key={m}>{m}</option>)}</select></label>}
        <div role="group" aria-label={t('store.vp.periodo')}>
          {[7, 30, 90].map(n => <button key={n} type="button" aria-pressed={periodo === n} onClick={() => setPeriodo(n)}>{t('store.vp.dias', { n })}</button>)}
        </div>
      </div>
      <AvisoSimulacao fonte={fonte} />
      <Kpis total={total} moeda={moeda} escopo="creator" />
      <Caminho total={total} moeda={moeda} escopo="creator" />
      <GraficoVendas key={[periodo, fonte, moeda].join('/')} dias={porDia(base, periodo)} moeda={moeda} campo="creator" />
      <Tabela linhas={agrupar(atual, v => v.jogo_slug)} colunas={[
        { id: 'jogo', titulo: t(K + 'c_jogo'), valor: l => l.exemplo.jogo, mostra: l => <span className="vp-name"><Miniatura jogo={{ slug: l.chave }} />{l.exemplo.jogo}</span> },
        { id: 'vendas', titulo: t(K + 'k_vendas'), valor: l => l.vendas },
        { id: 'bruto', titulo: t(K + 'c_bruto'), valor: l => l.bruto, mostra: l => dinheiro(l.bruto, moeda) },
        { id: 'pct', titulo: t(K + 'c_pct'), valor: l => l.exemplo.creatorPct, mostra: l => l.exemplo.creatorPct + '%' },
        { id: 'voce', titulo: t(K + 'c_voce'), valor: l => l.creator, mostra: l => <b>{dinheiro(l.creator, moeda)}</b> },
      ]} />
      <TabelaVendas vendas={atual} escopo="creator" />
      <ComoCalculamos />
    </section>
  )
}
