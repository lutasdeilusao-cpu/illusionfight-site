import { useEffect, useRef } from 'react'
import { arteJack } from './arte'

// Clima em pixels por cima da cena (chuva, garoa, neve, nevasca, névoa). Sem suavização.
const TIPOS = {
  chuva: { n: 80, v: [4, 7], vento: .35, cores: ['#7fb6d988', '#a9d4f0aa'], forma: 'risco' },
  garoa: { n: 40, v: [3, 4], vento: .2, cores: ['#9cc4e066'], forma: 'risco' },
  neve: { n: 55, v: [.5, 1.2], vento: .25, cores: ['#f2f6ffcc', '#bcd6ff99'], forma: 'floco' },
  nevasca: { n: 130, v: [1.2, 2.4], vento: 1.1, cores: ['#f2f6ffdd', '#bcd6ffaa'], forma: 'floco' },
}

export default function Chuva({ tipo, parada = false }) {
  const tela = useRef(null)
  const conf = TIPOS[tipo]
  useEffect(() => {
    const canvas = tela.current
    if (!canvas || parada || !conf) return
    const ctx = canvas.getContext('2d')
    const L = 160, A = 240
    canvas.width = L
    canvas.height = A
    const gotas = Array.from({ length: conf.n }, () => ({
      x: Math.random() * L, y: Math.random() * A,
      v: conf.v[0] + Math.random() * (conf.v[1] - conf.v[0]),
      c: Math.floor(Math.random() * conf.cores.length), f: Math.random() * 6,
    }))
    let quadro
    let ultimo = 0
    const passo = agora => {
      quadro = requestAnimationFrame(passo)
      if (document.hidden || agora - ultimo < 40) return
      ultimo = agora
      ctx.clearRect(0, 0, L, A)
      for (const g of gotas) {
        ctx.fillStyle = conf.cores[g.c]
        if (conf.forma === 'risco') {
          ctx.fillRect(g.x | 0, g.y | 0, 1, 3)
          ctx.fillRect((g.x | 0) - 1, (g.y | 0) + 3, 1, 2)
        } else {
          ctx.fillRect(g.x | 0, g.y | 0, g.c ? 1 : 2, g.c ? 1 : 2)
        }
        g.f += .15
        g.y += g.v
        g.x -= g.v * conf.vento + (conf.forma === 'floco' ? Math.sin(g.f) * .4 : 0)
        if (g.y > A || g.x < -4) {
          if (conf.forma === 'risco') {
            ctx.fillStyle = '#9fd3ff66'
            ctx.fillRect(g.x | 0, A - 2, 2, 1)
          }
          g.y = -6
          g.x = Math.random() * (L + 60)
        }
      }
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [conf, parada])
  if (tipo === 'nevoa') {
    const arte = arteJack('fx-neblina')
    return <div className="jdb-nevoa" aria-hidden="true" data-parada={parada}
      style={arte ? { '--neblina': `url("${arte}")` } : undefined} />
  }
  if (!conf || parada) return null
  return <canvas ref={tela} className="jdb-chuva" data-tipo={tipo} aria-hidden="true" />
}
