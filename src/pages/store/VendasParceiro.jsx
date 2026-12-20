// Vendas do estúdio, centavo a centavo: quanto o cliente pagou, imposto, taxa
// do meio de pagamento, comissão da LDI, comissão do creator e o que sobra
// para o estúdio, venda a venda e somado. Enquanto a loja é beta, a fonte
// "Simulação" mostra vendas de exemplo calculadas com as regras públicas.
import { useEffect, useMemo, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { supabase } from '../../lib/supabase'
import { usePedidosAoVivo } from './creem'
import { JOGOS_LDI, JOGOS_PARCEIROS } from './catalogo'
import { capaDoJogo, logoDoJogo } from './loja'
import { agrupar, deBanco, hojeBrasilia, janela, naJanela, paraSimular, porDia, porHora, simular, somar, variacao } from './financeiro'
import { AvisoSimulacao, Caminho, ComoCalculamos, GraficoHoras, GraficoVendas, Kpis, Saldo, SeletorFonte, Tabela, TabelaVendas, useFormatos } from './Extrato'
import './VendasParceiro.css'

const locais = new Map([...JOGOS_LDI, ...JOGOS_PARCEIROS].map(j => [j.slug, j]))
const K = 'store.extrato.'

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

const diaMs = 86400000

/** Tendência contra o período anterior, em verde ou vermelho. */
export function Tendencia({ v }) {
  const { pct } = useFormatos()
  if (!Number.isFinite(v) || v === 0) return <span>—</span>
  return <span className={v > 0 ? 'ex-sobe' : 'ex-desce'}>{v > 0 ? '▲ ' : '▼ '}{pct(Math.abs(v))}</span>
}

export default function VendasParceiro({ userId, jogos, parte, parceiro, adminVendo }) {
  const f = useFormatos()
  const { t, dinheiro, pais } = f
  const inicio = useMemo(() => new Date(Date.parse(hojeBrasilia()) - 179 * diaMs).toISOString().slice(0, 10) + 'T00:00:00-03:00', [])
  const { pedidos, erro, carregando, tentar } = usePedidosAoVivo(userId, inicio)
  const [creators, setCreators] = useState(new Map())
  useEffect(() => {
    if (!userId) return
    supabase.rpc('store_dev_afiliados', { p_parceiro: adminVendo || null })
      .then(({ data }) => setCreators(new Map((data || []).map(a => [a.id, a.nome || a.email]))))
  }, [userId, adminVendo])
  const [periodo, setPeriodo] = useState(30)
  const [filtro, setFiltro] = useState('')
  const [escolhida, setFonte] = useState('')
  const [codigo, setCodigo] = useState('')
  const comissao = parceiro?.comissao_ldi ?? 100 - parte
  const nomes = useMemo(() => new Map(jogos.map(j => [j.slug, j.dados?.nome || j.slug])), [jogos])
  const nomeDe = (slug) => nomes.get(slug) || locais.get(slug)?.nome || slug
  const dadosDe = (slug) => jogos.find(j => j.slug === slug)?.dados

  const reais = useMemo(() => pedidos.map(p => deBanco(p, {
    comissaoDe: () => comissao, nomeDe: (s) => nomes.get(s) || s, estudioDe: () => parceiro?.estudio, creatorDe: (id) => creators.get(id),
  })), [pedidos, comissao, creators, parceiro, nomes])
  const simuladas = useMemo(() => simular(jogos.map(j => paraSimular({
    slug: j.slug, nome: j.dados?.nome, estudio: parceiro?.estudio, parceiro_id: parceiro?.user_id || 'estudio', comissao,
    preco: j.preco_centavos, moeda: j.moeda, regionais: locais.get(j.slug)?.precosRegionais,
  })), 180, 'dev' + (parceiro?.user_id || ''), { volume: 0.6 }), [jogos, parceiro, comissao])

  const fonte = escolhida || (reais.some(v => v.modo === 'real') ? 'real' : 'simulacao')
  const daFonte = fonte === 'simulacao' ? simuladas : reais.filter(v => v.modo === fonte)
  const moedas = [...new Set(daFonte.map(v => v.moeda))].sort()
  const moeda = moedas.includes(codigo) ? codigo : moedas.includes('USD') ? 'USD' : moedas[0] || 'USD'
  const base = daFonte.filter(v => v.moeda === moeda && (!filtro || v.jogo_slug === filtro))
  const atual = base.filter(v => naJanela(v, janela(periodo)))
  const antes = new Map(agrupar(base.filter(v => naJanela(v, janela(periodo, 1))), v => v.jogo_slug).map(g => [g.chave, g]))
  const total = somar(atual)
  const tendencia = (l) => variacao(l.vendas, antes.get(l.chave)?.vendas || 0)

  if (carregando) return <p role="status">{t('store.criador.carregando')}</p>
  if (erro) return <p role="alert">{t('store.vp.erro')} <button onClick={tentar}>{t('store.vp.tentar')}</button></p>
  const $ = (v) => dinheiro(v, moeda)
  return <div className="vp">
    <div className="vp-tools">
      {filtro && <Miniatura jogo={{ slug: filtro, dados: dadosDe(filtro) }} />}
      <label>{t('store.criador.ao_vivo.jogo')}
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">{t('store.vp.todos')} ({jogos.length})</option>
          {jogos.map(j => <option key={j.slug} value={j.slug}>{nomeDe(j.slug)}</option>)}
        </select>
      </label>
      <SeletorFonte valor={fonte} onTrocar={setFonte} />
      {moedas.length > 1 && <label>{t('store.vp.moeda')}<select value={moeda} onChange={(e) => setCodigo(e.target.value)}>
        {moedas.map(m => <option key={m}>{m}</option>)}
      </select></label>}
      <div role="group" aria-label={t('store.vp.periodo')}>
        {[7, 30, 90].map(n => <button key={n} type="button" aria-pressed={periodo === n} onClick={() => setPeriodo(n)}>{t('store.vp.dias', { n })}</button>)}
      </div>
    </div>
    <AvisoSimulacao fonte={fonte} />
    {moedas.length > 1 && <p className="lp-nota">{t(K + 'moedas_separadas')}</p>}
    <Kpis total={total} moeda={moeda} escopo="dev" />
    <Caminho total={total} moeda={moeda} escopo="dev" />
    <GraficoVendas key={[periodo, filtro, fonte, moeda].join('/')} dias={porDia(base, periodo)} moeda={moeda} campo="parceiro" />
    <Saldo vendas={daFonte} moeda={moeda} />
    <h2 className="ls-titulo">{t('store.vp.jogos')}</h2>
    <Tabela linhas={agrupar(atual, v => v.jogo_slug)} onLinha={(l) => setFiltro(filtro === l.chave ? '' : l.chave)} colunas={[
      { id: 'jogo', titulo: t(K + 'c_jogo'), valor: l => nomeDe(l.chave), mostra: l => <span className="vp-name"><Miniatura jogo={{ slug: l.chave, dados: dadosDe(l.chave) }} />{nomeDe(l.chave)}</span> },
      { id: 'vendas', titulo: t(K + 'k_vendas'), valor: l => l.vendas },
      { id: 'bruto', titulo: t(K + 'c_bruto'), valor: l => l.bruto, mostra: l => $(l.bruto) },
      { id: 'imposto', titulo: t(K + 'c_imposto'), valor: l => l.imposto, mostra: l => $(l.imposto) },
      { id: 'taxa', titulo: t(K + 'c_taxa'), valor: l => l.taxa, mostra: l => $(l.taxa) },
      { id: 'ldi', titulo: t(K + 'c_ldi'), valor: l => l.ldi, mostra: l => $(l.ldi) },
      { id: 'creator', titulo: t(K + 'c_creator'), valor: l => l.creator, mostra: l => $(l.creator) },
      { id: 'voce', titulo: t(K + 'c_voce'), valor: l => l.parceiro, mostra: l => <b>{$(l.parceiro)}</b> },
      { id: 'tend', titulo: t(K + 'c_tendencia'), valor: tendencia, mostra: l => <Tendencia v={tendencia(l)} /> },
    ]} />
    <div className="ex-grade ex-grade--2">
      <div className="ex-grade">
        <h2 className="ls-titulo">{t(K + 'por_pais')}</h2>
        <Tabela linhas={agrupar(atual, v => v.pais)} colunas={[
          { id: 'pais', titulo: t(K + 'c_pais'), valor: l => pais(l.chave) },
          { id: 'vendas', titulo: t(K + 'k_vendas'), valor: l => l.vendas },
          { id: 'imposto', titulo: t(K + 'c_imposto'), valor: l => l.imposto, mostra: l => `${$(l.imposto)} (${f.pct(l.exemplo.aliquota)})` },
          { id: 'voce', titulo: t(K + 'c_voce'), valor: l => l.parceiro, mostra: l => $(l.parceiro) },
        ]} />
      </div>
      <GraficoHoras horas={porHora(atual)} />
    </div>
    <h2 className="ls-titulo">{t(K + 'vendas_titulo')}</h2>
    <TabelaVendas vendas={atual} escopo="dev" />
    <p className="lp-nota">{t('store.criador.resumo.regra', { pct: parte })}</p>
    <ComoCalculamos />
  </div>
}
