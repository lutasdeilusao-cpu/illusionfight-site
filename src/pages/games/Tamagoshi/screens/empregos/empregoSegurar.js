// Ação "segurar" dos empregos de limpeza/obra (Diarista, Lava-Jato): dedo/mouse mantido no alvo ou no botão, ou Espaço/Enter segurado.
// Chame ANTES de useEntrada (o hook de entrada engole a tecla; este só observa). `ref.current` = true enquanto segura.
import { useEffect, useRef } from 'react'

export function useSegurar(ativo = true) {
  const ref = useRef(false)
  useEffect(() => {
    if (!ativo) { ref.current = false; return undefined }
    const solta = () => { ref.current = false }
    const down = (e) => { if (e.key === ' ' || e.key === 'Enter') ref.current = true }
    const up = (e) => { if (e.key === ' ' || e.key === 'Enter') ref.current = false }
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    window.addEventListener('pointerup', solta, true)
    window.addEventListener('pointercancel', solta, true)
    window.addEventListener('blur', solta)
    return () => {
      window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true)
      window.removeEventListener('pointerup', solta, true); window.removeEventListener('pointercancel', solta, true); window.removeEventListener('blur', solta)
      ref.current = false
    }
  }, [ativo])
  return ref
}
