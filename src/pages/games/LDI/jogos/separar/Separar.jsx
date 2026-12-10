// Separar as vozes (Estática): duas ondas chegam misturadas — a voz e um
// ruído por cima. Dois botões giram uma onda de cancelamento (FREQUÊNCIA e
// FASE); quando ela bate com o ruído, ele some e só a voz fica na tela.
// Segurar o encaixe um instante limpa aquele ruído; cada caso tem `etapas`
// (um ruído por vez). O sinal dura `tempo` segundos: acabou antes, a voz se
// perde. Arrastar as barras, ou ↑/↓ escolhe o botão e ←/→ gira. onFim({ ok, ... }).
import { useCallback, useEffect, useRef, useState } from 'react'
import { SEPARACOES } from './dados'
import { somEscolha } from '../../batalha/som'
import '../investigacao/investigacao.css'
import './separar.css'

const ENCAIXE_MS = 1000
const VOZ = x => Math.sin(x * 0.045) * 0.5 + Math.sin(x * 0.11 + 1) * 0.25 // a voz: sempre a mesma forma

export default function Separar({ t, caso: casoId, onFim }) {
  const caso = SEPARACOES[casoId]
  if (import.meta.env.DEV) window.__ldjSep = caso // só no dev, pro robô de QA
  const T = (k, o) => t(`games.ldi.jogos.separar.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.separar.${k}`, o)
  const [etapa, setEtapa] = useState(0)
  const [botoes, setBotoes] = useState({ freq: 50, fase: 50 })
  const [qual, setQual] = useState('freq')
  const [resta, setResta] = useState(caso.tempo)
  const [comecou, setComecou] = useState(false)
  const [fim, setFim] = useState(null)
  const [falhas, setFalhas] = useState(0) // sinais perdidos: a partir do 1º aparece o botão de dica
  const [pedida, setPedida] = useState(null) // etapa em que a dica foi pedida; acompanha os botões ao vivo
  const tela = useRef(null), encaixe = useRef(0)
  const ruido = caso.etapas[Math.min(etapa, caso.etapas.length - 1)]
  // quanto a onda de cancelamento bate com o ruído (0 → 1)
  const df = Math.abs(botoes.freq - ruido.freq) / caso.tolerancia
  const dp = Math.min(Math.abs(botoes.fase - ruido.fase), 100 - Math.abs(botoes.fase - ruido.fase)) / caso.tolerancia
  const bate = Math.max(0, 1 - Math.hypot(df, dp))

  // relógio do sinal
  useEffect(() => {
    if (!comecou || fim) return
    const id = setInterval(() => setResta(r => { if (r <= 0.1) { setFim('perdeu'); setFalhas(n => n + 1); return 0 } return r - 0.1 }), 100)
    return () => clearInterval(id)
  }, [comecou, fim])

  // encaixe segurado = ruído limpo
  useEffect(() => {
    if (!comecou || fim) return
    if (bate < 0.9) { encaixe.current = 0; return }
    if (!encaixe.current) encaixe.current = performance.now()
    const tm = setTimeout(() => {
      if (!encaixe.current || performance.now() - encaixe.current < ENCAIXE_MS - 30) return
      somEscolha(); encaixe.current = 0
      if (etapa + 1 >= caso.etapas.length) setFim('ok')
      else { setEtapa(e => e + 1); setBotoes({ freq: 50, fase: 50 }) }
    }, ENCAIXE_MS)
    return () => clearTimeout(tm)
  }, [bate, comecou, fim, etapa, caso])

  // desenho: a mistura (voz + ruídos que faltam − cancelamento) e a voz limpa por trás
  useEffect(() => {
    const cv = tela.current; if (!cv) return
    const g = cv.getContext('2d'); let q = 0, t0 = 0
    const onda = (p, x) => Math.sin(x * (0.02 + p.freq * 0.0016) + p.fase * 0.0628 + t0) * 0.6
    const desenhar = () => {
      const w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight; t0 += 0.05
      g.clearRect(0, 0, w, h)
      const traco = (cor, larg, f) => { g.beginPath(); g.strokeStyle = cor; g.lineWidth = larg; for (let x = 0; x <= w; x += 2) { const y = h / 2 - f(x) * h * 0.38; x ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke() }
      traco('rgba(34, 227, 245, .25)', 6, VOZ)
      const pendentes = fim === 'ok' ? [] : caso.etapas.slice(etapa + 1)
      traco(bate >= 0.9 || fim === 'ok' ? '#22e3f5' : '#ffb547', 3, x => VOZ(x) + (fim === 'ok' ? 0 : onda(ruido, x) - onda({ freq: botoes.freq, fase: botoes.fase }, x)) + pendentes.reduce((s, p) => s + onda(p, x), 0))
      q = requestAnimationFrame(desenhar)
    }
    q = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(q)
  }, [botoes, etapa, fim, bate, ruido, caso])

  const girar = useCallback((k, d) => { setComecou(true); setBotoes(b => ({ ...b, [k]: Math.max(0, Math.min(100, b[k] + d)) })) }, [])
  useEffect(() => {
    const h = e => {
      if (fim || document.querySelector('.ld-pausa, .ld-opcoes')) return
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w' || e.key === 's') { e.preventDefault(); e.stopPropagation(); setQual(q => (q === 'freq' ? 'fase' : 'freq')) }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); e.stopPropagation(); girar(qual, -1) }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); e.stopPropagation(); girar(qual, 1) }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [fim, qual, girar])

  const arrasta = useRef(null)
  const barraPara = (k, e) => { const r = e.currentTarget.getBoundingClientRect(); setComecou(true); setQual(k); setBotoes(b => ({ ...b, [k]: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)) })) }
  const reiniciar = () => { setEtapa(0); setBotoes({ freq: 50, fase: 50 }); setResta(caso.tempo); setComecou(false); setFim(null); setPedida(null) }
  // dica ao vivo: olha qual botão está mais longe do ruído e diz pra que lado girar (não gira por você)
  let dica = null
  if (pedida === etapa && !fim) {
    const sf = ruido.freq - botoes.freq
    const sp = ((ruido.fase - botoes.fase + 150) % 100) - 50 // fase dá a volta: 100 e 0 são o mesmo ponto
    const k = Math.abs(sf) >= Math.abs(sp) ? 'freq' : 'fase', d = k === 'freq' ? sf : sp
    if (bate >= 0.9 || Math.hypot(sf, sp) / caso.tolerancia < 0.1) dica = { k: null, texto: G('dica_segurar') }
    else dica = { k, texto: G(Math.abs(d) / caso.tolerancia < 0.5 ? 'dica_fino' : 'dica_girar', { botao: G(k), dir: G(d > 0 ? 'dica_direita' : 'dica_esquerda') }) }
  }

  return (
    <div className="ldj ldj-sep" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('placar', { n: Math.min(etapa + (fim === 'ok' ? 1 : 0), caso.etapas.length), total: caso.etapas.length, s: Math.ceil(resta) })}</span>
      </header>
      <p className="ldj__dica">{fim === 'ok' ? T('venceu') : fim ? T('perdeu') : dica ? dica.texto : comecou ? T(`ruido.${etapa}`) : T('intro')}</p>
      <canvas ref={tela} className="ldj-sep__tela" aria-hidden="true" />
      {['freq', 'fase'].map(k => (
        <div key={k} className={`ldj-sep__botao${qual === k ? ' is-ativo' : ''}${dica?.k === k ? ' is-dica' : ''}`}>
          <small>{G(k)}</small>
          <div className="ldj-sep__barra" role="slider" tabIndex={0} aria-label={G(k)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(botoes[k])}
            onFocus={() => setQual(k)} onPointerDown={e => { arrasta.current = k; e.currentTarget.setPointerCapture(e.pointerId); barraPara(k, e) }}
            onPointerMove={e => { if (arrasta.current === k) barraPara(k, e) }} onPointerUp={() => { arrasta.current = null }}>
            <i style={{ left: `${botoes[k]}%` }} />
          </div>
        </div>
      ))}
      <div className="ldj-sep__bate" aria-hidden="true"><i style={{ '--v': bate }} /></div>
      <p className="ldj-sep__teclas">{G('teclas')}</p>
      <div className="ldj__acoes">
        {!fim && falhas > 0 && <button type="button" className="lk-botao lk-botao--papel" onClick={() => { setPedida(etapa); setComecou(true) }}>{G('dica_botao')}</button>}
        {fim === 'perdeu' && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: fim === 'ok', flags: fim === 'ok' ? caso.flags : [], itens: [], pistas: fim === 'ok' ? [T('venceu')] : [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
