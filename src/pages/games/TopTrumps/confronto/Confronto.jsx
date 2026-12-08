// Protótipo jogável do Confronto de cartas contra a IA. Só existe no
// servidor de desenvolvimento (rota em App.jsx guardada por import.meta.env.DEV).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dados from './cartas.json'
import * as R from './regras'
import './Confronto.css'
import Roleta from './Roleta'

const NOME_ATRIB = {
  potencia: 'Potência', agilidade: 'Agilidade', resistencia: 'Resistência', protecao: 'Proteção',
  poder_elemental: 'Poder Elemental', poder_mental: 'Poder Mental', nivel_xama: 'Nível Xamã',
  fator_caos: 'Fator Caos', energia: 'Energia',
}
const NOME_OBJ = {
  maior_soma: 'Maior Soma', menor_soma: 'Menor Soma', precisao: 'Precisão',
  equilibrio: 'Equilíbrio', contraste: 'Contraste', confronto: 'Confronto',
}
const DESC_OBJ = {
  maior_soma: 'maior soma vence', menor_soma: 'menor soma vence', precisao: 'soma mais perto do alvo vence',
  equilibrio: 'menor diferença entre maior e menor vence', contraste: 'maior diferença entre maior e menor vence',
  confronto: 'posição contra posição, cada uma com seu sentido',
}
const ELEM = { fogo: '🔥 Fogo', agua: '💧 Água', terra: '🪨 Terra', ar: '🌪 Ar', luz: '✨ Luz', trevas: '🌑 Trevas', neutro: '⚪ Neutro' }

const SENTIDO = { maior: 'Maior', menor: 'Menor' }
function textoObj(o, mostrarAlvo) {
  const extra = o.alvo ? ` · ${mostrarAlvo ? `alvo ${o.alvo}` : 'alvo revelado no round'}` : o.sentidos ? ` · ${o.sentidos.map(s => SENTIDO[s]).join(' · ')}` : ''
  return `${NOME_OBJ[o.tipo]} · ${o.n} atributos${extra}`
}
// A conta que decide o round, pra mostrar no histórico.
function conta(o, v) {
  const soma = v.reduce((s, x) => s + x, 0)
  if (o.tipo === 'precisao') return `soma ${soma}, distância ${Math.abs(soma - o.alvo)}`
  if (o.tipo === 'equilibrio' || o.tipo === 'contraste') return `diferença ${Math.max(...v) - Math.min(...v)}`
  if (o.tipo === 'confronto') return null
  return `soma ${soma}`
}
function placarConfronto(o, a, b) {
  let va = 0, vb = 0
  a.forEach((x, i) => { const d = o.sentidos[i] === 'menor' ? b[i] - x : x - b[i]; if (d > 0) va++; else if (d < 0) vb++ })
  return `posições ${va} × ${vb}`
}
function quem(r) { return r === 1 ? 'Você' : r === -1 ? 'IA' : 'Empate' }

export default function Confronto() {
  const navegar = useNavigate()
  const sair = <button className="cf-sair" aria-label="Sair" onClick={() => navegar('/games')}>✕</button>
  const [p, setP] = useState(null)
  const [objs, setObjs] = useState([])
  const [fase, setFase] = useState('inicio')
  const [escolhida, setEscolhida] = useState(null)
  const [cartaJ, setCartaJ] = useState(null)
  const [cartaIA, setCartaIA] = useState(null)
  const [rodada, setRodada] = useState(0)
  const [gJ, setGJ] = useState([])
  const [gIA, setGIA] = useState([])
  const [sel, setSel] = useState([])
  const [hist, setHist] = useState([])
  const [pendente, setPendente] = useState(null)
  const [fimTurno, setFimTurno] = useState(null)
  const [girando, setGirando] = useState(null)

  function comecar() {
    setP(R.novaPartida(dados.cartas))
    novoTurno()
  }
  function novoTurno() {
    setObjs(R.sortearObjetivos())
    setEscolhida(null); setCartaJ(null); setCartaIA(null)
    setRodada(0); setGJ([]); setGIA([]); setSel([]); setHist([]); setPendente(null); setFimTurno(null)
    setFase('escolha')
  }
  function confirmarCarta() {
    setCartaJ(escolhida)
    const maoIA = p.jogadores[1].mao
    const media = R.iaEscolherCarta(maoIA.map(R.cartaMedia), objs)
    setCartaIA(maoIA.find(c => c.id === media.id))
    setFase('round')
  }
  function alternar(k) {
    if (gJ.includes(k)) return
    if (sel.includes(k)) setSel(sel.filter(x => x !== k))
    else if (sel.length < objs[rodada].n) setSel([...sel, k])
  }
  function registrar(item) {
    const novo = [...hist, item]
    setHist(novo); setGJ([...gJ, ...item.kJ]); setGIA([...gIA, ...item.kIA]); setSel([])
    setFase('resultado')
  }
  function confirmarAtributos() {
    const o = objs[rodada]
    const kIA = R.iaEscolherAtributos(R.cartaMedia(cartaIA), o, gIA)
    const vJ = sel.map(k => R.rolar(cartaJ.atributos[k])), vIA = kIA.map(k => R.rolar(cartaIA.atributos[k]))
    const r = R.resolverObjetivo(o, vJ, vIA)
    setGirando({ o, kJ: sel, kIA, vJ, vIA, r })
    setFase('roleta')
  }
  function fimDaRoleta() {
    const item = girando
    setGirando(null)
    if (item.r !== 0) { registrar(item); return }
    const elems = R.elementosDaCarta(cartaJ)
    if (elems.length === 1) {
      const eIA = R.iaEscolherElemento(cartaIA)
      registrar({ ...item, eJ: elems[0], eIA, r: R.vantagemElemental(elems[0], eIA) })
    } else { setPendente(item); setFase('desempate') }
  }
  function escolherElemento(e) {
    const eIA = R.iaEscolherElemento(cartaIA)
    registrar({ ...pendente, eJ: e, eIA, r: R.vantagemElemental(e, eIA) })
    setPendente(null)
  }
  function seguir() {
    if (rodada < 2 && !R.turnoDecidido(hist.map(h => h.r))) { setRodada(rodada + 1); setFase('round'); return }
    const w = R.vencedorDoTurno(hist.map(h => h.r))
    const placar = [...p.placar]
    let acumulado = p.acumulado
    if (w === 1) { placar[0] += acumulado; acumulado = 1 }
    else if (w === -1) { placar[1] += acumulado; acumulado = 1 }
    else acumulado += 1
    setFimTurno({ w, ganhos: w ? p.acumulado : 0 })
    setP({ ...p, placar, acumulado })
    setFase('fim_turno')
  }
  function proximoTurno() {
    const [a, b] = p.jogadores
    const descarta = (j, c) => ({ ...j, mao: j.mao.filter(x => x !== c), descarte: [...j.descarte, c] })
    let ja = descarta(a, cartaJ), jb = descarta(b, cartaIA)
    const fimRegular = p.turno >= p.turnos
    let prorrogacao = p.prorrogacao
    if (prorrogacao) {
      if (fimTurno.w !== 0) { setFase('fim'); return }
    } else if (fimRegular) {
      if (p.placar[0] !== p.placar[1]) { setFase('fim'); return }
      prorrogacao = true
    }
    if (prorrogacao) {
      const sorteio = () => R.embaralhar(dados.cartas)[0]
      ja = { ...ja, mao: [sorteio()] }; jb = { ...jb, mao: [sorteio()] }
    } else {
      const compra = j => j.pilha.length ? { ...j, mao: [...j.mao, j.pilha[0]], pilha: j.pilha.slice(1) } : j
      ja = compra(ja); jb = compra(jb)
    }
    setP({ ...p, turno: p.turno + 1, prorrogacao, jogadores: [ja, jb] })
    novoTurno()
  }

  if (fase === 'inicio') {
    return (
      <div className="cf">
        {sair}
        <h1 className="cf-titulo">Confronto (protótipo com faixas)</h1>
        <p className="cf-texto">{R.TURNOS_PADRAO} turnos contra a IA. Cada turno tem 3 rounds; a mesma carta joga os 3 e cada atributo só pode ser usado uma vez no turno. Cada atributo é uma faixa: você escolhe vendo a faixa e a roleta sorteia o valor.</p>
        <div className="cf-acoes"><button className="cf-btn" onClick={comecar}>Começar</button></div>
      </div>
    )
  }

  const objAtual = objs[rodada]
  return (
    <div className="cf">
      {sair}
      <header className="cf-topo">
        <span>{p.prorrogacao ? 'Prorrogação' : `Turno ${p.turno}/${p.turnos}`}</span>
        <span>Você {p.placar[0]} × {p.placar[1]} IA</span>
        <span>Vale {p.acumulado} pt</span>
      </header>

      <ol className="cf-objs">
        {objs.map((o, i) => (
          <li key={i} className={`cf-obj${i === rodada && ['round', 'desempate'].includes(fase) ? ' is-atual' : ''}`}>
            <b>Round {i + 1}:</b>{' '}
            {i < 2 || rodada === 2 || fase === 'fim_turno' ? <>{textoObj(o, true)} <small>({DESC_OBJ[o.tipo]})</small></> : 'objetivo oculto'}
          </li>
        ))}
      </ol>

      {hist.length > 0 && (
        <ul className="cf-hist">
          {hist.map((h, i) => (
            <li key={i}>
              R{i + 1} {NOME_OBJ[h.o.tipo]}: você [{h.vJ.join(', ')}]{conta(h.o, h.vJ) && ` = ${conta(h.o, h.vJ)}`} × IA [{h.vIA.join(', ')}]{conta(h.o, h.vIA) && ` = ${conta(h.o, h.vIA)}`}
              {h.o.tipo === 'confronto' && ` · ${placarConfronto(h.o, h.vJ, h.vIA)}`}
              {h.eJ && <> · desempate {ELEM[h.eJ]} × {ELEM[h.eIA]}</>} → <b>{quem(h.r)}</b>
            </li>
          ))}
        </ul>
      )}

      {fase === 'fim_turno' && (
        <div className="cf-painel">
          <p><b>{fimTurno.w === 0 ? 'Turno sem vencedor: o valor acumula.' : `${quem(fimTurno.w)} venceu o turno (+${fimTurno.ganhos} pt).`}</b></p>
          <p>Sua carta: {cartaJ.nome} · Carta da IA: <b>{cartaIA.nome}</b></p>
          <Ficha carta={cartaIA} gastos={gIA} />
        </div>
      )}

      {fase === 'fim' && (
        <div className="cf-painel">
          <p className="cf-titulo">{p.placar[0] > p.placar[1] ? 'Você venceu a partida!' : 'A IA venceu a partida.'}</p>
          <p>Placar final: {p.placar[0]} × {p.placar[1]}</p>
        </div>
      )}

      <div className="cf-baixo">
        {fase === 'escolha' && (
          <>
            <p className="cf-instr">Escolha a carta deste turno{p.prorrogacao ? ' (prorrogação: carta sorteada)' : ''}:</p>
            <div className="cf-mao">
              {p.jogadores[0].mao.map(c => (
                <button key={c.id} className={`cf-carta${escolhida === c ? ' is-sel' : ''}`} onClick={() => setEscolhida(c)}>
                  <b>{c.nome}</b>
                  <span className="cf-elems">{R.elementosDaCarta(c).map(e => ELEM[e]).join(' ')}</span>
                  <span className="cf-mini">{dados.atributos.map(k => <i key={k}>{NOME_ATRIB[k].slice(0, 4)} {faixa(c.atributos[k])}</i>)}</span>
                </button>
              ))}
            </div>
            <div className="cf-acoes"><button className="cf-btn" disabled={!escolhida} onClick={confirmarCarta}>Confirmar carta</button></div>
          </>
        )}

        {fase === 'round' && (
          <>
            <p className="cf-instr">
              Round {rodada + 1}: escolha {objAtual.n} atributos de <b>{cartaJ.nome}</b>
              {objAtual.tipo === 'confronto' && ` — toque na ordem: ${objAtual.sentidos.map((s, i) => `${i + 1}º ${SENTIDO[s]}`).join(', ')}`}
            </p>
            <Ficha carta={cartaJ} gastos={gJ} sel={sel} onToque={alternar} />
            <Total obj={objAtual} faixas={sel.map(k => cartaJ.atributos[k])} />
            <div className="cf-acoes"><button className="cf-btn" disabled={sel.length !== objAtual.n} onClick={confirmarAtributos}>Confirmar</button></div>
          </>
        )}

        {fase === 'roleta' && (
          <Roleta item={girando} nomes={NOME_ATRIB} onFim={fimDaRoleta} />
        )}

        {fase === 'desempate' && (
          <>
            <p className="cf-instr">Empate técnico (diferença até {R.MARGEM_EMPATE}): você [{pendente.vJ.join(', ')}] × IA [{pendente.vIA.join(', ')}]. Escolha um elemento:</p>
            <div className="cf-acoes">
              {R.elementosDaCarta(cartaJ).map(e => <button key={e} className="cf-btn" onClick={() => escolherElemento(e)}>{ELEM[e]}</button>)}
            </div>
          </>
        )}

        {fase === 'resultado' && (
          <div className="cf-acoes"><button className="cf-btn" onClick={seguir}>{rodada < 2 && !R.turnoDecidido(hist.map(h => h.r)) ? 'Próximo round' : 'Resultado do turno'}</button></div>
        )}
        {fase === 'fim_turno' && <div className="cf-acoes"><button className="cf-btn" onClick={proximoTurno}>Continuar</button></div>}
        {fase === 'fim' && <div className="cf-acoes"><button className="cf-btn" onClick={comecar}>Jogar de novo</button></div>}
      </div>
    </div>
  )
}

function faixa(f) { return f.min === f.max ? `${f.min}` : `${f.min}–${f.max}` }

// Conta possível da escolha atual (mínimo a máximo), sem calculadora.
function Total({ obj, faixas }) {
  if (!faixas.length) return <p className="cf-total">Toque nos atributos para escolher.</p>
  const min = faixas.reduce((s, f) => s + f.min, 0), max = faixas.reduce((s, f) => s + f.max, 0)
  const partes = [`Soma possível ${min}–${max}`]
  if (obj.tipo === 'precisao') partes.push(`alvo ${obj.alvo}`)
  if (obj.tipo === 'confronto') partes.splice(0, 1, `Ordem: ${faixas.map((f, i) => `${i + 1}º ${SENTIDO[obj.sentidos[i]]} ${faixa(f)}`).join(' · ')}`)
  return <p className="cf-total">{partes.join(' · ')} ({faixas.length}/{obj.n})</p>
}

function Ficha({ carta, gastos, sel = [], onToque }) {
  return (
    <div className="cf-ficha">
      {dados.atributos.map(k => {
        const pos = sel.indexOf(k)
        return (
          <button key={k} disabled={!onToque || gastos.includes(k)}
            className={`cf-atrib${gastos.includes(k) ? ' is-gasto' : ''}${pos >= 0 ? ' is-sel' : ''}`}
            onClick={() => onToque?.(k)}>
            <span>{NOME_ATRIB[k]}</span><b>{faixa(carta.atributos[k])}</b>{pos >= 0 && <em>{pos + 1}</em>}
          </button>
        )
      })}
    </div>
  )
}
