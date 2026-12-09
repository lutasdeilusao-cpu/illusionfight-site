// Protótipo do Super Trunfo com faixas + roleta, contra a IA. Rota só admin.
// Regras em regras.js. Textos ainda só em PT (i18n entra com a arte).
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dados from './cartas.json'
import * as R from './regras'
import Carta, { ATRIBUTOS_ORDEM } from './Carta'
import CartaZoom from './CartaZoom'
import Slot from './Slot'
import useControle from './useControle'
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

function primeiroAtribLivre(gastos) {
  return ATRIBUTOS_ORDEM.find(k => !gastos.includes(k)) || null
}

function moverAtrib(atual, direcao, gastos) {
  const livres = ATRIBUTOS_ORDEM.filter(k => !gastos.includes(k))
  if (!livres.length) return null
  let idx = atual ? ATRIBUTOS_ORDEM.indexOf(atual) : -1
  if (idx === -1) return livres[0]
  const dr = direcao === 'baixo' ? 1 : direcao === 'cima' ? -1 : 0
  const dc = direcao === 'direita' ? 1 : direcao === 'esquerda' ? -1 : 0
  let r = Math.floor(idx / 3)
  let c = idx % 3
  for (let passo = 0; passo < 9; passo++) {
    r = (r + dr + 3) % 3
    c = (c + dc + 3) % 3
    // Se percorreu a linha/coluna inteira sem achar livre, avança na lista linear
    if (passo === 2 && (dr !== 0 || dc !== 0)) {
      const posLivre = livres.indexOf(atual)
      const delta = (dr > 0 || dc > 0) ? 1 : -1
      return livres[(posLivre + delta + livres.length) % livres.length]
    }
    const cand = ATRIBUTOS_ORDEM[r * 3 + c]
    if (!gastos.includes(cand)) return cand
  }
  return livres[0]
}

export default function Confronto() {
  const navegar = useNavigate()
  const [p, setP] = useState(null)
  const [desafios, setDesafios] = useState([])
  const [fase, setFase] = useState('inicio')
  const [escolhida, setEscolhida] = useState(null)
  const [zoomIdx, setZoomIdx] = useState(null)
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
  const [focoAtrib, setFocoAtrib] = useState(null)
  const [focoPpt, setFocoPpt] = useState(0)
  const [confirmarSair, setConfirmarSair] = useState(false)
  const [focoSair, setFocoSair] = useState(0)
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

  function confirmarCarta(cartaAlvo = escolhida) {
    if (!cartaAlvo || estadoMao === 'voando') return
    setEscolhida(cartaAlvo)
    if (prefereMovimentoReduzido()) { finalizarConfirmacao(cartaAlvo); return }
    limparTimersMao()
    setEstadoMao('voando')
    timersMao.current.push(setTimeout(() => finalizarConfirmacao(cartaAlvo), 380))
  }

  useEffect(() => {
    if (fase === 'round') {
      setFocoAtrib(prev => (prev && !gJ.includes(prev) ? prev : primeiroAtribLivre(gJ)))
    } else if (fase === 'ppt') {
      setFocoPpt(0)
    }
  }, [fase, rodada, gJ])

  function abrirConfirmacaoSair() {
    setFocoSair(0)
    setConfirmarSair(true)
  }

  function onAcaoControle(acao) {
    if (confirmarSair) {
      if (fase === 'escolha' && zoomIdx !== null) {
      if (acao === 'voltar') setZoomIdx(null)
      else if ((acao === 'esquerda' || acao === 'direita') && maoJogador.length) {
        const prox = (zoomIdx + (acao === 'direita' ? 1 : -1) + maoJogador.length) % maoJogador.length
        setZoomIdx(prox); setEscolhida(maoJogador[prox])
      } else if (acao === 'confirmar' && maoJogador[zoomIdx]) { setZoomIdx(null); confirmarCarta(maoJogador[zoomIdx]) }
      return
    }

    if (acao === 'voltar') { setConfirmarSair(false); return }
      if (acao === 'esquerda' || acao === 'direita' || acao === 'cima' || acao === 'baixo') {
        setFocoSair(v => (v === 0 ? 1 : 0))
        return
      }
      if (acao === 'confirmar') {
        if (focoSair === 1) navegar('/games')
        else setConfirmarSair(false)
      }
      return
    }

    if (fase === 'escolha' && zoomIdx !== null) {
      if (acao === 'voltar') setZoomIdx(null)
      else if ((acao === 'esquerda' || acao === 'direita') && maoJogador.length) {
        const prox = (zoomIdx + (acao === 'direita' ? 1 : -1) + maoJogador.length) % maoJogador.length
        setZoomIdx(prox); setEscolhida(maoJogador[prox])
      } else if (acao === 'confirmar' && maoJogador[zoomIdx]) { setZoomIdx(null); confirmarCarta(maoJogador[zoomIdx]) }
      return
    }

    if (acao === 'voltar') {
      abrirConfirmacaoSair()
      return
    }

    if (fase === 'inicio') {
      if (acao === 'confirmar') comecar()
      return
    }

    if (fase === 'escolha') {
      if (estadoMao === 'voando' || !maoJogador.length) return
      if (acao === 'esquerda' || acao === 'direita') {
        const idxAtual = maoJogador.indexOf(escolhida)
        const delta = acao === 'direita' ? 1 : -1
        const prox = idxAtual === -1
          ? (delta === 1 ? 0 : maoJogador.length - 1)
          : (idxAtual + delta + maoJogador.length) % maoJogador.length
        setEscolhida(maoJogador[prox])
      } else if (acao === 'confirmar') {
        if (escolhida) confirmarCarta()
        else setEscolhida(maoJogador[0])
      }
      return
    }

    if (fase === 'round') {
      if (acao === 'esquerda' || acao === 'direita' || acao === 'cima' || acao === 'baixo') {
        const prox = moverAtrib(focoAtrib || sel, acao, gJ)
        if (prox) setFocoAtrib(prox)
      } else if (acao === 'confirmar') {
        const alvo = focoAtrib || primeiroAtribLivre(gJ)
        if (!alvo) return
        if (sel === alvo) jogar()
        else { setFocoAtrib(alvo); setSel(alvo) }
      }
      return
    }

    if (fase === 'resultado') {
      if (acao === 'confirmar') seguir()
      return
    }

    if (fase === 'ppt') {
      if (acao === 'esquerda' || acao === 'cima') {
        setFocoPpt(i => (i - 1 + R.PPT.length) % R.PPT.length)
      } else if (acao === 'direita' || acao === 'baixo') {
        setFocoPpt(i => (i + 1) % R.PPT.length)
      } else if (acao === 'confirmar') {
        jogarPPT(R.PPT[focoPpt])
      }
      return
    }

    if (fase === 'fim_turno') {
      if (acao === 'confirmar') proximoTurno()
      return
    }

    if (fase === 'fim') {
      if (acao === 'confirmar') comecar()
    }
  }

  const { focoAtivo } = useControle({
    onAcao: onAcaoControle,
    ignorarConfirmar: fase === 'roleta' && !confirmarSair,
  })

  function comecar() {
    setP(R.novaPartida(dados.cartas))
    novoTurno()
  }
  function novoTurno() {
    setDesafios(R.sortearDesafios())
    setEscolhida(null); setZoomIdx(null); setCartaJ(null); setCartaIA(null)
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

  const sair = <button className="cf-sair" aria-label="Sair" onClick={abrirConfirmacaoSair}>✕</button>

  const modalSair = confirmarSair && (
    <div className="cf-modal-fundo" role="dialog" aria-modal="true" aria-label="Sair da partida">
      <div className="cf-modal">
        <p className="cf-modal-titulo">Sair do confronto?</p>
        <p className="cf-modal-texto">O progresso desta partida será perdido.</p>
        <div className="cf-acoes">
          <button
            type="button"
            className={`cf-btn cf-btn-sec${focoAtivo && focoSair === 0 ? ' is-foco' : ''}`}
            onClick={() => setConfirmarSair(false)}
          >
            Continuar
          </button>
          <button
            type="button"
            className={`cf-btn${focoAtivo && focoSair === 1 ? ' is-foco' : ''}`}
            onClick={() => navegar('/games')}
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  )

  if (fase === 'inicio') {
    return (
      <div className="cf">
        {sair}
        <h1 className="cf-titulo">Super Trunfo com faixas (protótipo)</h1>
        <p className="cf-texto">{R.TURNOS_PADRAO} turnos contra a IA. Em cada turno você escolhe uma carta e ela enfrenta 3 desafios. Em cada desafio você escolhe 1 atributo (cada um só uma vez por turno). O atributo é uma faixa: o número sai na roleta.</p>
        <p className="cf-texto">Quem vencer mais desafios leva o turno. Empate: pedra, papel e tesoura.</p>
        <div className="cf-baixo"><div className="cf-acoes"><button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={comecar}>Começar</button></div></div>
        {modalSair}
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
            <div className="cf-leque-palco">
              <div className={`cf-leque is-${estadoMao}`} role="listbox" aria-label="Sua mão de cartas">
                <div className="cf-monte" aria-hidden="true">
                  <img src={versoUrl} alt="" draggable={false} />
                </div>
                {maoJogador.map((c, i) => {
                  const off = i - (maoJogador.length - 1) / 2
                  const ang = off * 7
                  const arc = off * off * 7
                  const selAtual = escolhida === c
                  const focadoAtual = focoAtivo && !confirmarSair && selAtual
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="option"
                      aria-selected={selAtual}
                      className={`cf-leque-carta${selAtual ? ' is-sel' : ''}${focadoAtual ? ' is-foco' : ''}`}
                      style={{ '--i': i, '--off': off, '--ang': `${ang}deg`, '--arc': `${arc}px` }}
                      disabled={estadoMao === 'voando'}
                      onClick={() => { setEscolhida(c); setZoomIdx(i) }}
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
            </div>
            <div className="cf-acoes">
              <button
                className={`cf-btn${focoAtivo && !confirmarSair && escolhida ? ' is-foco' : ''}`}
                disabled={!escolhida || estadoMao === 'voando'}
                onClick={() => confirmarCarta()}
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
              <Carta
                carta={cartaJ}
                tamanho="grande"
                gastos={gJ}
                sel={sel}
                focoAtrib={focoAtivo && !confirmarSair ? focoAtrib : null}
                onAtrib={k => { setFocoAtrib(k); setSel(k) }}
              />
            </div>
            <div className="cf-acoes">
              <button
                className={`cf-btn${focoAtivo && !confirmarSair && sel && sel === focoAtrib ? ' is-foco' : ''}`}
                disabled={!sel}
                onClick={jogar}
              >
                Jogar
              </button>
            </div>
          </>
        )}

        {fase === 'roleta' && <Slot item={girando} nomes={NOME_ATRIB} onFim={fimDaRoleta} />}

        {fase === 'resultado' && (
          <div className="cf-acoes">
            <button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={seguir}>
              {rodada < 2 && !R.turnoDecidido(hist.map(h => h.r)) ? 'Próximo desafio' : 'Resultado do turno'}
            </button>
          </div>
        )}

        {fase === 'ppt' && (
          <>
            <p className="cf-instr"><b>Turno empatado!</b> Pedra, papel e tesoura até alguém ganhar.</p>
            {ppt.map((x, i) => <p key={i} className="cf-instr">Você {PPT_ICONE[x.m]} × {PPT_ICONE[x.mIA]} IA → {quem(x.r)}</p>)}
            <div className="cf-acoes cf-ppts">
              {R.PPT.map((m, i) => (
                <button
                  key={m}
                  className={`cf-ppt is-${m}${focoAtivo && !confirmarSair && focoPpt === i ? ' is-foco' : ''}`}
                  aria-label={PPT_ICONE[m]}
                  onClick={() => jogarPPT(m)}
                >
                  <span>{PPT_ICONE[m]}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {fase === 'fim_turno' && (
          <div className="cf-acoes">
            <button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={proximoTurno}>Continuar</button>
          </div>
        )}
        {fase === 'fim' && (
          <div className="cf-acoes">
            <button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={comecar}>Jogar de novo</button>
          </div>
        )}
      </div>
      {fase === 'escolha' && zoomIdx !== null && <CartaZoom cartas={maoJogador} indice={zoomIdx} focoAtivo={focoAtivo && !confirmarSair} onTrocar={i => { setZoomIdx(i); setEscolhida(maoJogador[i]) }} onEscolher={c => { setZoomIdx(null); confirmarCarta(c) }} onFechar={() => setZoomIdx(null)} />}
      {modalSair}
    </div>
  )
}
