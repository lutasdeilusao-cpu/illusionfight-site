import { useEffect } from 'react'

export default function useEntradaPreview(container) {
  useEffect(() => {
    let quadro
    let anterior = []
    const botoes = () => [...(container.current?.querySelectorAll('button:not(:disabled), a[href]') ?? [])]
      .filter(elemento => elemento.getClientRects().length > 0)
    const mover = passo => {
      const lista = botoes()
      if (!lista.length) return
      const indice = lista.indexOf(document.activeElement)
      lista[indice < 0 ? 0 : (indice + passo + lista.length) % lista.length].focus()
    }
    const teclado = evento => {
      if (!container.current?.contains(document.activeElement) || evento.altKey || evento.ctrlKey || evento.metaKey) return
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(evento.key)) {
        evento.preventDefault()
        mover(['ArrowDown', 'ArrowRight'].includes(evento.key) ? 1 : -1)
      }
    }
    const controle = () => {
      const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean)
      const atual = [pad?.buttons[0]?.pressed, pad?.buttons[12]?.pressed || pad?.buttons[14]?.pressed,
        pad?.buttons[13]?.pressed || pad?.buttons[15]?.pressed]
      if (atual[1] && !anterior[1]) mover(-1)
      if (atual[2] && !anterior[2]) mover(1)
      if (atual[0] && !anterior[0]) {
        if (container.current?.contains(document.activeElement)) document.activeElement.click()
        else mover(1)
      }
      anterior = atual
      quadro = window.requestAnimationFrame(controle)
    }
    function conectar() {
      if (!quadro) quadro = window.requestAnimationFrame(controle)
    }
    window.addEventListener('keydown', teclado)
    window.addEventListener('gamepadconnected', conectar)
    if ([...(navigator.getGamepads?.() ?? [])].some(Boolean)) conectar()
    return () => {
      window.cancelAnimationFrame(quadro)
      window.removeEventListener('keydown', teclado)
      window.removeEventListener('gamepadconnected', conectar)
    }
  }, [container])
}
