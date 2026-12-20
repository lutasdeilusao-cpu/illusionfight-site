import { useLayoutEffect, useRef, useState } from 'react'
// Peças dos dois painéis (criador e central): números grandes, gráfico de
// visitas por dia, tabela por jogo e abas que rolam de lado no celular.
import { useLanguage } from '../../context/LanguageContext'
import { formatarPreco } from './loja'

export function Abas({ abas, atual, onTrocar, rotulo }) {
  return (
    <div className="lp-abas" role="tablist" aria-label={rotulo}>
      {abas.map(([id, texto]) => (
        <button key={id} type="button" role="tab" aria-selected={atual === id} className={`lp-aba${atual === id ? ' is-on' : ''}`} onClick={() => onTrocar(id)}>
          {texto}
        </button>
      ))}
    </div>
  )
}

export function Kpi({ rotulo, valor, detalhe, tom = '' }) {
  return (
    <div className={`lp-kpi${tom ? ` lp-kpi--${tom}` : ''}`}>
      <span className="lp-kpi__rotulo">{rotulo}</span>
      <b className="lp-kpi__valor">{valor}</b>
      {detalhe && <span className="lp-kpi__detalhe">{detalhe}</span>}
    </div>
  )
}

// A RPC só traz datas com eventos. Complete o calendário no mesmo fuso de store_resumo.
function calendario(dados, periodo) {
  const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
  const fim = Date.parse(hoje)
  const mapa = new Map(dados.map(d => [d.dia, d]))
  return Array.from({ length: periodo }, (_, i) => {
    const dia = new Date(fim - (periodo - 1 - i) * 86400000).toISOString().slice(0, 10)
    return mapa.get(dia) || { dia, visitas: 0, cliques: 0 }
  })
}

export function GraficoDias({ dados, titulo, periodo }) {
  const { locale, t } = useLanguage()
  const rolagem = useRef(null)
  const [selecao, selecionar] = useState(null)
  const dias = calendario(dados, periodo)
  const ativo = dias.find(d => d.dia === selecao) || dias.findLast(d => d.visitas || d.cliques) || dias.at(-1)
  const pico = Math.max(1, ...dias.flatMap(d => [d.visitas, d.cliques]))
  const unidade = 10 ** Math.max(0, Math.floor(Math.log10(pico / 4)))
  const passo = Math.ceil(pico / (4 * unidade)) * unidade
  const mes = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
  const fmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', timeZone: 'UTC' })
  const data = d => fmt.format(new Date(d.dia))
  const visitas = t('store.central.kpi.visitas')
  const interacoes = t('store.criador.resumo.interacoes')
  const descricao = d => [data(d), visitas, d.visitas, interacoes, d.cliques].join(' · ')
  useLayoutEffect(() => {
    const el = rolagem.current
    el.scrollLeft = el.scrollWidth
  }, [periodo])
  return (
    <figure className="lp-grafico">
      <figcaption>
        <strong>{titulo}</strong>
        <div className="lp-grafico__legenda">
          <time dateTime={ativo.dia}>{data(ativo)}</time>
          <span>{visitas} <b>{ativo.visitas.toLocaleString(locale)}</b></span>
          <span>{interacoes} <b>{ativo.cliques.toLocaleString(locale)}</b></span>
        </div>
      </figcaption>
      <div className="lp-grafico__quadro">
        <div className="lp-grafico__escala" aria-hidden="true">
          {[4, 3, 2, 1, 0].map(n => <span key={n}>{(n * passo).toLocaleString(locale)}</span>)}
        </div>
        <div className="lp-grafico__rolagem" ref={rolagem}>
          <div className="lp-grafico__barras" style={{ '--dias': periodo }}>
            {dias.map(d => (
              <button type="button" key={d.dia} aria-label={descricao(d)} aria-pressed={ativo === d}
                onFocus={() => selecionar(d.dia)} onClick={() => selecionar(d.dia)}
                onPointerEnter={e => { if (e.pointerType === 'mouse') selecionar(d.dia) }}>
                <span className="lp-grafico__par" aria-hidden="true">
                  {[d.visitas, d.cliques].map((n, i) => <i key={i} className={n ? '' : 'vazio'}
                    style={{ '--h': (n / (passo * 4)) * 100 + '%' }} />)}
                </span>
                <small>{d.dia.slice(-2)}</small>
                {d.dia.endsWith('-01') && <em>{mes.format(new Date(d.dia))}</em>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </figure>
  )
}

export const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1).replace('.', ',')}%` : '0%')
export const dinheiro = (c, locale, moeda = 'BRL') => formatarPreco(c || 0, locale, moeda)

export function TabelaPorJogo({ linhas, nomeDe, extra }) {
  const { t } = useLanguage()
  if (!linhas.length) return <p className="lp-vazio">{t('store.central.sem_dados')}</p>
  return (
    <div className="lp-tabela-rola">
      <table className="lp-tabela">
        <thead>
          <tr>
            <th>{t('store.central.tabela.jogo')}</th>
            <th>{t('store.central.tabela.visitas')}</th>
            <th>{t('store.central.tabela.trailer')}</th>
            <th>{t('store.central.tabela.desejos')}</th>
            <th>{t('store.central.tabela.comprar')}</th>
            <th>{t('store.central.tabela.jogar')}</th>
            {extra && <th>{extra.titulo}</th>}
          </tr>
        </thead>
        <tbody>
          {linhas.map(l => (
            <tr key={l.jogo_slug}>
              <th scope="row">{nomeDe(l.jogo_slug)}</th>
              <td>{l.visitas}</td>
              <td>{l.trailer}</td>
              <td>{l.desejos}</td>
              <td>{l.comprar}</td>
              <td>{l.jogar}</td>
              {extra && <td>{extra.valor(l)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
