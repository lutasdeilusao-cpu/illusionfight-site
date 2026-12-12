// Componente de imagem com busca automática via glob de arte e fallback mínimo.
// Quando a arte prevista ainda não existe em ../arte/, renderiza um <img> com
// data-arte-prevista e fallback transparente para não quebrar o layout.
import { useState } from 'react'
import { urlArte } from '../config'

const TRANSPARENT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>')

export default function ArteImg({ nome, fallbackNome = null, alt = '', className = '', decorativa = false }) {
  const [falhas, setFalhas] = useState([])
  const primario = urlArte(nome)
  const fallback = fallbackNome && urlArte(fallbackNome)
  const srcPrimario = primario && !falhas.includes(primario) ? primario : null
  const srcFallback = fallback && !falhas.includes(fallback) ? fallback : null
  const src = srcPrimario || srcFallback || TRANSPARENT_SVG
  const ehPlaceholder = !srcPrimario && !srcFallback

  return (
    <img decoding="async"
      src={src}
      alt={decorativa ? '' : alt}
      aria-hidden={decorativa ? 'true' : undefined}
      className={`${className}${ehPlaceholder ? ' is-arte-placeholder' : ''}`}
      data-arte-prevista={!srcPrimario ? `${nome}.webp` : undefined}
      onError={() => {
        if (!ehPlaceholder) setFalhas(anteriores => [...anteriores, src])
      }}
      draggable={false}
    />
  )
}
