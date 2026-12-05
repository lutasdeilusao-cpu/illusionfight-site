// Movimento do jogador na cena: teclado (setas/WASD) + o loop de passo fixo
// (STEP_MS) que aplica colisão. Extraído de GanguesCena.jsx
// (PLANO_REFATORACAO_ARQUIVOS_GRANDES_GANGUES_2026-09-11.md §5).
import { useEffect, useRef, useState } from 'react'
import { STEP_MS, stepPlayer } from '../engine/ganguesCenaMotor.js'
import { camadaDoTopo } from './useGanguesTeclado'
import { eixoCelular } from '../../../../lib/ldiController/host'
import { definirRuaAtiva } from './ganguesControle'

const TECLAS_ANDAR = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd']

/** Setas/WASD seguradas agora (Set no ref). Rua e clube usam a mesma regra. */
export function useTeclasDeAndar() {
  const keysRef = useRef(new Set())
  useEffect(() => {
    // Com qualquer camada por cima (bolsa, ficha, dica, Opções, conversa) a
    // tecla é dela: o boneco não guarda a tecla pra andar por trás.
    const down = e => { const k = e.key.toLowerCase(); if (TECLAS_ANDAR.includes(k) && !e.ctrlKey && !e.altKey && !e.metaKey && !camadaDoTopo()) { e.preventDefault(); keysRef.current.add(k) } }
    const up = e => keysRef.current.delete(e.key.toLowerCase())
    // janela perdeu o foco (Alt+Tab, outra aba) com a tecla segurada: o keyup
    // não chega aqui, então solta tudo — senão o boneco anda sozinho
    const soltar = () => keysRef.current.clear()
    const sumiu = () => { if (document.hidden) soltar() }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', sumiu)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', soltar); document.removeEventListener('visibilitychange', sumiu) }
  }, [])
  return keysRef
}

export default function useGanguesCenaMovimento({ intro, encontro, fade, gateRef, collidersRef, worldRef, initialPlayer, initialFacing = 'up', congeladoRef }) {
  const [player, setPlayer] = useState(initialPlayer)
  const [facing, setFacing] = useState(initialFacing)
  const [andou, setAndou] = useState(false)
  const inputRef = useRef({ x: 0, y: 0 })
  const keysRef = useTeclasDeAndar()
  useEffect(() => { definirRuaAtiva(true); return () => definirRuaAtiva(false) }, [])


  useEffect(() => {
    if (intro || encontro || fade) return
    let cancelado = false, timer
    const passo = () => {
      if (cancelado) return
      const k = keysRef.current
      const cel = eixoCelular()
      const ix = inputRef.current.x + cel.x + (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0)
      const iy = inputRef.current.y + cel.y + (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0)
      // Congelado (Isaias, 30/09/2026): encostou na briga automática ou no
      // encontro aleatório, o boneco para na hora até a luta abrir — antes dava
      // pra seguir andando e parecia que tinha passado pelo cara.
      // camada aberta por cima: a tecla segurada de antes não anda por trás dela
      if (camadaDoTopo()) { keysRef.current.clear(); inputRef.current = { x: 0, y: 0 } }
      else if (!congeladoRef?.current && Math.hypot(ix, iy) > .35) {
        const dx = Math.abs(ix) >= Math.abs(iy) ? (ix > 0 ? 1 : -1) : 0
        const dy = dx === 0 ? (iy > 0 ? 1 : -1) : 0
        setFacing(dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up')
        setAndou(true)
        setPlayer(p => stepPlayer(p, dx, dy, gateRef.current, collidersRef.current, worldRef.current))
      }
      timer = setTimeout(passo, STEP_MS)
    }
    timer = setTimeout(passo, 0)
    return () => { cancelado = true; clearTimeout(timer) }
  }, [intro, encontro, fade])

  return { player, setPlayer, facing, setFacing, andou, setAndou, inputRef }
}
