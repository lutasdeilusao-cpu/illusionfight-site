// Controle unificado do Confronto (Super Trunfo LDI):
// suporta 4 modos — toque, mouse, teclado e gamepad (Gamepad API via rAF).
// Teclado e gamepad ativam o foco visível (classe `is-foco` nos itens).
import { useEffect, useRef, useState } from 'react'
import { isSwitch } from './config'

const ZONA_MORTA = 0.45

// Mapeamento standard da Gamepad API:
// 0 = A/✕ (confirmar), 1 = B/○ (voltar), 2 = X, 3 = Y (inspecionar),
// 4 = LB (anterior), 5 = RB (proximo), 12–15 = D-pad.
const BOTAO_ACAO = {
  0: 'confirmar',
  1: 'voltar',
  2: 'inspecionar',
  3: 'inspecionar',
  4: 'anterior',
  5: 'proximo',
  12: 'cima',
  13: 'baixo',
  14: 'esquerda',
  15: 'direita',
}

const TECLA_ACAO = {
  ArrowUp: 'cima',
  ArrowDown: 'baixo',
  ArrowLeft: 'esquerda',
  ArrowRight: 'direita',
  Enter: 'confirmar',
  ' ': 'confirmar',
  Escape: 'voltar',
  i: 'inspecionar',
  I: 'inspecionar',
  q: 'anterior',
  Q: 'anterior',
  e: 'proximo',
  E: 'proximo',
}

function modoInicial() {
  if (isSwitch()) return 'controle'
  if (typeof window === 'undefined') return 'toque'
  return window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ? 'teclado' : 'toque'
}

let ultimoModo

export default function useControle({ onAcao, ignorarConfirmar = false, qualquerEntrada = false, ativo = true } = {}) {
  const [modo, setModo] = useState(() => ultimoModo ?? modoInicial())
  const onAcaoRef = useRef(onAcao)
  const ignorarConfirmarRef = useRef(ignorarConfirmar)
  const qualquerEntradaRef = useRef(qualquerEntrada)

  onAcaoRef.current = onAcao
  ignorarConfirmarRef.current = ignorarConfirmar
  qualquerEntradaRef.current = qualquerEntrada

  useEffect(() => {
    if (!ativo || typeof window === 'undefined') return

    function disparar(acao, origem) {
      if (acao === 'confirmar' && ignorarConfirmarRef.current) return
      ultimoModo = origem
      setModo(origem)
      onAcaoRef.current?.(acao, origem)
    }

    function onKeyDown(e) {
      if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return
      if (qualquerEntradaRef.current) {
        if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return
        e.preventDefault()
        disparar('qualquer', isSwitch() ? 'controle' : 'teclado')
        return
      }
      const acao = TECLA_ACAO[e.key]
      if (!acao) return
      if (acao === 'confirmar' && (e.repeat || ignorarConfirmarRef.current)) {
        if (e.repeat) e.preventDefault()
        return
      }
      // Se o foco nativo está no botão sair e apertou Enter/Espaço, deixa o clique nativo agir
      if (acao === 'confirmar' && e.target instanceof HTMLElement && e.target.closest('.cf-sair')) return
      e.preventDefault()
      disparar(acao, isSwitch() ? 'controle' : 'teclado')
    }

    // A troca de modo pode ocultar as dicas e mover os botões. Espere o clique chegar ao alvo.
    function onPointerClick(e) {
      if (!e.isTrusted || !e.pointerType) return
      if (isSwitch()) return
      ultimoModo = e.pointerType === 'mouse' ? 'mouse' : 'toque'
      setModo(ultimoModo)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('click', onPointerClick, true)

    // Polling do Gamepad via requestAnimationFrame
    let rafId = 0
    const segurando = new Set()
    let primeiroQuadro = true

    function lerGamepads() {
      let pads = []
      try {
        pads = navigator.getGamepads?.() || []
      } catch {
        rafId = 0
        return
      }

      const agora = new Set()
      let algumConectado = false

      for (const gp of pads) {
        if (!gp) continue
        algumConectado = true
        if (qualquerEntradaRef.current) {
          if (gp.buttons.some(b => b?.pressed)) agora.add('qualquer')
        } else {
          for (const [idxStr, acao] of Object.entries(BOTAO_ACAO)) {
            if (gp.buttons[Number(idxStr)]?.pressed) agora.add(acao)
          }
          const [x = 0, y = 0] = gp.axes || []
          if (x < -ZONA_MORTA) agora.add('esquerda')
          if (x > ZONA_MORTA) agora.add('direita')
          if (y < -ZONA_MORTA) agora.add('cima')
          if (y > ZONA_MORTA) agora.add('baixo')
        }
      }

      for (const acao of agora) {
        if (!segurando.has(acao)) {
          segurando.add(acao)
          if (!primeiroQuadro) disparar(acao, 'controle')
        }
      }
      for (const acao of [...segurando]) {
        if (!agora.has(acao)) segurando.delete(acao)
      }

      primeiroQuadro = false
      rafId = algumConectado ? requestAnimationFrame(lerGamepads) : 0
    }

    function iniciarPolling() {
      if (rafId || typeof navigator === 'undefined' || !navigator.getGamepads) return
      rafId = requestAnimationFrame(lerGamepads)
    }

    function onGamepadConnected() {
      iniciarPolling()
    }

    window.addEventListener('gamepadconnected', onGamepadConnected)
    try {
      if ([...(navigator.getGamepads?.() || [])].some(Boolean)) iniciarPolling()
    } catch {
      // ignora em ambientes sem suporte
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('click', onPointerClick, true)
      window.removeEventListener('gamepadconnected', onGamepadConnected)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [ativo])

  const modoEfetivo = isSwitch() ? 'switch' : modo

  return {
    modo: modoEfetivo,
    focoAtivo: modoEfetivo === 'switch' || modoEfetivo === 'teclado' || modoEfetivo === 'controle',
  }
}
