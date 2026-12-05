import { useEffect } from 'react'

export default function useEntradaPreview(container) {
  useEffect(() => {
    let quadro
    let anterior = []
    const botoes = () => [...(container.current?.querySelectorAll('button:not(:disabled), a[href], summary, select.jdb-luta-alvo, [data-jdb-movimento]') ?? [])]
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
      const atalho = { q: 'x', e: 'y', p: 'y' }[evento.key.toLowerCase()]
      if (atalho && !evento.target.matches('input, select')) {
        container.current?.querySelector(`[data-jdb-atalho="${atalho}"]:not(:disabled)`)?.click()
      }
      if (/^[1-6]$/.test(evento.key) && !evento.target.matches('input, select')) {
        container.current?.querySelectorAll('.jdb-doca button')[Number(evento.key) - 1]?.click()
      }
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
        pad?.buttons[1]?.pressed, pad?.buttons[2]?.pressed, pad?.buttons[3]?.pressed,
        pad?.buttons[4]?.pressed, pad?.buttons[5]?.pressed, pad?.buttons[9]?.pressed]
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
        } else if (foco?.matches('select.jdb-luta-alvo')) {
          foco.selectedIndex = (foco.selectedIndex + 1) % foco.options.length
          foco.dispatchEvent(new Event('change', { bubbles: true }))
        } else if (container.current?.contains(foco)) foco.click()
        else mover(1)
      }
      const doca = [...(container.current?.querySelectorAll('.jdb-doca button') ?? [])]
      const docaAtual = doca.findIndex(b => b.getAttribute('aria-pressed') === 'true')
      if (atual[6] && !anterior[6]) container.current?.querySelector('[data-jdb-atalho="x"]:not(:disabled)')?.click()
      if (atual[7] && !anterior[7]) container.current?.querySelector('[data-jdb-atalho="y"]:not(:disabled)')?.click()
      if (atual[8] && !anterior[8] && doca.length) doca[(docaAtual - 1 + doca.length) % doca.length].click()
      if (atual[9] && !anterior[9] && doca.length) doca[(docaAtual + 1) % doca.length].click()
      if (atual[10] && !anterior[10]) doca.at(-1)?.click()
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
