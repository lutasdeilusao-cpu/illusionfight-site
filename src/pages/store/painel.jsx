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

export function GraficoDias({ dados, titulo }) {
  const { locale } = useLanguage()
  const max = Math.max(1, ...dados.map(d => d.visitas))
  const fmt = new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
  return (
    <figure className="lp-grafico">
      <figcaption className="lp-grafico__titulo">{titulo}</figcaption>
      <div className="lp-grafico__barras" role="img" aria-label={titulo}>
        {dados.map(d => (
          <span key={d.dia} className="lp-grafico__dia" title={`${fmt.format(new Date(d.dia))}: ${d.visitas}`}>
            <span className="lp-grafico__barra" style={{ '--h': `${Math.round((d.visitas / max) * 100)}%` }} />
            <span className="lp-grafico__barra lp-grafico__barra--clique" style={{ '--h': `${Math.round((d.cliques / max) * 100)}%` }} />
          </span>
        ))}
      </div>
      {dados.length > 0 && (
        <div className="lp-grafico__eixo"><span>{fmt.format(new Date(dados[0].dia))}</span><span>{fmt.format(new Date(dados[dados.length - 1].dia))}</span></div>
      )}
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
