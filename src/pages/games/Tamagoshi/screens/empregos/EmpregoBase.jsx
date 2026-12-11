// Peças reutilizáveis dos empregos (equivalente web do EmpregoBase.cs da Unity).
// Um emprego novo = um arquivo EmpregoXxx.jsx que usa estas peças (ver docs/agentes/TAMA_UNIFICACAO.md, seção Empregos).
// Tudo é arte da Unity (Empregos/<id>/*, UI/*, VFX/*): nada de painel CSS chapado nem emoji.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { tamaAsset } from '../../engine/tamaAssets'

export { useEmpregosI18n } from '../../engine/tamaEmpregosI18n'
export { sfx } from '../../sfx'

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const rand = (a, b) => a + Math.random() * (b - a)
export const randInt = (a, b) => Math.floor(rand(a, b + 1))
export const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)]

/** Imagem de arte do emprego: <Peca emprego="garcom" nome="mesa" />, ou <Peca arte="UI/balao-fala" />. Some se a arte faltar. */
export function Peca({ emprego, nome, arte, className = '', style, alt = '', draggable = false, ...resto }) {
  const [falhou, setFalhou] = useState(false)
  const caminho = arte || `Empregos/${emprego}/${nome}`
  const src = tamaAsset(caminho)
  if (!src || falhou) return null
  return <img className={`emp-peca ${className}`} style={style} src={src} alt={alt} aria-hidden={alt ? undefined : 'true'} draggable={draggable} onError={() => setFalhou(true)} {...resto} />
}

/** Variáveis CSS com a arte de UI (9-slice no CSS). Coloque no elemento raiz do overlay. */
export function estiloArteUi() {
  const v = {}
  for (const [k, n] of [['painel', 'UI/painel'], ['botao', 'UI/botao-normal'], ['foco', 'UI/botao-foco'], ['aviso', 'UI/faixa-aviso'],
    ['dicas', 'UI/faixa-dicas'], ['trilho', 'UI/barra-acao-trilho'], ['cheio', 'UI/barra-acao-cheio'], ['balao', 'UI/balao-fala']]) {
    const u = tamaAsset(n)
    if (u) v[`--emp-${k}`] = `url("${u}")`
  }
  return v
}

/** Placa de HUD (UI/faixa-dicas em 9-slice). */
export function Placa({ children, className = '', ...resto }) {
  return <div className={`emp-placa ${className}`} {...resto}><span>{children}</span></div>
}

/** Barra de progresso com a arte barra-acao (valor 0..1). cor = CSS color do preenchimento. */
export function Barra({ valor, cor = '#4ade80', rotulo, className = '', style }) {
  return (
    <div className={`emp-barra ${className}`} style={style} role="progressbar" aria-valuenow={Math.round(clamp(valor, 0, 1) * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="emp-barra-cheio" style={{ width: `${clamp(valor, 0, 1) * 100}%`, '--emp-cor': cor }} />
      {rotulo != null && <span className="emp-barra-rot">{rotulo}</span>}
    </div>
  )
}

/** Botão grande de ação (arte UI/botao-normal / botao-foco). Dispara no toque (pointerdown), sem atraso. */
export function BotaoAcao({ children, onAcao, destaque = false, desabilitado = false, className = '', ...resto }) {
  return (
    <button
      type="button"
      className={`emp-btn ${destaque ? 'is-destaque' : ''} ${className}`}
      disabled={desabilitado}
      onPointerDown={(e) => { if (e.button > 0) return; e.preventDefault(); onAcao?.(e) }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation() } }}
      {...resto}
    >
      <span>{children}</span>
    </button>
  )
}

/** Seta desenhada em SVG (glifo de direção, não emoji). */
export function Seta({ dir = 'cima' }) {
  const rot = { cima: 0, direita: 90, baixo: 180, esquerda: 270 }[dir]
  return (
    <svg className="emp-seta" viewBox="0 0 24 24" width="30" height="30" style={{ transform: `rotate(${rot}deg)` }} aria-hidden="true">
      <path d="M5 15l7-8 7 8" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Ícone X (fechar/desistir) em SVG. */
export function IconeX() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  )
}

/** Barra inferior de controles do jogo (ações grandes, ao alcance do polegar). */
export function Controles({ children, className = '' }) {
  return <div className={`emp-controles ${className}`}>{children}</div>
}

/**
 * Palco com tamanho LÓGICO fixo (largura x altura) escalado para caber na área livre (retrato primeiro).
 * onToque(x, y, evento): coordenadas lógicas do toque/clique dentro do palco.
 */
export function Palco({ largura, altura, children, onToque, tremendo = false, className = '', fundo }) {
  const caixa = useRef(null)
  const palco = useRef(null)
  const [k, setK] = useState(1)
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return undefined
    const medir = () => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) setK(Math.min(r.width / largura, r.height / altura, 1.7))
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [largura, altura])
  const aoToque = onToque
    ? (e) => {
        const r = palco.current.getBoundingClientRect()
        onToque((e.clientX - r.left) / k, (e.clientY - r.top) / k, e)
      }
    : undefined
  return (
    <div className="emp-palco-caixa" ref={caixa}>
      <div
        ref={palco}
        className={`emp-palco ${tremendo ? 'is-tremendo' : ''} ${className}`}
        style={{ width: largura, height: altura, transform: `translate(-50%, -50%) scale(${k})`, ...(fundo ? { backgroundColor: fundo } : null) }}
        onPointerDown={aoToque}
      >
        {children}
      </div>
    </div>
  )
}

/** Efeitos de estrela/número flutuante dentro do palco: const fx = useEfeitos(); {fx.camada}; fx.numero('+4', x, y, cor). */
export function useEfeitos() {
  const [itens, setItens] = useState([])
  const [tremendo, setTremendo] = useState(false)
  const seq = useRef(0)
  const timers = useRef(new Set())
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = useCallback((fn, ms) => { const id = setTimeout(() => { timers.current.delete(id); fn() }, ms); timers.current.add(id) }, [])
  const add = useCallback((item) => {
    const k = ++seq.current
    setItens((l) => [...l.slice(-20), { ...item, k }])
    later(() => setItens((l) => l.filter((i) => i.k !== k)), item.dur || 900)
  }, [later])
  const numero = useCallback((texto, x, y, cor = '#ffc857') => add({ tipo: 'num', texto, x, y, cor }), [add])
  const estouro = useCallback((x, y, nome = 'particula-estrela') => add({ tipo: 'est', x, y, nome, dur: 800 }), [add])
  const tremer = useCallback(() => { setTremendo(true); later(() => setTremendo(false), 260) }, [later])
  const camada = (
    <div className="emp-fx" aria-hidden="true">
      {itens.map((i) => i.tipo === 'num'
        ? <span key={i.k} className="emp-fx-num" style={{ left: i.x, top: i.y, color: i.cor }}>{i.texto}</span>
        : (
          <span key={i.k} className="emp-fx-est" style={{ left: i.x, top: i.y }}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <Peca key={n} arte={`VFX/${i.nome}`} style={{ '--dx': `${Math.cos(n * 1.047) * 46}px`, '--dy': `${Math.sin(n * 1.047) * 46}px` }} />
            ))}
          </span>
        ))}
    </div>
  )
  return { camada, numero, estouro, tremer, tremendo }
}

/** Laço de animação (requestAnimationFrame) com dt em segundos (máx. 0,05). Para quando `ativo` é falso. */
export function useLoop(fn, ativo = true) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!ativo) return undefined
    let raf = 0
    let antes = performance.now()
    const passo = (agora) => {
      const dt = Math.min(0.05, (agora - antes) / 1000)
      antes = agora
      ref.current(dt)
      raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [ativo])
}

/**
 * Teclado + controle durante o jogo. h = { nav(dx, dy) (um passo por toque de tecla), acao(), eixo (ref {x,y} segurado) }.
 * Esc/B é do shell (desistir). Captura antes do Santuário.
 */
export function useEntrada(h, ativo = true) {
  const ref = useRef(h)
  ref.current = h
  useEffect(() => {
    if (!ativo) return undefined
    const seg = new Set()
    const eixoTeclas = () => {
      const e = ref.current.eixo
      if (!e) return
      e.current.x = (seg.has('dir') ? 1 : 0) - (seg.has('esq') ? 1 : 0)
      e.current.y = (seg.has('baixo') ? 1 : 0) - (seg.has('cima') ? 1 : 0)
    }
    const MAPA = { ArrowUp: 'cima', w: 'cima', ArrowDown: 'baixo', s: 'baixo', ArrowLeft: 'esq', a: 'esq', ArrowRight: 'dir', d: 'dir' }
    const VETOR = { cima: [0, -1], baixo: [0, 1], esq: [-1, 0], dir: [1, 0] }
    const onDown = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const dir = MAPA[k]
      if (dir) {
        e.preventDefault(); e.stopImmediatePropagation()
        if (!seg.has(dir)) { seg.add(dir); eixoTeclas(); ref.current.nav?.(...VETOR[dir]) }
      } else if (k === 'Enter' || k === ' ') {
        e.preventDefault(); e.stopImmediatePropagation()
        if (!e.repeat) ref.current.acao?.()
      }
    }
    const onUp = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const dir = MAPA[k]
      if (dir) { seg.delete(dir); eixoTeclas() }
    }
    window.addEventListener('keydown', onDown, true)
    window.addEventListener('keyup', onUp, true)
    let raf = 0
    const antes = {}
    let ult = 0
    const poll = () => {
      const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean)
      if (pad) {
        const novo = (i) => { const d = Boolean(pad.buttons[i]?.pressed); const r = d && !antes[i]; antes[i] = d; return r }
        const ax = pad.axes[0] || 0
        const ay = pad.axes[1] || 0
        const dp = { x: (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0), y: (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0) }
        const x = Math.abs(ax) > 0.35 ? ax : dp.x
        const y = Math.abs(ay) > 0.35 ? ay : dp.y
        if (ref.current.eixo && (x || y || (!seg.size))) { if (!seg.size) { ref.current.eixo.current.x = x; ref.current.eixo.current.y = y } }
        const agora = performance.now()
        if ((Math.abs(x) > 0.6 || Math.abs(y) > 0.6) && agora - ult > 240) {
          ult = agora
          if (Math.abs(x) > Math.abs(y)) ref.current.nav?.(Math.sign(x), 0)
          else ref.current.nav?.(0, Math.sign(y))
        }
        if (novo(0)) ref.current.acao?.()
      }
      raf = requestAnimationFrame(poll)
    }
    raf = requestAnimationFrame(poll)
    return () => { window.removeEventListener('keydown', onDown, true); window.removeEventListener('keyup', onUp, true); cancelAnimationFrame(raf) }
  }, [ativo])
}

/** Fundo que rola na horizontal sem emenda (cópia espelhada). `x` = deslocamento em px lógicos. */
export function FundoRolante({ emprego, nome = 'cenario', altura, x }) {
  const largura = altura * (16 / 9)
  const off = ((x % (largura * 2)) + largura * 2) % (largura * 2)
  return (
    <div className="emp-rolante" style={{ height: altura, width: largura * 2, transform: `translate3d(${-off}px,0,0)` }} aria-hidden="true">
      <Peca emprego={emprego} nome={nome} style={{ width: largura, height: altura }} />
      <Peca emprego={emprego} nome={nome} style={{ width: largura, height: altura, transform: 'scaleX(-1)' }} />
      <Peca emprego={emprego} nome={nome} style={{ width: largura, height: altura }} />
    </div>
  )
}
