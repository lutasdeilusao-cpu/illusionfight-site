// Jogo de investigação do Faro (point & click + quadro de pistas).
// Fase 1 — Vasculhar: o cômodo é uma ilustração; os objetos recortados ficam
// por cima, discretos (sem brilho até o cursor/seletor chegar perto). Tocar
// num objeto abre a pista dele (e às vezes um item vai pro bolso).
// Fase 2 — Quadro: as pistas achadas viram cartões; ligar duas com o fio
// vermelho testa uma dedução. Par certo = dedução (flag); par errado = a
// pista esfria (o caso aguenta `erros` ligações erradas).
// Caso com `comodos`: vários cômodos ligados por portas (setas desenhadas com o
// nome do destino); anda-se de um pro outro e as pistas de todos vão pro mesmo
// quadro. Caso sem `comodos` é um cômodo só (fundo/objetos no próprio caso).
// Esconderijo (`esconderijos` no cômodo): armário, gaveta, grade… Tocar abre
// (a arte `aberto` cobre o pedaço do fundo) e o objeto com `dentro: <id>` só
// aparece depois disso; esconderijo sem nada dentro mostra o aviso de vazio.
// Dica: 3 min sem nada novo (pista, esconderijo, cômodo, dedução), o jogo pergunta
// se quer uma dica. Aceitou: diz o cômodo da pista que falta e, nele, a pista (ou o
// esconderijo onde ela está) pisca; no quadro, piscam os dois cartões que fecham.
// Termina com onFim({ ok, flags, itens, pistas }). Toque, teclado e controle.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CASOS } from './casos'
import setaPorta from '../../assets/ui/porta-seta.webp'
import Panorama from '../comum/Panorama'
import { focarPrimeiro, useModoControle } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import { useLendasStore } from '../../store/useLendasStore'
import './investigacao.css'

const chave = (a, b) => [a, b].sort().join('+')
// sem nada novo por 3 min: oferece dica (no dev, ?dica encurta pra 5 s, pro teste)
const DEV_DICA = import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('dica')
const TRAVADO_MS = DEV_DICA ? 5000 : 3 * 60 * 1000
// recusou: pergunta de novo depois de 5 min; na 3ª pergunta dá pra desligar a
// dica SÓ daquele cômodo (no resto do jogo ela continua valendo)
const DE_NOVO_MS = DEV_DICA ? 7000 : 5 * 60 * 1000

export default function Investigacao({ t, caso: casoId, onFim }) {
  // objeto com `semFlag` some quando o save tem essa flag (ex.: perdeu o rastro,
  // chegou atrasado: alguém levou a pista); dedução que usava ele sai junto
  const flagsSave = useLendasStore(s => s.save?.flags)
  const caso = useMemo(() => {
    const base = CASOS[casoId]
    const fora = new Set()
    const filtra = objs => objs.filter(o => { const sai = o.semFlag && flagsSave?.[o.semFlag]; if (sai) fora.add(o.id); return !sai })
    const comodos = base.comodos && Object.fromEntries(Object.entries(base.comodos).map(([k, c]) => [k, { ...c, objetos: filtra(c.objetos) }]))
    const objetos = base.objetos && filtra(base.objetos)
    if (!fora.size) return base
    return { ...base, comodos, objetos, deducoes: base.deducoes.filter(d => !d.pistas.some(p => fora.has(p))) }
  }, [casoId]) // eslint-disable-line react-hooks/exhaustive-deps
  const comodos = useMemo(() => caso.comodos || { unico: { fundo: caso.fundo, proporcao: caso.proporcao, objetos: caso.objetos, esconderijos: caso.esconderijos, portas: [] } }, [caso])
  const [abertos, setAbertos] = useState([]) // esconderijos já abertos
  const todos = useMemo(() => Object.values(comodos).flatMap(c => c.objetos), [comodos])
  const [onde, setOnde] = useState(caso.inicio || 'unico')
  const [chega, setChega] = useState(null) // de que lado da sala você entra (0 = esquerda, 1 = direita)
  const aqui = comodos[onde]
  // só no dev: o robô de QA lê as deduções certas daqui (nunca vai pro build)
  if (import.meta.env.DEV) window.__ldjCaso = caso
  const modo = useModoControle()
  const T = (k, o) => t(`games.ldi.jogos.investigacao.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.investigacao.${k}`, o)
  const [fase, setFase] = useState('vasculhar')
  const [achados, setAchados] = useState([])
  const [aberto, setAberto] = useState(null) // objeto com a pista na tela
  const [sel, setSel] = useState(null) // 1º cartão escolhido no quadro
  const [feitas, setFeitas] = useState([]) // deduções acertadas (índices)
  const [tentadas, setTentadas] = useState([])
  const [erros, setErros] = useState(0)
  const [aviso, setAviso] = useState(null)
  const porPar = useMemo(() => new Map(caso.deducoes.map((d, i) => [chave(...d.pistas), i])), [caso])
  const comodoDe = useMemo(() => Object.fromEntries(Object.entries(comodos).flatMap(([k, c]) => c.objetos.map(o => [o.id, k]))), [comodos])

  // ---- dica pra quem travou ----
  const novidade = useRef(Date.now())
  const [visitados, setVisitados] = useState(() => [caso.inicio || 'unico'])
  const [perguntaDica, setPerguntaDica] = useState(false)
  const [dica, setDica] = useState(null) // { pista } no cômodo | { par: [a, b] } no quadro
  const marcarNovo = () => { novidade.current = Date.now() }
  useEffect(() => { marcarNovo() }, [achados.length, abertos.length, feitas.length, visitados.length])
  const [recusas, setRecusas] = useState({}) // { <cômodo ou 'quadro'>: n }
  const [semDica, setSemDica] = useState([]) // cômodos onde a pessoa desligou a dica
  const lugarDica = fase === 'quadro' ? 'quadro' : onde
  useEffect(() => {
    const tm = setInterval(() => {
      if (semDica.includes(lugarDica)) return
      const espera = recusas[lugarDica] ? DE_NOVO_MS : TRAVADO_MS
      if (!perguntaDica && !aberto && Date.now() - novidade.current >= espera) setPerguntaDica(true)
    }, 2000)
    return () => clearInterval(tm)
  }, [perguntaDica, aberto, recusas, semDica, lugarDica])
  const recusarDica = desligar => {
    setPerguntaDica(false); marcarNovo()
    setRecusas(r => ({ ...r, [lugarDica]: (r[lugarDica] || 0) + 1 }))
    if (desligar) setSemDica(l => [...l, lugarDica])
  }
  // a pista que falta: primeiro as que fecham dedução ainda não feita
  const faltando = () => {
    const usadas = caso.deducoes.filter((_, i) => !feitas.includes(i)).flatMap(d => d.pistas)
    return [...usadas, ...todos.map(o => o.id)].find(id => !achados.includes(id) && comodoDe[id])
  }
  const darDica = () => {
    setPerguntaDica(false); marcarNovo()
    if (fase === 'quadro') {
      const d = caso.deducoes.find((x, i) => !feitas.includes(i) && x.pistas.every(id => achados.includes(id)))
      if (d) { setDica({ par: d.pistas }); setAviso(G('dica_quadro')); return }
      const id = faltando(); if (id) setDica({ pista: id })
      setAviso(G('dica_volta')); return
    }
    const id = faltando()
    if (!id) { setAviso(G('dica_quadro_ja')); return }
    setDica({ pista: id })
    if (comodoDe[id] === onde) { const o = todos.find(x => x.id === id); setChega(o.x / 100); setFoco(f => f + 1); setAviso(G('dica_aqui')) }
    else setAviso(G('dica_comodo', { lugar: T(`comodo.${comodoDe[id]}`) }))
  }
  const [foco, setFoco] = useState(0) // remonta o panorama centrado na dica
  // a pista da dica: se está num esconderijo fechado, pisca o esconderijo
  const dicaObj = dica?.pista && comodoDe[dica.pista] === onde ? todos.find(o => o.id === dica.pista) : null
  const dicaEsconde = dicaObj?.dentro && !abertos.includes(dicaObj.dentro) ? dicaObj.dentro : null
  useEffect(() => { if (dica?.pista && achados.includes(dica.pista)) setDica(null) }, [achados, dica])
  useEffect(() => { if (dica?.par && feitas.some(i => caso.deducoes[i].pistas.every(p => dica.par.includes(p)))) setDica(null) }, [feitas, dica, caso])

  // seletor nasce no primeiro botão de cada fase / ao fechar a pista
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro(aberto ? '.ldj-pista button' : fase === 'quadro' ? '.ldj-invest__cartao' : '.ldj__acoes button:not([disabled])'), 250); return () => clearTimeout(tm) }, [fase, aberto])
  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 2200); return () => clearTimeout(tm) }, [aviso])

  const examinar = o => {
    somEscolha()
    if (!achados.includes(o.id)) setAchados(a => [...a, o.id])
    setAberto(o)
  }
  const ligar = id => {
    if (!sel) { setSel(id); return }
    if (sel === id) { setSel(null); return }
    const k = chave(sel, id)
    setSel(null)
    if (tentadas.includes(k)) { setAviso(G('ja_ligou')); return }
    setTentadas(l => [...l, k])
    const i = porPar.get(k)
    if (i !== undefined) { somEscolha(); setFeitas(f => [...f, i]) } // a dedução aparece no quadro; sem aviso repetido
    else { setErros(e => e + 1); setAviso(G('nao_fecha')) }
  }
  const fechar = () => {
    const ok = feitas.length >= caso.minimo
    onFim({
      ok,
      flags: feitas.map(i => caso.deducoes[i].flag),
      itens: todos.filter(o => o.item && achados.includes(o.id)).map(o => o.item),
      pistas: feitas.map(i => T(`deducao.${i}`)),
    })
  }
  const abrir = e => {
    somEscolha()
    setAbertos(l => [...l, e.id])
    if (!todos.some(o => o.dentro === e.id)) setAviso(t(`games.ldi.jogos.investigacao.${casoId}.esc.${e.id}`, { defaultValue: G('vazio') }))
  }
  const visivel = o => !o.dentro || abertos.includes(o.dentro)
  // Refaz só o quadro: os objetos achados ficam (Isaias, 08/12/2026: não faz
  // sentido vasculhar tudo de novo pra tentar as ligações outra vez).
  const refazerQuadro = () => { setSel(null); setFeitas([]); setTentadas([]); setErros(0); setDica(null); setAviso(null) }
  // Chances = o dobro das deduções do caso (Isaias, 08/12/2026); `caso.erros` não vale mais.
  const limite = caso.deducoes.length * 2
  const esfriou = erros >= limite
  const tudo = feitas.length === caso.deducoes.length

  return (
    <div className="ldj ldj-invest" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div>
          <small>{G('rotulo')}</small>
          <h2>{T('titulo')}</h2>
        </div>
        <span className="ldj__placar">{fase === 'vasculhar' ? G('achados', { n: achados.length, total: todos.length }) : `${G('deducoes', { n: feitas.length, total: caso.deducoes.length })} · ${G('chances', { c: Math.max(0, limite - erros) })}`}</span>
      </header>

      {fase === 'vasculhar' && (
        <>
          <p className="ldj__dica">{T('intro')}</p>
          {/* cenário grande: arrasta de um lado pro outro (dedo, mouse, setas) */}
          {caso.comodos && <p className="ldj-invest__comodo">{T(`comodo.${onde}`)}</p>}
          <Panorama key={`${onde}-${foco}`} proporcao={aqui.proporcao} inicio={chega ?? aqui.inicio ?? 0.5} alto={aqui.alto} inicioY={aqui.inicioY} rotulo={T('titulo')}>
            <img className="ldj-invest__fundo" src={aqui.fundo} alt="" draggable="false" />
            {(aqui.esconderijos || []).map(e => abertos.includes(e.id)
              ? <img key={e.id} className="ldj-invest__aberto" src={e.aberto} alt="" draggable="false" style={{ left: `${e.ax}%`, top: `${e.ay}%`, width: `${e.aw}%` }} />
              : <button key={e.id} type="button" tabIndex={-1} data-pano-largo="" className={`ldj-invest__esconde${dicaEsconde === e.id ? ' is-dica' : ''}`} style={{ left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%`, height: `${e.h}%` }}
                  onClick={() => abrir(e)} aria-label={G(e.acao || 'abrir')} />)}
            {aqui.objetos.filter(visivel).map(o => (
              <button key={o.id} type="button" tabIndex={-1} className={`ldj-invest__obj${achados.includes(o.id) ? ' is-visto' : ''}${dicaObj?.id === o.id ? ' is-dica' : ''}`}
                style={{ left: `${o.x}%`, top: `${o.y}%`, width: `${o.w}%` }} onClick={() => examinar(o)} aria-label={T(`obj.${o.id}.nome`)}>
                <img src={o.arte} alt="" draggable="false" />
              </button>
            ))}
            {(aqui.portas || []).map(p => (
              <button key={p.para} type="button" tabIndex={-1} className="ldj-invest__porta" style={{ left: `${p.x}%`, top: `${p.y}%` }}
                onClick={() => { somEscolha(); const o = dica?.pista && comodoDe[dica.pista] === p.para && todos.find(x => x.id === dica.pista); setChega(o ? o.x / 100 : p.chega ?? null); setOnde(p.para); setVisitados(v => v.includes(p.para) ? v : [...v, p.para]); if (o) setAviso(G('dica_aqui')) }} aria-label={G('ir_para', { lugar: T(`comodo.${p.para}`) })}>
                <img src={setaPorta} alt="" draggable="false" style={p.giro ? { transform: `rotate(${p.giro}deg)` } : undefined} />
                <span>{T(`comodo.${p.para}`)}</span>
              </button>
            ))}
          </Panorama>
          <p className="ldj-invest__arraste">{G(modo === 'teclado' || modo === 'controle' ? 'lupa' : 'arraste')}</p>
          <div className="ldj__acoes">
            <button type="button" className="lk-botao lk-botao--principal" disabled={achados.length < 2} onClick={() => setFase('quadro')}>{G('ir_quadro')}</button>
          </div>
        </>
      )}

      {fase === 'quadro' && (
        <>
          <p className="ldj__dica">{esfriou ? G('esfriou') : tudo ? G('tudo') : G('quadro_dica')}</p>
          <div className="ldj-invest__quadro">
            {achados.map(id => {
              const o = todos.find(x => x.id === id)
              const usado = feitas.some(i => caso.deducoes[i].pistas.includes(id))
              return (
                <button key={id} type="button" disabled={esfriou || tudo}
                  data-pista={id} className={`ldj-invest__cartao${sel === id ? ' is-sel' : ''}${usado ? ' is-ligado' : ''}${dica?.par?.includes(id) ? ' is-dica' : ''}`} onClick={() => ligar(id)}>
                  <img src={o.arte} alt="" draggable="false" />
                  <b>{T(`obj.${id}.nome`)}</b>
                  <small>{T(`obj.${id}.pista`)}</small>
                </button>
              )
            })}
          </div>
          {feitas.length > 0 && (
            <ul className="ldj-invest__deducoes">
              {feitas.map(i => <li key={i}>{T(`deducao.${i}`)}</li>)}
            </ul>
          )}
          <div className="ldj__acoes">
            {!esfriou && !tudo && <button type="button" className="lk-botao" onClick={() => setFase('vasculhar')}>{G('voltar_comodo')}</button>}
            {(esfriou || feitas.length < caso.minimo) && <button type="button" className="lk-botao lk-botao--papel" onClick={refazerQuadro}>{G('recomecar')}</button>}
            <button type="button" className="lk-botao lk-botao--principal" onClick={fechar}>{G(feitas.length < caso.minimo ? 'fechar_assim' : 'fechar_caso')}</button>
          </div>
        </>
      )}

      <AnimatePresence>
        {aberto && (
          <motion.div key="pista" className="ldj-pista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAberto(null)}>
            <motion.div className="lk-painel ldj-pista__caixa" initial={{ scale: 0.9, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} onClick={e => e.stopPropagation()}>
              <img src={aberto.arte} alt="" />
              <b>{T(`obj.${aberto.id}.nome`)}</b>
              <p>{T(`obj.${aberto.id}.pista`)}</p>
              {aberto.item && <small className="ldj-pista__item">{G('item_bolso', { item: t(`games.ldi.itens.${aberto.item}.nome`) })}</small>}
              <button type="button" className="lk-botao" onClick={() => setAberto(null)}>{G('anotar')}</button>
            </motion.div>
          </motion.div>
        )}
        {perguntaDica && (
          <motion.div key="dica" className="ldj-pista ldj-dica" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="lk-painel ldj-pista__caixa">
              <b>{G('dica_titulo')}</b>
              <p>{G('dica_pergunta')}</p>
              <button type="button" className="lk-botao lk-botao--principal" onClick={darDica}>{G('dica_sim')}</button>
              <button type="button" className="lk-botao lk-botao--papel" onClick={() => recusarDica(false)}>{G('dica_nao')}</button>
              {(recusas[lugarDica] || 0) >= 2 && <button type="button" className="ldj-dica__desligar" onClick={() => recusarDica(true)}>{G('dica_desligar')}</button>}
            </div>
          </motion.div>
        )}
        {aviso && (
          <motion.p key="aviso" className="ldj__aviso" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
