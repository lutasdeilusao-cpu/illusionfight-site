// Painel do desenvolvedor em DEMONSTRAÇÃO (/ldi-store/painel-demo), aberto a
// qualquer visitante. É o "onboarding que dá vontade de enviar o jogo" que o
// Isaias pediu (20/12): começa do zero e as vendas simuladas caem a cada 5 s.
// Pensado para estúdio com 10, 20, 30 jogos: tabela com busca e ordem, e todos
// os números filtram por jogo. Saque a partir de US$ 50, saca tudo, com 1% do
// gateway de pagamento (não da LDI). Dados de outras lojas: cifrados com chave
// só do dev. Mentor IA: orientação, sem código. Plano em
// docs/agentes/LOJA_LDI_PAINEL_DEV.md. Nada aqui é real.
import { useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { Ico, MolduraLoja } from './componentes'
import { Confete } from './efeitos'
import { ROTA_LOJA, formatarPreco } from './loja'
import { Kpi } from './painel'
import './LdiStore.css'

// Catálogo fictício de um estúdio grande (14 jogos), com o peso de cada um nas vendas.
const JOGOS = [
  ['mare', 'Maré Baixa', 1499, 9], ['feira', 'Feira Noturna', 999, 7], ['cangaco', 'Cangaço Run', 799, 6],
  ['farol', 'Farol do Fim', 1999, 5], ['bumba', 'Bumba Beat', 699, 5], ['pixo', 'Pixo City', 1299, 4],
  ['sertao', 'Sertão Tático', 1799, 4], ['jangada', 'Jangada', 499, 3], ['oca', 'Oca Craft', 1499, 3],
  ['saci', 'Saci Sprint', 399, 3], ['manga', 'Manguezal', 1199, 2], ['trem', 'Trem Fantasma', 899, 2],
  ['bloco', 'Bloco de Rua', 599, 1], ['cuca', 'Cuca Chef', 999, 1],
].map(([id, nome, preco, peso]) => ({ id, nome, preco, peso }))
const PESO_TOTAL = JOGOS.reduce((a, j) => a + j.peso, 0)
const PAISES = ['BR', 'US', 'PT', 'MX', 'DE', 'JP', 'AR', 'FR', 'CA', 'ES', 'CL', 'IT']
const TAXA = 0.12 // taxas de pagamento e impostos: estimativa só para a simulação
const PARTE_DEV = 0.9
const SAQUE_MIN = 5000 // US$ 50
const TAXA_SAQUE = 0.01 // cobrada pelo gateway de pagamento, não pela LDI
const INTERVALO = 5 // segundos entre vendas simuladas

const parteDe = (bruto) => Math.round(bruto * (1 - TAXA) * PARTE_DEV)
let seq = 0
function sortearJogo() {
  let r = Math.random() * PESO_TOTAL
  for (const j of JOGOS) { r -= j.peso; if (r <= 0) return j }
  return JOGOS[0]
}
function novaVenda() {
  const j = sortearJogo()
  const desconto = Math.random() < 0.25 ? 0.2 : 0
  const bruto = Math.round(j.preco * (1 - desconto))
  return { id: ++seq, jogo: j.id, pais: PAISES[Math.floor(Math.random() * PAISES.length)], bruto, parte: parteDe(bruto), quando: Date.now(), desconto }
}
const PERGUNTAS = ['gamepad', 'switch_mouse', 'destroy', 'textos', 'certificacao']

export default function StorePainelDemo() {
  const { t, locale } = useLanguage()
  const usd = (c) => formatarPreco(c, locale, 'USD')
  const [vendas, setVendas] = useState([])
  const [visitas, setVisitas] = useState(0)
  const [pendente, setPendente] = useState(0)
  const [disponivel, setDisponivel] = useState(0)
  const [diasPassados, setDiasPassados] = useState(0)
  const [saques, setSaques] = useState([])
  const [festa, setFesta] = useState(0)
  const [nova, setNova] = useState(null)
  const [falta, setFalta] = useState(INTERVALO)
  const [pausado, setPausado] = useState(false)
  const [filtro, setFiltro] = useState('')
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState('receita')
  const [pergunta, setPergunta] = useState(null)

  const vender = () => {
    const v = novaVenda()
    setVisitas(x => x + 8 + Math.floor(Math.random() * 12))
    setVendas(x => [v, ...x].slice(0, 400))
    setPendente(p => p + v.parte)
    setNova(v.id)
    setTimeout(() => setNova(n => (n === v.id ? null : n)), 2200)
  }
  useEffect(() => {
    if (pausado) return undefined
    const id = setInterval(() => setFalta(f => { if (f <= 1) { vender(); return INTERVALO } return f - 1 }), 1000)
    return () => clearInterval(id)
  }, [pausado])

  const avancar = () => { setDisponivel(d => d + pendente); setPendente(0); setDiasPassados(d => d + 15) }
  const taxaSaque = Math.round(disponivel * TAXA_SAQUE)
  const sacar = () => {
    if (disponivel < SAQUE_MIN) return
    setSaques(s => [{ valor: disponivel - taxaSaque, taxa: taxaSaque, quando: Date.now() }, ...s]); setDisponivel(0); setFesta(f => f + 1)
  }

  // Números por jogo (para a tabela) e do recorte escolhido (para os cartões).
  const porJogo = useMemo(() => JOGOS.map(j => {
    const vs = vendas.filter(v => v.jogo === j.id)
    const vis = Math.round((visitas * j.peso) / PESO_TOTAL)
    return { ...j, vendas: vs.length, receita: vs.reduce((a, v) => a + v.parte, 0), visitas: vis, desejos: Math.round(vis * 0.31) + j.peso * 40, conversao: vis ? vs.length / vis : 0 }
  }), [vendas, visitas])
  const linhas = porJogo
    .filter(j => !busca || j.nome.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => (ordem === 'nome' ? a.nome.localeCompare(b.nome) : b[ordem] - a[ordem]))
  const recorte = filtro ? vendas.filter(v => v.jogo === filtro) : vendas
  const visRecorte = filtro ? porJogo.find(j => j.id === filtro)?.visitas || 0 : visitas
  const bruto = recorte.reduce((a, v) => a + v.bruto, 0)
  const parte = recorte.reduce((a, v) => a + v.parte, 0)
  const progressoSaque = Math.min(100, Math.round((disponivel / SAQUE_MIN) * 100))
  const hora = (q) => new Date(q).toLocaleTimeString(locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const nomeJogo = (id) => JOGOS.find(j => j.id === id)?.nome
  const pct = (x) => `${(x * 100).toFixed(1).replace('.', ',')}%`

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
          <span className="ls-pd-relogio"><span className={`ls-pd-pulso${pausado ? ' is-parado' : ''}`} />{pausado ? t('store.painel_demo.pausado') : t('store.painel_demo.proxima', { s: falta })}</span>
          <button type="button" className="ls-link" onClick={() => setPausado(x => !x)}>{pausado ? t('store.painel_demo.retomar') : t('store.painel_demo.pausar')}</button>
        </div>
      </section>

      <section className="ls-pd-recorte">
        <label className="ls-ordem ls-pd-filtro">
          <span>{t('store.painel_demo.ver')}</span>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">{t('store.painel_demo.todos', { n: JOGOS.length })}</option>
            {JOGOS.map(j => <option key={j.id} value={j.id}>{j.nome}</option>)}
          </select>
        </label>
        <div className="lp-kpis lp-kpis--8">
          <Kpi rotulo={t('store.painel_demo.kpi.vendas_hoje')} valor={recorte.length} />
          <Kpi rotulo={t('store.painel_demo.kpi.bruto_hoje')} valor={usd(bruto)} />
          <Kpi rotulo={t('store.painel_demo.kpi.parte_hoje')} valor={usd(parte)} detalhe={t('store.painel_demo.kpi.parte_det')} tom="ok" />
          <Kpi rotulo={t('store.painel_demo.kpi.visitas')} valor={visRecorte} detalhe={t('store.painel_demo.kpi.hoje')} />
          <Kpi rotulo={t('store.painel_demo.kpi.conversao')} valor={pct(visRecorte ? recorte.length / visRecorte : 0)} />
          <Kpi rotulo={t('store.painel_demo.kpi.ticket')} valor={usd(recorte.length ? Math.round(bruto / recorte.length) : 0)} />
          <Kpi rotulo={t('store.painel_demo.kpi.demos')} valor={Math.round(visRecorte * 0.42)} detalhe={t('store.painel_demo.kpi.hoje')} />
          <Kpi rotulo={t('store.painel_demo.kpi.tempo')} valor="23 min" detalhe={t('store.painel_demo.kpi.tempo_det')} />
        </div>
      </section>

      <div className="ls-pd-grade">
        <section className="ls-pd-cartao ls-pd-vendas">
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.ao_vivo')}</h2>
          {recorte.length ? (
            <ul className="ls-pd-lista">
              {recorte.slice(0, 8).map(v => (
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
          ) : <p className="ls-pd-espera"><span className="ls-pd-pulso" />{t('store.painel_demo.esperando')}</p>}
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
          {disponivel >= SAQUE_MIN && (
            <dl className="ls-pd-conta-saque">
              <div><dt>{t('store.painel_demo.saque.tudo')}</dt><dd>{usd(disponivel)}</dd></div>
              <div><dt>{t('store.painel_demo.saque.taxa_gateway')}</dt><dd>-{usd(taxaSaque)}</dd></div>
              <div className="is-total"><dt>{t('store.painel_demo.saque.recebe')}</dt><dd>{usd(disponivel - taxaSaque)}</dd></div>
            </dl>
          )}
          <ul className="ls-compra__garantias ls-pd-regras">
            <li><Ico nome="relogio" />{t('store.painel_demo.saque.regra_15')}</li>
            <li><Ico nome="check" />{t('store.painel_demo.saque.regra_50')}</li>
            <li><Ico nome="escudo" />{t('store.painel_demo.saque.regra_taxa')}</li>
          </ul>
          <div className="ls-pd-saque__botoes">
            <button type="button" className="if-btn if-btn--primary" disabled={disponivel < SAQUE_MIN} onClick={sacar}>{t('store.painel_demo.saque.sacar_tudo')}</button>
            <button type="button" className="if-btn if-btn--ghost" disabled={!pendente} onClick={avancar}>{t('store.painel_demo.saque.avancar')}</button>
          </div>
          {diasPassados > 0 && <p className="lp-nota">{t('store.painel_demo.saque.dias', { d: diasPassados })}</p>}
          {saques.length > 0 && <p className="lp-msg">{t('store.painel_demo.saque.feito', { valor: usd(saques[0].valor), taxa: usd(saques[0].taxa) })}</p>}
        </section>
      </div>

      <section className="ls-pd-cartao">
        <div className="ls-pd-tabela-topo">
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.jogos.titulo', { n: JOGOS.length })}</h2>
          <input type="search" className="ls-pd-busca" placeholder={t('store.painel_demo.jogos.buscar')} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={t('store.painel_demo.jogos.buscar')} />
          <label className="ls-ordem">
            <span>{t('store.filtros.ordem')}</span>
            <select value={ordem} onChange={(e) => setOrdem(e.target.value)}>
              {['receita', 'vendas', 'visitas', 'conversao', 'desejos', 'nome'].map(o => <option key={o} value={o}>{t(`store.painel_demo.jogos.${o}`)}</option>)}
            </select>
          </label>
        </div>
        <div className="lp-tabela-rola">
          <table className="lp-tabela ls-pd-tabela">
            <thead>
              <tr><th>{t('store.painel_demo.jogos.nome')}</th><th>{t('store.painel_demo.jogos.vendas')}</th><th>{t('store.painel_demo.jogos.receita')}</th><th>{t('store.painel_demo.jogos.visitas')}</th><th>{t('store.painel_demo.jogos.conversao')}</th><th>{t('store.painel_demo.jogos.desejos')}</th><th /></tr>
            </thead>
            <tbody>
              {linhas.map(j => (
                <tr key={j.id} className={filtro === j.id ? 'is-on' : ''}>
                  <th>{j.nome}<span className="lp-sub-celula">{usd(j.preco)}</span></th>
                  <td>{j.vendas}</td>
                  <td className="is-ok">{usd(j.receita)}</td>
                  <td>{j.visitas}</td>
                  <td>{pct(j.conversao)}</td>
                  <td>{j.desejos}</td>
                  <td><button type="button" className="lp-mini" onClick={() => setFiltro(filtro === j.id ? '' : j.id)}>{filtro === j.id ? t('store.painel_demo.jogos.todos') : t('store.painel_demo.jogos.focar')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="ls-pd-grade">
        <section className="ls-pd-cartao">
          <h2 className="lp-grafico__titulo">{t('store.painel_demo.sdk.titulo')}</h2>
          <p className="lp-nota">{t('store.painel_demo.sdk.sub', { jogo: nomeJogo(filtro) || JOGOS[0].nome })}</p>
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

      {/* Mentor IA da LDI: orienta desenvolvimento e porte; não escreve código e não fala nada sob NDA. */}
      <section className="ls-pd-cartao ls-pd-mentor">
        <header>
          <span className="ls-pd-ia__selo">{t('store.painel_demo.mentor.selo')}</span>
          <h2 className="ls-titulo">{t('store.painel_demo.mentor.titulo')}</h2>
          <p className="lp-nota">{t('store.painel_demo.mentor.sub')}</p>
        </header>
        <div className="ls-pd-mentor__perguntas">
          {PERGUNTAS.map(k => <button key={k} type="button" className={`ls-chip${pergunta === k ? ' is-on' : ''}`} onClick={() => setPergunta(k)}>{t(`store.painel_demo.mentor.q.${k}`)}</button>)}
        </div>
        {pergunta && (
          <div className="ls-pd-mentor__conversa" key={pergunta}>
            <p className="ls-pd-mentor__voce">{t(`store.painel_demo.mentor.q.${pergunta}`)}</p>
            <p className="ls-pd-mentor__ia"><b>{t('store.painel_demo.mentor.nome')}</b>{t(`store.painel_demo.mentor.r.${pergunta}`)}</p>
          </div>
        )}
        <p className="lp-nota">{t('store.painel_demo.mentor.regras')}</p>
      </section>

      {/* Outras lojas: cifrado no aparelho do dev, com chave que só ele guarda. */}
      <section className="ls-pd-cartao ls-pd-cofre">
        <header>
          <span className="ls-pd-ia__selo ls-pd-ia__selo--verde"><Ico nome="chave" />{t('store.painel_demo.cofre.selo')}</span>
          <h2 className="ls-titulo">{t('store.painel_demo.cofre.titulo')}</h2>
          <p className="ls-envie__sub">{t('store.painel_demo.cofre.sub')}</p>
        </header>
        <ol className="ls-pd-cofre__passos">
          {['importa', 'cifra', 'chave', 'ldi'].map((k, i) => <li key={k}><span>{i + 1}</span><b>{t(`store.painel_demo.cofre.passos.${k}`)}</b><small>{t(`store.painel_demo.cofre.passos.${k}_sub`)}</small></li>)}
        </ol>
        <ul className="ls-pd-lojas">
          {['steam', 'nintendo', 'epic', 'csv'].map(k => (
            <li key={k}><b>{t(`store.painel_demo.lojas.${k}`)}</b><small>{t(`store.painel_demo.lojas.${k}_como`)}</small><span className="lp-status">{t('store.painel_demo.lojas.em_breve')}</span></li>
          ))}
        </ul>
        <p className="lp-nota">{t('store.painel_demo.cofre.excecao')}</p>
        <p className="lp-nota">{t('store.painel_demo.cofre.perdeu')}</p>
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
