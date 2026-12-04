import { useEffect } from 'react'

export default function useEntradaPreview(container) {
  useEffect(() => {
    let quadro
    let anterior = []
    const botoes = () => [...(container.current?.querySelectorAll('button:not(:disabled), a[href], [data-jdb-movimento]') ?? [])]
      .filter(elemento => elemento.getClientRects().length > 0)
    const mover = passo => {
      const lista = botoes()
      if (!lista.length) return
      const indice = lista.indexOf(document.activeElement)
      lista[indice < 0 ? 0 : (indice + passo + lista.length) % lista.length].focus()
    }
    const teclado = evento => {
      const focoDaPagina = document.activeElement === document.body || container.current?.contains(document.activeElement)
      if (!focoDaPagina || evento.altKey || evento.ctrlKey || evento.metaKey) return
      if (evento.key === 'Escape') {
        const voltar = container.current?.querySelector('[data-jdb-voltar]')
        if (voltar) {
          evento.preventDefault()
          voltar.click()
        }
      }
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(evento.key) && !evento.target.matches('input, select')) {
        evento.preventDefault()
        mover(['ArrowDown', 'ArrowRight'].includes(evento.key) ? 1 : -1)
      }
    }
    const controle = () => {
      const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean)
      const direcoes = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
      const atual = [pad?.buttons[0]?.pressed, ...direcoes.map((_, indice) => pad?.buttons[12 + indice]?.pressed),
        pad?.buttons[1]?.pressed]
      const foco = document.activeElement
      direcoes.forEach((tecla, indice) => {
        if (!atual[indice + 1] || anterior[indice + 1]) return
        const rua = foco?.closest('[data-jdb-movimento]')
        if (rua) rua.dispatchEvent(new KeyboardEvent('keydown', { key: tecla, bubbles: true }))
        else mover(indice % 2 === 0 ? -1 : 1)
      })
      if (atual[0] && !anterior[0]) {
        if (foco?.matches('[data-jdb-movimento], svg [role="button"]')) {
          foco.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        } else if (container.current?.contains(foco)) foco.click()
        else mover(1)
      }
      if (atual[5] && !anterior[5]) {
        const voltar = container.current?.querySelector('[data-jdb-voltar]')
        if (voltar) voltar.click()
        else container.current?.querySelector('.jdb-doca button')?.focus()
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
