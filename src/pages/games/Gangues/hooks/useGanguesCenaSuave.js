// Movimento suave da cena (boneco + câmera), quadro a quadro.
// A lógica continua em passos (TILE a cada STEP_MS, com colisão em
// stepPlayer); só o DESENHO deixou de ser uma transição por passo. Antes cada
// passo era uma animação própria com freada no fim (easeOut), e a câmera era
// uma transição CSS igual: entre um passo e outro a velocidade caía a zero e
// o boneco dava "micro travadinhas" (Isaias, 27/11/2026). Agora o boneco
// desenhado persegue a posição lógica em velocidade constante e a câmera
// persegue o alvo dela com um teto de velocidade, tudo num requestAnimationFrame
// que escreve direto no DOM (sem re-render do React a cada quadro).
import { useEffect, useLayoutEffect, useRef } from 'react'
import { STEP_MS, TILE } from '../engine/ganguesCenaMotor.js'

const VEL = TILE / STEP_MS // px/ms do passo lógico
const VEL_CAM = VEL * 1.8
// Velocidade do boneco desenhado: perto de 1 passo de atraso anda no ritmo
// do passo; mais longe acelera, mais perto desacelera — mas nunca para no meio
// (o setTimeout do passo atrasa uns ms, e velocidade fixa alcançava e esperava).
const velDoBoneco = d => VEL * Math.max(0.55, Math.min(1.7, 1 + 0.35 * (d - TILE) / TILE))
const SALTO = TILE * 4 // longe disso = teleporte (porta, socorro, carregar save): pula direto

function aproxima(atual, alvo, max) {
  const dx = alvo.x - atual.x, dy = alvo.y - atual.y, d = Math.hypot(dx, dy)
  if (d <= max || d === 0) return { x: alvo.x, y: alvo.y }
  return { x: atual.x + dx / d * max, y: atual.y + dy / d * max }
}

export default function useGanguesCenaSuave({ player, camDe, marcadorRef, mundoRef, resetKey }) {
  const alvoRef = useRef(player); alvoRef.current = player
  const camDeRef = useRef(camDe); camDeRef.current = camDe
  const vis = useRef(player), cam = useRef(null)

  const aplicar = () => {
    const m = marcadorRef.current, w = mundoRef.current
    if (m) { m.style.left = `${vis.current.x}px`; m.style.top = `${vis.current.y}px` }
    if (w && cam.current) w.style.transform = `translate3d(${-cam.current.x}px,${-cam.current.y}px,0)`
  }

  // Troca de lugar (rua ↔ interior): nasce direto na posição, sem deslizar.
  useLayoutEffect(() => {
    vis.current = alvoRef.current
    cam.current = camDeRef.current(vis.current)
    aplicar()
  }, [resetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Todo render (ex.: o marcador remontou) reaplica antes da pintura.
  useLayoutEffect(aplicar)

  useEffect(() => {
    let raf, antes = performance.now()
    const quadro = agora => {
      const dt = Math.min(64, agora - antes); antes = agora
      const alvo = alvoRef.current
      const d = Math.hypot(alvo.x - vis.current.x, alvo.y - vis.current.y)
      vis.current = d > SALTO ? alvo : aproxima(vis.current, alvo, velDoBoneco(d) * dt)
      const camAlvo = camDeRef.current(vis.current)
      cam.current = !cam.current || Math.hypot(camAlvo.x - cam.current.x, camAlvo.y - cam.current.y) > SALTO * 3 ? camAlvo : aproxima(cam.current, camAlvo, VEL_CAM * dt)
      aplicar()
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}
