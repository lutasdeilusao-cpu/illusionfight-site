import { useRef } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import Carta from './Carta'
import './CartaZoom.css'

export default function CartaZoom({
  cartas,
  indice,
  focoAtivo = false,
  onTrocar,
  onEscolher,
  onFechar,
}) {
  const { tt } = useLanguage()
  const prevIdxRef = useRef(indice)
  const dirRef = useRef('')
  const toqueRef = useRef(null)

  const total = cartas?.length || 0
  if (!total || indice == null || indice < 0 || indice >= total) return null

  if (prevIdxRef.current !== indice) {
    const prev = prevIdxRef.current
    if (prev === total - 1 && indice === 0) dirRef.current = 'dir'
    else if (prev === 0 && indice === total - 1) dirRef.current = 'esq'
    else dirRef.current = indice > prev ? 'dir' : 'esq'
    prevIdxRef.current = indice
  }

  const carta = cartas[indice]
  const slideClass = dirRef.current ? ` is-slide-${dirRef.current}` : ''

  function ir(delta) {
    if (total <= 1) return
    onTrocar((indice + delta + total) % total)
  }

  function onTouchStart(e) {
    const t = e.touches?.[0]
    if (!t) return
    toqueRef.current = { x: t.clientX, y: t.clientY }
  }

  function onTouchEnd(e) {
    const ini = toqueRef.current
    toqueRef.current = null
    const t = e.changedTouches?.[0]
    if (!ini || !t) return
    const dx = t.clientX - ini.x
    const dy = t.clientY - ini.y
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      ir(dx < 0 ? 1 : -1)
    }
  }

  function fecharNoFundo(e) {
    if (e.target === e.currentTarget) onFechar()
  }

  return (
    <div
      className="cz-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={carta.nome}
      onClick={fecharNoFundo}
    >
      <div className="cz-topo" onClick={fecharNoFundo}>
        <span className="cz-contador" aria-live="polite">
          {indice + 1}/{total}
        </span>
        <button
          type="button"
          className="cz-fechar"
          aria-label={tt('cf.fechar')}
          onClick={onFechar}
        >
          ✕
        </button>
      </div>

      <div
        className="cz-palco"
        onClick={fecharNoFundo}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {total > 1 && (
          <button
            type="button"
            className="cz-seta is-esq"
            aria-label={tt('cf.carta_anterior')}
            onClick={() => ir(-1)}
          >
            ‹
          </button>
        )}

        <div key={carta.id} className={`cz-carta-wrap${slideClass}`}>
          <Carta carta={carta} tamanho="grande" />
        </div>

        {total > 1 && (
          <button
            type="button"
            className="cz-seta is-dir"
            aria-label={tt('cf.proxima_carta')}
            onClick={() => ir(1)}
          >
            ›
          </button>
        )}
      </div>

      <div className="cz-rodape" onClick={fecharNoFundo}>
        <button
          type="button"
          className={`cf-btn cz-escolher${focoAtivo ? ' is-foco' : ''}`}
          onClick={() => onEscolher(carta)}
        >
          {tt('cf.escolher_esta_carta')}
        </button>
      </div>
    </div>
  )
}
