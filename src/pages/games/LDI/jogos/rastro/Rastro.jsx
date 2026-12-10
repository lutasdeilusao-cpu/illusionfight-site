// Seguir o rastro (Faro): um bairro inteiro de Marelia visto de cima, largo,
// arrastável, com becos pra todo lado (inclusive pra trás). De cada cruzamento
// saem trilhas de pegadas IGUAIS: a pegada só mostra por onde dá pra ir. Quem
// decide é o que ficou no chão perto de cada saída (café derramado, cordão de
// crachá, água de fora...) — o Faro examina e segue o que bate com o suspeito.
// As pegadas secam da última pra primeira: secou tudo, o rastro esfria um ponto
// e as saídas viram só marca apagada. Trilha errada = beco sem saída (esfria).
// Acertou um cruzamento, as tentativas voltam cheias (Isaias, 04/12/2026).
// No fim não tem porta marcada: você toca nas entradas possíveis (alçapão,
// escada, grade...) até a certa acender. onFim({ ok, flags, ... }).
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Panorama from '../comum/Panorama'
import { RASTROS } from './rastros'
import { focarPrimeiro, modoControle } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './rastro.css'

const PES = 6 // pegadas visíveis em cada saída

// pegadas ao longo de um trecho, viradas pra direção dele
function pegadasDoTrecho(a, b, n) {
  const dx = b.x - a.x, dy = b.y - a.y
  const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90
  return Array.from({ length: n }, (_, i) => ({ x: a.x + dx * (i + 0.6) / (n + 0.6), y: a.y + dy * (i + 0.6) / (n + 0.6), ang, par: i % 2 }))
}
const passosDe = (a, b) => Math.max(2, Math.round(Math.hypot(b.x - a.x, (b.y - a.y) / 2) / 3.2))

export default function Rastro({ t, caso: casoId, onFim }) {
  const caso = RASTROS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.rastro.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.rastro.${k}`, o)
  const nos = useMemo(() => Object.fromEntries(caso.nos.map(n => [n.id, n])), [caso])
  const [aqui, setAqui] = useState(caso.inicio)
  const [feito, setFeito] = useState([caso.inicio])
  const [frio, setFrio] = useState(caso.frio)
  const [aviso, setAviso] = useState(null)
  const [lendo, setLendo] = useState(null) // pista aberta
  const [vistas, setVistas] = useState([])
  const [seco, setSeco] = useState(0) // 0 → 1: quanto da trilha já secou
  const [fase, setFase] = useState('rastro') // rastro | entrada | fim
  const [ok, setOk] = useState(null)
  const [tentadas, setTentadas] = useState([])
  const [falhas, setFalhas] = useState(0) // trilha errada, pegadas secas ou entrada errada: a partir da 1ª aparece o botão de dica
  const [dicaAtual, setDicaAtual] = useState(null) // { texto, alvo: 'objeto' | 'trilha' | 'entrada', id }
  const relogio = useRef({ base: 0, gasto: 0 })

  // saídas deste cruzamento: trilhas nos dois sentidos, menos de onde você veio
  const saidas = useMemo(() => caso.trilhas.flatMap(tr => tr.de === aqui ? [{ ...tr, alvo: tr.para }] : tr.para === aqui && tr.volta ? [{ ...tr, alvo: tr.de }] : [])
    .filter(s => !feito.includes(s.alvo)), [caso, aqui, feito])

  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 2600); return () => clearTimeout(tm) }, [aviso])
  useEffect(() => { document.querySelector('.ldj-rastro__aqui')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }) }, [aqui])

  // relógio da secagem: corre só no rastro e para enquanto você lê uma pista
  useEffect(() => { relogio.current = { base: performance.now(), gasto: 0 }; setSeco(0) }, [aqui])
  useEffect(() => {
    if (fase !== 'rastro' || seco >= 1) return
    if (lendo) return // lendo uma pista: a água espera (o tempo já foi somado quando abriu)
    relogio.current.base = performance.now()
    const id = setInterval(() => {
      const s = Math.min(1, (relogio.current.gasto + performance.now() - relogio.current.base) / (caso.seca * 1000 * (modoControle() === 'teclado' || modoControle() === 'controle' ? 1.8 : 1)))
      setSeco(s)
      if (s >= 1) { setFrio(f => { const n = f - 1; if (n <= 0) { setFase('fim'); setOk(false) } return n }); setAviso(G('secou')); setFalhas(n => n + 1) }
    }, 120)
    return () => { clearInterval(id); relogio.current.gasto += performance.now() - relogio.current.base }
  }, [fase, lendo, seco >= 1, aqui]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (lendo) { const tm = setTimeout(() => focarPrimeiro('.ldj-pista button'), 200); return () => clearTimeout(tm) } }, [lendo])

  const examinar = (p, chave) => { somEscolha(); setLendo(p); setVistas(v => (v.includes(chave) ? v : [...v, chave])) }

  const seguir = s => {
    if (fase !== 'rastro') return
    somEscolha()
    if (!s.certa) {
      const n = frio - 1
      setFrio(n); setAviso(T(`beco.${s.alvo}`)); setFalhas(f => f + 1)
      if (n <= 0) { setFase('fim'); setOk(false) }
      return
    }
    setFrio(caso.frio) // acertou o cruzamento: as tentativas voltam cheias
    setFeito(f => [...f, s.alvo]); setAqui(s.alvo)
    if (s.alvo === caso.destino) { setFase('entrada'); setAviso(T('chegou')) }
  }

  const tentarEntrada = e => {
    if (fase !== 'entrada') return
    somEscolha()
    setTentadas(v => (v.includes(e.id) ? v : [...v, e.id]))
    if (e.certa) { setFase('fim'); setOk(true) } else { setAviso(T(`entrada.${e.id}`)); setFalhas(f => f + 1) }
  }

  // dica: a saída certa deste cruzamento (o que o suspeito deixou no chão) ou, no fim, a entrada certa
  const darDica = () => {
    if (fase === 'entrada') {
      const e = caso.entradas.find(x => x.certa)
      const sobram = caso.entradas.filter(x => !tentadas.includes(x.id)).length
      return setDicaAtual({ texto: G('dica_entrada', { n: sobram }), alvo: 'entrada', id: e.id })
    }
    const s = saidas.find(x => x.certa)
    if (!s || !s.pista) return
    const el = T(`pista.${s.pista.id}.nome`)
    if (!vistas.includes(`${aqui}>${s.alvo}`)) return setDicaAtual({ texto: G('dica_pista', { el }), alvo: 'objeto', id: s.alvo })
    setDicaAtual({ texto: G('dica_trilha', { el }), alvo: 'trilha', id: s.alvo })
  }
  useEffect(() => { setDicaAtual(null) }, [aqui, fase])

  const reiniciar = () => { setAqui(caso.inicio); setFeito([caso.inicio]); setFrio(caso.frio); setVistas([]); setTentadas([]); setFase('rastro'); setOk(null); setSeco(0); setDicaAtual(null) }
  const visiveis = Math.ceil(PES * (1 - seco)) // seca da última pra primeira
  const dica = fase === 'fim' ? (ok ? T('achou') : `${G('esfriou')} ${T('perdeu')}`) : fase === 'entrada' ? T('procure') : T('intro')
  const textoDica = fase !== 'fim' && dicaAtual ? dicaAtual.texto : dica

  return (
    <div className="ldj ldj-rastro" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('frio', { n: Math.max(0, frio) })}</span>
      </header>
      <p className="ldj__dica">{textoDica}</p>
      {fase === 'rastro' && <div className="ldj-rastro__seca" aria-hidden="true"><i style={{ '--v': 1 - seco }} /></div>}

      <Panorama proporcao={caso.proporcao} inicio={0} rotulo={T('titulo')}>
        <img className="ldj-invest__fundo" src={caso.mapa} alt="" draggable="false" />
        {/* o caminho já andado fica marcado */}
        {feito.slice(1).map((id, i) => pegadasDoTrecho(nos[feito[i]], nos[id], passosDe(nos[feito[i]], nos[id])).map((p, k) => (
          <img key={`f${i}-${k}`} className={`ldj-rastro__pe is-andado${p.par ? ' is-par' : ''}`} src={caso.pe} alt="" style={{ left: `${p.x}%`, top: `${p.y}%`, '--ang': `${p.ang}deg` }} />
        )))}
        {/* saídas daqui: pegadas iguais, secando da última pra primeira */}
        {fase === 'rastro' && saidas.map(s => pegadasDoTrecho(nos[aqui], nos[s.alvo], PES).map((p, k) => (
          <button key={`${s.alvo}-${k}`} type="button" tabIndex={-1} onClick={() => seguir(s)}
            className={`ldj-rastro__trilha${k < visiveis ? '' : ' is-seca'}${p.par ? ' is-par' : ''}${dicaAtual?.alvo === 'trilha' && dicaAtual.id === s.alvo ? ' is-dica' : ''}`} aria-label={k ? undefined : G('seguir')}
            style={{ left: `${p.x}%`, top: `${p.y}%`, '--ang': `${p.ang}deg` }}>
            <img src={caso.pe} alt="" />
          </button>
        )))}
        {/* o que ficou no chão perto de cada saída */}
        {/* fica do lado da trilha (não em cima das pegadas) e some depois de anotado */}
        {fase === 'rastro' && saidas.filter(s => s.pista && !vistas.includes(`${aqui}>${s.alvo}`)).map(s => {
          const a = nos[aqui], b = nos[s.alvo], dx = (b.x - a.x) * caso.proporcao, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1
          return (
            <button key={`p-${s.alvo}`} type="button" tabIndex={-1} className={`ldj-rastro__objeto${dicaAtual?.alvo === 'objeto' && dicaAtual.id === s.alvo ? ' is-dica' : ''}`}
              onClick={() => examinar(s.pista, `${aqui}>${s.alvo}`)} aria-label={T(`pista.${s.pista.id}.nome`)}
              style={{ left: `${a.x + (b.x - a.x) * 0.4 - (dy / n) * 2.2}%`, top: `${a.y + dy * 0.4 + (dx / n) * 6.6}%` }}>
              <img src={s.pista.arte} alt="" draggable="false" />
            </button>
          )
        })}
        {/* no fim: entradas possíveis, nenhuma marcada */}
        {fase !== 'rastro' && caso.entradas.map(e => (
          <button key={e.id} type="button" tabIndex={-1} className={`ldj-rastro__entrada${tentadas.includes(e.id) ? ' is-tentada' : ''}${ok && e.certa ? ' is-acesa' : ''}${dicaAtual?.alvo === 'entrada' && dicaAtual.id === e.id && !ok ? ' is-dica' : ''}`}
            onClick={() => tentarEntrada(e)} aria-label={T(`entrada_nome.${e.id}`)} style={{ left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%` }}>
            {ok && e.certa && <img src={caso.marcador} alt="" />}
          </button>
        ))}
        <img className="ldj-rastro__aqui" src={caso.marcador} alt="" style={{ left: `${nos[aqui].x}%`, top: `${nos[aqui].y}%` }} />
      </Panorama>

      <div className="ldj__acoes">
        {fase !== 'fim' && falhas > 0 && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {fase === 'fim' && !ok && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fase === 'fim' && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok, flags: ok ? caso.flags : (caso.flagsFalha || []), itens: [], pistas: ok ? [T('achou')] : [] })}>{G('continuar')}</button>}
      </div>

      <AnimatePresence>
        {lendo && (
          <motion.div key="pista" className="ldj-pista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLendo(null)}>
            <motion.div className="lk-painel ldj-pista__caixa" initial={{ scale: 0.9, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} onClick={e => e.stopPropagation()}>
              <img src={lendo.arte} alt="" />
              <b>{T(`pista.${lendo.id}.nome`)}</b>
              <p>{T(`pista.${lendo.id}.texto`)}</p>
              <button type="button" className="lk-botao lk-botao--principal" onClick={() => setLendo(null)}>{G('anotar')}</button>
            </motion.div>
          </motion.div>
        )}
        {aviso && <motion.p key={aviso} className="ldj__aviso" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}
      </AnimatePresence>
    </div>
  )
}
