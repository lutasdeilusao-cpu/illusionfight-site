// Protótipo do Super Trunfo com faixas + roleta, contra a IA. Rota só admin.
// Regras em regras.js. Textos ainda só em PT (i18n entra com a arte).
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dados from './cartas.json'
import * as R from './regras'
import Carta from './Carta'
import Slot from './Slot'
import versoUrl from '../arte/verso.webp'
import './Confronto.css'

const NOME_ATRIB = {
  potencia: 'Potência', agilidade: 'Agilidade', resistencia: 'Resistência', protecao: 'Proteção',
  poder_elemental: 'Poder Elemental', poder_mental: 'Poder Mental', nivel_xama: 'Nível Xamã',
  fator_caos: 'Fator Caos', energia: 'Energia',
}
function nomeDesafio(d) {
  switch (d.tipo) {
    case 'maior': return 'Maior número vence'
    case 'menor': return 'Menor número vence'
    case 'alvo': return `Mais perto de ${d.alvo} vence`
    case 'estouro': return `Chegue perto de ${d.alvo} sem passar (os dois passaram: menor vence)`
    case 'faixa': return `Caia entre ${d.alvo} e ${d.alvo + 20} (os dois ou nenhum: mais perto de ${d.alvo + 10})`
    case 'longe': return 'Mais longe de 50 vence'
    case 'digitos': return 'Maior soma dos dígitos vence (empate: maior número)'
    case 'digitos_menor': return 'Menor soma dos dígitos vence (empate: menor número)'
    case 'unidade': return 'Maior último dígito vence (empate: maior número)'
    case 'par': return 'Número par vence (os dois iguais: maior número)'
    case 'impar': return 'Número ímpar vence (os dois iguais: maior número)'
    case 'espelho': return 'Maior número de trás pra frente vence (47 vira 74)'
    default: return ''
  }
}
const PPT_ICONE = { pedra: '✊ Pedra', papel: '✋ Papel', tesoura: '✌️ Tesoura' }
function quem(r) { return r === 1 ? 'Você' : r === -1 ? 'IA' : 'Empate' }
function faixa(f) { return f.min === f.max ? `${f.min}` : `${f.min}–${f.max}` }

export default function Confronto() {
  const navegar = useNavigate()
  const [p, setP] = useState(null)
  const [desafios, setDesafios] = useState([])
  const [fase, setFase] = useState('inicio')
  const [escolhida, setEscolhida] = useState(null)
  const [cartaJ, setCartaJ] = useState(null)
  const [cartaIA, setCartaIA] = useState(null)
  const [rodada, setRodada] = useState(0)
  const [gJ, setGJ] = useState([])
  const [gIA, setGIA] = useState([])
  const [sel, setSel] = useState(null)
  const [hist, setHist] = useState([])
  const [girando, setGirando] = useState(null)
  const [ppt, setPpt] = useState([])
  const [fimTurno, setFimTurno] = useState(null)
  const [estadoMao, setEstadoMao] = useState('monte')
  const timersMao = useRef([])

  function limparTimersMao() {
    timersMao.current.forEach(clearTimeout)
    timersMao.current = []
  }

  function prefereMovimentoReduzido() {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  }

  useEffect(() => () => limparTimersMao(), [])

  const maoJogador = p?.jogadores?.[0]?.mao || []

  useEffect(() => {
    limparTimersMao()
    if (fase !== 'escolha' || !maoJogador.length) return
    if (prefereMovimentoReduzido()) {
      setEstadoMao('pronto')
      return
    }
    setEstadoMao('monte')
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setEstadoMao('distribuindo')
        const t = setTimeout(() => setEstadoMao('pronto'), maoJogador.length * 80 + 440)
        timersMao.current.push(t)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      limparTimersMao()
    }
  }, [fase, p?.turno])

  function finalizarConfirmacao(carta) {
    setCartaJ(carta)
    setCartaIA(R.iaEscolherCarta(p.jogadores[1].mao, desafios))
    setFase('round')
  }

  function confirmarCarta() {
    if (!escolhida || estadoMao === 'voando') return
    if (prefereMovimentoReduzido()) {
      finalizarConfirmacao(escolhida)
      return
    }
    limparTimersMao()
    setEstadoMao('voando')
    const carta = escolhida
    const t = setTimeout(() => finalizarConfirmacao(carta), 380)
    timersMao.current.push(t)
  }

  useEffect(() => {
    if (fase !== 'escolha' || estadoMao === 'voando' || !maoJogador.length) return
    function onKeyDown(e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        const idxAtual = maoJogador.indexOf(escolhida)
        const delta = e.key === 'ArrowRight' ? 1 : -1
        const prox = idxAtual === -1
          ? (delta === 1 ? 0 : maoJogador.length - 1)
          : (idxAtual + delta + maoJogador.length) % maoJogador.length
        setEscolhida(maoJogador[prox])
      } else if (e.key === 'Enter' && escolhida) {
        if (e.target instanceof HTMLElement && e.target.closest('.cf-sair')) return
        e.preventDefault()
        confirmarCarta()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fase, estadoMao, maoJogador, escolhida])

  function comecar() {
    setP(R.novaPartida(dados.cartas))
    novoTurno()
  }
  function novoTurno() {
    setDesafios(R.sortearDesafios())
    setEscolhida(null); setCartaJ(null); setCartaIA(null)
    setRodada(0); setGJ([]); setGIA([]); setSel(null); setHist([]); setPpt([]); setFimTurno(null)
    setFase('escolha')
  }
  function jogar() {
    const d = desafios[rodada]
    const kIA = R.iaEscolherAtributo(cartaIA, desafios, rodada, gIA)
    const vJ = R.rolar(cartaJ.atributos[sel]), vIA = R.rolar(cartaIA.atributos[kIA])
    setGirando({
      d,
      kJ: [sel],
      kIA: [kIA],
      fJ: cartaJ.atributos[sel],
      fIA: cartaIA.atributos[kIA],
      vJ: [vJ],
      vIA: [vIA],
      r: R.resolverDesafio(d, vJ, vIA),
    })
    setFase('roleta')
  }
  function fimDaRoleta() {
    const it = girando
    setHist([...hist, it]); setGJ([...gJ, it.kJ[0]]); setGIA([...gIA, it.kIA[0]])
    setSel(null); setGirando(null)
    setFase('resultado')
  }
  function seguir() {
    const res = hist.map(h => h.r)
    if (rodada < 2 && !R.turnoDecidido(res)) { setRodada(rodada + 1); setFase('round'); return }
    const w = R.vencedorDoTurno(res)
    if (w === 0) { setFase('ppt'); return }
    fecharTurno(w)
  }
  function jogarPPT(m) {
    const mIA = R.pptIA(), r = R.resolverPPT(m, mIA)
    setPpt([...ppt, { m, mIA, r }])
    if (r !== 0) fecharTurno(r, true)
  }
  function fecharTurno(w, porPPT = false) {
    const placar = [...p.placar]
    placar[w === 1 ? 0 : 1] += 1
    setFimTurno({ w, porPPT })
    setP({ ...p, placar })
    setFase('fim_turno')
  }
  function proximoTurno() {
    if (p.turno >= p.turnos) { setFase('fim'); return }
    const tira = (j, c) => {
      const mao = j.mao.filter(x => x !== c)
      return j.pilha.length ? { mao: [...mao, j.pilha[0]], pilha: j.pilha.slice(1) } : { ...j, mao }
    }
    setP({ ...p, turno: p.turno + 1, jogadores: [tira(p.jogadores[0], cartaJ), tira(p.jogadores[1], cartaIA)] })
    novoTurno()
  }

  const sair = <button className="cf-sair" aria-label="Sair" onClick={() => navegar('/games')}>✕</button>

  if (fase === 'inicio') {
    return (
      <div className="cf">
        {sair}
        <h1 className="cf-titulo">Super Trunfo com faixas (protótipo)</h1>
        <p className="cf-texto">{R.TURNOS_PADRAO} turnos contra a IA. Em cada turno você escolhe uma carta e ela enfrenta 3 desafios. Em cada desafio você escolhe 1 atributo (cada um só uma vez por turno). O atributo é uma faixa: o número sai na roleta.</p>
        <p className="cf-texto">Quem vencer mais desafios leva o turno. Empate: pedra, papel e tesoura.</p>
        <div className="cf-baixo"><div className="cf-acoes"><button className="cf-btn" onClick={comecar}>Começar</button></div></div>
      </div>
    )
  }

  const dAtual = desafios[rodada]
  return (
    <div className={`cf${fase === 'roleta' ? ' is-giro' : ''}`}>
      {sair}
      <header className="cf-topo">
        <span>Turno {p.turno}/{p.turnos}</span>
        <span>Você {p.placar[0]} × {p.placar[1]} IA</span>
      </header>

      <ol className="cf-objs">
        {desafios.map((d, i) => (
          <li key={i} className={`cf-obj${i === rodada && ['round', 'roleta'].includes(fase) ? ' is-atual' : ''}`}>
            <b>Desafio {i + 1}:</b> {nomeDesafio(d)}
            {hist[i] && <> · {hist[i].vJ[0]} × {hist[i].vIA[0]} → <b>{quem(hist[i].r)}</b></>}
          </li>
        ))}
      </ol>

      {fase === 'fim_turno' && (
        <div className="cf-painel">
          <p><b>{quem(fimTurno.w)} venceu o turno{fimTurno.porPPT ? ' no pedra, papel e tesoura' : ''}.</b></p>
          <p>Sua carta: {cartaJ.nome} · Carta da IA: <b>{cartaIA.nome}</b></p>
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
            <p className="cf-instr">Escolha a carta para esses 3 desafios:</p>
            <div className={`cf-leque is-${estadoMao}`} role="listbox" aria-label="Sua mão de cartas">
              <div className="cf-monte" aria-hidden="true">
                <img src={versoUrl} alt="" draggable={false} />
              </div>
              {maoJogador.map((c, i) => {
                const off = i - (maoJogador.length - 1) / 2
                const ang = off * 7
                const arc = off * off * 7
                const selAtual = escolhida === c
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={selAtual}
                    className={`cf-leque-carta${selAtual ? ' is-sel' : ''}`}
                    style={{ '--i': i, '--off': off, '--ang': `${ang}deg`, '--arc': `${arc}px` }}
                    disabled={estadoMao === 'voando'}
                    onClick={() => setEscolhida(c)}
                  >
                    <span className="cf-leque-flip">
                      <span className="cf-leque-face is-frente">
                        <Carta carta={c} tamanho="mini" selecionada={selAtual} />
                      </span>
                      <span className="cf-leque-face is-verso" aria-hidden="true">
                        <img src={versoUrl} alt="" draggable={false} />
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="cf-acoes">
              <button
                className="cf-btn"
                disabled={!escolhida || estadoMao === 'voando'}
                onClick={confirmarCarta}
              >
                Confirmar carta
              </button>
            </div>
          </>
        )}

        {fase === 'round' && (
          <>
            <p className="cf-instr">Desafio {rodada + 1}: <b>{nomeDesafio(dAtual)}</b>. Escolha 1 atributo de <b>{cartaJ.nome}</b>:</p>
            <div className="cf-carta-palco">
              <Carta carta={cartaJ} tamanho="grande" gastos={gJ} sel={sel} onAtrib={setSel} />
            </div>
            <div className="cf-acoes"><button className="cf-btn" disabled={!sel} onClick={jogar}>Jogar</button></div>
          </>
        )}

        {fase === 'roleta' && <Slot item={girando} nomes={NOME_ATRIB} onFim={fimDaRoleta} />}

        {fase === 'resultado' && (
          <div className="cf-acoes"><button className="cf-btn" onClick={seguir}>{rodada < 2 && !R.turnoDecidido(hist.map(h => h.r)) ? 'Próximo desafio' : 'Resultado do turno'}</button></div>
        )}

        {fase === 'ppt' && (
          <>
            <p className="cf-instr"><b>Turno empatado!</b> Pedra, papel e tesoura até alguém ganhar.</p>
            {ppt.map((x, i) => <p key={i} className="cf-instr">Você {PPT_ICONE[x.m]} × {PPT_ICONE[x.mIA]} IA → {quem(x.r)}</p>)}
            <div className="cf-acoes cf-ppts">
              {R.PPT.map(m => <button key={m} className={`cf-ppt is-${m}`} aria-label={PPT_ICONE[m]} onClick={() => jogarPPT(m)}><span>{PPT_ICONE[m]}</span></button>)}
            </div>
          </>
        )}

        {fase === 'fim_turno' && <div className="cf-acoes"><button className="cf-btn" onClick={proximoTurno}>Continuar</button></div>}
        {fase === 'fim' && <div className="cf-acoes"><button className="cf-btn" onClick={comecar}>Jogar de novo</button></div>}
      </div>
    </div>
  )
}
