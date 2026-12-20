// Central da LDI Store (rota sem link: /central). Painel exclusivo
// da loja, separado do /painel do portal. As abas de vendas (resumo, vendas,
// estúdios, ranking de jogos, países e horários) abrem cada venda centavo a
// centavo; enquanto a loja é beta, a fonte "Simulação" usa as regras públicas
// da Creem e do Stripe (ver financeiro.js). A rota escondida NÃO é a proteção:
// todo dado vem de tabelas com RLS e de store_resumo, que exigem eh_admin()
// no banco. Para quem não é admin a tela finge não existir.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
import { ADMIN_EMAILS } from '../../config/launch'
import { supabase } from '../../lib/supabase'
import { CATALOGO_LOCAL, JOGOS_LDI, JOGOS_PARCEIROS } from './catalogo'
import { MolduraLoja } from './componentes'
import { Abas, GraficoDias, Kpi, TabelaPorJogo, dinheiro, pct } from './painel'
import { Campo } from './StoreCriador'
import { jogosDemo, DEMO_EVENTOS, DEMO_JOGOS_TODOS, DEMO_PARCEIROS, DEMO_PEDIDOS, DEMO_SUBMISSOES, demoResumo } from './demo'
import { ROTA_LOJA, emModoDemo } from './loja'
import StoreNaoEncontrada from './StoreNaoEncontrada'
import { agrupar, deBanco, hojeBrasilia, janela, naJanela, paraSimular, porDia, porHora, simular, somar, variacao } from './financeiro'
import { AvisoSimulacao, Caminho, ComoCalculamos, GraficoHoras, GraficoVendas, Kpis, SeletorFonte, Tabela, TabelaVendas, useFormatos } from './Extrato'
import { Miniatura, Tendencia } from './VendasParceiro'
import './LdiStore.css'

const PERIODOS = [7, 30, 90]
const ABAS_VENDAS = ['resumo', 'vendas', 'estudios', 'ranking', 'paises']
const LOCAIS = new Map([...JOGOS_LDI, ...JOGOS_PARCEIROS].map(j => [j.slug, j]))
const COLUNAS_PEDIDO = 'id,criado_em,jogo_slug,parceiro_id,modo,moeda,status,pais,bruto_centavos,imposto_centavos,taxa_centavos,ldi_centavos,parceiro_centavos,creator_centavos,creator_percentual,afiliado_id'

// Pedidos dos últimos 180 dias (90 do maior período + 90 para a tendência), em páginas de 1000.
async function pedidosRecentes() {
  const inicio = new Date(Date.parse(hojeBrasilia()) - 179 * 86400000).toISOString().slice(0, 10) + 'T00:00:00-03:00'
  const data = []
  for (let de = 0; ; de += 1000) {
    const r = await supabase.from('store_pedidos').select(COLUNAS_PEDIDO).gte('criado_em', inicio)
      .order('criado_em', { ascending: false }).order('id').range(de, de + 999)
    if (r.error) return r
    data.push(...r.data)
    if (r.data.length < 1000) return { data }
  }
}

export default function StoreCentral() {
  const { user, perfil, carregando } = useAuth()
  const demo = emModoDemo()
  if (demo) return <Central demo />
  if (carregando || (user && !perfil)) return null
  const admin = perfil?.is_admin === true || ADMIN_EMAILS.includes(user?.email || '')
  return admin ? <Central /> : <StoreNaoEncontrada />
}

function Central({ demo = false }) {
  const { t, locale } = useLanguage()
  const [aba, setAba] = useState('resumo')
  const [dias, setDias] = useState(30)
  const [d, setD] = useState(null)
  const [erro, setErro] = useState('')
  const [convitePre, setConvitePre] = useState(null)

  const carregar = useCallback(async () => {
    if (demo) {
      setD({ resumo: demoResumo(false), parceiros: DEMO_PARCEIROS, jogos: jogosDemo(DEMO_JOGOS_TODOS, t), pedidos: DEMO_PEDIDOS, eventos: DEMO_EVENTOS, submissoes: DEMO_SUBMISSOES.map(s => ({
        ...s, mensagem: s.mensagem && t('store.amostras.mensagem'), retorno: s.retorno && t('store.amostras.retorno'),
      })) })
      return
    }
    const [r, p, j, pe, ev, sb] = await Promise.all([
      supabase.rpc('store_resumo', { p_parceiro: null, p_dias: dias }),
      supabase.from('store_parceiros').select('*').order('convidado_em', { ascending: false }),
      supabase.from('store_jogos').select('*').order('atualizado_em', { ascending: false }),
      pedidosRecentes(),
      supabase.from('store_eventos').select('id, criado_em, jogo_slug, evento, origem, dispositivo').order('criado_em', { ascending: false }).limit(60),
      supabase.from('store_submissoes').select('*').order('criado_em', { ascending: false }).limit(200),
    ])
    const falha = [r, p, j, pe, ev, sb].find(x => x.error)
    if (falha) setErro(t('store.segura.erro'))
    setD({ resumo: r.data || { por_jogo: [], por_dia: [], vendas: {} }, parceiros: p.data || [], jogos: j.data || [], pedidos: pe.data || [], eventos: ev.data || [], submissoes: sb.data || [] })
  }, [demo, dias, t])
  useEffect(() => { carregar() }, [carregar])

  const nomeDe = useMemo(() => {
    const mapa = new Map(CATALOGO_LOCAL.map(j => [j.slug, j.nome]))
    ;(d?.jogos || []).forEach(j => mapa.set(j.slug, j.dados?.nome || j.slug))
    return (slug) => mapa.get(slug) || slug
  }, [d])
  const lojaDe = useMemo(() => {
    const mapa = new Map((d?.parceiros || []).map(p => [p.user_id, p.estudio]))
    return (id) => (id ? mapa.get(id) || '—' : t('store.central.origem_ldi'))
  }, [d, t])

  const atualizarJogo = async (jogo, mudanca) => {
    if (!demo) {
      const { error } = await supabase.from('store_jogos').update(mudanca).eq('id', jogo.id)
      if (error) { setErro(t('store.segura.erro')); return }
    }
    setD(x => ({ ...x, jogos: x.jogos.map(j => (j.id === jogo.id ? { ...j, ...mudanca } : j)) }))
  }
  const atualizarParceiro = async (p, mudanca) => {
    if (!demo) {
      const { error } = await supabase.from('store_parceiros').update(mudanca).eq('user_id', p.user_id)
      if (error) { setErro(t('store.segura.erro')); return }
    }
    setD(x => ({ ...x, parceiros: x.parceiros.map(y => (y.user_id === p.user_id ? { ...y, ...mudanca } : y)) }))
  }

  const atualizarSubmissao = async (sub, status, retorno) => {
    const mudanca = { status, retorno: retorno ?? null }
    if (!demo) {
      const { error } = await supabase.from('store_submissoes').update(mudanca).eq('id', sub.id)
      if (error) { setErro(t('store.segura.erro')); return }
    }
    if (!demo && ['aceita','recusada'].includes(status)) {
      const {error} = await supabase.functions.invoke('store',{body:{action:'review',id:sub.id}})
      if (error) setErro(t('store.segura.email'))
    }
    setD(x => ({ ...x, submissoes: x.submissoes.map(y => (y.id === sub.id ? { ...y, ...mudanca } : y)) }))
    setRecusando(null)
  }
  // Recusa sempre com retorno ao estúdio (promessa da página "Envie seu jogo").
  const [recusando, setRecusando] = useState(null) // { id, texto }
  const novas = (d?.submissoes || []).filter(x => x.status === 'nova').length

  const r = d?.resumo
  const v = r?.vendas || {}
  const visitas = r ? r.por_jogo.reduce((s, l) => s + l.visitas, 0) : 0
  const visitantes = r ? r.por_jogo.reduce((s, l) => s + l.visitantes, 0) : 0
  const cliques = r ? r.por_jogo.reduce((s, l) => s + l.comprar, 0) : 0
  const vendasPorJogo = useMemo(() => {
    const m = {}
    ;(d?.pedidos || []).filter(p => p.status === 'pago').forEach(p => { m[p.jogo_slug] = (m[p.jogo_slug] || 0) + 1 })
    return m
  }, [d])

  return (
    <MolduraLoja semBusca classe="ls--painel">
      <Helmet>
        <title>{t('store.central.meta_title')}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <section className="lp">
        <header className="lp-topo">
          <h1 className="ls-pagina__nome">{t('store.central.titulo')}</h1>
          <p className="ls-sub">{t('store.central.sub')}</p>
        </header>
        {demo && <p className="ls-aviso">{t('store.central.demo')}</p>}
        {erro && <p className="lp-nota lp-nota--alerta" role="alert">{erro}</p>}

        <div className="lp-cabeca">
          <Abas rotulo={t('store.central.titulo')} atual={aba} onTrocar={setAba} abas={[
            ...ABAS_VENDAS.map(id => [id, t('store.extrato.aba_' + id)]), ['eventos', t('store.extrato.aba_trafego')],
            ['submissoes', `${t('store.central.abas.submissoes')}${novas ? ` (${novas})` : ''}`], ['jogos', t('store.extrato.aba_curadoria')], ['lojas', t('store.central.abas.lojas')],
          ]} />
          {aba === 'eventos' && <label className="ls-ordem">
            <span>{t('store.central.periodo')}</span>
            <select value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              {PERIODOS.map(n => <option key={n} value={n}>{t('store.central.dias', { n })}</option>)}
            </select>
          </label>}
        </div>

        {!d && <p className="lp-vazio">{t('store.criador.carregando')}</p>}

        {d && ABAS_VENDAS.includes(aba) && <Financeiro aba={aba} d={d} nomeDe={nomeDe} lojaDe={lojaDe} />}

        {d && aba === 'eventos' && (
          <div className="lp-secao">
            <div className="lp-kpis">
              <Kpi rotulo={t('store.central.kpi.pedidos')} valor={v.pedidos || 0} detalhe={v.reembolsos ? `${v.reembolsos} ↩` : null} />
              <Kpi rotulo={t('store.central.kpi.visitas')} valor={visitas.toLocaleString(locale)} />
              <Kpi rotulo={t('store.central.kpi.visitantes')} valor={visitantes.toLocaleString(locale)} />
              <Kpi rotulo={t('store.central.kpi.cliques')} valor={cliques.toLocaleString(locale)} />
              <Kpi rotulo={t('store.central.kpi.conversao')} valor={pct(v.pedidos || 0, visitas)} />
            </div>
            <GraficoDias key={dias} periodo={dias} dados={r.por_dia} titulo={t('store.criador.resumo.por_dia')} />
            <TabelaPorJogo linhas={r.por_jogo} nomeDe={nomeDe} extra={{ titulo: t('store.central.tabela.vendas'), valor: (l) => vendasPorJogo[l.jogo_slug] || 0 }} />
            <p className="lp-nota">{t('store.central.aviso_dados')}</p>
            <h2 className="ls-titulo">{t('store.central.abas.eventos')}</h2>
            <ul className="lp-ao-vivo">
              {d.eventos.map(e => (
                <li key={e.id}>
                  <time>{new Date(e.criado_em).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</time>
                  <b>{e.evento}</b>
                  <span>{e.jogo_slug ? nomeDe(e.jogo_slug) : '—'}</span>
                  <span className="lp-ao-vivo__meta">{[e.dispositivo, e.origem].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
            {!d.eventos.length && <p className="lp-vazio">{t('store.central.sem_dados')}</p>}
          </div>
        )}

        {d && aba === 'submissoes' && (
          <div className="lp-secao">
            {d.submissoes.length ? (
              <ul className="lp-submissoes">
                {d.submissoes.map(sb => (
                  <li key={sb.id} className="lp-submissao">
                    <div className="lp-submissao__topo">
                      <b>{sb.jogo}</b>
                      <span className={`lp-status lp-status--sub-${sb.status}`}>{t(`store.central.submissoes.status.${sb.status}`)}</span>
                    </div>
                    <span className="lp-sub-celula">{sb.estudio} · {sb.contato_nome} · {sb.email}</span>
                    <span className="lp-submissao__links">
                      <a href={sb.video} target="_blank" rel="noopener noreferrer nofollow" className="ls-link">{t('store.central.submissoes.video')}</a>
                      {sb.build ? <a href={sb.build} target="_blank" rel="noopener noreferrer nofollow" className="ls-link">{t('store.central.submissoes.build')}</a> : <span className="lp-sub-celula">{t('store.central.submissoes.sem_build')}</span>}
                      <span className="lp-sub-celula">{t(`store.envie.estagios.${sb.estagio}`)} · {(sb.generos || []).map(g => t(`store.generos.${g}`)).join(', ')}</span>
                    </span>
                    {sb.quer_porte && <span className="lp-status lp-status--sub-porte">{t('store.central.submissoes.porte', { consoles: (sb.porte_plataformas || []).map(c => t(`store.envie.porte.consoles.${c}`)).join(', ') || '—' })}</span>}
                    {sb.mensagem && <p className="lp-submissao__msg">{sb.mensagem}</p>}
                    <div className="lp-acoes">
                      {sb.status === 'nova' && <button type="button" className="lp-mini" onClick={() => atualizarSubmissao(sb, 'em_analise')}>{t('store.central.submissoes.analisar')}</button>}
                      {sb.status !== 'aceita' && <button type="button" className="lp-mini lp-mini--ok" onClick={() => atualizarSubmissao(sb, 'aceita')}>{t('store.central.submissoes.aceitar')}</button>}
                      {sb.status !== 'recusada' && <button type="button" className="lp-mini lp-mini--alerta" onClick={() => setRecusando({ id: sb.id, texto: '' })}>{t('store.central.submissoes.recusar')}</button>}
                      {sb.status === 'aceita' && <button type="button" className="lp-mini" onClick={() => { setConvitePre({ email: sb.email, estudio: sb.estudio }); setAba('lojas') }}>{t('store.central.submissoes.convidar')}</button>}
                    </div>
                    {sb.retorno && <p className="lp-submissao__msg"><b>{t('store.central.submissoes.retorno')}:</b> {sb.retorno}</p>}
                    {recusando?.id === sb.id && (
                      <div className="lp-retorno">
                        <span className="lp-campo__rotulo">{t('store.central.submissoes.retorno')}</span>
                        <div className="lp-acoes">
                          {['faltou', 'genero'].map(k => <button key={k} type="button" className="lp-mini" onClick={() => setRecusando(r => ({ ...r, texto: t(`store.central.submissoes.modelos.${k}`) }))}>{t(`store.central.submissoes.modelos.${k}_rotulo`)}</button>)}
                        </div>
                        <textarea rows={4} value={recusando.texto} onChange={(e) => setRecusando(r => ({ ...r, texto: e.target.value }))} placeholder={t('store.central.submissoes.retorno_ajuda')} />
                        <div className="lp-acoes">
                          <button type="button" className="lp-mini lp-mini--alerta" disabled={recusando.texto.trim().length < 20} onClick={() => atualizarSubmissao(sb, 'recusada', recusando.texto.trim())}>{t('store.central.submissoes.recusar_enviar')}</button>
                          <button type="button" className="lp-mini" onClick={() => setRecusando(null)}>{t('store.central.submissoes.cancelar')}</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : <p className="lp-vazio">{t('store.central.submissoes.vazio')}</p>}
          </div>
        )}

        {d && aba === 'jogos' && (
          <div className="lp-secao">
            <div className="lp-tabela-rola">
              <table className="lp-tabela">
                <thead><tr>
                  <th>{t('store.central.tabela.jogo')}</th><th>{t('store.central.tabela.loja')}</th>
                  <th>{t('store.central.tabela.status')}</th><th>{t('store.central.tabela.acoes')}</th>
                </tr></thead>
                <tbody>
                  {CATALOGO_LOCAL.filter(j => j.origem === 'ldi').map(j => (
                    <tr key={j.slug}>
                      <th scope="row"><Link to={`${ROTA_LOJA}/${j.slug}`}>{j.nome}</Link></th>
                      <td>{t('store.central.origem_ldi')}</td>
                      <td><span className="lp-status lp-status--publicado">{t('store.criador.status.publicado')}</span></td>
                      <td>—</td>
                    </tr>
                  ))}
                  {d.jogos.map(j => (
                    <tr key={j.id}>
                      <th scope="row">{j.status === 'publicado' ? <Link to={`${ROTA_LOJA}/${j.slug}`}>{j.dados?.nome || j.slug}</Link> : (j.dados?.nome || j.slug)}{j.destaque && ' ★'}</th>
                      <td>{lojaDe(j.parceiro_id)}</td>
                      <td><span className={`lp-status lp-status--${j.status}`}>{t(`store.criador.status.${j.status}`)}</span></td>
                      <td className="lp-acoes">
                        {j.status !== 'publicado' && <button type="button" className="lp-mini lp-mini--ok" onClick={() => atualizarJogo(j, { status: 'publicado', nota_curadoria: null })}>{t('store.central.acoes.aprovar')}</button>}
                        {j.status === 'publicado' && <button type="button" className="lp-mini" onClick={() => atualizarJogo(j, { status: 'pausado' })}>{t('store.central.acoes.pausar')}</button>}
                        {['em_revisao', 'publicado'].includes(j.status) && (
                          <button type="button" className="lp-mini lp-mini--alerta" onClick={() => {
                            const nota = window.prompt(t('store.central.acoes.nota'))
                            if (nota) atualizarJogo(j, { status: 'recusado', nota_curadoria: nota.slice(0, 500) })
                          }}>{t('store.central.acoes.recusar')}</button>
                        )}
                        <button type="button" className="lp-mini" onClick={() => atualizarJogo(j, { destaque: !j.destaque })}>{j.destaque ? t('store.central.acoes.tirar_destaque') : t('store.central.acoes.destacar')}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {d && aba === 'lojas' && (
          <div className="lp-secao">
            <div className="lp-tabela-rola">
              <table className="lp-tabela">
                <thead><tr>
                  <th>{t('store.central.tabela.loja')}</th><th>{t('store.central.tabela.jogos')}</th><th>{t('store.central.tabela.comissao')}</th>
                  <th>{t('store.central.tabela.creem')}</th><th>{t('store.central.tabela.status')}</th><th>{t('store.central.tabela.acoes')}</th>
                </tr></thead>
                <tbody>
                  {d.parceiros.map(p => (
                    <tr key={p.user_id}>
                      <th scope="row">{p.estudio}<span className="lp-sub-celula">{p.contato}</span></th>
                      <td>{d.jogos.filter(j => j.parceiro_id === p.user_id).length}</td>
                      <td>{p.comissao_ldi}%</td>
                      <td>{p.creem_store_id ? '✓' : '—'}</td>
                      <td><span className={`lp-status lp-status--${p.status === 'ativo' ? 'publicado' : 'pausado'}`}>{p.status}</span></td>
                      <td className="lp-acoes">
                        {p.status === 'ativo'
                          ? <button type="button" className="lp-mini lp-mini--alerta" onClick={() => atualizarParceiro(p, { status: 'suspenso' })}>{t('store.central.acoes.suspender')}</button>
                          : <button type="button" className="lp-mini lp-mini--ok" onClick={() => atualizarParceiro(p, { status: 'ativo' })}>{t('store.central.acoes.reativar')}</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Convite key={convitePre?.email || 'vazio'} demo={demo} inicial={convitePre} onConvidado={carregar} />
          </div>
        )}

      </section>
    </MolduraLoja>
  )
}

// Jogos que entram na simulação: os do banco, os da casa e os fictícios de exemplo (para haver vários estúdios).
function jogosSimulados(d, nomeDe, lojaDe) {
  const lista = new Map()
  const comissaoDe = (id) => d.parceiros.find(p => p.user_id === id)?.comissao_ldi ?? 10
  d.jogos.filter(j => j.status === 'publicado').forEach(j => lista.set(j.slug, paraSimular({
    slug: j.slug, nome: nomeDe(j.slug), estudio: lojaDe(j.parceiro_id), parceiro_id: j.parceiro_id, comissao: comissaoDe(j.parceiro_id),
    preco: j.preco_centavos, moeda: j.moeda, regionais: LOCAIS.get(j.slug)?.precosRegionais,
  })))
  LOCAIS.forEach(j => {
    if (lista.has(j.slug) || !j.preco) return
    const casa = j.origem === 'ldi'
    lista.set(j.slug, paraSimular({ slug: j.slug, nome: j.nome, estudio: casa ? lojaDe(null) : j.estudio, parceiro_id: casa ? null : 'sim-' + j.slug, preco: j.preco, moeda: 'BRL', regionais: j.precosRegionais }))
  })
  DEMO_JOGOS_TODOS.forEach(j => {
    if (!lista.has(j.slug) && j.status === 'publicado') lista.set(j.slug, paraSimular({ slug: j.slug, nome: j.dados.nome, estudio: j.dados.estudio, parceiro_id: j.parceiro_id, preco: j.preco_centavos, moeda: j.moeda, creatorPct: j.slug === 'ponte-quebrada' ? 20 : 10 }))
  })
  return [...lista.values()]
}

function Financeiro({ aba, d, nomeDe, lojaDe }) {
  const f = useFormatos()
  const { t, dinheiro, pais } = f
  const K = 'store.extrato.'
  const [dias, setDias] = useState(30)
  const [escolhida, setFonte] = useState('')
  const [codigo, setCodigo] = useState('')
  const [filtro, setFiltro] = useState({ estudio: '', jogo: '', pais: '' })
  const reais = useMemo(() => {
    const comissoes = new Map(d.parceiros.map(p => [p.user_id, p.comissao_ldi]))
    return d.pedidos.map(p => deBanco(p, { comissaoDe: (id) => comissoes.get(id) ?? 10, nomeDe, estudioDe: lojaDe }))
  }, [d, nomeDe, lojaDe])
  const simuladas = useMemo(() => simular(jogosSimulados(d, nomeDe, lojaDe), 180, 'central'), [d, nomeDe, lojaDe])
  const fonte = escolhida || (reais.some(v => v.modo === 'real') ? 'real' : 'simulacao')
  const daFonte = fonte === 'simulacao' ? simuladas : reais.filter(v => v.modo === fonte)
  const moedas = [...new Set(daFonte.map(v => v.moeda))].sort()
  const moeda = moedas.includes(codigo) ? codigo : moedas.includes('USD') ? 'USD' : moedas[0] || 'USD'
  const naMoeda = daFonte.filter(v => v.moeda === moeda)
  const nomeVenda = new Map(naMoeda.map(v => [v.jogo_slug, v.jogo]))
  const opcoes = (campo) => [...new Set(naMoeda.map(v => v[campo]).filter(Boolean))].sort()
  const base = naMoeda.filter(v => (!filtro.estudio || v.estudio === filtro.estudio) && (!filtro.jogo || v.jogo_slug === filtro.jogo) && (!filtro.pais || v.pais === filtro.pais))
  const atual = base.filter(v => naJanela(v, janela(dias)))
  const anterior = base.filter(v => naJanela(v, janela(dias, 1)))
  const total = somar(atual)
  const $ = (x) => dinheiro(x, moeda)
  const alternar = (campo, valor) => setFiltro(x => ({ ...x, [campo]: x[campo] === valor ? '' : valor }))

  const antes = (chave) => new Map(agrupar(anterior, chave).map(g => [g.chave, g.vendas]))
  const antesJogo = antes(v => v.jogo_slug), antesEstudio = antes(v => v.estudio), antesPais = antes(v => v.pais)
  const porJogo = agrupar(atual, v => v.jogo_slug)
  const tendJogo = (l) => variacao(l.vendas, antesJogo.get(l.chave) || 0)
  const chamariz = [...porJogo].filter(l => tendJogo(l) >= 0).sort((a, b) => b.vendas - a.vendas).slice(0, 3)
  const ehChamariz = new Set(chamariz.map(l => l.chave))
  const porEstudio = agrupar(atual, v => v.estudio).map(g => {
    const jogos = agrupar(atual.filter(v => v.estudio === g.chave), v => v.jogo_slug).sort((a, b) => b.vendas - a.vendas)
    return { ...g, jogos: jogos.length, topo: jogos[0]?.exemplo.jogo || '—' }
  })
  const porPais = agrupar(atual, v => v.pais).map(g => {
    const meios = agrupar(atual.filter(v => v.pais === g.chave), v => f.meio(v)).sort((a, b) => b.vendas - a.vendas)
    return { ...g, meio: meios[0]?.chave || '—' }
  })
  const dinheiroCol = (id, campo, titulo) => ({ id, titulo: t(K + titulo), valor: l => l[campo], mostra: l => $(l[campo]) })
  const ticket = { id: 'ticket', titulo: t(K + 'c_ticket'), valor: l => (l.vendas ? l.bruto / l.vendas : 0), mostra: l => $(l.vendas ? Math.round(l.bruto / l.vendas) : 0) }
  const colJogo = { id: 'jogo', titulo: t(K + 'c_jogo'), valor: l => l.exemplo.jogo, mostra: l => <span className="vp-name"><Miniatura jogo={{ slug: l.chave }} />{l.exemplo.jogo}{ehChamariz.has(l.chave) && <span className="ex-selo">{t(K + 'chamariz_selo')}</span>}</span> }
  const colTend = (mapa) => ({ id: 'tend', titulo: t(K + 'c_tendencia'), valor: l => variacao(l.vendas, mapa.get(l.chave) || 0), mostra: l => <Tendencia v={variacao(l.vendas, mapa.get(l.chave) || 0)} /> })
  const vendasCol = { id: 'vendas', titulo: t(K + 'k_vendas'), valor: l => l.vendas }
  const colunasJogos = [colJogo, { id: 'estudio', titulo: t(K + 'c_estudio'), valor: l => l.exemplo.estudio || '—' }, vendasCol, dinheiroCol('bruto', 'bruto', 'c_bruto'),
    dinheiroCol('imposto', 'imposto', 'c_imposto'), dinheiroCol('taxa', 'taxa', 'c_taxa'), dinheiroCol('ldi', 'ldi', 'c_ldi'), dinheiroCol('creator', 'creator', 'c_creator'),
    dinheiroCol('parceiro', 'parceiro', 'c_estudio_parte'), ticket, { id: 'via', titulo: t(K + 'c_via_creator'), valor: l => (l.vendas ? l.viaCreator / l.vendas : 0), mostra: l => f.pct(l.vendas ? l.viaCreator / l.vendas : 0) }, colTend(antesJogo)]
  const colEstudio = { id: 'estudio', titulo: t(K + 'c_estudio'), valor: l => l.chave || '—' }
  const colunasEstudios = [colEstudio, { id: 'jogos', titulo: t(K + 'c_jogos'), valor: l => l.jogos }, vendasCol, dinheiroCol('bruto', 'bruto', 'c_bruto'), dinheiroCol('imposto', 'imposto', 'c_imposto'),
    dinheiroCol('taxa', 'taxa', 'c_taxa'), dinheiroCol('ldi', 'ldi', 'c_ldi'), dinheiroCol('creator', 'creator', 'c_creator'), dinheiroCol('parceiro', 'parceiro', 'c_repasse'), ticket,
    { id: 'topo', titulo: t(K + 'c_mais_vendido'), valor: l => l.topo }, colTend(antesEstudio)]
  const colPais = { id: 'pais', titulo: t(K + 'c_pais'), valor: l => pais(l.chave) }
  const colunasPaises = [colPais, vendasCol, dinheiroCol('bruto', 'bruto', 'c_bruto'), { id: 'imposto', titulo: t(K + 'c_imposto'), valor: l => l.imposto, mostra: l => `${$(l.imposto)} (${f.pct(l.exemplo.aliquota)})` },
    dinheiroCol('taxa', 'taxa', 'c_taxa'), { id: 'meio', titulo: t(K + 'c_meio_comum'), valor: l => l.meio }, dinheiroCol('ldi', 'ldi', 'c_ldi'), ticket, colTend(antesPais)]
  const algumFiltro = filtro.estudio || filtro.jogo || filtro.pais

  return (
    <div className="lp-secao vp">
      <div className="vp-tools">
        <SeletorFonte valor={fonte} onTrocar={setFonte} />
        {moedas.length > 1 && <label>{t('store.vp.moeda')}<select value={moeda} onChange={(e) => setCodigo(e.target.value)}>{moedas.map(m => <option key={m}>{m}</option>)}</select></label>}
        <label>{t(K + 'c_estudio')}<select value={filtro.estudio} onChange={(e) => setFiltro(x => ({ ...x, estudio: e.target.value }))}>
          <option value="">{t(K + 'todos')}</option>{opcoes('estudio').map(x => <option key={x}>{x}</option>)}</select></label>
        <label>{t(K + 'c_jogo')}<select value={filtro.jogo} onChange={(e) => setFiltro(x => ({ ...x, jogo: e.target.value }))}>
          <option value="">{t(K + 'todos')}</option>{opcoes('jogo_slug').map(x => <option key={x} value={x}>{nomeVenda.get(x) || nomeDe(x)}</option>)}</select></label>
        <label>{t(K + 'c_pais')}<select value={filtro.pais} onChange={(e) => setFiltro(x => ({ ...x, pais: e.target.value }))}>
          <option value="">{t(K + 'todos')}</option>{opcoes('pais').map(x => <option key={x} value={x}>{pais(x)}</option>)}</select></label>
        <div role="group" aria-label={t('store.vp.periodo')}>
          {PERIODOS.map(n => <button key={n} type="button" aria-pressed={dias === n} onClick={() => setDias(n)}>{t('store.vp.dias', { n })}</button>)}
        </div>
      </div>
      {algumFiltro && <button type="button" className="lp-mini" onClick={() => setFiltro({ estudio: '', jogo: '', pais: '' })}>{t(K + 'limpar')}</button>}
      <AvisoSimulacao fonte={fonte} />
      {moedas.length > 1 && <p className="lp-nota">{t(K + 'moedas_separadas')}</p>}

      {aba === 'resumo' && <>
        <Kpis total={total} moeda={moeda} escopo="central" />
        <Caminho total={total} moeda={moeda} escopo="central" />
        <GraficoVendas key={[dias, fonte, moeda, filtro.estudio, filtro.jogo, filtro.pais].join('/')} dias={porDia(base, dias)} moeda={moeda} campo="ldi" />
        {chamariz.length > 0 && <div className="ex-chamariz"><b>{t(K + 'chamariz_titulo')}</b><ol>{chamariz.map(l => (
          <li key={l.chave}>{l.exemplo.jogo} · {l.exemplo.estudio} · {t(K + 'chamariz_linha', { n: l.vendas, v: $(l.bruto) })} · <Tendencia v={tendJogo(l)} /></li>
        ))}</ol><p className="lp-nota">{t(K + 'chamariz_ajuda')}</p></div>}
        <div className="ex-grade ex-grade--2">
          <div className="ex-grade"><h2 className="ls-titulo">{t(K + 'top_jogos')}</h2>
            <Tabela linhas={porJogo} limite={5} onLinha={(l) => alternar('jogo', l.chave)} colunas={[colJogo, vendasCol, dinheiroCol('bruto', 'bruto', 'c_bruto'), colTend(antesJogo)]} /></div>
          <div className="ex-grade"><h2 className="ls-titulo">{t(K + 'top_estudios')}</h2>
            <Tabela linhas={porEstudio} limite={5} onLinha={(l) => alternar('estudio', l.chave)} colunas={[colEstudio, vendasCol, dinheiroCol('bruto', 'bruto', 'c_bruto'), dinheiroCol('ldi', 'ldi', 'c_ldi')]} /></div>
          <div className="ex-grade"><h2 className="ls-titulo">{t(K + 'top_paises')}</h2>
            <Tabela linhas={porPais} limite={5} onLinha={(l) => alternar('pais', l.chave)} colunas={[colPais, vendasCol, dinheiroCol('bruto', 'bruto', 'c_bruto'), dinheiroCol('imposto', 'imposto', 'c_imposto')]} /></div>
          <GraficoHoras horas={porHora(atual)} />
        </div>
      </>}
      {aba === 'vendas' && <TabelaVendas vendas={atual} escopo="central" />}
      {aba === 'estudios' && <Tabela linhas={porEstudio} onLinha={(l) => alternar('estudio', l.chave)} colunas={colunasEstudios} />}
      {aba === 'ranking' && <><p className="lp-nota">{t(K + 'ranking_ajuda')}</p><Tabela linhas={porJogo} onLinha={(l) => alternar('jogo', l.chave)} colunas={colunasJogos} /></>}
      {aba === 'paises' && <div className="ex-grade ex-grade--2">
        <Tabela linhas={porPais} onLinha={(l) => alternar('pais', l.chave)} colunas={colunasPaises} />
        <GraficoHoras horas={porHora(atual)} />
      </div>}
      <ComoCalculamos />
    </div>
  )
}

function Convite({ demo, inicial, onConvidado }) {
  const { t } = useLanguage()
  const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  const [f, setF] = useState({ email: inicial?.email || '', estudio: inicial?.estudio || '', slug: slug(inicial?.estudio), comissao: '10' })
  const [msg, setMsg] = useState('')
  const enviar = async (e) => {
    e.preventDefault()
    setMsg('')
    if (!demo) {
      const { error } = await supabase.rpc('store_convidar_parceiro', { p_email: f.email, p_estudio: f.estudio, p_slug: f.slug, p_comissao: Number(f.comissao) || 10 })
      if (error) { setMsg(t('store.central.convite.erro', { erro: t('store.segura.erro') })); return }
      onConvidado()
    }
    setMsg(t('store.central.convite.ok'))
    setF({ email: '', estudio: '', slug: '', comissao: '10' })
  }
  const muda = (k) => (e) => setF(x => ({ ...x, [k]: k === 'slug' ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') : e.target.value }))
  return (
    <form className="lp-form lp-convite" onSubmit={enviar}>
      <h2 className="ls-titulo">{t('store.central.convite.titulo')}</h2>
      <p className="lp-nota">{t('store.central.convite.texto')}</p>
      <div className="lp-linha">
        <Campo rotulo={t('store.central.convite.email')}><input type="email" required value={f.email} onChange={muda('email')} autoComplete="off" /></Campo>
        <Campo rotulo={t('store.central.convite.estudio')}><input required value={f.estudio} onChange={muda('estudio')} /></Campo>
      </div>
      <div className="lp-linha">
        <Campo rotulo={t('store.central.convite.slug')}><input required value={f.slug} onChange={muda('slug')} pattern="[a-z0-9][a-z0-9-]{1,40}" /></Campo>
        <Campo rotulo={t('store.central.convite.comissao')}><input type="number" min="0" max="50" value={f.comissao} onChange={muda('comissao')} /></Campo>
      </div>
      {msg && <p className="lp-msg" role="status">{msg}</p>}
      <div className="lp-form__acoes"><button type="submit" className="if-btn if-btn--primary">{t('store.central.convite.enviar')}</button></div>
    </form>
  )
}
