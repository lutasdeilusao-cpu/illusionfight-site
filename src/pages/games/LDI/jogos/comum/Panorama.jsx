// Cenário grande que o jogador arrasta de um lado pro outro (dedo ou mouse),
// com as setas desenhadas nas laterais. Um toque que não virou arraste passa
// pro objeto (clique normal); depois de arrastar, o clique é engolido.
//
// MOUSE VIRTUAL (teclado e controle): uma lupa desenhada que o jogador leva
// pelo cenário com setas / WASD / direcional / analógico (segurar acelera) e
// que clica com Enter / Espaço / A exatamente onde está — ninguém pula direto
// pros objetos, então nada entrega onde estão as pistas. O cenário rola quando
// a lupa encosta na borda. Descer além da borda de baixo leva o seletor pros
// botões do jogo; subir de lá devolve a lupa. No toque e no mouse ela some.
//
// SALA ALTA (`alto` > 1): a cena tem `alto` vezes a altura da janela e rola
// também na vertical (arraste nos dois eixos, setas de cima/baixo). `inicioY`
// diz onde a câmera começa (0 = topo, 1 = chão).
import { useEffect, useRef, useState } from 'react'
import { useModoControle } from '../../controle/lendasControle'
import setaEsq from '../../assets/ui/seta-esq.webp'
import setaDir from '../../assets/ui/seta-dir.webp'
import lupa from '../../assets/ui/cursor-lupa.webp'
import lupaAtiva from '../../assets/ui/cursor-lupa-ativo.webp'
import './panorama.css'

const LIMIAR = 8 // px até um toque virar arraste
const VEL = 38, VEL_MAX = 95 // velocidade da lupa (% da altura por segundo) e com o botão segurado
const TECLAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1] }

export default function Panorama({ children, proporcao, inicio = 0.5, inicioY = 1, alto = 1, rotulo }) {
  const vertical = alto > 1
  const rolo = useRef(null)
  const raiz = useRef(null)
  const cena = useRef(null)
  const arraste = useRef(null)
  const soltou = useRef(0) // instante em que um ARRASTE terminou: o clique que o navegador solta logo depois não é um toque
  const [pontas, setPontas] = useState({ esq: false, dir: true, cima: false, baixo: false })
  const modo = useModoControle()
  const virtual = modo === 'teclado' || modo === 'controle'
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const posRef = useRef(pos); posRef.current = pos
  const [ativo, setAtivo] = useState(true)
  const ativoRef = useRef(ativo); ativoRef.current = ativo
  const [clicou, setClicou] = useState(false)

  const medir = () => {
    const el = rolo.current; if (!el) return
    setPontas({ esq: el.scrollLeft > 4, dir: el.scrollLeft < el.scrollWidth - el.clientWidth - 4, cima: el.scrollTop > 4, baixo: el.scrollTop < el.scrollHeight - el.clientHeight - 4 })
  }
  useEffect(() => {
    const el = rolo.current; if (!el) return
    const centrar = () => { el.scrollLeft = (el.scrollWidth - el.clientWidth) * inicio; if (vertical) el.scrollTop = (el.scrollHeight - el.clientHeight) * inicioY; setPos(p => ({ ...p, x: inicio * 100 || 50, ...(vertical ? { y: inicioY * 100 || 50 } : {}) })); medir() }
    const r = requestAnimationFrame(centrar)
    const img = el.querySelector('img'); img?.addEventListener('load', centrar, { once: true })
    window.addEventListener('resize', medir)
    return () => { cancelAnimationFrame(r); window.removeEventListener('resize', medir) }
  }, [inicio, inicioY, vertical])

  // ── mouse virtual ──
  useEffect(() => {
    if (!virtual) return
    const seguradas = new Set()
    let quadro = 0, antes = 0, desde = 0
    const meuJogo = () => cena.current?.closest('.ldj')
    // só quando nada está aberto por cima (pista, pausa, opções…)
    const livre = () => meuJogo() && !document.querySelector('.ldj-pista, .ld-pausa, .ld-opcoes, .ld-decisao')
    const acoes = () => meuJogo()?.querySelector('.ldj__acoes')
    const mostrarLupa = () => {
      const el = rolo.current, c = cena.current; if (!el || !c) return
      const px = c.offsetWidth * posRef.current.x / 100
      if (px < el.scrollLeft + 40) el.scrollLeft = px - 40
      if (px > el.scrollLeft + el.clientWidth - 40) el.scrollLeft = px - el.clientWidth + 40
      const py = c.offsetHeight * posRef.current.y / 100
      if (py < el.scrollTop + 40) el.scrollTop = py - 40
      if (py > el.scrollTop + el.clientHeight - 40) el.scrollTop = py - el.clientHeight + 40
    }
    const passo = t => {
      // dt REAL (teto 0,25 s só pra não saltar após aba em segundo plano): a lupa anda o mesmo com PC carregado
      const dt = Math.min(0.25, Math.max(0, (t - antes) / 1000)); antes = t
      let dx = 0, dy = 0
      for (const k of seguradas) { const v = TECLAS[k]; if (v) { dx += v[0]; dy += v[1] } }
      if (dx || dy) {
        const vel = Math.min(VEL_MAX, VEL + (t - desde) / 18)
        setPos(p => {
          let y = p.y + dy * vel * dt / alto
          const x = Math.max(0, Math.min(100, p.x + dx * vel * dt / (proporcao || 1)))
          if (y > 100) { // passou da borda de baixo: o seletor vai pros botões
            const b = acoes()?.querySelector('button:not([disabled])')
            if (b) { setAtivo(false); seguradas.clear(); b.focus(); return p }
            y = 100
          }
          return { x, y: Math.max(0, y) }
        })
        mostrarLupa()
      }
      quadro = requestAnimationFrame(passo)
    }
    const clicar = () => {
      const c = cena.current; if (!c) return
      const r = c.getBoundingClientRect()
      const cx = r.left + r.width * posRef.current.x / 100, cy = r.top + r.height * posRef.current.y / 100
      const alvo = document.elementFromPoint(cx, cy)
      if (alvo && c.contains(alvo)) alvo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: cx, clientY: cy }))
      setClicou(true); setTimeout(() => setClicou(false), 180)
    }
    const baixo = e => {
      if (!livre()) return
      const dentroAcoes = acoes()?.contains(document.activeElement)
      // o botão que tinha o foco sumiu (ex.: "Tentar de novo" some ao reiniciar): a lupa volta sozinha
      if (!ativoRef.current && !dentroAcoes && TECLAS[e.key]) { ativoRef.current = true; setAtivo(true) }
      if (!ativoRef.current) {
        // dos botões, subir devolve a lupa
        if (dentroAcoes && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) { e.preventDefault(); e.stopPropagation(); document.activeElement.blur(); setPos(p => ({ ...p, y: 92 })); setAtivo(true) }
        return
      }
      if (TECLAS[e.key]) {
        e.preventDefault(); e.stopPropagation()
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur()
        if (!seguradas.size) desde = performance.now()
        seguradas.add(e.key)
        return
      }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); e.stopPropagation(); clicar() }
    }
    const cima = e => { seguradas.delete(e.key) }
    window.addEventListener('keydown', baixo, true)
    window.addEventListener('keyup', cima, true)
    antes = performance.now(); quadro = requestAnimationFrame(passo)
    return () => { window.removeEventListener('keydown', baixo, true); window.removeEventListener('keyup', cima, true); cancelAnimationFrame(quadro) }
  }, [virtual, proporcao, alto])

  const baixoPtr = e => {
    if (e.button !== undefined && e.button !== 0) return
    soltou.current = 0
    arraste.current = { x: e.clientX, y: e.clientY, sl: rolo.current.scrollLeft, st: rolo.current.scrollTop, moveu: false, id: e.pointerId }
  }
  const move = e => {
    const a = arraste.current; if (!a) return
    const dx = e.clientX - a.x, dy = vertical ? e.clientY - a.y : 0
    if (!a.moveu && Math.hypot(dx, dy) > LIMIAR) { a.moveu = true; rolo.current.setPointerCapture?.(a.id); rolo.current.classList.add('is-arrastando') }
    if (a.moveu) { rolo.current.scrollLeft = a.sl - dx; if (vertical) rolo.current.scrollTop = a.st - dy }
  }
  const solta = () => {
    const a = arraste.current; arraste.current = null
    rolo.current?.classList.remove('is-arrastando')
    if (a?.moveu) soltou.current = performance.now()
  }
  // Clique (fase de captura, antes de qualquer objeto): 1) engole o clique que sobra de um arraste (a marca só some no
  // próximo pointerdown, então um clique novo, que sempre começa por um pointerdown, nunca é engolido por engano);
  // 2) as setas são só desenho (pointer-events: none) e NUNCA roubam o clique de objeto/porta: um clique de mouse cai
  // na seta só se o que está embaixo não for um botão do cenário.
  const cliqueCaptura = e => {
    if (!e.isTrusted) return // clique da lupa (teclado/controle): vai direto pro que está sob ela
    if (soltou.current && performance.now() - soltou.current < 600) { soltou.current = 0; e.stopPropagation(); e.preventDefault(); return }
    const btn = e.target.closest?.('button, a, [role="button"]')
    if (btn && rolo.current?.contains(btn) && !btn.hasAttribute('data-pano-largo')) return
    for (const s of raiz.current?.querySelectorAll('.ldj-pano__seta:not([data-oculta="true"])') || []) {
      const r = s.getBoundingClientRect()
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        e.stopPropagation(); e.preventDefault()
        s.click(); return
      }
    }
  }
  const passoSeta = dir => { const el = rolo.current; el.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: 'smooth' }) }
  const passoVert = dir => { const el = rolo.current; el.scrollBy({ top: dir * el.clientHeight * 0.6, behavior: 'smooth' }) }

  return (
    <div ref={raiz} className={`ldj-pano${virtual && ativo ? ' tem-lupa' : ''}${vertical ? ' is-alto' : ''}`} style={vertical ? { '--alto': alto } : undefined}>
      <div className="ldj-pano__rolo" ref={rolo} onScroll={medir} onClickCapture={cliqueCaptura} onPointerDown={baixoPtr} onPointerMove={move} onPointerUp={solta} onPointerCancel={solta} aria-label={rotulo}>
        <div className="ldj-pano__cena" ref={cena} style={{ aspectRatio: proporcao }}>
          {children}
          {virtual && ativo && <img className="ldj-pano__lupa" src={clicou ? lupaAtiva : lupa} alt="" style={{ left: `${pos.x}%`, top: `${pos.y}%` }} />}
        </div>
      </div>
      <button type="button" className="ldj-pano__seta is-esq" tabIndex={-1} aria-hidden={!pontas.esq} data-oculta={!pontas.esq} onClick={() => passoSeta(-1)}><img src={setaEsq} alt="" /></button>
      <button type="button" className="ldj-pano__seta is-dir" tabIndex={-1} aria-hidden={!pontas.dir} data-oculta={!pontas.dir} onClick={() => passoSeta(1)}><img src={setaDir} alt="" /></button>
      {vertical && <>
        <button type="button" className="ldj-pano__seta is-cima" tabIndex={-1} aria-hidden={!pontas.cima} data-oculta={!pontas.cima} onClick={() => passoVert(-1)}><img src={setaEsq} alt="" /></button>
        <button type="button" className="ldj-pano__seta is-baixo" tabIndex={-1} aria-hidden={!pontas.baixo} data-oculta={!pontas.baixo} onClick={() => passoVert(1)}><img src={setaDir} alt="" /></button>
      </>}
    </div>
  )
}
