import { useEffect, useMemo, useState, useRef } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { usePedidosAoVivo } from './creem'
import { JOGOS_LDI, JOGOS_PARCEIROS } from './catalogo'
import { capaDoJogo, logoDoJogo, formatarPreco } from './loja'
import { Kpi } from './painel'
import './VendasParceiro.css'

const locais = new Map([...JOGOS_LDI, ...JOGOS_PARCEIROS].map(j => [j.slug, j]))

export function Miniatura({ jogo }) {
  const { locale } = useLanguage()
  const [falhou, setFalhou] = useState(false)
  const dados = locais.get(jogo?.slug) || jogo?.dados || {}
  const capa = capaDoJogo(dados)
  const logo = logoDoJogo(dados, locale)
  return <span className="vp-art" aria-hidden="true">
    {capa && !falhou ? <>
      <img src={capa} alt="" loading="lazy" onError={() => setFalhou(true)} />
      {logo && <img className="vp-logo" src={logo} alt="" />}
    </> : (dados.nome || jogo?.slug || '').slice(0,2).toUpperCase()}
  </span>
}

const zona = 'America/Sao_Paulo'
const calendario = new Intl.DateTimeFormat('sv-SE', { timeZone: zona })
const diaDe = data => calendario.format(new Date(data))
const diaMs = 86400000
const totais = () => ({ vendas: 0, bruto: 0, parte: 0 })
function somar(total, pedido) {
  total.vendas++
  total.bruto += pedido.bruto_centavos
  total.parte += pedido.parceiro_centavos
}

function calcular(jogos, pedidos, hoje, periodo, filtro, modo, moeda) {
  const fim = Date.parse(hoje)
  const dias = Array.from({ length: periodo }, (_, i) => ({
    dia: new Date(fim - (periodo - 1 - i) * diaMs).toISOString().slice(0, 10),
    ...totais(), segmentos: new Map(),
  }))
  const porDia = new Map(dias.map(d => [d.dia, d]))
  const catalogo = new Map()
  const incluir = (slug, nome, registro) => {
    if (!catalogo.has(slug)) catalogo.set(slug, { slug, registro: registro || { slug }, nome: nome || slug, cor: catalogo.size % 8, ...totais() })
  }
  jogos.forEach(j => incluir(j.slug, j.dados?.nome, j))
  const total = totais()
  const lista = []
  for (const p of pedidos) {
    incluir(p.jogo_slug)
    const d = porDia.get(diaDe(p.criado_em))
    if (!d || p.modo !== modo || p.moeda !== moeda) continue
    const jogo = catalogo.get(p.jogo_slug)
    if (p.status === 'pago') somar(jogo, p)
    if (filtro && filtro !== p.jogo_slug) continue
    lista.push(p)
    if (p.status !== 'pago') continue
    somar(total, p)
    somar(d, p)
    d.segmentos.set(jogo, (d.segmentos.get(jogo) || 0) + 1)
  }
  // A ordem das cores se mantém entre dias mesmo quando muda o primeiro jogo vendido.
  dias.forEach(d => { d.segmentos = new Map([...d.segmentos].sort(([a], [b]) => a.cor - b.cor)) })
  const ranking = [...catalogo.values()].sort((a, b) => b.vendas - a.vendas || a.nome.localeCompare(b.nome))
  return { dias, ranking, total, lista, catalogo }
}

function Grafico({ dias, dinheiro, locale }) {
  const { t } = useLanguage()
  const scroll = useRef(null)
  useEffect(() => { scroll.current.scrollLeft = scroll.current.scrollWidth }, [dias.length])
  const [selecao, selecionar] = useState(null)
  const ativo = dias.find(d => d.dia === selecao) || dias.findLast(d => d.vendas) || dias.at(-1)
  const passo = Math.max(1, Math.ceil(Math.max(...dias.map(d => d.vendas)) / 4))
  const max = passo * 4
  const fmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
  const data = d => fmt.format(new Date(d.dia))
  const detalhe = d => [data(d), ...Array.from(d.segmentos, ([j, n]) => j.nome + ' · ' + n), dinheiro(d.parte)].join(' | ')
  return <figure className="vp-chart">
    <figcaption>
      <h2>{t('store.vp.dia')}</h2>
      <span>{ativo === dias.at(-1) ? t('store.vp.hoje') : data(ativo)} · {t('store.criador.resumo.vendas')} {ativo.vendas} · <b>{dinheiro(ativo.parte)}</b></span>
    </figcaption>
    <div className="vp-scroll" ref={scroll}>
      <div className={'vp-plot vp-p' + dias.length}>
        <div className="vp-axis" aria-hidden="true">{[4,3,2,1,0].map(n => <span key={n}>{n * passo}</span>)}</div>
        <div className="vp-bars">
          {dias.map((d, i) => {
            let topo = max
            return <button type="button" key={d.dia} aria-label={detalhe(d)} title={detalhe(d)}
              aria-pressed={ativo === d} onFocus={() => selecionar(d.dia)} onClick={() => selecionar(d.dia)}
              onPointerEnter={e => { if (e.pointerType === 'mouse') selecionar(d.dia) }}>
              <svg viewBox={'0 0 20 ' + max} preserveAspectRatio="none" aria-hidden="true">
                {Array.from(d.segmentos, ([j, n]) => {
                  topo -= n
                  return <rect key={j.slug} className={'vp-c' + j.cor} width="20" height={n} y={topo} />
                })}
              </svg>
              {(!d.vendas) && <i />}
              {(i === dias.length - 1 || (i % (dias.length === 7 ? 1 : dias.length === 30 ? 5 : 10) === 0)) && <small>{data(d)}</small>}
            </button>
          })}
        </div>
      </div>
    </div>
    <div className="vp-detail">
      {Array.from(ativo.segmentos, ([j, n]) => <span key={j.slug}><i className={'vp-dot vp-c'+j.cor} />{j.nome} · {n}</span>)}
      {!ativo.vendas && <span>{t('store.vp.vendas')} · 0</span>}
    </div>
  </figure>
}

export default function VendasParceiro({ userId, jogos, parte }) {
  const { t, locale } = useLanguage()
  const [hoje, setHoje] = useState(() => diaDe(Date.now()))
  useEffect(() => {
    const timer = setInterval(() => setHoje(diaDe(Date.now())), 60000)
    return () => clearInterval(timer)
  }, [])
  const inicio = new Date(Date.parse(hoje) - 89 * diaMs).toISOString().slice(0,10) + 'T00:00:00-03:00'
  const { pedidos, erro, carregando, tentar } = usePedidosAoVivo(userId, inicio)
  const [periodo, setPeriodo] = useState(30)
  const [filtro, setFiltro] = useState('')
  const [ambiente, setAmbiente] = useState('')
  const [codigo, setCodigo] = useState('')
  const [limite, setLimite] = useState(20)
  const modo = ambiente || (pedidos.some(p => p.modo === 'real') ? 'real' : 'teste')
  const moedas = [...new Set(pedidos.filter(p => p.modo === modo).map(p => p.moeda))].sort()
  const moeda = moedas.includes(codigo) ? codigo : moedas[0] || 'USD'
  const dinheiro = v => formatarPreco(v, locale, moeda)
  const { dias, ranking, total, lista, catalogo } = useMemo(
    () => calcular(jogos, pedidos, hoje, periodo, filtro, modo, moeda),
    [jogos, pedidos, hoje, periodo, filtro, modo, moeda])
  const mudar = setter => e => { setter(e.target.value); setLimite(20) }
  const chave = 'store.criador.ao_vivo.'
  if (carregando) return <p role="status">{t('store.criador.carregando')}</p>
  if (erro) return <p role="alert">{t('store.vp.erro')} <button onClick={tentar}>{t('store.vp.tentar')}</button></p>
  return <div className="vp">
    <div className="vp-tools">
      {filtro && <Miniatura jogo={catalogo.get(filtro)?.registro} />}
      <label>{t(chave+'jogo')}
        <select value={filtro} onChange={mudar(setFiltro)}>
          <option value="">{t('store.vp.todos')} ({ranking.length})</option>
          {ranking.map(j => <option key={j.slug} value={j.slug}>{j.nome}</option>)}
        </select>
      </label>
      <label>{t('store.vp.ambiente')}
        <select value={modo} onChange={mudar(setAmbiente)}>
          {['real','teste'].map(m => <option key={m} value={m}>{t('store.vp.'+m)}</option>)}
        </select>
      </label>
      {moedas.length > 1 && <label>{t('store.vp.moeda')}<select value={moeda} onChange={mudar(setCodigo)}>
        {moedas.map(m => <option key={m}>{m}</option>)}
      </select></label>}
      <div role="group" aria-label={t('store.vp.periodo')}>
        {[7,30,90].map(n => <button key={n} type="button" aria-pressed={periodo===n}
          onClick={() => { setPeriodo(n); setLimite(20) }}>{t('store.vp.dias',{n})}</button>)}
      </div>
    </div>
    <div className="lp-kpis">
      <Kpi rotulo={t('store.vp.vendas')} valor={total.vendas} />
      <Kpi rotulo={t('store.vp.bruto')} valor={dinheiro(total.bruto)} />
      <Kpi rotulo={t('store.criador.resumo.sua_parte')} valor={dinheiro(total.parte)} tom="ok" />
      <Kpi rotulo={t('store.vp.media')} valor={dinheiro(total.vendas ? Math.round(total.bruto / total.vendas) : 0)} />
    </div>
    {modo === 'teste' && <p className="vp-warning">{t('store.vp.aviso')}</p>}
    <Grafico key={[periodo,filtro,modo,moeda].join('/')} dias={dias} dinheiro={dinheiro} locale={locale} />
    <h2 className="ls-titulo">{t('store.vp.jogos')}</h2>
    <div className="vp-ranking">
      <div><span>{t(chave+'jogo')}</span><span>{t('store.criador.resumo.vendas')}</span><span>{t('store.vp.bruto')}</span><span>{t(chave+'sua_parte')}</span></div>
      {ranking.map(j => <button type="button" key={j.slug} aria-pressed={filtro===j.slug}
        onClick={() => { setFiltro(filtro===j.slug?'':j.slug); setLimite(20) }}>
        <span className="vp-name"><Miniatura jogo={j.registro} /><span><i className={'vp-dot vp-c'+j.cor} />{j.nome}</span></span><span>{j.vendas}</span><span>{dinheiro(j.bruto)}</span><b>{dinheiro(j.parte)}</b>
      </button>)}
    </div>
    <p className="lp-nota">{t('store.criador.resumo.regra', { pct: parte })}</p>
    <h2 className="ls-titulo">{t(chave+'titulo')}</h2>
    {lista.length ? <div className="lp-tabela-rola"><table className="lp-tabela">
      <thead><tr>{['quando','jogo','bruto','taxa','sua_parte','status'].map(k => <th key={k}>{t(chave+k)}</th>)}</tr></thead>
      <tbody>{lista.slice(0,limite).map(p => <tr key={p.id}>
        <td>{new Date(p.criado_em).toLocaleString(locale,{timeZone:zona})}</td>
        <td><span className="vp-name"><Miniatura jogo={catalogo.get(p.jogo_slug).registro} />{catalogo.get(p.jogo_slug).nome}</span></td><td>{dinheiro(p.bruto_centavos)}</td>
        <td>−{dinheiro(p.taxa_centavos)}</td><td>{dinheiro(p.parceiro_centavos)}</td>
        <td>{t(chave+'st_'+p.status)}</td>
      </tr>)}</tbody>
    </table></div> : <p className="lp-vazio">{t('store.vp.vazio')}</p>}
    {lista.length > limite && <button className="if-btn if-btn--ghost" onClick={() => setLimite(limite+20)}>{t('store.vp.mais')}</button>}
  </div>
}
