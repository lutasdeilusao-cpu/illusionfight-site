// Movimento suave da cena (boneco + câmera), quadro a quadro.
// A lógica anda em passos (TILE a cada STEP_MS, com colisão em stepPlayer);
// o desenho é contínuo: o boneco desenhado persegue a posição lógica em
// velocidade constante e a câmera persegue o alvo dela com teto de velocidade,
// num requestAnimationFrame que escreve direto no DOM (sem re-render por quadro).
// `focoRef` (opcional): enquanto tiver um ponto, a câmera desliza até ele em vez
// de seguir o boneco — é a "câmera de objetivo novo" (useGanguesGuiaObjetivo).
import { useEffect, useLayoutEffect, useRef } from 'react'
import { STEP_MS, TILE } from '../engine/ganguesCenaMotor.js'

const VEL = TILE / STEP_MS // px/ms do passo lógico
const VEL_CAM = VEL * 1.8
const VEL_FOCO = 1.6 // px/ms da câmera indo até o objetivo e voltando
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

export default function useGanguesCenaSuave({ player, camDe, marcadorRef, mundoRef, resetKey, focoRef }) {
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
      const foco = focoRef?.current
      const camAlvo = camDeRef.current(foco || vis.current)
      const voltando = focoRef && !foco && cam.current && Math.hypot(camAlvo.x - cam.current.x, camAlvo.y - cam.current.y) > TILE * 2 && focoRef.voltando
      if (focoRef && !foco && !voltando) focoRef.voltando = false
      const vel = foco || voltando ? VEL_FOCO : VEL_CAM
      cam.current = !cam.current || (!foco && !voltando && Math.hypot(camAlvo.x - cam.current.x, camAlvo.y - cam.current.y) > SALTO * 3) ? camAlvo : aproxima(cam.current, camAlvo, vel * dt)
      aplicar()
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}
