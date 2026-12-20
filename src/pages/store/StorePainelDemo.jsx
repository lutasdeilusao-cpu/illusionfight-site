// Painel do desenvolvedor em DEMONSTRAÇÃO (/ldi-store/painel-demo), aberto a
// qualquer visitante: um estúdio de mentira com vendas simuladas caindo a cada
// minuto, a parte de 90%, o saque liberado 15 dias depois acima de US$ 50, os
// eventos do SDK e o insight da IA. É o "onboarding que dá vontade de enviar o
// jogo" que o Isaias pediu (20/12). Nada aqui é real e a tela diz isso.
// O painel de verdade (fase 2) está em docs/agentes/LOJA_LDI_PAINEL_DEV.md.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { Ico, MolduraLoja } from './componentes'
import { Confete } from './efeitos'
import { ROTA_LOJA, formatarPreco } from './loja'
import { GraficoDias, Kpi } from './painel'
import './LdiStore.css'

const JOGOS = [
  { id: 'mare', nome: 'Maré Baixa', preco: 1499, cor: 'ciano' },
  { id: 'feira', nome: 'Feira Noturna', preco: 999, cor: 'ambar' },
]
const PAISES = ['BR', 'US', 'PT', 'MX', 'DE', 'JP', 'AR', 'FR', 'CA', 'ES']
const TAXA = 0.12 // taxas de pagamento e impostos: estimativa só para a simulação
const PARTE_DEV = 0.9
const SAQUE_MIN = 5000 // US$ 50
const INTERVALO = 60 // segundos entre vendas simuladas

const parteDe = (bruto) => Math.round(bruto * (1 - TAXA) * PARTE_DEV)
let seq = 0
function novaVenda(quando = Date.now()) {
  const j = JOGOS[Math.random() < 0.62 ? 0 : 1]
  const desconto = Math.random() < 0.3 ? 0.2 : 0
  const bruto = Math.round(j.preco * (1 - desconto))
  return { id: ++seq, jogo: j.id, pais: PAISES[Math.floor(Math.random() * PAISES.length)], bruto, parte: parteDe(bruto), quando, desconto }
}
// 30 dias de histórico estável (mesmo número a cada visita).
function historico() {
  let x = 7
  const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647 }
  const hoje = new Date(); hoje.setUTCHours(0, 0, 0, 0)
  return Array.from({ length: 30 }, (_, i) => {
    const visitas = Math.round(180 + i * 9 + rnd() * 120)
    return { dia: new Date(hoje - (29 - i) * 86400000).toISOString(), visitas, cliques: Math.round(visitas * (0.06 + rnd() * 0.04)) }
  })
}

export default function StorePainelDemo() {
  const { t, locale } = useLanguage()
  const usd = (c) => formatarPreco(c, locale, 'USD')
  const dias = useMemo(historico, [])
  const [vendas, setVendas] = useState(() => Array.from({ length: 7 }, (_, i) => novaVenda(Date.now() - (i + 1) * 47 * 60000)))
  const [pendente, setPendente] = useState(() => 2860) // vendas dos últimos 15 dias, ainda a liberar
  const [disponivel, setDisponivel] = useState(4120)
  const [diasPassados, setDiasPassados] = useState(0)
  const [saques, setSaques] = useState([])
  const [festa, setFesta] = useState(0)
  const [nova, setNova] = useState(null)
  const [falta, setFalta] = useState(12)
  const extra = useRef({ visitas: 0, desejos: 0 })

  const vender = () => {
    const v = novaVenda()
    extra.current.visitas += 9 + Math.floor(Math.random() * 14)
    extra.current.desejos += Math.random() < 0.5 ? 1 : 2
    setVendas(x => [v, ...x].slice(0, 40))
    setPendente(p => p + v.parte)
    setNova(v.id)
    setTimeout(() => setNova(n => (n === v.id ? null : n)), 2600)
  }
  // Relógio da próxima venda: a primeira chega rápido, depois uma por minuto.
  useEffect(() => {
    const id = setInterval(() => setFalta(f => {
      if (f <= 1) { vender(); return INTERVALO }
      return f - 1
    }), 1000)
    return () => clearInterval(id)
  }, [])

  const avancar = () => { setDisponivel(d => d + pendente); setPendente(0); setDiasPassados(d => d + 15) }
  const sacar = () => {
    if (disponivel < SAQUE_MIN) return
    setSaques(s => [{ valor: disponivel, quando: Date.now() }, ...s]); setDisponivel(0); setFesta(f => f + 1)
  }

  const hoje = vendas.filter(v => Date.now() - v.quando < 86400000)
  const brutoHoje = hoje.reduce((a, v) => a + v.bruto, 0)
  const parteHoje = hoje.reduce((a, v) => a + v.parte, 0)
  const visitas = 412 + extra.current.visitas
  const desejos = 1284 + extra.current.desejos
  const progressoSaque = Math.min(100, Math.round((disponivel / SAQUE_MIN) * 100))
  const hora = (q) => new Date(q).toLocaleTimeString(locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR', { hour: '2-digit', minute: '2-digit' })
  const nomeJogo = (id) => JOGOS.find(j => j.id === id)?.nome

  return (
    <MolduraLoja semBusca classe="ls--painel-demo">
      <Helmet><title>{`${t('store.painel_demo.titulo')} · ${t('store.marca')}`}</title></Helmet>
      <Confete ativo={festa} key={festa} />

      <section className="ls-pd-topo">
        <p className="ls-pd-simulacao"><Ico nome="escudo" />{t('store.painel_demo.simulacao')}</p>
        <span className="ls-rotulo">{t('store.painel_demo.rotulo')}</span>
        <h1 className="ls-pagina__nome">{t('store.painel_demo.titulo')}</h1>
        <p className="ls-envie__sub">{t('store.painel_demo.sub')}</p>
        <ol className="ls-pd-caminho">
          {['enviar', 'curadoria', 'pagina', 'venda'].map((p, i) => (
            <li key={p} className={i === 3 ? 'is-meta' : ''}><span>{i + 1}</span><b>{t(`store.painel_demo.caminho.${p}`)}</b></li>
          ))}
        </ol>
        <div className="ls-pd-topo__botoes">
          <Link to={`${ROTA_LOJA}/envie-seu-jogo`} className="if-btn if-btn--primary">{t('store.painel_demo.cta')}</Link>
          <span className="ls-pd-relogio"><span className="ls-pd-pulso" />{t('store.painel_demo.proxima', { s: falta })}</span>
          <button type="button" className="ls-link" onClick={() => { vender(); setFalta(INTERVALO) }}>{t('store.painel_demo.vender_agora')}</button>
        </div>
      </section>

      <section className="lp-secao">
        <div className="lp-kpis lp-kpis--8">
          <Kpi rotulo={t('store.painel_demo.kpi.vendas_hoje')} valor={hoje.length} />
          <Kpi rotulo={t('store.painel_demo.kpi.bruto_hoje')} valor={usd(brutoHoje)} />
          <Kpi rotulo={t('store.painel_demo.kpi.parte_hoje')} valor={usd(parteHoje)} detalhe={t('store.painel_demo.kpi.parte_det')} tom="ok" />
          <Kpi rotulo={t('store.painel_demo.kpi.visitas')} valor={visitas} detalhe={t('store.painel_demo.kpi.hoje')} />
          <Kpi rotulo={t('store.painel_demo.kpi.desejos')} valor={desejos} />
          <Kpi rotulo={t('store.painel_demo.kpi.conversao')} valor={`${((hoje.length / visitas) * 100).toFixed(1).replace('.', ',')}%`} />
          <Kpi rotulo={t('store.painel_demo.kpi.demos')} valor={238 + vendas.length * 3} detalhe={t('store.painel_demo.kpi.hoje')} />
          <Kpi rotulo={t('store.painel_demo.kpi.tempo')} valor="23 min" detalhe={t('store.painel_demo.kpi.tempo_det')} />
        </div>
      </section>

      <div className="ls-pd-grade">
        <section className="ls-pd-cartao ls-pd-vendas">
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.ao_vivo')}</h2>
          <ul className="ls-pd-lista">
            {vendas.slice(0, 8).map(v => (
              <li key={v.id} className={v.id === nova ? 'is-nova' : ''}>
                <span className="ls-pd-lista__moeda" aria-hidden="true">$</span>
                <span className="ls-pd-lista__info">
                  <b>{nomeJogo(v.jogo)}</b>
                  <small>{v.pais} · {hora(v.quando)}{v.desconto ? ` · -${v.desconto * 100}%` : ''}</small>
                </span>
                <span className="ls-pd-lista__valor"><b>+{usd(v.parte)}</b><small>{usd(v.bruto)}</small></span>
                {v.id === nova && <span className="ls-pd-lista__xp" aria-hidden="true">+{usd(v.parte)}</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className="ls-pd-cartao ls-pd-saque">
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.saque.titulo')}</h2>
          <dl className="ls-pd-saldos">
            <div><dt>{t('store.painel_demo.saque.disponivel')}</dt><dd className="is-ok">{usd(disponivel)}</dd></div>
            <div><dt>{t('store.painel_demo.saque.a_liberar')}</dt><dd>{usd(pendente)}</dd></div>
          </dl>
          <div className="ls-pd-meta">
            <span className="ls-perfil__barra"><i style={{ '--p': `${progressoSaque}%` }} /></span>
            <small>{disponivel >= SAQUE_MIN ? t('store.painel_demo.saque.liberado') : t('store.painel_demo.saque.faltam', { valor: usd(SAQUE_MIN - disponivel) })}</small>
          </div>
          <p className="lp-nota">{t('store.painel_demo.saque.regra')}</p>
          <div className="ls-pd-saque__botoes">
            <button type="button" className="if-btn if-btn--primary" disabled={disponivel < SAQUE_MIN} onClick={sacar}>{t('store.painel_demo.saque.sacar')}</button>
            <button type="button" className="if-btn if-btn--ghost" disabled={!pendente} onClick={avancar}>{t('store.painel_demo.saque.avancar')}</button>
          </div>
          {diasPassados > 0 && <p className="lp-nota">{t('store.painel_demo.saque.dias', { d: diasPassados })}</p>}
          {saques.length > 0 && <p className="lp-msg">{t('store.painel_demo.saque.feito', { valor: usd(saques[0].valor) })}</p>}
        </section>
      </div>

      <GraficoDias dados={dias} titulo={t('store.painel_demo.grafico')} />

      <div className="ls-pd-grade">
        <section className="ls-pd-cartao">
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.sdk.titulo')}</h2>
          <p className="lp-nota">{t('store.painel_demo.sdk.sub', { jogo: JOGOS[0].nome })}</p>
          <ul className="ls-pd-funil">
            {[['f1', 100], ['f2', 62], ['f3', 44], ['chefe', 29], ['fim', 18]].map(([k, p]) => (
              <li key={k}><span>{t(`store.painel_demo.sdk.fases.${k}`)}</span><span className="ls-pd-funil__barra"><i style={{ '--p': `${p}%` }} /></span><b>{p}%</b></li>
            ))}
          </ul>
        </section>
        <section className="ls-pd-cartao ls-pd-ia">
          <span className="ls-pd-ia__selo">{t('store.painel_demo.ia.selo')}</span>
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.ia.titulo')}</h2>
          <p className="ls-pd-ia__texto">{t('store.painel_demo.ia.texto')}</p>
          <p className="lp-nota">{t('store.painel_demo.ia.nota')}</p>
        </section>
      </div>

      <section className="ls-pd-cartao">
        <h2 className="lp-grafico__titulo">{t('store.painel_demo.lojas.titulo')}</h2>
        <p className="lp-nota">{t('store.painel_demo.lojas.sub')}</p>
        <ul className="ls-pd-lojas">
          {['steam', 'nintendo', 'epic', 'csv'].map(k => (
            <li key={k}><b>{t(`store.painel_demo.lojas.${k}`)}</b><small>{t(`store.painel_demo.lojas.${k}_como`)}</small><span className="lp-status">{t('store.painel_demo.lojas.em_breve')}</span></li>
          ))}
        </ul>
      </section>

      <section className="ls-convite-dev">
        <div className="ls-convite-dev__texto">
          <span className="ls-rotulo">{t('store.painel_demo.fim_rotulo')}</span>
          <h2 className="ls-titulo">{t('store.painel_demo.fim_titulo')}</h2>
          <p>{t('store.painel_demo.fim_texto')}</p>
        </div>
        <div className="ls-convite-dev__cta">
          <Link to={`${ROTA_LOJA}/envie-seu-jogo`} className="if-btn if-btn--primary">{t('store.painel_demo.cta')}</Link>
        </div>
      </section>
    </MolduraLoja>
  )
}
