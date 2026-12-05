import { useEffect, useRef, useState } from 'react'
import { aoBotao as aoBotaoCelular, eixoCelular, useController, rotulosController } from '../../../../lib/ldiController/host'

// Celular como controle (LDI Controller): os botões dele viram os mesmos
// números do Gamepad API e o analógico vira as direções 12–15.
const BOTAO_CELULAR = { A: 0, B: 1, X: 2, Y: 3, M: 9 }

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
  const celular = useController().ligado
  // no duelo cada botão do celular é uma pista (as letras aparecem nas pistas)
  useEffect(() => { rotulosController({ A: 'Pista', B: 'Pista', X: 'Pista', Y: 'Pista' }) }, [])
  useEffect(() => aoBotaoCelular(m => {
    if (m.t === 'btn' && m.d && BOTAO_CELULAR[m.b] !== undefined) evento.current(BOTAO_CELULAR[m.b])
  }), [])
  useEffect(() => {
    let raf
    let anterior = new Set()
    let ultimaMarca = null
    function ler() {
      let pads
      try { pads = navigator.getGamepads?.() || [] } catch { return }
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
      const cel = eixoCelular()
      if (cel.x <= -ZONA) agora.add(14)
      if (cel.x >= ZONA) agora.add(15)
      if (cel.y <= -ZONA) agora.add(12)
      if (cel.y >= ZONA) agora.add(13)
      if (!detectada && document.documentElement.classList.contains('ldi-celular-controle')) detectada = 'xbox'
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
  return marca || (celular ? 'xbox' : null)
}
