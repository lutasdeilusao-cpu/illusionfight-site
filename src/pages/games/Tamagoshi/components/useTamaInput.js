import { useEffect, useRef, useState } from 'react'
import { sfx } from '../sfx'

/**
 * Hook universal de navegação para LDI Tama 2.0:
 * Suporta Mouse, Touch, Teclado e Gamepad (HTML5 Gamepad API).
 */
export function useTamaInput({
  itemCount = 6,
  onSelect,
  onCancel,
  onPrevPet,
  onNextPet,
  onPrevRoom,
  onNextRoom,
  onSelectPetIndex,
  onPetAction,
  onTalkAction,
  onToggleQa,
  enabled = true,
  keyboardEnabled = true,
}) {
  const [focusIndex, setFocusIndex] = useState(0)
  const [inputMode, setInputMode] = useState('pointer') // 'pointer' | 'keyboard' | 'gamepad'
  const [gamepadName, setGamepadName] = useState(null)

  const callbacksRef = useRef({
    onSelect,
    onCancel,
    onPrevPet,
    onNextPet,
    onPrevRoom,
    onNextRoom,
    onSelectPetIndex,
    onPetAction,
    onTalkAction,
    onToggleQa,
  })
  callbacksRef.current = {
    onSelect,
    onCancel,
    onPrevPet,
    onNextPet,
    onPrevRoom,
    onNextRoom,
    onSelectPetIndex,
    onPetAction,
    onTalkAction,
    onToggleQa,
  }

  const focusRef = useRef(focusIndex)
  focusRef.current = focusIndex

  useEffect(() => {
    if (focusIndex >= itemCount && itemCount > 0) {
      setFocusIndex(0)
    }
  }, [itemCount, focusIndex])

  // Detecta mouse/touch para voltar ao modo pointer sem atrapalhar foco visual
  useEffect(() => {
    const onPointer = () => setInputMode('pointer')
    window.addEventListener('pointerdown', onPointer, { passive: true })
    return () => window.removeEventListener('pointerdown', onPointer)
  }, [])

  // Teclado
  useEffect(() => {
    if (!enabled || !keyboardEnabled) return
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      const key = e.key.toLowerCase()

      if (key === 'arrowright' || key === 'd') {
        e.preventDefault()
        setInputMode('keyboard')
        sfx.navegar()
        setFocusIndex((i) => (i + 1) % Math.max(1, itemCount))
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault()
        setInputMode('keyboard')
        sfx.navegar()
        setFocusIndex((i) => (i - 1 + Math.max(1, itemCount)) % Math.max(1, itemCount))
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault()
        setInputMode('keyboard')
        sfx.navegar()
        setFocusIndex((i) => (i + 2) % Math.max(1, itemCount))
      } else if (key === 'arrowup' || key === 'w') {
        e.preventDefault()
        setInputMode('keyboard')
        sfx.navegar()
        setFocusIndex((i) => (i - 2 + Math.max(1, itemCount)) % Math.max(1, itemCount))
      } else if (key === 'enter' || key === ' ') {
        e.preventDefault()
        setInputMode('keyboard')
        sfx.confirmar()
        callbacksRef.current.onSelect?.(focusRef.current)
      } else if (key === 'escape' || key === 'backspace') {
        callbacksRef.current.onCancel?.()
      } else if (key === '1' || key === '2' || key === '3') {
        callbacksRef.current.onSelectPetIndex?.(Number(key) - 1)
      } else if (key === 'q') {
        callbacksRef.current.onPrevPet?.()
      } else if (key === 'e') {
        callbacksRef.current.onNextPet?.()
      } else if (key === 'z' || key === '[') {
        callbacksRef.current.onPrevRoom?.()
      } else if (key === 'x' || key === ']') {
        callbacksRef.current.onNextRoom?.()
      } else if (key === 'c') {
        callbacksRef.current.onPetAction?.()
      } else if (key === 't') {
        callbacksRef.current.onTalkAction?.()
      } else if (key === 'h') {
        callbacksRef.current.onToggleQa?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, itemCount, keyboardEnabled])

  // Gamepad (polling leve com debounce por botão/eixo)
  useEffect(() => {
    const onConnect = (e) => setGamepadName(e.gamepad?.id || 'Gamepad')
    const onDisconnect = () => setGamepadName(null)
    window.addEventListener('gamepadconnected', onConnect)
    window.addEventListener('gamepaddisconnected', onDisconnect)

    let rafId = 0
    const prevButtons = {}
    let lastAxisMove = 0

    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      const pad = Array.from(pads || []).find(Boolean)
      if (pad) {
        if (!gamepadName) setGamepadName(pad.id || 'Gamepad')
        const now = performance.now()

        const pressed = (idx) => {
          const isDown = Boolean(pad.buttons?.[idx]?.pressed)
          const wasDown = Boolean(prevButtons[idx])
          prevButtons[idx] = isDown
          return isDown && !wasDown
        }

        const axX = pad.axes?.[0] || 0
        const axY = pad.axes?.[1] || 0

        if (pressed(15) || (axX > 0.65 && now - lastAxisMove > 220)) {
          lastAxisMove = now
          setInputMode('gamepad')
          sfx.navegar()
          setFocusIndex((i) => (i + 1) % Math.max(1, itemCount))
        } else if (pressed(14) || (axX < -0.65 && now - lastAxisMove > 220)) {
          lastAxisMove = now
          setInputMode('gamepad')
          sfx.navegar()
          setFocusIndex((i) => (i - 1 + Math.max(1, itemCount)) % Math.max(1, itemCount))
        } else if (pressed(13) || (axY > 0.65 && now - lastAxisMove > 220)) {
          lastAxisMove = now
          setInputMode('gamepad')
          sfx.navegar()
          setFocusIndex((i) => (i + 2) % Math.max(1, itemCount))
        } else if (pressed(12) || (axY < -0.65 && now - lastAxisMove > 220)) {
          lastAxisMove = now
          setInputMode('gamepad')
          sfx.navegar()
          setFocusIndex((i) => (i - 2 + Math.max(1, itemCount)) % Math.max(1, itemCount))
        }

        if (pressed(0)) {
          setInputMode('gamepad')
          sfx.confirmar()
          callbacksRef.current.onSelect?.(focusRef.current)
        }
        if (pressed(1)) {
          setInputMode('gamepad')
          sfx.voltar()
          callbacksRef.current.onCancel?.()
        }
        if (pressed(2)) {
          setInputMode('gamepad')
          callbacksRef.current.onPetAction?.()
        }
        if (pressed(3)) {
          setInputMode('gamepad')
          callbacksRef.current.onTalkAction?.()
        }
        if (pressed(4)) {
          setInputMode('gamepad')
          callbacksRef.current.onPrevPet?.()
        }
        if (pressed(5)) {
          setInputMode('gamepad')
          callbacksRef.current.onNextPet?.()
        }
        if (pressed(6)) {
          setInputMode('gamepad')
          callbacksRef.current.onPrevRoom?.()
        }
        if (pressed(7)) {
          setInputMode('gamepad')
          callbacksRef.current.onNextRoom?.()
        }
        if (pressed(9)) {
          setInputMode('gamepad')
          callbacksRef.current.onToggleQa?.()
        }
      }
      rafId = requestAnimationFrame(poll)
    }

    if (enabled) rafId = requestAnimationFrame(poll)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('gamepadconnected', onConnect)
      window.removeEventListener('gamepaddisconnected', onDisconnect)
    }
  }, [enabled, itemCount, gamepadName])

  return {
    focusIndex,
    setFocusIndex,
    inputMode,
    gamepadName,
  }
}
