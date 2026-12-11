// Peças comuns do Álbum/Rolês/Férias: imagem de arte da Unity, teclado/controle, folha com placa de título.
import { useEffect, useRef, useState } from 'react'
import { tamaAsset } from '../../engine/tamaAssets'
import { useTeclasEconomia } from '../EconomiaTrabalhoHost'

/** <img> da arte da Unity (tamaAsset). Some se faltar/falhar (nada de emoji no lugar). */
export function ArtImg({ nome, className = '', ...resto }) {
  const [falhou, setFalhou] = useState(false)
  const src = falhou ? null : tamaAsset(nome)
  if (!src) return null
  return <img className={className} src={src} alt="" aria-hidden="true" draggable={false} onError={() => setFalhou(true)} {...resto} />
}

/** Variáveis CSS com a arte 9-slice (painel, botões, faixas). */
export function useArteAlbum() {
  useEffect(() => {
    const raiz = document.documentElement.style
    for (const [v, n] of [['painel', 'UI/painel'], ['botao', 'UI/botao-normal'], ['foco', 'UI/botao-foco'], ['faixa', 'UI/faixa-aviso'], ['abas', 'UI/faixa-abas'], ['balao', 'UI/balao-notificacao']]) {
      const u = tamaAsset(n)
      if (u) raiz.setProperty(`--alb-${v}`, `url("${u}")`)
    }
  }, [])
}

/** Teclado + controle (setas/WASD/Enter/Esc/L-R) e extras: M = moldura, Q/E/PageUp/PageDown = página. */
export function useTeclasAlbum(h) {
  const ref = useRef(h)
  ref.current = h
  useTeclasEconomia({
    cima: () => ref.current.cima?.(), baixo: () => ref.current.baixo?.(),
    esq: () => ref.current.esq?.(), dir: () => ref.current.dir?.(),
    ok: () => ref.current.ok?.(), voltar: () => ref.current.voltar?.(),
  })
  useEffect(() => {
    const on = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const f = k === 'm' ? 'moldura' : k === 'q' || k === 'PageUp' ? 'ant' : k === 'e' || k === 'PageDown' ? 'prox' : k === 'p' ? 'pet' : null
      if (!f || !ref.current[f]) return
      e.preventDefault(); e.stopImmediatePropagation()
      ref.current[f]()
    }
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [])
}

/** Deslizar horizontal (toque/mouse): cb(-1 | +1). Não atrapalha clique nem rolagem vertical. */
export function useDeslizar(cb) {
  const ref = useRef(cb)
  ref.current = cb
  const ini = useRef(null)
  return {
    onPointerDown: (e) => { ini.current = { x: e.clientX, y: e.clientY } },
    onPointerUp: (e) => {
      const a = ini.current
      ini.current = null
      if (!a) return
      const dx = e.clientX - a.x, dy = e.clientY - a.y
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) ref.current(dx < 0 ? 1 : -1)
    },
    onPointerCancel: () => { ini.current = null },
  }
}

/** Folha do jogo: moldura UI/painel com a PLACA DE TÍTULO preenchida (nunca vazia). */
export function Folha({ titulo, onFechar, fecharRotulo, children, className = '', largo = false }) {
  return (
    <div className="alb-backdrop" onClick={onFechar}>
      <section className={`alb-folha ${largo ? 'is-larga' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <h2 className="alb-placa">{titulo}</h2>
        <button type="button" className="alb-x" onClick={onFechar} aria-label={fecharRotulo}>✕</button>
        {children}
      </section>
    </div>
  )
}
