// LDI Controller — a página que abre no celular pelo QR (/c/:codigo).
// Analógico à esquerda, botões à direita. Nada é instalado.
// Plano: docs/Games/Gangues/PLANO_DESKTOP.md §7.
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { conectar } from '../../lib/ldiController/conexao'
import './ControleCelular.css'

const RAIO = 60          // px do centro até a borda do analógico
const ZONA_MORTA = 0.15

const vibrar = ms => { try { navigator.vibrate?.(ms) } catch {} }

export default function ControleCelular() {
  const { codigo = '' } = useParams()
  const cod = codigo.toUpperCase()
  const [estado, setEstado] = useState('conectando')
  const [latencia, setLatencia] = useState(null)
  const [rotulos, setRotulos] = useState({ A: 'Ação', B: 'Voltar', Y: 'Mochila' })
  const conexao = useRef(null)
  const stick = useRef({ id: null, cx: 0, cy: 0 })
  const [bolinha, setBolinha] = useState({ x: 0, y: 0, ativo: false, cx: 0, cy: 0 })
  const ultimoEixo = useRef({ x: 0, y: 0 })
  // Sempre deitado: com o celular em pé, a tela toda gira 90° (CSS) e o toque
  // é convertido pro "quadro deitado". No Android, o 1º toque pede tela cheia
  // e trava a orientação deitada (o iPhone não deixa — fica o giro).
  const [retrato, setRetrato] = useState(() => matchMedia('(orientation: portrait)').matches)
  useEffect(() => {
    const mq = matchMedia('(orientation: portrait)')
    const f = () => setRetrato(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  const quadro = e => retrato ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }
  const travarDeitado = () => {
    const el = document.documentElement
    if (document.fullscreenElement || !el.requestFullscreen) return
    el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {})
  }

  useEffect(() => {
    const c = conectar({
      codigo: cod, papel: 'controle',
      onEstado: setEstado,
      onMsg: m => {
        if (m.t === 'ping') { c.enviar({ t: 'pong', e: m.e }); return }
        if (m.t === 'lat') setLatencia(m.ms)
        if (m.t === 'rotulos' && m.rotulos) setRotulos(m.rotulos)
      },
    })
    conexao.current = c
    const ola = setInterval(() => c.enviar({ t: 'ola' }), 1000)
    // tela não apaga enquanto joga (onde existir)
    let trava = null
    const pedirTrava = () => navigator.wakeLock?.request('screen').then(t => { trava = t }).catch(() => {})
    pedirTrava()
    const volta = () => { if (!document.hidden) pedirTrava() }
    document.addEventListener('visibilitychange', volta)
    return () => { clearInterval(ola); c.fechar(); trava?.release?.(); document.removeEventListener('visibilitychange', volta) }
  }, [cod])

  const mandarEixo = (x, y) => {
    const u = ultimoEixo.current
    if (Math.abs(u.x - x) < 0.02 && Math.abs(u.y - y) < 0.02) return
    ultimoEixo.current = { x, y }
    conexao.current?.enviar({ t: 'eixo', x: +x.toFixed(3), y: +y.toFixed(3) }, true)
  }
  // o canal do analógico pode perder pacote: reenvia a posição a cada 100 ms
  // enquanto o dedo está lá, e o "solto" vai também pelo canal confiável.
  useEffect(() => {
    const t = setInterval(() => { if (stick.current.id !== null) { const u = ultimoEixo.current; conexao.current?.enviar({ t: 'eixo', x: u.x, y: u.y }, true) } }, 100)
    return () => clearInterval(t)
  }, [])

  const mover = (px, py) => {
    const s = stick.current
    let dx = (px - s.cx) / RAIO, dy = (py - s.cy) / RAIO
    const d = Math.hypot(dx, dy)
    if (d > 1) { dx /= d; dy /= d }
    setBolinha(b => ({ ...b, x: dx * RAIO, y: dy * RAIO }))
    if (d < ZONA_MORTA) mandarEixo(0, 0); else mandarEixo(dx, dy)
  }
  const stickDown = e => {
    if (stick.current.id !== null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = quadro(e)
    stick.current = { id: e.pointerId, cx: p.x, cy: p.y }
    setBolinha({ x: 0, y: 0, ativo: true, cx: p.x, cy: p.y })
  }
  const stickMove = e => { if (stick.current.id === e.pointerId) { const p = quadro(e); mover(p.x, p.y) } }
  const stickUp = e => {
    if (stick.current.id !== e.pointerId) return
    stick.current.id = null
    setBolinha(b => ({ ...b, ativo: false, x: 0, y: 0 }))
    ultimoEixo.current = { x: 0, y: 0 }
    conexao.current?.enviar({ t: 'eixo', x: 0, y: 0 }, true)
    conexao.current?.enviar({ t: 'eixo', x: 0, y: 0 })
  }

  const botao = b => ({
    onPointerDown: e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); vibrar(12); conexao.current?.enviar({ t: 'btn', b, d: true }) },
    onPointerUp: () => conexao.current?.enviar({ t: 'btn', b, d: false }),
    onPointerCancel: () => conexao.current?.enviar({ t: 'btn', b, d: false }),
    onContextMenu: e => e.preventDefault(),
  })

  const rotuloEstado = { conectando: 'Conectando…', sala: 'Esperando o jogo…', p2p: 'Conectado', relay: 'Conectado (pela sala)', caiu: 'Caiu — reconectando…' }[estado] || estado

  return (
    <div className={`ldic${retrato ? ' ldic--girado' : ''}`} onContextMenu={e => e.preventDefault()} onPointerDownCapture={travarDeitado}>
      <div className={`ldic-status ldic-${estado}`}>
        <b>{cod}</b> · {rotuloEstado}{latencia != null && ` · ${latencia} ms`}
      </div>
      <div className="ldic-stick-zona" onPointerDown={stickDown} onPointerMove={stickMove} onPointerUp={stickUp} onPointerCancel={stickUp} onLostPointerCapture={stickUp}>
        {bolinha.ativo
          ? <div className="ldic-stick" style={{ left: bolinha.cx, top: bolinha.cy }}><i style={{ transform: `translate(${bolinha.x}px, ${bolinha.y}px)` }} /></div>
          : <div className="ldic-stick-dica">Arraste aqui para andar</div>}
      </div>
      <div className="ldic-botoes">
        {rotulos.Y && <button className="ldic-b ldic-y" {...botao('Y')}>Y<small>{rotulos.Y}</small></button>}
        {rotulos.X && <button className="ldic-b ldic-x" {...botao('X')}>X<small>{rotulos.X}</small></button>}
        {rotulos.B && <button className="ldic-b ldic-b-b" {...botao('B')}>B<small>{rotulos.B}</small></button>}
        <button className="ldic-b ldic-a" {...botao('A')}>A<small>{rotulos.A || 'Ação'}</small></button>
      </div>
      <button className="ldic-menu" {...botao('M')}>☰ Menu</button>
    </div>
  )
}
