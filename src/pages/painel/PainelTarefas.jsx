// Seção "Tarefas": quadro simples pra apontar problemas em série sem ficar esperando a correção.
// Cada tarefa é um texto + prints. Fluxo: a fazer → em progresso → em teste → feito.
// Em teste, quem testa diz "corrigido" (vai pra feito) ou "não corrigiu" (volta pra a fazer com o porquê e print).
// Feito há mais de 7 dias sai do quadro sozinho (o banco não devolve mais). Dados pelas RPCs admin_* (migration 064).
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { rpc } from './painelUtil'
import TarefaForm from './tarefas/TarefaForm'
import { apagarPrints, urlsDosPrints } from './tarefas/prints'
import './PainelTarefas.css'

const COLUNAS = ['fazer', 'progresso', 'teste', 'feito']
const LARGO = '(min-width: 900px)'

// Tarefas antigas têm título e descrição separados; as novas, só o texto (o título é a 1ª linha).
const textoDe = x => {
  const d = (x.descricao || '').trim()
  return !d ? x.titulo : d.startsWith(x.titulo) ? d : `${x.titulo}\n${d}`
}
const todosPrints = (ts, evs = []) => [...ts.flatMap(x => x.prints || []), ...evs.flatMap(e => e.prints || [])]

function Prints({ lista, urls, grande }) {
  if (!lista?.length) return null
  return (
    <span className={`tq-prints${grande ? ' is-grande' : ''}`}>
      {lista.map(p => (grande
        ? <a key={p} href={urls[p]} target="_blank" rel="noreferrer">{urls[p] && <img src={urls[p]} alt="" loading="lazy" />}</a>
        : <span key={p}>{urls[p] && <img src={urls[p]} alt="" loading="lazy" />}</span>))}
    </span>
  )
}

function Cartao({ x, urls, t, onAbrir, onMover, onNaoCorrigiu }) {
  return (
    <li className={`tq-cartao is-${x.status}`}>
      <button type="button" className="tq-cartao__corpo" onClick={() => onAbrir(x)}>
        <span className="tq-chave">LDI-{x.id}{x.comentarios > 0 && <i> · 💬 {x.comentarios}</i>}</span>
        <span className="tq-cartao__texto">{textoDe(x)}</span>
        <Prints lista={x.prints} urls={urls} />
      </button>
      <div className="tq-cartao__acoes">
        {x.status === 'fazer' && <button type="button" className="tq-acao" onClick={() => onMover(x, 'progresso')}>{t('painel.tarefas.acao.comecar')}</button>}
        {x.status === 'progresso' && <button type="button" className="tq-acao is-primaria" onClick={() => onMover(x, 'teste')}>{t('painel.tarefas.acao.pra_teste')}</button>}
        {x.status === 'teste' && <>
          <button type="button" className="tq-acao is-perigo" onClick={() => onNaoCorrigiu(x)}>✕ {t('painel.tarefas.acao.nao_corrigiu')}</button>
          <button type="button" className="tq-acao is-ok" onClick={() => onMover(x, 'feito')}>✓ {t('painel.tarefas.acao.corrigido')}</button>
        </>}
        {x.status === 'feito' && <button type="button" className="tq-acao" onClick={() => onNaoCorrigiu(x)}>{t('painel.tarefas.acao.reabrir')}</button>}
      </div>
    </li>
  )
}

function Folha({ x, t, locale, urls, setUrls, onFechar, onMover, onSalvar, onApagar, modoInicial }) {
  const [modo, setModo] = useState(modoInicial || 'ver') // ver | editar | nao
  const [eventos, setEventos] = useState([])
  useEffect(() => {
    if (!x?.id) return
    rpc('admin_tarefa_eventos', { p_id: x.id }).then(evs => {
      setEventos(evs)
      urlsDosPrints(todosPrints([], evs)).then(u => setUrls(a => ({ ...a, ...u })))
    }).catch(() => {})
  }, [x?.id, x?.status, x?.atualizado_em])
  useEffect(() => {
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [])
  const quando = d => new Date(d).toLocaleString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

  let corpo
  if (!x.id) {
    corpo = <TarefaForm t={t} rotulo={t('painel.salvar')} placeholder={t('painel.tarefas.placeholder')} outro
      onCancelar={onFechar} onSalvar={async (v, outro) => { await onSalvar(null, v); if (!outro) onFechar() }} />
  } else if (modo === 'editar') {
    corpo = <TarefaForm t={t} inicial={textoDe(x)} printsIniciais={x.prints || []} rotulo={t('painel.salvar')} placeholder={t('painel.tarefas.placeholder')}
      onCancelar={() => setModo('ver')} onSalvar={async v => { await onSalvar(x, v); setModo('ver') }} />
  } else if (modo === 'nao') {
    corpo = <TarefaForm t={t} rotulo={t('painel.tarefas.voltar_fazer')} placeholder={t('painel.tarefas.placeholder_nao')}
      onCancelar={() => (modoInicial === 'nao' ? onFechar() : setModo('ver'))}
      onSalvar={async v => { await onMover(x, 'fazer', v); onFechar() }} />
  } else {
    corpo = (
      <>
        <p className="tq-folha__texto">{textoDe(x)}</p>
        <Prints lista={x.prints} urls={urls} grande />
        {eventos.some(e => e.texto || e.prints?.length || e.de) && <>
          <h3 className="tq-folha__secao">{t('painel.tarefas.historico')}</h3>
          <ol className="tq-historico">
            {eventos.filter(e => e.texto || e.prints?.length || e.de).map(e => (
              <li key={e.id} className={e.para === 'fazer' && e.de ? 'is-voltou' : ''}>
                <span className="tq-historico__quando">{quando(e.criado_em)}{e.de && <> · {t(`painel.tarefas.col.${e.de}`)} → <b>{t(`painel.tarefas.col.${e.para}`)}</b></>}</span>
                {e.texto && <p>{e.texto}</p>}
                <Prints lista={e.prints} urls={urls} grande />
              </li>
            ))}
          </ol>
        </>}
        <div className="tf-botoes is-ver">
          <button type="button" className="tq-acao is-fraca" onClick={async () => { if (window.confirm(t('painel.tarefas.confirmar_apagar'))) { await onApagar(x); onFechar() } }}>{t('painel.tarefas.apagar')}</button>
          <button type="button" className="tq-acao" onClick={() => setModo('editar')}>✎ {t('painel.tarefas.editar')}</button>
          {(x.status === 'teste' || x.status === 'feito') && <button type="button" className="tq-acao is-perigo" onClick={() => setModo('nao')}>✕ {t('painel.tarefas.acao.nao_corrigiu')}</button>}
          {x.status === 'teste' && <button type="button" className="tq-acao is-ok" onClick={() => { onMover(x, 'feito'); onFechar() }}>✓ {t('painel.tarefas.acao.corrigido')}</button>}
        </div>
      </>
    )
  }

  return createPortal(
    <div className="tq-folha" role="dialog" aria-modal="true">
      <header className="tq-folha__topo">
        <button type="button" className="tq-folha__fechar" onClick={onFechar} aria-label={t('painel.tarefas.fechar')}>←</button>
        <span className="tq-chave">{x.id ? `LDI-${x.id}` : t('painel.tarefas.nova')}</span>
        {x.id && <span className={`tq-status is-${x.status}`}>{t(`painel.tarefas.col.${x.status}`)}</span>}
      </header>
      <div className="tq-folha__corpo">{corpo}</div>
    </div>,
    document.body,
  )
}

export default function PainelTarefas({ t, locale }) {
  const [tarefas, setTarefas] = useState(null)
  const [coluna, setColuna] = useState('fazer')
  const [aberta, setAberta] = useState(null) // { x, modo }
  const [urls, setUrls] = useState({})
  const [erro, setErro] = useState(null)
  const [largo, setLargo] = useState(() => window.matchMedia(LARGO).matches)
  const toque = useRef(null)

  const carregar = () => rpc('admin_tarefas_listar').then(ts => {
    setTarefas(ts)
    urlsDosPrints(todosPrints(ts)).then(u => setUrls(a => ({ ...a, ...u })))
    setAberta(a => (a?.x?.id ? { ...a, x: ts.find(y => y.id === a.x.id) || a.x } : a))
  }).catch(e => setErro(e.faltaMigration ? t('painel.falta_migration') : e.message))
  useEffect(() => { carregar() }, [])
  useEffect(() => {
    const m = window.matchMedia(LARGO)
    const mudar = () => setLargo(m.matches)
    m.addEventListener('change', mudar)
    return () => m.removeEventListener('change', mudar)
  }, [])

  const daColuna = useMemo(() => Object.fromEntries(COLUNAS.map(c => [c, (tarefas || []).filter(x => x.status === c)])), [tarefas])

  const mover = async (x, para, extra) => {
    setTarefas(ts => ts.map(y => (y.id === x.id ? { ...y, status: para } : y)))
    await rpc('admin_tarefa_mover2', { p_id: x.id, p_status: para, p_texto: extra?.texto || null, p_prints: extra?.prints || [] }).catch(e => setErro(e.message))
    carregar()
  }
  const salvar = async (x, v) => {
    await rpc('admin_tarefa_salvar', { p: { id: x?.id ?? null, titulo: '', descricao: v.texto, prints: v.prints, status: x?.status || 'fazer' } })
    if (x) apagarPrints((x.prints || []).filter(p => !v.prints.includes(p))).catch(() => {})
    if (!x) setColuna('fazer')
    await carregar()
  }
  const apagar = async x => {
    await rpc('admin_tarefa_apagar', { p_id: x.id })
    apagarPrints(x.prints || []).catch(() => {})
    carregar()
  }

  // Deslizar o dedo na lista troca de coluna.
  const inicioToque = e => { toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const fimToque = e => {
    if (!toque.current) return
    const dx = e.changedTouches[0].clientX - toque.current.x
    const dy = e.changedTouches[0].clientY - toque.current.y
    toque.current = null
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    const i = COLUNAS.indexOf(coluna) + (dx < 0 ? 1 : -1)
    if (COLUNAS[i]) setColuna(COLUNAS[i])
  }

  if (erro) return <p className="painel-erro">{erro}</p>
  if (!tarefas) return <p className="painel-vazio">{t('painel.carregando')}</p>

  const lista = c => (!daColuna[c].length ? <p className="tq-vazio">{t(`painel.tarefas.vazio_col.${c}`)}</p> : (
    <ul className="tq-lista">
      {daColuna[c].map(x => <Cartao key={x.id} x={x} urls={urls} t={t}
        onAbrir={y => setAberta({ x: y })} onMover={mover} onNaoCorrigiu={y => setAberta({ x: y, modo: 'nao' })} />)}
    </ul>
  ))

  return (
    <div className="tq">
      <button type="button" className="tq-novo" onClick={() => setAberta({ x: { status: 'fazer' } })}>
        <b>＋</b> {t('painel.tarefas.nova')}
      </button>

      {largo ? (
        <div className="tq-quadro">
          {COLUNAS.map(c => (
            <section key={c} className={`tq-quadro__col is-${c}`}>
              <h3><span>{t(`painel.tarefas.col.${c}`)}</span><b>{daColuna[c].length}</b></h3>
              {lista(c)}
            </section>
          ))}
        </div>
      ) : (
        <>
          <nav className="tq-colunas" role="tablist">
            {COLUNAS.map(c => (
              <button key={c} type="button" role="tab" aria-selected={coluna === c} className={`is-${c}${coluna === c ? ' is-ativa' : ''}`} onClick={() => setColuna(c)}>
                <span>{t(`painel.tarefas.col.${c}`)}</span><b>{daColuna[c].length}</b>
              </button>
            ))}
          </nav>
          <div className="tq-lista-area" onTouchStart={inicioToque} onTouchEnd={fimToque}>{lista(coluna)}</div>
        </>
      )}
      <p className="painel-nota">{t('painel.tarefas.nota_arquivo')}</p>

      {aberta && (
        <Folha key={`${aberta.x.id || 'nova'}-${aberta.modo || ''}`} x={aberta.x} modoInicial={aberta.modo} t={t} locale={locale} urls={urls} setUrls={setUrls}
          onFechar={() => setAberta(null)} onMover={mover} onSalvar={salvar} onApagar={apagar} />
      )}
    </div>
  )
}
