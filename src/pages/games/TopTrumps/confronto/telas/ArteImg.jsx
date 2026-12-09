// Componente de imagem com busca automática via glob de arte e fallback mínimo.
// Quando a arte prevista ainda não existe em ../arte/, renderiza um <img> com
// data-arte-prevista e fallback transparente para não quebrar o layout.
import { useState } from 'react'
import { urlArte } from '../config'

const TRANSPARENT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>')

export default function ArteImg({ nome, fallbackNome = null, alt = '', className = '', decorativa = false }) {
  const [falhou, setFalhou] = useState(false)
  const srcPrimario = !falhou ? urlArte(nome) : null
  const srcFallback = fallbackNome ? urlArte(fallbackNome) : null
  const src = srcPrimario || srcFallback || TRANSPARENT_SVG
  const ehPlaceholder = !srcPrimario && !srcFallback

  return (
    <img
      src={src}
      alt={decorativa ? '' : alt}
      aria-hidden={decorativa ? 'true' : undefined}
      className={`${className}${ehPlaceholder ? ' is-arte-placeholder' : ''}`}
      data-arte-prevista={ehPlaceholder ? `${nome}.webp` : undefined}
      onError={() => {
        if (!falhou) setFalhou(true)
      }}
      draggable={false}
    />
  )
}
