// Super Trunfo LDI — Confronto (faixas + roleta + baralho + PPT, contra a IA).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import dados from './cartas.json'
import * as R from './regras'
import Carta, { ATRIBUTOS_ORDEM } from './Carta'
import CartaZoom from './CartaZoom'
import Slot from './Slot'
import { LequeMao, MesaCartas, ModalSair, PainelPPT, PlacarFinal } from './MesaCartas'
import { explicarResultado, nomeDesafio } from './explicacao'
import useControle from './useControle'
import './Confronto.css'

function primeiroAtribLivre(gastos) {
  return ATRIBUTOS_ORDEM.find(k => !gastos.includes(k)) || null
}

function moverAtrib(atual, direcao, gastos) {
  const livres = ATRIBUTOS_ORDEM.filter(k => !gastos.includes(k))
  if (!livres.length) return null
  const idx = atual ? ATRIBUTOS_ORDEM.indexOf(atual) : -1
  if (idx === -1) return livres[0]
  const dr = direcao === 'baixo' ? 1 : direcao === 'cima' ? -1 : 0
  const dc = direcao === 'direita' ? 1 : direcao === 'esquerda' ? -1 : 0
  let r = Math.floor(idx / 3)
  let c = idx % 3
  for (let passo = 0; passo < 9; passo++) {
    r = (r + dr + 3) % 3
    c = (c + dc + 3) % 3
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

function prefereMovimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export default function Confronto() {
  const navegar = useNavigate()
  const { tt } = useLanguage()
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
  const [descartando, setDescartando] = useState(false)
  const [focoAtrib, setFocoAtrib] = useState(null)
  const [focoPpt, setFocoPpt] = useState(0)
  const [confirmarSair, setConfirmarSair] = useState(false)
  const [focoSair, setFocoSair] = useState(0)
  const timersMao = useRef([])

  const nomeAtrib = useMemo(() => {
    const mapa = {}
    for (const k of ATRIBUTOS_ORDEM) mapa[k] = tt(`cf.atrib_${k}`)
    return mapa
  }, [tt])

  const quem = r => (r === 1 ? tt('cf.voce') : r === -1 ? tt('cf.ia') : tt('cf.empate'))

  function limparTimersMao() {
    timersMao.current.forEach(clearTimeout)
    timersMao.current = []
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
    const embaralharAntes = p?.turno === 1
    setEstadoMao(embaralharAntes ? 'embaralhando' : 'monte')
    const atraso = embaralharAntes ? 440 : 32
    const t0 = setTimeout(() => {
      setEstadoMao('distribuindo')
      const t1 = setTimeout(() => setEstadoMao('pronto'), maoJogador.length * 80 + 440)
      timersMao.current.push(t1)
    }, atraso)
    timersMao.current.push(t0)
    return () => limparTimersMao()
  }, [fase, p?.turno])

  function finalizarConfirmacao(carta) {
    setCartaJ(carta)
    setCartaIA(R.iaEscolherCarta(p.jogadores[1].mao, desafios))
    setFase('round')
  }

  function confirmarCarta(cartaAlvo = escolhida) {
    if (!cartaAlvo || estadoMao === 'voando' || estadoMao === 'embaralhando') return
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

  function trocarCartaMao(delta) {
    if (!maoJogador.length) return
    const idxAtual = maoJogador.indexOf(escolhida)
    const prox = idxAtual === -1
      ? (delta === 1 ? 0 : maoJogador.length - 1)
      : (idxAtual + delta + maoJogador.length) % maoJogador.length
    setEscolhida(maoJogador[prox])
  }

  function onAcaoControle(acao) {
    if (confirmarSair) {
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
      if (acao === 'voltar' || acao === 'inspecionar') setZoomIdx(null)
      else if ((acao === 'esquerda' || acao === 'direita' || acao === 'anterior' || acao === 'proximo') && maoJogador.length) {
        const delta = (acao === 'direita' || acao === 'proximo') ? 1 : -1
        const prox = (zoomIdx + delta + maoJogador.length) % maoJogador.length
        setZoomIdx(prox); setEscolhida(maoJogador[prox])
      } else if (acao === 'confirmar' && maoJogador[zoomIdx]) {
        setZoomIdx(null); confirmarCarta(maoJogador[zoomIdx])
      }
      return
    }

    if (acao === 'voltar') { abrirConfirmacaoSair(); return }
    if (fase === 'inicio') { if (acao === 'confirmar') comecar(); return }

    if (fase === 'escolha') {
      if (estadoMao === 'voando' || estadoMao === 'embaralhando' || !maoJogador.length) return
      if (acao === 'esquerda' || acao === 'anterior') trocarCartaMao(-1)
      else if (acao === 'direita' || acao === 'proximo') trocarCartaMao(1)
      else if (acao === 'inspecionar') {
        const idx = escolhida ? maoJogador.indexOf(escolhida) : 0
        const alvo = idx >= 0 ? idx : 0
        setEscolhida(maoJogador[alvo])
        setZoomIdx(alvo)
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

    if (fase === 'resultado') { if (acao === 'confirmar') seguir(); return }

    if (fase === 'ppt') {
      if (acao === 'esquerda' || acao === 'cima') setFocoPpt(i => (i - 1 + R.PPT.length) % R.PPT.length)
      else if (acao === 'direita' || acao === 'baixo') setFocoPpt(i => (i + 1) % R.PPT.length)
      else if (acao === 'confirmar') jogarPPT(R.PPT[focoPpt])
      return
    }

    if (fase === 'fim_turno') { if (acao === 'confirmar' && !descartando) proximoTurno(); return }
    if (fase === 'fim') { if (acao === 'confirmar') comecar() }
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
    setDescartando(false)
    setFase('escolha')
  }

  function jogar() {
    const d = desafios[rodada]
    const kIA = R.iaEscolherAtributo(cartaIA, desafios, rodada, gIA)
    const vJ = R.rolar(cartaJ.atributos[sel]), vIA = R.rolar(cartaIA.atributos[kIA])
    setGirando({
      d, kJ: [sel], kIA: [kIA],
      fJ: cartaJ.atributos[sel], fIA: cartaIA.atributos[kIA],
      vJ: [vJ], vIA: [vIA], r: R.resolverDesafio(d, vJ, vIA),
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

  function avancarAposDescarte() {
    if (p.turno >= p.turnos) { setDescartando(false); setFase('fim'); return }
    const tira = (j, c) => {
      const mao = j.mao.filter(x => x !== c)
      return j.pilha.length ? { mao: [...mao, j.pilha[0]], pilha: j.pilha.slice(1) } : { ...j, mao }
    }
    setP({ ...p, turno: p.turno + 1, jogadores: [tira(p.jogadores[0], cartaJ), tira(p.jogadores[1], cartaIA)] })
    novoTurno()
  }

  function proximoTurno() {
    if (descartando) return
    if (prefereMovimentoReduzido()) { avancarAposDescarte(); return }
    setDescartando(true)
    timersMao.current.push(setTimeout(avancarAposDescarte, 360))
  }

  const sair = <button className="cf-sair" aria-label={tt('cf.sair')} onClick={abrirConfirmacaoSair}>✕</button>

  const modalSair = confirmarSair && (
    <ModalSair
      focoAtivo={focoAtivo}
      focoSair={focoSair}
      onContinuar={() => setConfirmarSair(false)}
      onSair={() => navegar('/games')}
      tt={tt}
    />
  )

  if (fase === 'inicio') {
    return (
      <div className="cf is-inicio">
        {sair}
        <h1 className="cf-titulo">{tt('cf.titulo')}</h1>
        <p className="cf-texto">{tt('cf.intro_1', { turnos: R.TURNOS_PADRAO })}</p>
        <p className="cf-texto">{tt('cf.intro_2')}</p>
        <div className="cf-baixo">
          <div className="cf-acoes">
            <button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={comecar}>
              {tt('cf.comecar')}
            </button>
          </div>
        </div>
        {modalSair}
      </div>
    )
  }

  const dAtual = desafios[rodada]
  const ultimoHist = hist[hist.length - 1]
  const mostrarMesaCartas = ['round', 'resultado', 'ppt', 'fim_turno'].includes(fase)

  return (
    <div className={`cf is-fase-${fase}${fase === 'roleta' ? ' is-giro' : ''}`}>
      {sair}
      <header className="cf-topo">
        <span>{tt('cf.turno_hud', { atual: p.turno, total: p.turnos })}</span>
        <span>{tt('cf.placar_hud', { pJ: p.placar[0], pIA: p.placar[1] })}</span>
      </header>

      <div className="cf-arena">
        <ol className="cf-objs">
          {desafios.map((d, i) => (
            <li key={i} className={`cf-obj${i === rodada && ['round', 'roleta', 'resultado'].includes(fase) ? ' is-atual' : ''}`}>
              <b>{tt('cf.desafio_n', { n: i + 1 })}:</b> {nomeDesafio(d, tt)}
              {hist[i] && <> · {hist[i].vJ[0]} × {hist[i].vIA[0]} → <b>{quem(hist[i].r)}</b></>}
            </li>
          ))}
        </ol>

        {mostrarMesaCartas && (
          <MesaCartas
            cartaJ={cartaJ}
            cartaIA={cartaIA}
            revelarIA={fase === 'fim_turno'}
            descartando={descartando}
            tt={tt}
          />
        )}
      </div>

      {fase === 'resultado' && ultimoHist && (
        <div className="cf-painel cf-explicacao-box" role="status" aria-live="polite">
          <p className="cf-explicacao-texto">
            {explicarResultado(ultimoHist.d, ultimoHist.vJ[0], ultimoHist.vIA[0], ultimoHist.r, tt)}
          </p>
        </div>
      )}

      {fase === 'fim_turno' && (
        <div className="cf-painel">
          <p>
            <b>
              {fimTurno.porPPT
                ? tt('cf.venceu_turno_ppt', { quem: quem(fimTurno.w) })
                : tt('cf.venceu_turno', { quem: quem(fimTurno.w) })}
            </b>
          </p>
          <p>{tt('cf.cartas_turno', { cartaJ: cartaJ.nome, cartaIA: cartaIA.nome })}</p>
        </div>
      )}

      {fase === 'fim' && <PlacarFinal placar={p.placar} tt={tt} />}

      <div className="cf-baixo">
        {fase === 'escolha' && (
          <LequeMao
            maoJogador={maoJogador}
            estadoMao={estadoMao}
            escolhida={escolhida}
            focoAtivo={focoAtivo && !confirmarSair}
            onAbrirZoom={(c, i) => { setEscolhida(c); setZoomIdx(i) }}
            onConfirmar={() => confirmarCarta()}
            tt={tt}
          />
        )}

        {fase === 'round' && (
          <>
            <p className="cf-instr">
              {tt('cf.escolha_atrib', {
                n: rodada + 1,
                desafio: nomeDesafio(dAtual, tt),
                carta: cartaJ.nome,
              })}
            </p>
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
                {tt('cf.jogar')}
              </button>
            </div>
          </>
        )}

        {fase === 'roleta' && (
          <Slot
            item={girando}
            nomes={nomeAtrib}
            explicacao={explicarResultado(girando.d, girando.vJ[0], girando.vIA[0], girando.r, tt)}
            onFim={fimDaRoleta}
          />
        )}

        {fase === 'resultado' && (
          <div className="cf-acoes">
            <button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={seguir}>
              {rodada < 2 && !R.turnoDecidido(hist.map(h => h.r))
                ? tt('cf.proximo_desafio')
                : tt('cf.resultado_turno')}
            </button>
          </div>
        )}

        {fase === 'ppt' && (
          <PainelPPT
            opcoes={R.PPT}
            ppt={ppt}
            focoAtivo={focoAtivo && !confirmarSair}
            focoPpt={focoPpt}
            quem={quem}
            onJogar={jogarPPT}
            tt={tt}
          />
        )}

        {fase === 'fim_turno' && (
          <div className="cf-acoes">
            <button
              className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`}
              disabled={descartando}
              onClick={proximoTurno}
            >
              {tt('cf.continuar')}
            </button>
          </div>
        )}

        {fase === 'fim' && (
          <div className="cf-acoes">
            <button className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={comecar}>
              {tt('cf.jogar_de_novo')}
            </button>
          </div>
        )}
      </div>

      {fase === 'escolha' && zoomIdx !== null && (
        <CartaZoom
          cartas={maoJogador}
          indice={zoomIdx}
          focoAtivo={focoAtivo && !confirmarSair}
          onTrocar={i => { setZoomIdx(i); setEscolhida(maoJogador[i]) }}
          onEscolher={c => { setZoomIdx(null); confirmarCarta(c) }}
          onFechar={() => setZoomIdx(null)}
        />
      )}
      {modalSair}
    </div>
  )
}
