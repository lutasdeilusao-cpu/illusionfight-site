// Mesa de partida do Super Trunfo LDI (faixas + roleta + baralho + PPT, contra a IA).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { POOL_POR_TIER, TODAS_CARTAS } from './catalogo'
import { prepararDeckParaMesa } from './nivel'
import { aumentarAposta, apostarTurno, fecharTurnoAposta, registrarResultadoPartida } from './carteira'
import { carregarSlot, marcarTutorialVisto, salvarSlot } from './save'
import { TelaAposta, TelaBlefe } from './telas/TelasSecundarias'
import { falasDoRival } from './telas/CenaDialogo'
import DicaContextual from './telas/DicaContextual'
import TelaBase from './telas/TelaBase'
import FalasMesa, { RIVAIS_POR_MESA, ReacoesJogador } from './FalasMesa'
import * as R from './regras'
import Carta, { ATRIBUTOS_ORDEM } from './Carta'
import CartaZoom from './CartaZoom'
import Slot, { SaldoAnimado } from './Slot'
import { AcoesPlacar, LequeMao, MesaCartas, ModalSair, PainelPPT, PlacarFinal, moverAtrib, primeiroAtribLivre } from './MesaCartas'
import { explicarResultado, nomeDesafio } from './explicacao'
import useControle from './useControle'
import ArteImg from './telas/ArteImg'

function prefereMovimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function resultadoJackpot({ d, r, vJ: [j], vIA: [ia] }) {
  return r === 1 && ((['alvo', 'estouro'].includes(d.tipo) && j === d.alvo) || Math.abs(j - ia) >= 30)
}

export default function MesaPartida({ onSairMesa, tt, mesa, deck, slot, save, onSave, onResultado, onRevanche, trofeu, retomada, contexto }) {
  const [p, setP] = useState(() => {
    if (retomada?.p) return retomada.p
    const pool = mesa.id === 'rua' ? POOL_POR_TIER.free
      : mesa.id === 'clube' ? [...POOL_POR_TIER.free, ...POOL_POR_TIER.elite] : TODAS_CARTAS
    const rivalDeck = mesa.deckRival ?? R.embaralhar(pool).slice(0, deck.length)
    return R.novaPartida(null, deck.length, [
      prepararDeckParaMesa(deck, mesa), prepararDeckParaMesa(rivalDeck, mesa),
    ])
  })
  const [rival] = useState(() => retomada?.rival ?? mesa.rival ?? R.embaralhar(RIVAIS_POR_MESA[mesa.id] ?? RIVAIS_POR_MESA.treino)[0])
  const [blefe, setBlefe] = useState(retomada?.blefe ?? null)
  const falasBlefe = falasDoRival(rival, 'blefe')
  const [inicioFalaBlefe] = useState(() => Math.floor(Math.random() * 3))
  const falaBlefe = acao => {
    const opcoes = falasBlefe[acao]
    return opcoes?.[(inicioFalaBlefe + p.turno - 1) % opcoes.length]
  }
  const falaInicialRival = useMemo(() => {
    const daMesa = mesa.falas?.find(f => f && f.quem !== 'jogador')
    if (daMesa) return daMesa
    const cenaInicial = mesa.revanche ? 'revanche' : 'pre_desafio'
    return falasDoRival(rival, cenaInicial).find(f => f && f.quem !== 'jogador') ?? null
  }, [mesa, rival])

  const aposta = useRef(retomada?.aposta ?? null)
  const apostaAlta = useRef(retomada?.apostaAlta ?? false)
  const [saldoPartida, setSaldoPartida] = useState(retomada?.saldoPartida ?? 0)
  const [desafios, setDesafios] = useState(() => retomada?.desafios ?? R.desafiosDaMesa(mesa))
  const [fase, setFase] = useState(retomada?.fase ?? 'escolha')
  const [escolhida, setEscolhida] = useState(null)
  const [zoomIdx, setZoomIdx] = useState(null)
  const [cartaJ, setCartaJ] = useState(retomada?.cartaJ ?? null)
  const [cartaIA, setCartaIA] = useState(retomada?.cartaIA ?? null)
  const [rodada, setRodada] = useState(retomada?.rodada ?? 0)
  const [gJ, setGJ] = useState(retomada?.gJ ?? [])
  const [gIA, setGIA] = useState(retomada?.gIA ?? [])
  const [sel, setSel] = useState(retomada?.sel ?? null)
  const [hist, setHist] = useState(retomada?.hist ?? [])
  const [girando, setGirando] = useState(retomada?.girando ?? null)
  const [ppt, setPpt] = useState(retomada?.ppt ?? [])
  const [fimTurno, setFimTurno] = useState(retomada?.fimTurno ?? null)
  const [estadoMao, setEstadoMao] = useState('monte')
  const [descartando, setDescartando] = useState(false)
  const [focoAtrib, setFocoAtrib] = useState(null)
  const [focoPpt, setFocoPpt] = useState(0)
  const [confirmarSair, setConfirmarSair] = useState(false)
  const [focoSair, setFocoSair] = useState(0)
  const [reacaoJogador, setReacaoJogador] = useState(null)
  const [reacaoRival, setReacaoRival] = useState(null)
  const [falaInlineExtra, setFalaInlineExtra] = useState(null)
  const timersMao = useRef([])

  function comPartida(atual, mudancas = {}) {
    const estado = {
      p, rival, blefe, saldoPartida, desafios, fase, cartaJ, cartaIA, rodada, gJ, gIA,
      sel, hist, girando, ppt, fimTurno, aposta: aposta.current, apostaAlta: apostaAlta.current,
      ...mudancas,
    }
    return { ...atual, partidaEmCurso: { ...contexto, estado, aposta: estado.aposta } }
  }

  useLayoutEffect(() => {
    const atual = carregarSlot(slot)
    if (!atual || fase === 'fim' || (fase === 'fim_turno' && p.turno === p.turnos)) return
    if ((atual.carteira.apostaPendente?.id ?? null) !== aposta.current) return
    salvarSlot(slot, comPartida(atual))
  }, [slot, contexto, p, rival, blefe, saldoPartida, desafios, fase, cartaJ, cartaIA, rodada, gJ, gIA, sel, hist, girando, ppt, fimTurno])

  const nomeAtrib = useMemo(() => {
    const mapa = {}
    for (const k of ATRIBUTOS_ORDEM) mapa[k] = tt(`cf.atrib_${k}`)
    return mapa
  }, [tt])

  const quem = r => (r === 1 ? tt('cf.voce') : r === -1 ? tt('cf.ia') : tt('cf.empate'))

  function marcarDica(chave) {
    const atual = carregarSlot(slot) ?? save
    if (!chave || save?.tutoriaisVistos?.[chave]) return
    onSave(marcarTutorialVisto(slot, atual, chave))
  }

  function limparTimersMao() {
    timersMao.current.forEach(clearTimeout)
    timersMao.current = []
  }
  useEffect(() => () => limparTimersMao(), [])
  useEffect(() => {
    if (!reacaoJogador) return undefined
    const t = setTimeout(() => { setReacaoJogador(null); setReacaoRival(null) }, 3200)
    return () => clearTimeout(t)
  }, [reacaoJogador])

  function enviarReacao(tipo) {
    const id = Date.now()
    setReacaoJogador({ tipo, id })
    const mapa = { rindo: 'derrota', bravo: 'vitoria', surpreso: 'aposta_alta', serio: 'entrada' }
    setReacaoRival({ evento: mapa[tipo] ?? 'entrada', pulso: id })
  }

  const maoJogador = p?.jogadores?.[0]?.mao || []
  useEffect(() => {
    limparTimersMao()
    if (fase !== 'escolha' || !maoJogador.length) return
    if (prefereMovimentoReduzido() || save?.opcoes?.reduzirMovimento) {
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
    setFase(mesa.apostaMin ? 'aposta' : 'round')
  }

  function confirmarCarta(cartaAlvo = escolhida) {
    if (!cartaAlvo || estadoMao === 'voando' || estadoMao === 'embaralhando') return
    marcarDica('dica_mao')
    setEscolhida(cartaAlvo)
    if (prefereMovimentoReduzido() || save?.opcoes?.reduzirMovimento) { finalizarConfirmacao(cartaAlvo); return }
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

  function sairMesa() {
    if (aposta.current) {
      const resultado = fecharTurnoAposta(slot, save, { id: aposta.current, venceu: false })
      aposta.current = null
      onSave(resultado.save)
    }
    onSairMesa()
  }

  function abrirConfirmacaoSair() {
    setFocoSair(0)
    setConfirmarSair(true)
  }

  function trocarCartaMao(delta) {
    if (!maoJogador.length) return
    marcarDica('dica_mao')
    const idxAtual = maoJogador.indexOf(escolhida)
    const prox = idxAtual === -1
      ? (delta === 1 ? 0 : maoJogador.length - 1)
      : (idxAtual + delta + maoJogador.length) % maoJogador.length
    setEscolhida(maoJogador[prox])
  }

  function selecionarAtributo(k) {
    marcarDica('dica_atrib')
    setFocoAtrib(k)
    setSel(k)
  }

  function onAcaoControle(acao) {
    if (confirmarSair) {
      if (acao === 'voltar') { setConfirmarSair(false); return }
      if (acao === 'esquerda' || acao === 'direita' || acao === 'cima' || acao === 'baixo') {
        setFocoSair(v => (v === 0 ? 1 : 0))
        return
      }
      if (acao === 'confirmar') {
        if (focoSair === 1) sairMesa()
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
    if (fase === 'escolha') {
      if (estadoMao === 'voando' || estadoMao === 'embaralhando' || !maoJogador.length) return
      if (acao === 'esquerda' || acao === 'anterior') trocarCartaMao(-1)
      else if (acao === 'direita' || acao === 'proximo') trocarCartaMao(1)
      else if (acao === 'inspecionar') {
        const idx = escolhida ? maoJogador.indexOf(escolhida) : 0
        const alvo = idx >= 0 ? idx : 0
        marcarDica('dica_mao')
        setEscolhida(maoJogador[alvo])
        setZoomIdx(alvo)
      } else if (acao === 'confirmar') {
        if (escolhida) confirmarCarta()
        else { marcarDica('dica_mao'); setEscolhida(maoJogador[0]) }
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
        if (sel === alvo || save.opcoes.giroRapido) jogar(alvo)
        else selecionarAtributo(alvo)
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
    if (fase === 'fim') {
      if (onRevanche && ['direita', 'esquerda', 'cima', 'baixo'].includes(acao)) setFocoSair(i => 1 - i)
      if (acao === 'confirmar') focoSair && onRevanche ? onRevanche(rival) : sairMesa()
    }
  }

  const { modo, focoAtivo } = useControle({
    onAcao: onAcaoControle,
    ativo: !['aposta', 'blefe'].includes(fase),
    ignorarConfirmar: fase === 'roleta' && !confirmarSair,
  })

  function confirmarAposta(valor) {
    if (aposta.current) return
    marcarDica('dica_aposta')
    const resultado = apostarTurno(null, carregarSlot(slot) ?? save, valor, mesa)
    if (!resultado.ok) { onSave(resultado.save); return }
    aposta.current = resultado.id
    apostaAlta.current = valor > mesa.apostaMin && valor >= mesa.apostaMax * 0.8
    const teto = Math.min(500, mesa.apostaMax)
    const extra = Math.min(valor, teto - valor, resultado.save.fichas)
    const acao = extra > 0 ? R.decidirBlefe(rival, cartaIA, desafios) : 'pagar'
    const oferta = { acao, valor, extra }
    const proximo = comPartida(resultado.save, { fase: 'blefe', blefe: oferta })
    onSave(salvarSlot(slot, proximo) ?? proximo)
    setBlefe(oferta)
    setFase('blefe')
  }

  function escolherBlefe(escolha) {
    if (escolha === 'correr') { fecharTurno(-1, false, 'correr'); return }
    if (escolha === 'aumentar' || blefe.acao === 'aumentar') {
      const valor = blefe.valor + blefe.extra
      const resultado = aumentarAposta(null, carregarSlot(slot) ?? save, aposta.current, valor, mesa, escolha === 'aumentar')
      if (!resultado.ok) return
      if (escolha === 'aumentar' && R.decidirBlefe(rival, cartaIA, desafios, true) === 'correr') {
        fecharTurno(1, false, 'rival_corriu', resultado.save)
        setFalaInlineExtra({ texto: falaBlefe('correr'), pulso: Date.now() })
        return
      }
      const proximo = comPartida(resultado.save, { fase: 'round' })
      onSave(salvarSlot(slot, proximo) ?? proximo)
    }
    setFase('round')
  }

  function novoTurno() {
    apostaAlta.current = false
    setFalaInlineExtra(null)
    setDesafios(R.desafiosDaMesa(mesa))
    setEscolhida(null); setZoomIdx(null); setCartaJ(null); setCartaIA(null)
    setRodada(0); setGJ([]); setGIA([]); setSel(null); setHist([]); setPpt([]); setFimTurno(null)
    setDescartando(false)
    setFase('escolha')
  }

  function jogar(atributo = sel) {
    marcarDica('dica_atrib')
    const d = desafios[rodada]
    const kIA = R.iaEscolherAtributo(cartaIA, desafios, rodada, gIA)
    const vJ = R.rolar(cartaJ.atributos[atributo]), vIA = R.rolar(cartaIA.atributos[kIA])
    setGirando({
      d, kJ: [atributo], kIA: [kIA],
      fJ: cartaJ.atributos[atributo], fIA: cartaIA.atributos[kIA],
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
    if (rodada < 2) { setRodada(rodada + 1); setFase('round'); return }
    const w = R.vencedorDoTurno(res)
    if (w === 0) { setFase('ppt'); return }
    fecharTurno(w)
  }

  function jogarPPT(m) {
    const mIA = R.pptIA(), r = R.resolverPPT(m, mIA)
    setPpt([...ppt, { m, mIA, r }])
    if (r !== 0) fecharTurno(r, true)
  }

  function fecharTurno(w, porPPT = false, dobra = null, saveAtual = carregarSlot(slot) ?? save) {
    if (mesa.apostaMin && !aposta.current) return
    const jackpot = hist.some(resultadoJackpot)
    const liquidacao = fecharTurnoAposta(null, saveAtual, {
      id: aposta.current, venceu: w === 1, limpo: hist.length === 3 && hist.every(h => h.r === 1), jackpot: !porPPT && jackpot,
      correu: dobra === 'correr', rivalCorreu: dobra === 'rival_corriu',
    })
    if (!liquidacao.ok) return
    aposta.current = null
    setSaldoPartida(n => n + liquidacao.lucroLiquido)
    const placar = [...p.placar]
    placar[w === 1 ? 0 : 1] += 1
    const venceu = placar[0] > placar[1]
    if (p.turno === p.turnos) {
      const salvo = registrarResultadoPartida(null, { ...liquidacao.save, partidaEmCurso: null }, venceu, mesa.id, placar)
      const final = onResultado?.(salvo, venceu, placar) ?? salvo
      setSaldoPartida(n => n + final.fichas - liquidacao.save.fichas)
      onSave(final)
    } else {
      const proximo = comPartida(liquidacao.save, {
        p: { ...p, placar }, saldoPartida: saldoPartida + liquidacao.lucroLiquido,
        fase: 'fim_turno', fimTurno: { w, porPPT }, apostaAlta: false,
      })
      onSave(salvarSlot(slot, proximo) ?? proximo)
    }
    setFimTurno({ w, porPPT })
    setP({ ...p, placar })
    setFase('fim_turno')
  }

  function avancarAposDescarte() {
    if (p.turno >= p.turnos) {
      setDescartando(false)
      setFase('fim')
      return
    }
    const tira = (j, c) => {
      const mao = j.mao.filter(x => x.id !== c?.id)
      return j.pilha.length ? { mao: [...mao, j.pilha[0]], pilha: j.pilha.slice(1) } : { ...j, mao }
    }
    setP({ ...p, turno: p.turno + 1, jogadores: [tira(p.jogadores[0], cartaJ), tira(p.jogadores[1], cartaIA)] })
    novoTurno()
  }

  function proximoTurno() {
    if (descartando) return
    if (p.turno === p.turnos || save.opcoes.reduzirMovimento || prefereMovimentoReduzido()) { avancarAposDescarte(); return }
    setDescartando(true)
    timersMao.current.push(setTimeout(avancarAposDescarte, 360))
  }

  const fundoMesa = mesa.arena ?? (mesa.id === 'treino' ? 'cenas/cena_varanda' : `mesa_${mesa.id}`)
  if (fase === 'blefe') {
    return (
      <TelaBlefe {...blefe} rival={rival} fundo={fundoMesa} reduzirMovimento={save.opcoes.reduzirMovimento}
        onEscolher={escolherBlefe} podeAumentar={blefe.acao !== 'aumentar' && blefe.extra > 0} podePagar
        fala={falaBlefe(blefe.acao)} tt={tt} />
    )
  }
  if (fase === 'aposta') {
    const dicaAposta = !save?.tutoriaisVistos?.dica_aposta ? (
      <DicaContextual
        chave="dica_aposta"
        tt={tt}
        sfxAtivo={save.opcoes.sfx}
        reduzirMovimento={save.opcoes.reduzirMovimento}
        onDispensar={() => marcarDica('dica_aposta')}
      />
    ) : null
    return (
      <TelaAposta
        save={save}
        mesa={mesa}
        carta={cartaJ}
        desafios={desafios.map(d => nomeDesafio(d, tt))}
        onApostar={confirmarAposta}
        onVoltar={() => setFase('escolha')}
        onSemSaldo={onSairMesa}
        dica={dicaAposta}
        onAgirAposta={() => marcarDica('dica_aposta')}
        tt={tt}
      />
    )
  }

  const eventoRival = reacaoRival?.evento
    ?? (fase === 'fim_turno' ? (fimTurno.w === 1 ? 'derrota' : 'vitoria')
      : fase === 'round' && rodada === 0 && apostaAlta.current ? 'aposta_alta'
      : fase === 'escolha' && p.turno === 1 ? 'entrada' : null)
  const textoInlineRival = falaInlineExtra?.texto
    ?? (fase === 'escolha' && p.turno === 1 && !reacaoRival ? falaInicialRival : null)
  const pulsoRival = falaInlineExtra?.pulso ?? reacaoRival?.pulso ?? 0

  const rivaisMesa = RIVAIS_POR_MESA[mesa.id] ?? [rival]
  const dAtual = desafios[rodada]
  const ultimoHist = hist.at(-1)
  const mostrarMesaCartas = ['round', 'resultado', 'ppt', 'fim_turno'].includes(fase)
  const modLabel = mesa.modificador
    ? (mesa.modificador === 'faixa_dobrada' ? tt('cf.mod_faixa_dobrada') : nomeDesafio({ tipo: mesa.modificador, alvo: '?' }, tt))
    : null

  const dicaAtiva = !confirmarSair && zoomIdx === null
    ? (fase === 'escolha' && !save?.tutoriaisVistos?.dica_mao ? 'dica_mao'
      : fase === 'round' && !save?.tutoriaisVistos?.dica_atrib ? 'dica_atrib' : null)
    : null

  const rodapeAcoes = (
    <>
      {fase === 'escolha' && (
        <button
          type="button"
          className={`cf-btn${focoAtivo && !confirmarSair && escolhida ? ' is-foco' : ''}`}
          disabled={!escolhida || estadoMao === 'voando' || estadoMao === 'embaralhando'}
          onClick={() => confirmarCarta()}
        >
          {tt('cf.confirmar_carta')}
        </button>
      )}
      {fase === 'round' && (
        <button
          type="button"
          className={`cf-btn${focoAtivo && !confirmarSair && sel && sel === focoAtrib ? ' is-foco' : ''}`}
          disabled={!sel}
          onClick={() => jogar()}
        >
          {tt('cf.jogar')}
        </button>
      )}
      {fase === 'resultado' && (
        <button type="button" className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`} onClick={seguir}>
          {rodada < 2 ? tt('cf.proximo_desafio') : tt('cf.resultado_turno')}
        </button>
      )}
      {fase === 'fim_turno' && (
        <button
          type="button"
          className={`cf-btn${focoAtivo && !confirmarSair ? ' is-foco' : ''}`}
          disabled={descartando}
          onClick={proximoTurno}
        >
          {tt('cf.continuar')}
        </button>
      )}
      {fase === 'fim' && (
        <AcoesPlacar
          tt={tt}
          campanha={Boolean(mesa.arena)}
          foco={focoAtivo && !confirmarSair ? focoSair : null}
          onFoco={setFocoSair}
          onSair={sairMesa}
          onRevanche={onRevanche && (() => onRevanche(rival))}
        />
      )}
    </>
  )

  const topoPartida = (
    <div className="st-partida-topo-wrap">
      {fase !== 'fim' && (
        <div className="cf-topo">
          <span>{tt('cf.turno_hud', { atual: p.turno, total: p.turnos })}</span>
          {modLabel && <span className="st-partida-mod">{modLabel}</span>}
          {mesa.apostaMin > 0 && <SaldoAnimado valor={save.fichas} reduzir={save.opcoes.reduzirMovimento} tt={tt} />}
          <span>{tt('cf.placar_hud', { pJ: p.placar[0], pIA: p.placar[1] })}</span>
        </div>
      )}
      <button type="button" className="cf-sair" aria-label={tt('cf.sair')} onClick={abrirConfirmacaoSair}>✕</button>
    </div>
  )

  const extrasPartida = (
    <>
      {dicaAtiva && (
        <DicaContextual
          chave={dicaAtiva}
          tt={tt}
          sfxAtivo={save.opcoes.sfx}
          reduzirMovimento={save.opcoes.reduzirMovimento}
          onDispensar={() => marcarDica(dicaAtiva)}
        />
      )}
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
      {confirmarSair && (
        <ModalSair
          focoAtivo={focoAtivo}
          focoSair={focoSair}
          onContinuar={() => setConfirmarSair(false)}
          onSair={sairMesa}
          tt={tt}
          comAposta={Boolean(aposta.current)}
        />
      )}
    </>
  )

  return (
    <TelaBase
      className={`st-partida is-fase-${fase}${fase === 'roleta' ? ' is-giro' : ''}`}
      fundo={fundoMesa}
      largo
      controleExterno
      modo={modo}
      mostrarVoltar
      topo={topoPartida}
      rodape={fase === 'roleta' || fase === 'ppt' ? null : rodapeAcoes}
      extras={extrasPartida}
      tt={tt}
    >
      {fase !== 'fim' && (
        <div className="st-partida-rivais">
          {[rival, ...rivaisMesa.filter(id => id !== rival)].map(id => (
            <div key={id} className={`st-partida-lugar${id === rival ? ' is-rival-ativo' : ''}`}>
              <ArteImg nome={`rivais/${id}`} className="st-mesa-avatar" alt={tt(`cf.hist_rival_${id}`)} />
              {id === rival && (
                <FalasMesa
                  rival={rival}
                  evento={eventoRival}
                  textoInline={textoInlineRival}
                  turno={p.turno}
                  pulso={pulsoRival}
                  tt={tt}
                  reduzirMovimento={save.opcoes.reduzirMovimento}
                />
              )}
            </div>
          ))}
          <ReacoesJogador
            onReagir={enviarReacao}
            reacao={reacaoJogador}
            reduzirMovimento={save.opcoes.reduzirMovimento}
            tt={tt}
          />
        </div>
      )}

      {fase !== 'fim' && (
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
      )}

      {fase === 'resultado' && ultimoHist && (
        <div className="cf-painel cf-explicacao-box" role="status" aria-live="polite">
          <p className="cf-explicacao-texto">
            {ultimoHist.r !== 0 && (
              <ArteImg
                nome={`reacoes/${ultimoHist.r === 1 ? 'vitoria' : 'derrota'}`}
                fallbackNome={ultimoHist.r === 1 ? 'ui/slot_simbolo_coroa' : 'verso'}
                className="st-mesa-reacao-jogador"
                decorativa
              />
            )}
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

      {fase === 'fim' && (
        <PlacarFinal
          placar={p.placar}
          tt={tt}
          saldo={mesa.apostaMin || saldoPartida ? saldoPartida : null}
          rival={rival}
          trofeu={trofeu}
          reduzirMovimento={save.opcoes.reduzirMovimento}
          fala={falasDoRival(rival, p.placar[0] > p.placar[1] ? 'vitoria_jogador' : 'derrota_jogador').find(f => f.quem !== 'jogador')}
        />
      )}

      <div className="cf-baixo">
        {fase === 'escolha' && (
          <LequeMao
            maoJogador={maoJogador}
            estadoMao={estadoMao}
            escolhida={escolhida}
            focoAtivo={focoAtivo && !confirmarSair}
            onAbrirZoom={(c, i) => { marcarDica('dica_mao'); setEscolhida(c); setZoomIdx(i) }}
            onConfirmar={() => confirmarCarta()}
            mostrarAcoes={false}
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
                onAtrib={selecionarAtributo}
              />
            </div>
          </>
        )}
        {fase === 'roleta' && (
          <Slot
            item={girando}
            sfx={save.opcoes.sfx}
            nomes={nomeAtrib}
            explicacao={explicarResultado(girando.d, girando.vJ[0], girando.vIA[0], girando.r, tt)}
            onFim={fimDaRoleta}
            pausado={confirmarSair}
            jackpot={Boolean(aposta.current) && resultadoJackpot(girando)}
            reduzirMovimento={save.opcoes.reduzirMovimento || save.opcoes.giroRapido}
          />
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
      </div>
    </TelaBase>
  )
}
