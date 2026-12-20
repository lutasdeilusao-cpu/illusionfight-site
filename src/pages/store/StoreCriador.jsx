// Painel do criador (/ldi-store/criador): só para estúdios convidados (VIPs).
// Quem decide é o banco: a conta precisa de linha ativa em store_parceiros,
// que só o admin cria (RLS + store_eh_parceiro). A tela só reflete isso.
import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { GENEROS, PLATAFORMAS } from './catalogo'
import { CardJogo, MolduraLoja } from './componentes'
import { Abas, GraficoDias, Kpi, TabelaPorJogo, dinheiro, pct } from './painel'
import { usePedidosAoVivo } from './creem'
import { DEMO_JOGOS_PARCEIRO, DEMO_PARCEIRO, demoResumo } from './demo'
import { ROTA_LOJA, embedDoYoutube, capaDoYoutube, emModoDemo, formatarPreco, idDoYoutube } from './loja'
import './LdiStore.css'
import './SimuladorFinanceiro.css'

const IDIOMAS = ['pt', 'en', 'es']
const CLASSIFICACOES = ['L', '10', '12', '14', '16']
const slugDe = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

export default function StoreCriador() {
  const { t } = useLanguage()
  const { user, carregando } = useAuth()
  const demo = emModoDemo()
  const [estado, setEstado] = useState({ fase: 'carregando' })

  useEffect(() => {
    if (demo) { setEstado({ fase: 'ok', parceiro: DEMO_PARCEIRO, jogos: DEMO_JOGOS_PARCEIRO, resumo: demoResumo(true) }); return }
    if (carregando) return
    if (!user) { setEstado({ fase: 'sem_login' }); return }
    let ativo = true
    ;(async () => {
      const { data: parceiro } = await supabase.from('store_parceiros').select('*').eq('user_id', user.id).maybeSingle()
      if (!ativo) return
      if (!parceiro) { setEstado({ fase: 'sem_convite' }); return }
      if (parceiro.status !== 'ativo') { setEstado({ fase: 'suspenso' }); return }
      const [{ data: jogos }, { data: resumo }] = await Promise.all([
        supabase.from('store_jogos').select('*').eq('parceiro_id', user.id).order('atualizado_em', { ascending: false }),
        supabase.rpc('store_resumo', { p_parceiro: user.id, p_dias: 30 }),
      ])
      if (ativo) setEstado({ fase: 'ok', parceiro, jogos: jogos || [], resumo: resumo || { por_jogo: [], por_dia: [], vendas: {} } })
    })()
    return () => { ativo = false }
  }, [user, carregando, demo])

  return (
    <MolduraLoja semBusca classe="ls--painel">
      <Helmet>
        <title>{t('store.criador.meta_title')}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="lp">
        <header className="lp-topo">
          <h1 className="ls-pagina__nome">{t('store.criador.titulo')}</h1>
          <p className="ls-sub">{estado.parceiro ? estado.parceiro.estudio : t('store.criador.sub')}</p>
        </header>
        {demo && <p className="ls-aviso">{t('store.criador.demo')}</p>}
        {estado.fase === 'carregando' && <p className="lp-vazio">{t('store.criador.carregando')}</p>}
        {estado.fase === 'sem_login' && (
          <div className="lp-portao">
            <p>{t('store.criador.so_convidados')}</p>
            <Link to="/login" className="if-btn if-btn--primary">{t('store.criador.entrar')}</Link>
            <Link to={`${ROTA_LOJA}/envie-seu-jogo`} className="ls-link">{t('store.criador.ainda_nao')}</Link>
          </div>
        )}
        {estado.fase === 'sem_convite' && <div className="lp-portao"><p>{t('store.criador.sem_convite')}</p><Link to={`${ROTA_LOJA}/envie-seu-jogo`} className="if-btn if-btn--primary">{t('store.nav.envie')}</Link></div>}
        {estado.fase === 'suspenso' && <div className="lp-portao"><p>{t('store.criador.suspenso')}</p></div>}
        {estado.fase === 'ok' && <PainelParceiro {...estado} demo={demo} userId={user?.id} onJogos={(jogos) => setEstado(e => ({ ...e, jogos }))} onParceiro={(parceiro) => setEstado(e => ({ ...e, parceiro }))} />}
      </section>
    </MolduraLoja>
  )
}

function PainelParceiro({ parceiro, jogos, resumo, demo, userId, onJogos, onParceiro }) {
  const { t, locale } = useLanguage()
  const [aba, setAba] = useState('resumo')
  const [editando, setEditando] = useState(null)
  const parte = 100 - parceiro.comissao_ldi
  const nomeDe = (slug) => jogos.find(j => j.slug === slug)?.dados?.nome || slug
  const visitas = resumo.por_jogo.reduce((s, l) => s + l.visitas, 0)
  // Vendas ao vivo: cada pedido novo do webhook do Creem chega pelo Realtime.
  const [vendasVivas, setVendasVivas] = useState(null)
  const pedidos = usePedidosAoVivo(demo ? null : userId, () => supabase.rpc('store_resumo', { p_parceiro: userId, p_dias: 30 })
    .then(({ data }) => { if (data?.vendas) setVendasVivas(data.vendas) }))
  const v = vendasVivas || resumo.vendas || {}
  const moedaVendas = pedidos[0]?.moeda || 'BRL' // Creem cobra em USD no teste

  const abrirEditor = (jogo) => { setEditando(jogo || null); setAba('editor') }

  return (
    <>
      <Abas rotulo={t('store.criador.titulo')} atual={aba} onTrocar={(a) => { if (a === 'editor' && aba !== 'editor') setEditando(null); setAba(a) }} abas={[
        ['resumo', t('store.criador.abas.resumo')], ['jogos', t('store.criador.abas.jogos')],
        ['editor', t('store.criador.abas.editor')], ['repasse', t('store.criador.abas.repasse')],
      ]} />

      {aba === 'resumo' && (
        <div className="lp-secao">
          <p className="lp-periodo">{t('store.criador.resumo.periodo')}</p>
          <div className="lp-kpis">
            <Kpi rotulo={t('store.criador.resumo.sua_parte')} valor={dinheiro(v.parceiro, locale, moedaVendas)} tom="ok" detalhe={t('store.criador.resumo.vendas') + `: ${v.pedidos || 0}`} />
            <Kpi rotulo={t('store.criador.resumo.bruto')} valor={dinheiro(v.bruto, locale, moedaVendas)} />
            <Kpi rotulo={t('store.criador.resumo.visitas')} valor={visitas.toLocaleString(locale)} />
            <Kpi rotulo={t('store.criador.resumo.conversao')} valor={pct(v.pedidos || 0, visitas)} />
          </div>
          <GraficoDias dados={resumo.por_dia} titulo={t('store.criador.resumo.por_dia')} />
          <h2 className="ls-titulo">{t('store.criador.resumo.por_jogo')}</h2>
          <TabelaPorJogo linhas={resumo.por_jogo} nomeDe={nomeDe} extra={{ titulo: t('store.central.tabela.status'), valor: (l) => t(`store.criador.status.${jogos.find(j => j.slug === l.jogo_slug)?.status || 'rascunho'}`) }} />
          <p className="lp-nota">{t('store.criador.resumo.regra', { pct: parte })}</p>
          {!demo && (
            <>
              <h2 className="ls-titulo">{t('store.criador.ao_vivo.titulo')}</h2>
              {pedidos.length ? (
                <div className="lp-tabela-rola"><table className="lp-tabela">
                  <thead><tr>
                    <th>{t('store.criador.ao_vivo.quando')}</th><th>{t('store.criador.ao_vivo.jogo')}</th>
                    <th>{t('store.criador.ao_vivo.bruto')}</th><th>{t('store.criador.ao_vivo.taxa')}</th>
                    <th>{t('store.criador.ao_vivo.sua_parte')}</th><th>{t('store.criador.ao_vivo.status')}</th>
                  </tr></thead>
                  <tbody>{pedidos.map(pd => (
                    <tr key={pd.id}>
                      <td>{new Date(pd.criado_em).toLocaleString(locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR')}</td>
                      <td>{nomeDe(pd.jogo_slug)}{pd.modo === 'teste' ? ` · ${t('store.criador.ao_vivo.teste')}` : ''}</td>
                      <td>{formatarPreco(pd.bruto_centavos, locale, pd.moeda)}</td>
                      <td>-{formatarPreco(pd.taxa_centavos, locale, pd.moeda)}</td>
                      <td>{formatarPreco(pd.parceiro_centavos, locale, pd.moeda)}</td>
                      <td>{t(`store.criador.ao_vivo.st_${pd.status}`)}</td>
                    </tr>))}
                  </tbody>
                </table></div>
              ) : <p className="lp-vazio">{t('store.criador.ao_vivo.vazio')}</p>}
            </>
          )}
        </div>
      )}

      {aba === 'jogos' && (
        <div className="lp-secao">
          <button type="button" className="if-btn if-btn--primary lp-novo" onClick={() => abrirEditor(null)}>+ {t('store.criador.jogos.novo')}</button>
          {jogos.length ? (
            <ul className="lp-jogos">
              {jogos.map(j => (
                <li key={j.id} className="lp-jogo">
                  <span className="lp-jogo__capa">{j.dados?.capa || idDoYoutube(j.dados?.youtube) ? <img src={j.dados?.capa || capaDoYoutube(idDoYoutube(j.dados.youtube))} alt="" loading="lazy" /> : <span className="ls-capa__reserva">{j.dados?.nome}</span>}</span>
                  <span className="lp-jogo__info">
                    <b>{j.dados?.nome || j.slug}</b>
                    <span className={`lp-status lp-status--${j.status}`}>{t(`store.criador.status.${j.status}`)}</span>
                    {j.nota_curadoria && <span className="lp-jogo__nota">{t('store.criador.editor.nota')}: {j.nota_curadoria}</span>}
                  </span>
                  <span className="lp-jogo__acoes">
                    {j.status === 'publicado'
                      ? <Link className="ls-link" to={`${ROTA_LOJA}/${j.slug}`}>{t('store.criador.jogos.ver')}</Link>
                      : <button type="button" className="ls-link" onClick={() => abrirEditor(j)}>{t('store.criador.jogos.editar')}</button>}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="lp-vazio">{t('store.criador.jogos.vazio')}</p>}
        </div>
      )}

      {aba === 'editor' && (
        <Editor key={editando?.id || 'novo'} jogo={editando} parceiro={parceiro} demo={demo} userId={userId}
          onSalvo={(linha) => onJogos([linha, ...jogos.filter(j => j.id !== linha.id)])} />
      )}

      {aba === 'repasse' && <Repasse parceiro={parceiro} demo={demo} onParceiro={onParceiro} />}
    </>
  )
}

function Editor({ jogo, parceiro, demo, userId, onSalvo }) {
  const { t } = useLanguage()
  const d = jogo?.dados || {}
  const [f, setF] = useState(() => ({
    nome: d.nome || '', slug: jogo?.slug || '', youtube: d.youtube || '', capa: d.capa || '',
    galeria: (d.galeria || []).join('\n'), generos: d.generos || [], plataformas: d.plataformas || [], idiomas: d.idiomas || ['pt'],
    preco: jogo ? String((jogo.preco_centavos || 0) / 100).replace('.', ',') : '', classificacao: d.classificacao || 'L',
    textos: IDIOMAS.reduce((o, l) => ({ ...o, [l]: { tagline: d.textos?.[l]?.tagline || '', sobre: (d.textos?.[l]?.sobre || []).join('\n'), recursos: (d.textos?.[l]?.recursos || []).join('\n') } }), {}),
  }))
  const [idioma, setIdioma] = useState('pt')
  // Build de demo WebGL: vai pro R2 (pasta do jogo, domínio isolado) por uma edge function
  // na próxima etapa. Aqui só o campo, para o fluxo do painel ficar completo.
  const [demoArquivo, setDemoArquivo] = useState('')
  const [msg, setMsg] = useState('')
  const travado = jogo && !['rascunho', 'em_revisao', 'recusado'].includes(jogo.status)
  const yt = idDoYoutube(f.youtube)
  const muda = (campo, valor) => setF(x => ({ ...x, [campo]: valor }))
  const mudaTexto = (campo, valor) => setF(x => ({ ...x, textos: { ...x.textos, [idioma]: { ...x.textos[idioma], [campo]: valor } } }))
  const alterna = (campo, valor) => setF(x => ({ ...x, [campo]: x[campo].includes(valor) ? x[campo].filter(v => v !== valor) : [...x[campo], valor] }))
  const linhas = (s, max) => s.split('\n').map(l => l.trim()).filter(Boolean).slice(0, max)

  const dados = useMemo(() => ({
    nome: f.nome.trim(), estudio: parceiro.estudio, pais: parceiro.pais || null, youtube: yt, capa: f.capa.trim() || null,
    galeria: linhas(f.galeria, 8), generos: f.generos, plataformas: f.plataformas, idiomas: f.idiomas, modos: d.modos || ['solo'],
    classificacao: f.classificacao, situacao: d.situacao || 'disponivel', lancamento: d.lancamento || String(new Date().getFullYear()),
    textos: Object.fromEntries(IDIOMAS.filter(l => f.textos[l].tagline).map(l => [l, {
      tagline: f.textos[l].tagline.trim().slice(0, 90), sobre: linhas(f.textos[l].sobre, 12), recursos: linhas(f.textos[l].recursos, 6),
    }])),
  }), [f, yt, parceiro]) // eslint-disable-line react-hooks/exhaustive-deps
  const centavos = Math.max(0, Math.round(parseFloat(String(f.preco || '0').replace(',', '.')) * 100) || 0)
  const previa = { ...dados, slug: f.slug || 'previa', origem: 'parceiro', preco: centavos, desconto: 0 }

  const salvar = async (status) => {
    setMsg('')
    const linha = { slug: slugDe(f.slug || f.nome), parceiro_id: userId || parceiro.user_id, status, preco_centavos: centavos, moeda: 'BRL', dados }
    if (demo) { onSalvo({ id: jogo?.id || `demo-${Date.now()}`, ...linha, atualizado_em: new Date().toISOString() }); setMsg(status === 'em_revisao' ? t('store.criador.editor.enviado') : t('store.criador.editor.salvo')); return }
    const q = jogo ? supabase.from('store_jogos').update(linha).eq('id', jogo.id) : supabase.from('store_jogos').insert(linha)
    const { data, error } = await q.select().maybeSingle()
    if (error) { setMsg(t('store.criador.editor.erro', { erro: error.message })); return }
    onSalvo(data)
    setMsg(status === 'em_revisao' ? t('store.criador.editor.enviado') : t('store.criador.editor.salvo'))
  }

  if (travado) return <div className="lp-secao"><p className="lp-vazio">{t('store.criador.editor.travado')}</p></div>
  const tx = f.textos[idioma]

  return (
    <div className="lp-secao lp-editor">
      <form className="lp-form" onSubmit={(e) => { e.preventDefault(); salvar('rascunho') }}>
        <h2 className="ls-titulo">{jogo ? t('store.criador.editor.titulo_editar', { nome: d.nome || jogo.slug }) : t('store.criador.editor.titulo_novo')}</h2>
        {jogo?.nota_curadoria && <p className="lp-nota lp-nota--alerta"><b>{t('store.criador.editor.nota')}:</b> {jogo.nota_curadoria}</p>}

        <Campo rotulo={t('store.criador.editor.nome')}>
          <input value={f.nome} maxLength={60} required onChange={(e) => { muda('nome', e.target.value); if (!jogo) muda('slug', slugDe(e.target.value)) }} />
        </Campo>
        <Campo rotulo={t('store.criador.editor.slug')} ajuda={t('store.criador.editor.slug_ajuda', { slug: f.slug || '…' })}>
          <input value={f.slug} maxLength={60} disabled={Boolean(jogo)} onChange={(e) => muda('slug', slugDe(e.target.value))} />
        </Campo>
        <Campo rotulo={t('store.criador.editor.youtube')} ajuda={f.youtube ? (yt ? t('store.criador.editor.youtube_ok') : t('store.criador.editor.youtube_erro')) : t('store.criador.editor.youtube_ajuda')} erro={f.youtube && !yt}>
          <input value={f.youtube} inputMode="url" placeholder="https://youtu.be/…" onChange={(e) => muda('youtube', e.target.value)} />
        </Campo>
        {yt && (
          <div className="lp-trailer">
            <iframe src={embedDoYoutube(yt, false)} title={t('store.jogo.trailer')} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        )}

        <div className="lp-idioma" role="radiogroup" aria-label={t('store.criador.editor.idioma_texto')}>
          <span>{t('store.criador.editor.idioma_texto')}</span>
          {IDIOMAS.map(l => <button key={l} type="button" role="radio" aria-checked={idioma === l} className={`ls-chip${idioma === l ? ' is-on' : ''}`} onClick={() => setIdioma(l)}>{l.toUpperCase()}</button>)}
        </div>
        <Campo rotulo={t('store.criador.editor.tagline')} ajuda={`${t('store.criador.editor.tagline_ajuda')} ${tx.tagline.length}/90`}>
          <input value={tx.tagline} maxLength={90} onChange={(e) => mudaTexto('tagline', e.target.value)} />
        </Campo>
        <Campo rotulo={t('store.criador.editor.sobre')} ajuda={t('store.criador.editor.sobre_ajuda')}>
          <textarea rows={5} value={tx.sobre} onChange={(e) => mudaTexto('sobre', e.target.value)} />
        </Campo>
        <Campo rotulo={t('store.criador.editor.recursos')} ajuda={t('store.criador.editor.recursos_ajuda')}>
          <textarea rows={3} value={tx.recursos} onChange={(e) => mudaTexto('recursos', e.target.value)} />
        </Campo>

        <Campo rotulo={t('store.criador.editor.demo')} ajuda={demoArquivo ? t('store.criador.editor.demo_escolhida', { nome: demoArquivo }) : t('store.criador.editor.demo_ajuda')}>
          <input type="file" accept=".zip,application/zip" onChange={(e) => setDemoArquivo(e.target.files?.[0]?.name || '')} />
        </Campo>

        <Campo rotulo={t('store.criador.editor.capa')} ajuda={t('store.criador.editor.capa_ajuda')}>
          <input value={f.capa} inputMode="url" onChange={(e) => muda('capa', e.target.value)} />
        </Campo>
        <Campo rotulo={t('store.criador.editor.galeria')} ajuda={t('store.criador.editor.galeria_ajuda')}>
          <textarea rows={3} value={f.galeria} onChange={(e) => muda('galeria', e.target.value)} />
        </Campo>

        <Escolhas rotulo={t('store.criador.editor.generos')} itens={GENEROS} marcados={f.generos} nome={(g) => t(`store.generos.${g}`)} onAlternar={(g) => alterna('generos', g)} />
        <Escolhas rotulo={t('store.criador.editor.plataformas')} itens={PLATAFORMAS} marcados={f.plataformas} nome={(p) => t(`store.plataformas.${p}`)} onAlternar={(p) => alterna('plataformas', p)} />
        <Escolhas rotulo={t('store.criador.editor.idiomas')} itens={IDIOMAS} marcados={f.idiomas} nome={(l) => t(`store.idiomas.${l}`)} onAlternar={(l) => alterna('idiomas', l)} />

        <div className="lp-linha">
          <Campo rotulo={t('store.criador.editor.preco')} ajuda={t('store.criador.editor.preco_ajuda')}>
            <input value={f.preco} inputMode="decimal" placeholder="24,90" onChange={(e) => muda('preco', e.target.value.replace(/[^0-9,.]/g, ''))} />
          </Campo>
          <Campo rotulo={t('store.criador.editor.classificacao')}>
            <select value={f.classificacao} onChange={(e) => muda('classificacao', e.target.value)}>
              {CLASSIFICACOES.map(c => <option key={c} value={c}>{c === 'L' ? t('store.jogo.classificacao_l') : t('store.jogo.classificacao_n', { n: c })}</option>)}
            </select>
          </Campo>
        </div>

        {msg && <p className="lp-msg" role="status">{msg}</p>}
        <div className="lp-form__acoes">
          <button type="submit" className="if-btn if-btn--ghost" disabled={!f.nome}>{t('store.criador.editor.salvar')}</button>
          <button type="button" className="if-btn if-btn--primary" disabled={!f.nome || !dados.textos.pt?.tagline} onClick={() => salvar('em_revisao')}>{t('store.criador.editor.enviar')}</button>
        </div>
      </form>

      <aside className="lp-previa">
        <p className="lp-previa__titulo">{t('store.criador.editor.previa')}</p>
        <div className="lp-previa__card"><CardJogo jogo={previa} origem="previa" /></div>
      </aside>
    </div>
  )
}

function Repasse({ parceiro, demo, onParceiro }) {
  const { t, locale } = useLanguage()
  const [id, setId] = useState(parceiro.creem_store_id || '')
  const [msg, setMsg] = useState('')
  const [canal, setCanal] = useState('us_creem')
  const salvar = async (e) => {
    e.preventDefault()
    if (!demo) {
      const { error } = await supabase.from('store_parceiros').update({ creem_store_id: id.trim() || null }).eq('user_id', parceiro.user_id)
      if (error) { setMsg(t('store.criador.editor.erro', { erro: error.message })); return }
    }
    onParceiro({ ...parceiro, creem_store_id: id.trim() })
    setMsg(t('store.criador.repasse.salvo'))
  }
  const usd = (v) => formatarPreco(v, locale, canal.startsWith('br') ? 'BRL' : canal === 'eu_creem' ? 'EUR' : 'USD')
  const bruto = canal.startsWith('br') ? 2500 : canal === 'eu_creem' ? 599 : 499
  const iva = canal === 'eu_creem' ? (bruto - Math.round(bruto / 1.21)) : 0
  const base = bruto - iva
  const taxa = canal === 'br_pix' ? Math.round(base * 0.012) : canal === 'br_cartao' ? (Math.round(base * 0.0399) + 39) : (Math.ceil(base * 0.039) + 40 + Math.round(base * 0.02))
  const liq = Math.max(0, base - taxa)
  const devPct = (100 - parceiro.comissao_ldi) / 100
  const parteDev = Math.round(liq * devPct)

  return (
    <div className="lp-secao lp-repasse">
      <h2 className="ls-titulo">{t('store.criador.repasse.titulo')}</h2>
      <p>{t('store.criador.repasse.texto', { pct: 100 - parceiro.comissao_ldi })}</p>
      <ol className="ls-pd-cofre__passos">
        <li><span>1</span><b>{t('store.financeiro.onboarding.passo1')}</b><small>{t('store.financeiro.onboarding.passo1_sub')}</small></li>
        <li><span>2</span><b>{t('store.financeiro.onboarding.passo2')}</b><small>{t('store.financeiro.onboarding.passo2_sub')}</small></li>
        <li><span>3</span><b>{t('store.financeiro.onboarding.passo3')}</b><small>{t('store.financeiro.onboarding.passo3_sub')}</small></li>
      </ol>
      <div className="ls-sim__acoes">
        <a href="https://www.creem.io/dashboard" target="_blank" rel="noopener noreferrer" className="if-btn if-btn--ghost">{t('store.financeiro.onboarding.abrir_creem')}</a>
        {id.trim() && <a href="https://www.creem.io/dashboard/finance/balance" target="_blank" rel="noopener noreferrer" className="if-btn if-btn--ghost">{t('store.financeiro.onboarding.sacar_creem')}</a>}
        <Link to={`${ROTA_LOJA}/como-voce-recebe`} className="if-btn if-btn--ghost">{t('store.como_recebe.botao')}</Link>
      </div>
      <form className="lp-form" onSubmit={salvar}>
        <Campo rotulo={t('store.criador.repasse.store_id')} ajuda={t('store.criador.repasse.store_id_ajuda')}>
          <input value={id} onChange={(e) => setId(e.target.value)} placeholder="sto_…" autoComplete="off" />
        </Campo>
        {msg && <p className="lp-msg" role="status">{msg}</p>}
        <div className="lp-form__acoes"><button type="submit" className="if-btn if-btn--primary">{t('store.criador.repasse.salvar')}</button></div>
      </form>
      <div className="ls-fin">
        <div className="ls-fin__canais">
          {['us_creem', 'br_pix', 'br_cartao', 'eu_creem'].map(c => (
            <button key={c} type="button" className={`ls-fin__canal${canal === c ? ' is-on' : ''}`} onClick={() => setCanal(c)}>{t(`store.financeiro.canais.${c}`)}</button>
          ))}
        </div>
        <dl className="ls-fin__extrato">
          <div><dt>{t('store.financeiro.linhas.pago')}</dt><dd>{usd(bruto)}</dd></div>
          {iva > 0 && <div className="is-taxa"><dt>{t('store.financeiro.linhas.imposto_mor')}</dt><dd>-{usd(iva)}</dd></div>}
          <div className="is-taxa"><dt>{t(canal === 'br_pix' ? 'store.financeiro.linhas.taxa_pix' : canal === 'br_cartao' ? 'store.financeiro.linhas.taxa_cartao_br' : 'store.financeiro.linhas.taxa_split')}</dt><dd>-{usd(taxa)}</dd></div>
          <div className="is-liquido"><dt>{t('store.financeiro.linhas.liquido')}</dt><dd>{usd(liq)}</dd></div>
          <div className="is-dev"><dt><b>{t('store.financeiro.linhas.dev90', { estudio: parceiro.estudio })}</b></dt><dd>{usd(parteDev)}</dd></div>
          <div className="is-ldi"><dt>{t('store.financeiro.linhas.ldi10')}</dt><dd>{usd(liq - parteDev)}</dd></div>
        </dl>
        <p className="ls-fin__nota">{t('store.financeiro.nota')}</p>
      </div>
    </div>
  )
}

export function Campo({ rotulo, ajuda, erro, children }) {
  return (
    <label className={`lp-campo${erro ? ' is-erro' : ''}`}>
      <span className="lp-campo__rotulo">{rotulo}</span>
      {children}
      {ajuda && <span className="lp-campo__ajuda">{ajuda}</span>}
    </label>
  )
}

function Escolhas({ rotulo, itens, marcados, nome, onAlternar }) {
  return (
    <fieldset className="ls-grupo">
      <legend>{rotulo}</legend>
      <div className="ls-grupo__chips">
        {itens.map(i => <button key={i} type="button" className={`ls-chip${marcados.includes(i) ? ' is-on' : ''}`} aria-pressed={marcados.includes(i)} onClick={() => onAlternar(i)}>{nome(i)}</button>)}
      </div>
    </fieldset>
  )
}
