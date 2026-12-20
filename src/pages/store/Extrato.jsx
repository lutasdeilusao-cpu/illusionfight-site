// Peças do extrato de vendas, usadas pela Central (admin), pelo painel do
// estúdio e pela área do creator: números, "para onde foi cada centavo",
// gráficos por dia e por hora, tabelas ordenáveis e a venda aberta centavo a centavo.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { formatarPreco } from './loja'
import { Kpi } from './painel'
import { DIAS_PARA_SACAR, FONTES, disponivelEm, paraCsv, taxaSaque } from './financeiro'
import './VendasParceiro.css'

const K = 'store.extrato.'
const ZONA = 'America/Sao_Paulo'

export function useFormatos() {
  const { t, locale } = useLanguage()
  return useMemo(() => {
    const regioes = new Intl.DisplayNames([locale], { type: 'region' })
    return {
      t, locale,
      dinheiro: (v, moeda) => formatarPreco(v || 0, locale, moeda || 'USD'),
      pct: (x) => `${(x * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}%`,
      pais: (c) => { try { return c ? regioes.of(c) : '—' } catch { return c } },
      quando: (d) => new Date(d).toLocaleString(locale, { timeZone: ZONA, dateStyle: 'short', timeStyle: 'short' }),
      data: (d) => new Date(d).toLocaleDateString(locale, { timeZone: ZONA, dateStyle: 'medium' }),
      meio: (v) => t(`${K}meio_${v.provedor}_${v.meio}`),
      status: (s) => t('store.criador.ao_vivo.st_' + s),
    }
  }, [t, locale])
}

/** Seletor de origem dos dados: simulação do beta, pedidos de teste ou produção. */
export function SeletorFonte({ valor, onTrocar }) {
  const { t } = useLanguage()
  return (
    <label>{t(K + 'fonte')}
      <select value={valor} onChange={(e) => onTrocar(e.target.value)}>
        {['simulacao', 'teste', 'real'].map(f => <option key={f} value={f}>{t(K + 'fonte_' + f)}</option>)}
      </select>
    </label>
  )
}

export function AvisoSimulacao({ fonte }) {
  const { t } = useLanguage()
  if (fonte === 'real') return null
  return <p className="vp-warning ex-aviso">{t(K + (fonte === 'simulacao' ? 'aviso_simulacao' : 'aviso_teste'))}</p>
}

/** Como cada número é calculado, com os links das fontes oficiais. */
export function ComoCalculamos() {
  const { t } = useLanguage()
  return (
    <details className="ex-regras">
      <summary>{t(K + 'regras_titulo')}</summary>
      <ul>{['creem', 'stripe', 'imposto', 'divisao', 'creator', 'saque'].map(r => <li key={r}>{t(K + 'regra_' + r, { dias: DIAS_PARA_SACAR })}</li>)}</ul>
      <p>{t(K + 'fontes')}: {FONTES.map((f, i) => <Fragment key={f.id}>{i ? ' · ' : ''}<a href={f.url} target="_blank" rel="noopener noreferrer" className="ls-link">{t(K + 'fonte_link_' + f.id)}</a></Fragment>)}</p>
    </details>
  )
}

export function Kpis({ total, moeda, escopo }) {
  const { t, dinheiro } = useFormatos()
  const $ = (v) => dinheiro(v, moeda)
  const ticket = total.vendas ? Math.round(total.bruto / total.vendas) : 0
  const reemb = total.reembolsos ? t(K + 'reembolsos', { n: total.reembolsos }) : null
  if (escopo === 'creator') return (
    <div className="lp-kpis">
      <Kpi rotulo={t(K + 'k_vendas')} valor={total.vendas} detalhe={reemb} />
      <Kpi rotulo={t(K + 'k_bruto')} valor={$(total.bruto)} />
      <Kpi rotulo={t(K + 'k_voce_creator')} valor={$(total.creator)} tom="ok" />
      <Kpi rotulo={t(K + 'k_por_venda')} valor={$(total.vendas ? Math.round(total.creator / total.vendas) : 0)} />
    </div>
  )
  const dev = escopo === 'dev'
  return (
    <div className="lp-kpis lp-kpis--8">
      <Kpi rotulo={t(K + 'k_vendas')} valor={total.vendas.toLocaleString()} detalhe={reemb} />
      <Kpi rotulo={t(K + 'k_bruto')} valor={$(total.bruto)} detalhe={t(K + 'k_ticket', { v: $(ticket) })} />
      <Kpi rotulo={t(K + 'k_imposto')} valor={'−' + $(total.imposto)} />
      <Kpi rotulo={t(K + 'k_taxa')} valor={'−' + $(total.taxa)} />
      <Kpi rotulo={t(K + 'k_ldi')} valor={(dev ? '−' : '') + $(total.ldi)} tom={dev ? '' : 'ok'} />
      <Kpi rotulo={t(K + 'k_creator')} valor={(dev ? '−' : '') + $(total.creator)} detalhe={t(K + 'k_via_creator', { n: total.viaCreator })} />
      <Kpi rotulo={t(K + (dev ? 'k_voce' : 'k_estudios'))} valor={$(total.parceiro)} tom={dev ? 'ok' : ''} />
      <Kpi rotulo={t(K + 'k_liquido')} valor={$(total.liquido)} detalhe={t(K + 'k_liquido_detalhe')} />
    </div>
  )
}

/** Barra empilhada: do total pago pelos clientes, quanto foi para cada lugar. */
export function Caminho({ total, moeda, escopo }) {
  const { t, dinheiro, pct } = useFormatos()
  const fatias = escopo === 'creator'
    ? [['imposto', total.imposto, 'p_imposto'], ['taxa', total.taxa, 'p_taxa'], ['creator', total.creator, 'p_voce'], ['parceiro', total.ldi + total.parceiro, 'p_resto']]
    : [['imposto', total.imposto, 'p_imposto'], ['taxa', total.taxa, 'p_taxa'], ['ldi', total.ldi, 'p_ldi'], ['creator', total.creator, 'p_creator'],
      ['parceiro', total.parceiro, escopo === 'dev' ? 'p_voce' : 'p_estudio']]
  if (!total.bruto) return null
  return (
    <figure className="ex-caminho">
      <figcaption><b>{t(K + 'caminho_titulo')}</b><span>{t(K + 'caminho_sub', { v: dinheiro(total.bruto, moeda) })}</span></figcaption>
      <div className="ex-caminho__barra" aria-hidden="true">
        {fatias.map(([id, v]) => v > 0 && <i key={id} className={'ex-f-' + id} style={{ '--p': (v / total.bruto) * 100 + '%' }} />)}
      </div>
      <ul>
        {fatias.map(([id, v, rotulo]) => (
          <li key={id}><i className={'ex-f-' + id} /><span>{t(K + rotulo)}</span><b>{dinheiro(v, moeda)}</b><small>{pct(v / total.bruto)}</small></li>
        ))}
      </ul>
    </figure>
  )
}

/** Vendas por dia: barra do valor pago, com o detalhe do dia escolhido. */
export function GraficoVendas({ dias, moeda, campo = 'parceiro', titulo }) {
  const { t, dinheiro, locale } = useFormatos()
  const rolagem = useRef(null)
  const [selecao, selecionar] = useState(null)
  useEffect(() => { rolagem.current.scrollLeft = rolagem.current.scrollWidth }, [dias.length])
  const ativo = dias.find(d => d.dia === selecao) || dias.findLast(d => d.vendas) || dias.at(-1)
  const max = Math.max(1, ...dias.map(d => d.bruto))
  const fmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
  const data = (d) => fmt.format(new Date(d.dia))
  const passo = dias.length <= 7 ? 1 : dias.length <= 30 ? 5 : 10
  const rotuloCampo = t(K + 'campo_' + campo)
  return (
    <figure className="vp-chart">
      <figcaption>
        <h2>{titulo || t(K + 'por_dia')}</h2>
        <span>{data(ativo)} · {t(K + 'k_vendas')} {ativo.vendas} · {dinheiro(ativo.bruto, moeda)} · {rotuloCampo} <b>{dinheiro(ativo[campo], moeda)}</b></span>
      </figcaption>
      <div className="vp-scroll" ref={rolagem}>
        <div className={'vp-plot vp-p' + dias.length}>
          <div className="vp-axis" aria-hidden="true">{[4, 3, 2, 1, 0].map(n => <span key={n}>{n ? dinheiro(Math.round(max * n / 4), moeda).replace(/[,.]\d\d(?!\d)/, '') : ''}</span>)}</div>
          <div className="vp-bars ex-barras">
            {dias.map((d, i) => (
              <button type="button" key={d.dia} aria-pressed={ativo === d} aria-label={`${data(d)} · ${d.vendas} · ${dinheiro(d.bruto, moeda)}`}
                onFocus={() => selecionar(d.dia)} onClick={() => selecionar(d.dia)}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') selecionar(d.dia) }}>
                <span className="ex-barra" style={{ '--h': (d.bruto / max) * 100 + '%', '--c': d.bruto ? (d[campo] / d.bruto) * 100 + '%' : '0%' }} />
                {!d.vendas && <i />}
                {(i === dias.length - 1 || i % passo === 0) && <small>{data(d)}</small>}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="vp-detail"><span><i className="vp-dot ex-f-bruto" />{t(K + 'k_bruto')}</span><span><i className={'vp-dot ex-f-' + campo} />{rotuloCampo}</span></div>
    </figure>
  )
}

/** Vendas por hora do dia (Brasília): ajuda a escolher horário de anúncio. */
export function GraficoHoras({ horas }) {
  const { t } = useFormatos()
  const max = Math.max(1, ...horas.map(h => h.vendas))
  const pico = horas.reduce((a, h) => (h.vendas > a.vendas ? h : a), horas[0])
  return (
    <figure className="ex-horas">
      <figcaption><b>{t(K + 'por_hora')}</b><span>{t(K + 'pico', { h: String(pico.hora).padStart(2, '0') })}</span></figcaption>
      <div className="ex-horas__barras">
        {horas.map(h => <span key={h.hora} title={`${h.hora}h · ${h.vendas}`} style={{ '--h': (h.vendas / max) * 100 + '%' }}><i /><small>{h.hora % 3 === 0 ? h.hora : ''}</small></span>)}
      </div>
    </figure>
  )
}

/**
 * Tabela ordenável. colunas: [{ id, titulo, valor(l) -> número|texto, mostra?(l) -> nó }].
 * onLinha(l) torna a linha clicável (ex.: filtrar por aquele jogo).
 */
export function Tabela({ linhas, colunas, ordem: ordemInicial, onLinha, limite = 0, vazio }) {
  const { t } = useFormatos()
  const [ordem, setOrdem] = useState(ordemInicial || { id: colunas[1]?.id, desc: true })
  const [mostrar, setMostrar] = useState(limite || 25)
  const col = colunas.find(c => c.id === ordem.id) || colunas[0]
  const ordenadas = useMemo(() => [...linhas].sort((a, b) => {
    const x = col.valor(a), y = col.valor(b)
    const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    return ordem.desc ? -r : r
  }), [linhas, col, ordem.desc])
  if (!linhas.length) return <p className="lp-vazio">{vazio || t('store.central.sem_dados')}</p>
  return (
    <>
      <div className="lp-tabela-rola">
        <table className="lp-tabela ex-tabela">
          <thead><tr>{colunas.map(c => (
            <th key={c.id} aria-sort={c.id === ordem.id ? (ordem.desc ? 'descending' : 'ascending') : undefined}>
              <button type="button" onClick={() => setOrdem(o => ({ id: c.id, desc: o.id === c.id ? !o.desc : true }))}>{c.titulo}</button>
            </th>
          ))}</tr></thead>
          <tbody>{ordenadas.slice(0, mostrar).map((l, i) => (
            <tr key={l.chave ?? i} className={onLinha ? 'ex-clica' : ''} onClick={onLinha ? () => onLinha(l) : undefined}>
              {colunas.map((c, j) => j ? <td key={c.id}>{c.mostra ? c.mostra(l) : c.valor(l)}</td> : <th key={c.id} scope="row">{c.mostra ? c.mostra(l) : c.valor(l)}</th>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {!limite && ordenadas.length > mostrar && <button type="button" className="if-btn if-btn--ghost" onClick={() => setMostrar(n => n + 25)}>{t(K + 'mais')}</button>}
    </>
  )
}

/** Uma venda aberta: do valor pago até a parte de cada um. */
export function DetalheVenda({ v, escopo }) {
  const f = useFormatos()
  const { t } = f
  const $ = (x) => f.dinheiro(x, v.moeda)
  const linhas = [[t(K + 'd_pagou'), $(v.bruto), 'forte']]
  const impostoTexto = !v.imposto ? t(K + 'd_imposto_zero', { pais: f.pais(v.pais) })
    : v.provedor === 'stripe' ? t(K + 'd_imposto_br', { pct: f.pct(v.aliquota) })
      : t(K + 'd_imposto_mor', { pais: f.pais(v.pais), pct: f.pct(v.aliquota) })
  linhas.push([impostoTexto, '−' + $(v.imposto)])
  v.taxas.forEach(x => linhas.push([t(K + 'd_taxa_' + x.k, { prov: v.provedor === 'stripe' ? 'Stripe' : 'Creem', pct: x.pct ? f.pct(x.pct) : '' }), '−' + $(x.v)]))
  linhas.push([t(K + 'd_liquido'), $(v.liquido), 'forte'])
  if (escopo === 'creator') {
    linhas.push([t(K + 'd_voce_creator', { pct: v.creatorPct }), $(v.creator), 'ok'])
    linhas.push([t(K + 'd_resto'), $(v.liquido - v.creator)])
  } else {
    linhas.push([t(K + 'd_ldi', { pct: v.comissao }) + (v.cLdi ? ' ' + t(K + 'd_menos_creator', { v: $(v.cLdi) }) : ''), $(v.ldi), escopo === 'central' ? 'ok' : ''])
    if (v.creator) linhas.push([t(K + 'd_creator', { nome: v.creatorNome || t(K + 'creator'), pct: v.creatorPct, dev: $(v.cDev), ldi: $(v.cLdi) }), $(v.creator)])
    linhas.push([(escopo === 'dev' ? t(K + 'd_voce') : t(K + 'd_estudio', { nome: v.estudio || '—' })) + (v.cDev ? ' ' + t(K + 'd_menos_creator', { v: $(v.cDev) }) : ''), $(v.parceiro), escopo === 'dev' ? 'ok' : ''])
  }
  return (
    <div className="ex-detalhe">
      <p className="ex-detalhe__topo">{f.quando(v.criado_em)} · {f.pais(v.pais)} · {f.meio(v)} · {f.status(v.status)}{v.simulada ? ' · ' + t(K + 'simulada') : ''}</p>
      <dl>{linhas.map(([rotulo, valor, tom], i) => <div key={i} className={tom ? 'is-' + tom : ''}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}</dl>
      {escopo !== 'creator' && v.status === 'pago' && <p className="lp-nota">{t(K + 'd_saque', { data: f.data(disponivelEm(v)) })}</p>}
      {v.status !== 'pago' && <p className="lp-nota">{t(K + 'd_devolvida')}</p>}
    </div>
  )
}

/** Todas as vendas, uma por linha, com a conta aberta ao clicar e planilha para baixar. */
export function TabelaVendas({ vendas, escopo }) {
  const f = useFormatos()
  const { t } = f
  const [aberta, setAberta] = useState(null)
  const [mostrar, setMostrar] = useState(25)
  const $ = (v, x) => f.dinheiro(x, v.moeda)
  const colunas = [
    { id: 'quando', titulo: t(K + 'c_quando'), valor: v => f.quando(v.criado_em) },
    { id: 'jogo', titulo: t(K + 'c_jogo'), valor: v => v.jogo },
    escopo === 'central' && { id: 'estudio', titulo: t(K + 'c_estudio'), valor: v => v.estudio || '—' },
    { id: 'pais', titulo: t(K + 'c_pais'), valor: v => f.pais(v.pais) },
    escopo !== 'creator' && { id: 'meio', titulo: t(K + 'c_meio'), valor: v => f.meio(v) },
    { id: 'bruto', titulo: t(K + 'c_bruto'), valor: v => $(v, v.bruto) },
    { id: 'imposto', titulo: t(K + 'c_imposto'), valor: v => $(v, v.imposto) },
    { id: 'taxa', titulo: t(K + 'c_taxa'), valor: v => $(v, v.taxa) },
    escopo !== 'creator' && { id: 'ldi', titulo: t(K + 'c_ldi'), valor: v => $(v, v.ldi) },
    escopo !== 'creator' && { id: 'creator', titulo: t(K + 'c_creator'), valor: v => (v.creator ? $(v, v.creator) : '—') },
    escopo === 'creator' && { id: 'pct', titulo: t(K + 'c_pct'), valor: v => v.creatorPct + '%' },
    { id: 'parte', titulo: t(K + (escopo === 'central' ? 'c_estudio_parte' : 'c_voce')), valor: v => $(v, escopo === 'creator' ? v.creator : v.parceiro) },
    { id: 'status', titulo: t(K + 'c_status'), valor: v => f.status(v.status) },
  ].filter(Boolean)
  const baixar = () => {
    const extra = [{ titulo: t(K + 'c_moeda'), valor: v => v.moeda }]
    const num = (x) => (x / 100).toFixed(2)
    const cols = colunas.map(c => (['bruto', 'imposto', 'taxa', 'ldi', 'creator', 'parte'].includes(c.id)
      ? { titulo: c.titulo, valor: v => num(c.id === 'parte' ? (escopo === 'creator' ? v.creator : v.parceiro) : v[c.id]) } : c))
    const blob = new Blob(['\ufeff' + paraCsv(vendas, [...cols, ...extra])], { type: 'text/csv;charset=utf-8' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'ldi-store-vendas.csv' })
    a.click(); URL.revokeObjectURL(a.href)
  }
  if (!vendas.length) return <p className="lp-vazio">{t('store.vp.vazio')}</p>
  return (
    <div className="ex-vendas">
      <div className="ex-vendas__topo">
        <p className="lp-nota">{t(K + 'vendas_ajuda', { n: vendas.length })}</p>
        <button type="button" className="lp-mini" onClick={baixar}>{t(K + 'baixar')}</button>
      </div>
      <div className="lp-tabela-rola">
        <table className="lp-tabela ex-tabela">
          <thead><tr>{colunas.map(c => <th key={c.id}>{c.titulo}</th>)}</tr></thead>
          <tbody>{vendas.slice(0, mostrar).map(v => (
            <Fragment key={v.id}>
              <tr className={'ex-clica' + (v.status !== 'pago' ? ' is-devolvida' : '')} aria-expanded={aberta === v.id} onClick={() => setAberta(aberta === v.id ? null : v.id)}>
                {colunas.map((c, i) => (i === 1 ? <th key={c.id} scope="row">{c.valor(v)}</th> : <td key={c.id}>{c.valor(v)}</td>))}
              </tr>
              {aberta === v.id && <tr className="ex-aberta"><td colSpan={colunas.length}><DetalheVenda v={v} escopo={escopo} /></td></tr>}
            </Fragment>
          ))}</tbody>
        </table>
      </div>
      {vendas.length > mostrar && <button type="button" className="if-btn if-btn--ghost" onClick={() => setMostrar(n => n + 50)}>{t(K + 'mais')}</button>}
    </div>
  )
}

/** Saldo do estúdio: o que já pode sacar, o que ainda vai liberar e a taxa do saque. */
export function Saldo({ vendas, moeda }) {
  const { t, dinheiro } = useFormatos()
  const agora = Date.now()
  const pagas = vendas.filter(v => v.status === 'pago' && v.moeda === moeda)
  const livre = pagas.filter(v => disponivelEm(v) <= agora).reduce((s, v) => s + v.parceiro, 0)
  const aLiberar = pagas.filter(v => disponivelEm(v) > agora).reduce((s, v) => s + v.parceiro, 0)
  const taxa = taxaSaque(livre, moeda)
  return (
    <div className="ex-saldo">
      <h2 className="ls-titulo">{t(K + 'saldo_titulo')}</h2>
      <dl>
        <div><dt>{t(K + 'saldo_livre')}</dt><dd className="is-ok">{dinheiro(livre, moeda)}</dd></div>
        <div><dt>{t(K + 'saldo_liberar')}</dt><dd>{dinheiro(aLiberar, moeda)}</dd></div>
        <div><dt>{t(K + 'saldo_taxa', { prov: moeda === 'BRL' ? 'Stripe' : 'Creem' })}</dt><dd>−{dinheiro(taxa, moeda)}</dd></div>
        <div><dt>{t(K + 'saldo_chega')}</dt><dd>{dinheiro(Math.max(0, livre - taxa), moeda)}</dd></div>
      </dl>
      <p className="lp-nota">{t(K + 'saldo_regra', { dias: DIAS_PARA_SACAR })}</p>
    </div>
  )
}
