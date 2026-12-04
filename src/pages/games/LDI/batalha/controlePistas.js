import { useEffect, useRef, useState } from 'react'

// Gamepad API - mapeamento standard (Xbox, PlayStation e controles virtuais).
export const BOTOES_PISTAS = { 2: [2, 1], 3: [2, 0, 1], 4: [2, 0, 3, 1] }
export const ROTULOS_PISTAS = {
  xbox: ['A', 'B', 'X', 'Y'],
  ps: ['✕', '○', '□', '△'],
}

const ZONA = 0.6

// "Wireless Controller" também aparece no nome do controle do Xbox: o Xbox
// (nome ou fabricante 045e) é conferido antes do PlayStation (fabricante 054c).
export const ehPlaystation = id => !/xbox|045e/i.test(id) && /054c|playstation|dualsense|dualshock|wireless controller/i.test(id)

export function useGamepadPistas(aoBotao) {
  const evento = useRef(aoBotao)
  evento.current = aoBotao
  const [marca, setMarca] = useState(null)
  useEffect(() => {
    if (!navigator.getGamepads) return
    let raf
    let anterior = new Set()
    let ultimaMarca = null
    function ler() {
      let pads
      try { pads = navigator.getGamepads() } catch { return }
      const agora = new Set()
      let detectada = null
      for (const pad of pads || []) {
        if (!pad || pad.mapping !== 'standard') continue
        const ps = ehPlaystation(pad.id)
        pad.buttons.forEach((botao, i) => { if (botao.pressed) agora.add(i) })
        if (pad.axes[0] <= -ZONA) agora.add(14)
        if (pad.axes[0] >= ZONA) agora.add(15)
        if (pad.axes[1] <= -ZONA) agora.add(12)
        if (pad.axes[1] >= ZONA) agora.add(13)
        detectada = ps ? 'ps' : 'xbox'
      }
      if (detectada !== ultimaMarca) {
        ultimaMarca = detectada
        setMarca(detectada)
      }
      for (const botao of agora) if (!anterior.has(botao)) evento.current(botao)
      anterior = agora
      raf = requestAnimationFrame(ler)
    }
    raf = requestAnimationFrame(ler)
    return () => cancelAnimationFrame(raf)
  }, [])
  return marca
}
