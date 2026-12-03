// Área do Administrador — rota escondida (ROTA_PAINEL), sem link em lugar
// nenhum, fora do sitemap e do prerender. Quem não é admin vê a página de
// "não encontrada", sem saber que existe um painel aqui.
// Seções na ordem do que se olha primeiro: Números (abre na visitação), Projeto, Dinheiro,
// Tarefas e "Mais" (Creators, Logs); Números e Mais têm sub-abas logo abaixo do título.
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import PainelVisao from './PainelVisao'
import PainelWatch from './PainelWatch'
import PainelFinanceiro from './PainelFinanceiro'
import PainelLogs from './PainelLogs'
import PainelCreators from './PainelCreators'
import PainelSteam from './PainelSteam'
import PainelProjeto from './PainelProjeto'
import PainelTarefas from './PainelTarefas'
import { PainelAgora, PainelSessoes } from './PainelSessoes'
import { PERIODOS, intervalo, rpc, localeDe } from './painelUtil'
import './Painel.css'

const NotFound = lazy(() => import('../site/NotFound/NotFound'))
const SECOES = {
  numeros: ['visao', 'agora', 'sessoes', 'watch', 'steam'],
  projeto: ['projeto'],
  dinheiro: ['financeiro'],
  tarefas: ['tarefas'],
  mais: ['creators', 'logs'],
}
const ICONE = { tarefas: '☑', projeto: '◔', numeros: '▤', dinheiro: '$', mais: '⋯' }
const COM_PERIODO = ['visao', 'sessoes', 'watch', 'steam', 'financeiro', 'logs']
const FILTROS = ['origem', 'rota', 'dispositivo', 'idioma', 'pais', 'logado']

export default function Painel() {
  const { carregando, adminReal } = useAuth()
  const { t, locale } = useLanguage()
  const lc = localeDe(locale)
  const admin = adminReal

  const [secao, setSecao] = useState('numeros')
  const [aba, setAba] = useState('visao')
  const [periodo, setPeriodo] = useState('7d')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [filtros, setFiltros] = useState({})
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  const [ip, setIp] = useState(null)
  const [recarga, setRecarga] = useState(0)

  const [inicio, fim] = useMemo(() => intervalo(periodo, de, ate), [periodo, de, ate, recarga])

  // Quem abre o painel: o IP de onde está acessando para de contar visita.
  useEffect(() => {
    if (!admin) return
    try { localStorage.setItem('ldi-analytics-off', '1') } catch { /* sem storage */ }
    rpc('painel_excluir_meu_ip').then(setIp).catch(() => {})
  }, [admin])

  useEffect(() => {
    if (!admin || aba !== 'visao') return
    setDados(null); setErro(null)
    rpc('painel_dados', { p_inicio: inicio.toISOString(), p_fim: fim.toISOString(), p_filtros: filtros })
      .then(setDados)
      .catch(e => setErro(e.faltaMigration ? t('painel.falta_migration') : e.message))
  }, [admin, aba, inicio.getTime(), fim.getTime(), JSON.stringify(filtros), recarga])

  // "Atualizar": recarrega a aba aberta (o conteúdo remonta pela key) e o botão confirma.
  const [atualizado, setAtualizado] = useState(false)
  useEffect(() => {
    if (!recarga) return
    setAtualizado(true)
    const id = setTimeout(() => setAtualizado(false), 1800)
    return () => clearTimeout(id)
  }, [recarga])

  if (carregando) return null
  if (!admin) return <Suspense fallback={null}><NotFound /></Suspense>

  const filtrar = (campo, valor) => setFiltros(f => ({ ...f, [campo]: valor }))
  const tirarFiltro = campo => setFiltros(({ [campo]: _, ...resto }) => resto)
  const opcoes = {
    origem: dados?.opcoes?.origens || [],
    pais: dados?.opcoes?.paises || [],
    dispositivo: ['celular', 'tablet', 'desktop'],
    idioma: ['pt', 'en', 'es'],
    logado: ['sim', 'nao'],
  }

  return (
    <main className="painel">
      <Helmet>
        <title>{t('painel.titulo')}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <header className="painel-topo">
        <div>
          <span className="painel-topo__eyebrow">{t('painel.titulo')}</span>
          <h1>{t(`painel.secao.${secao}`)}</h1>
        </div>
        <button type="button" className={`painel-atualizar${atualizado ? ' is-ok' : ''}`} onClick={() => setRecarga(r => r + 1)}
          aria-label={t('painel.atualizar')} aria-live="polite">
          {atualizado ? '✓' : '↻'}
        </button>
      </header>
      {/* Seções logo abaixo do título: sempre à vista. */}
      <nav className="painel-nav" role="tablist" aria-label={t('painel.titulo')}>
        {Object.keys(SECOES).map(s => (
          <button key={s} type="button" role="tab" aria-selected={secao === s} className={secao === s ? 'is-ativa' : ''}
            onClick={() => { setSecao(s); setAba(SECOES[s][0]); setErro(null); window.scrollTo({ top: 0 }) }}>
            <i aria-hidden="true">{ICONE[s]}</i>
            <span>{t(`painel.secao.${s}`)}</span>
          </button>
        ))}
      </nav>
      {ip && <p className="painel-nota">{t('painel.ip_excluido', { ip })}</p>}

      {SECOES[secao].length > 1 && (
        <nav className="painel-abas" role="tablist">
          {SECOES[secao].map(a => (
            <button key={a} type="button" role="tab" aria-selected={aba === a} className={aba === a ? 'is-ativa' : ''} onClick={() => { setAba(a); setErro(null) }}>
              {t(`painel.aba.${a}`)}
            </button>
          ))}
        </nav>
      )}

      {COM_PERIODO.includes(aba) && (
        <section className="painel-controles">
          <div className="painel-periodos">
            {PERIODOS.map(p => (
              <button key={p} type="button" className={periodo === p ? 'is-ativo' : ''} onClick={() => setPeriodo(p)}>{t(`painel.periodo.${p}`)}</button>
            ))}
          </div>
          {periodo === 'custom' && (
            <div className="painel-datas">
              <input type="date" value={de} onChange={e => setDe(e.target.value)} aria-label={t('painel.de')} />
              <input type="date" value={ate} onChange={e => setAte(e.target.value)} aria-label={t('painel.ate')} />
            </div>
          )}
          {aba === 'visao' && (
            <div className="painel-filtros">
              {FILTROS.map(campo => campo === 'rota' ? (
                filtros.rota ? <button key={campo} type="button" className="painel-chip is-ativo" onClick={() => tirarFiltro('rota')}>{filtros.rota} ✕</button> : null
              ) : (
                <select key={campo} value={filtros[campo] || ''} onChange={e => (e.target.value ? filtrar(campo, e.target.value) : tirarFiltro(campo))} aria-label={t(`painel.filtro.${campo}`)}>
                  <option value="">{t(`painel.filtro.${campo}`)}</option>
                  {opcoes[campo].map(o => <option key={o} value={o}>{campo === 'logado' ? t(`painel.filtro.logado_${o}`) : o}</option>)}
                </select>
              ))}
              {Object.keys(filtros).length > 0 && <button type="button" className="painel-chip" onClick={() => setFiltros({})}>{t('painel.limpar')}</button>}
            </div>
          )}
        </section>
      )}

      <div key={recarga} className="painel-conteudo">
      {erro && aba === 'visao' && <p className="painel-erro">{erro}</p>}
      {aba === 'visao' && !erro && (dados ? <PainelVisao dados={dados} t={t} locale={lc} onFiltro={filtrar} /> : <p className="painel-vazio">{t('painel.carregando')}</p>)}
      {aba === 'agora' && <PainelAgora t={t} locale={lc} />}
      {aba === 'sessoes' && <PainelSessoes t={t} locale={lc} inicio={inicio} fim={fim} />}
      {aba === 'logs' && <PainelLogs t={t} locale={lc} inicio={inicio} />}
      {aba === 'financeiro' && <PainelFinanceiro t={t} locale={lc} inicio={inicio} fim={fim} />}
      {aba === 'creators' && <PainelCreators t={t} locale={lc} />}
      {aba === 'projeto' && <PainelProjeto t={t} locale={lc} />}
      {aba === 'tarefas' && <PainelTarefas t={t} locale={lc} />}
      {aba === 'watch' && <PainelWatch t={t} locale={lc} inicio={inicio} fim={fim} />}
      {aba === 'steam' && <PainelSteam t={t} locale={lc} inicio={inicio} fim={fim} />}
      </div>

    </main>
  )
}
