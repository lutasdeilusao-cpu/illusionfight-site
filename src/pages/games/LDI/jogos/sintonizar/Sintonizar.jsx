// Sintonizar o eco (Estática): em cada antena, girar o dial (arrastar, ←/→ ou
// direcional) até o chiado virar voz. A tela mostra a onda (ruído que limpa
// numa senoide) e, com som ligado, o chiado baixa e a voz sobe. Segurar o sinal
// limpo um instante trava a antena e desenha no mapa a linha de onde a voz vem.
// Com as linhas de todas as antenas, tocar no mapa onde elas se cruzam
// (triangular); errou o lugar, gasta uma tentativa. onFim({ ok, flags, ... }).
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Panorama from '../comum/Panorama'
import { SINTONIAS, ARTE } from './dados'
import { somEscolha, estaMudo, volumes } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './sintonizar.css'

const TRAVA_MS = 1100

// chiado e voz no Web Audio: ruído branco + um tom que treme; o sinal decide a mistura
function criarRadio() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const ruido = ctx.createBufferSource(); ruido.buffer = buf; ruido.loop = true
    const gRuido = ctx.createGain(); gRuido.gain.value = 0
    const tom = ctx.createOscillator(); tom.type = 'triangle'; tom.frequency.value = 330
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const gLfo = ctx.createGain(); gLfo.gain.value = 40
    lfo.connect(gLfo).connect(tom.frequency)
    const gTom = ctx.createGain(); gTom.gain.value = 0
    ruido.connect(gRuido).connect(ctx.destination); tom.connect(gTom).connect(ctx.destination)
    ruido.start(); tom.start(); lfo.start()
    return { ajustar: s => { const v = estaMudo() ? 0 : volumes().efeitos; gRuido.gain.value = (1 - s) * 0.12 * v; gTom.gain.value = s * s * 0.1 * v }, fechar: () => ctx.close() }
  } catch { return null }
}

export default function Sintonizar({ t, caso: casoId, onFim }) {
  const caso = SINTONIAS[casoId]
  if (import.meta.env.DEV) window.__ldjSint = caso // só no dev, pro robô de QA
  const T = (k, o) => t(`games.ldi.jogos.sintonizar.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.sintonizar.${k}`, o)
  const [antena, setAntena] = useState(0) // índice da antena sintonizando; = n → mapa
  const [freq, setFreq] = useState(caso.inicio ?? 50)
  const [travadas, setTravadas] = useState([])
  const [tentativas, setTentativas] = useState(caso.tentativas)
  const [erros, setErros] = useState([]) // toques errados no mapa
  const [fim, setFim] = useState(null) // 'ok' | 'perdeu'
  const [aviso, setAviso] = useState(null)
  const [pedida, setPedida] = useState(null) // antena (ou 'mapa') em que a dica foi pedida; acompanha o dial ao vivo
  const [travado, setTravado] = useState(false) // 20 s na mesma antena sem sintonizar: oferece a dica
  const tela = useRef(null), radio = useRef(null), limpoDesde = useRef(0)
  const noMapa = antena >= caso.antenas.length
  const alvoAntena = caso.antenas[antena]
  const sinal = noMapa ? 0 : Math.max(0, 1 - Math.abs(freq - alvoAntena.freq) / caso.largura)

  useEffect(() => { if (!aviso) return; const tm = setTimeout(() => setAviso(null), 2400); return () => clearTimeout(tm) }, [aviso])
  useEffect(() => () => radio.current?.fechar(), [])
  useEffect(() => { setTravado(false); if (noMapa || fim) return; const tm = setTimeout(() => setTravado(true), 20000); return () => clearTimeout(tm) }, [antena, noMapa, fim])
  const ligarRadio = () => { if (!radio.current) radio.current = criarRadio() }

  // som + trava: sinal limpo por um instante = antena travada
  useEffect(() => {
    radio.current?.ajustar(noMapa ? 0 : sinal)
    if (noMapa || fim) return
    if (sinal < 0.93) { limpoDesde.current = 0; return }
    if (!limpoDesde.current) limpoDesde.current = performance.now()
    const tm = setTimeout(() => {
      if (!limpoDesde.current || performance.now() - limpoDesde.current < TRAVA_MS - 30) return
      somEscolha(); limpoDesde.current = 0
      setTravadas(v => [...v, antena]); setAviso(T(`voz.${antena}`)); setAntena(a => a + 1); setFreq(caso.inicio ?? 50)
    }, TRAVA_MS)
    return () => clearTimeout(tm)
  }, [sinal, noMapa, fim, antena]) // eslint-disable-line react-hooks/exhaustive-deps

  // a onda na tela: ruído que vira senoide conforme o sinal limpa
  useEffect(() => {
    const cv = tela.current; if (!cv || noMapa) return
    const g = cv.getContext('2d'); let q = 0, fase = 0
    const desenhar = () => {
      const w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight
      g.clearRect(0, 0, w, h); g.lineWidth = 3; g.strokeStyle = sinal > 0.93 ? '#22e3f5' : '#ffb547'; g.beginPath()
      fase += 0.18
      for (let x = 0; x <= w; x += 3) {
        const onda = Math.sin(x / 18 + fase) * h * 0.32 * sinal
        const ruido = (Math.random() * 2 - 1) * h * 0.42 * (1 - sinal)
        const y = h / 2 + onda + ruido
        x ? g.lineTo(x, y) : g.moveTo(x, y)
      }
      g.stroke(); q = requestAnimationFrame(desenhar)
    }
    q = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(q)
  }, [sinal, noMapa])

  const girar = useCallback(d => { ligarRadio(); setFreq(f => Math.max(0, Math.min(100, f + d))) }, [])
  useEffect(() => {
    const h = e => {
      if (noMapa || fim || document.querySelector('.ld-pausa, .ld-opcoes')) return
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); e.stopPropagation(); girar(-0.8) }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); e.stopPropagation(); girar(0.8) }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [noMapa, fim, girar])

  // arrastar no dial: a posição do dedo é a frequência
  const arrastando = useRef(false)
  const dialPara = e => { const r = e.currentTarget.getBoundingClientRect(); ligarRadio(); setFreq(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))) }

  const tocarMapa = e => {
    if (!noMapa || fim) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100
    const dist = Math.hypot(x - caso.alvo.x, (y - caso.alvo.y) / caso.proporcao)
    somEscolha()
    if (dist <= caso.raio) { setFim('ok'); return }
    setErros(v => [...v, { x, y }])
    const n = tentativas - 1; setTentativas(n); setAviso(G('longe'))
    if (n <= 0) setFim('perdeu')
  }
  const reiniciar = () => { setPedida(null); setAntena(0); setFreq(caso.inicio ?? 50); setTravadas([]); setTentativas(caso.tentativas); setErros([]); setFim(null) }
  // a linha de cada antena travada passa pelo alvo e segue além dele
  const linha = a => ({ x1: a.x, y1: a.y, x2: a.x + (caso.alvo.x - a.x) * 2.2, y2: a.y + (caso.alvo.y - a.y) * 2.2 })

  // dica: no dial diz pra que lado girar (ao vivo); no mapa, pro lado do cruzamento a partir do último toque errado
  let dica = null
  if (pedida !== null && !fim) {
    if (!noMapa && pedida === antena) {
      const d = alvoAntena.freq - freq
      dica = sinal >= 0.93 ? G('dica_segurar') : G(sinal > 0 ? 'dica_dial_perto' : 'dica_dial_longe', { n: antena + 1, dir: G(d > 0 ? 'dica_direita' : 'dica_esquerda') })
    } else if (noMapa && pedida === 'mapa') {
      const u = erros[erros.length - 1]
      if (!u) dica = G('dica_mapa')
      else {
        const dx = caso.alvo.x - u.x, dy = (caso.alvo.y - u.y) / caso.proporcao
        dica = G('dica_mapa_dir', { dir: G(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'dica_direita' : 'dica_esquerda') : (dy > 0 ? 'dica_baixo' : 'dica_cima')) })
      }
    }
  }
  const podeDica = !fim && (noMapa ? erros.length > 0 : travado)
  return (
    <div className={`ldj ldj-sint${!noMapa ? ' is-sintonizando' : ''}${dica && !noMapa ? ' is-dica-dial' : ''}${dica && noMapa ? ' is-dica-mapa' : ''}`} role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{noMapa ? G('tentativas', { n: tentativas }) : G('antena', { n: antena + 1, total: caso.antenas.length })}</span>
      </header>
      <p className="ldj__dica">{fim === 'ok' ? T('venceu') : fim ? T('perdeu') : dica ? dica : noMapa ? G('triangular') : T(`dica.${antena}`)}</p>

      {!noMapa && (
        <div className="ldj-sint__radio">
          <canvas ref={tela} className="ldj-sint__onda" aria-hidden="true" />
          <div className="ldj-sint__dial" role="slider" tabIndex={0} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(freq)} aria-label={G('dial')}
            style={{ backgroundImage: `url(${ARTE.dial})` }}
            onPointerDown={e => { arrastando.current = true; e.currentTarget.setPointerCapture(e.pointerId); dialPara(e) }}
            onPointerMove={e => { if (arrastando.current) dialPara(e) }} onPointerUp={() => { arrastando.current = false }}>
            <i className="ldj-sint__agulha" style={{ left: `${7.8 + freq * 0.65}%` }} />
          </div>
          <div className="ldj-sint__forca" aria-hidden="true"><i style={{ '--v': sinal }} /></div>
          <p className="ldj-sint__teclas">{G('teclas')}</p>
        </div>
      )}

      <Panorama proporcao={caso.proporcao} inicio={0.5} rotulo={T('titulo')}>
        <img className="ldj-invest__fundo ldj-sint__mapa" src={caso.mapa} alt="" draggable="false" onClick={tocarMapa} />
        <svg className="ldj-sint__linhas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {travadas.map(i => { const l = linha(caso.antenas[i]); return <line key={i} {...l} /> })}
        </svg>
        {caso.antenas.map((a, i) => <img key={i} className={`ldj-sint__antena${travadas.includes(i) ? ' is-ok' : ''}${i === antena ? ' is-agora' : ''}`} src={ARTE.antena} alt="" style={{ left: `${a.x}%`, top: `${a.y}%` }} />)}
        {erros.map((p, i) => <span key={i} className="ldj-sint__erro" style={{ left: `${p.x}%`, top: `${p.y}%` }} />)}
        {fim === 'ok' && <img className="ldj-sint__achou" src={ARTE.voz} alt="" style={{ left: `${caso.alvo.x}%`, top: `${caso.alvo.y}%` }} />}
      </Panorama>

      <div className="ldj__acoes">
        {podeDica && <button type="button" className="lk-botao lk-botao--papel" onClick={() => setPedida(noMapa ? 'mapa' : antena)}>{G('dica_botao')}</button>}
        {fim === 'perdeu' && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: fim === 'ok', flags: fim === 'ok' ? caso.flags : [], itens: [], pistas: fim === 'ok' ? [T('venceu')] : [] })}>{G('continuar')}</button>}
      </div>
      <AnimatePresence>
        {aviso && <motion.p key={aviso} className="ldj__aviso" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}
      </AnimatePresence>
    </div>
  )
}
