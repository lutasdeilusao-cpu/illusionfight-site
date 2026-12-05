import { useEffect, useState } from 'react'

// Texto que entra letra a letra, como máquina de escrever. Toque/clique completa na hora.
export default function Datilo({ texto, parado }) {
  const [n, setN] = useState(parado ? texto.length : 0)
  useEffect(() => {
    if (parado) { setN(texto.length); return }
    setN(0)
    const id = setInterval(() => setN(v => {
      if (v >= texto.length) { clearInterval(id); return v }
      return v + 1
    }), 22)
    return () => clearInterval(id)
  }, [texto, parado])
  const fim = n >= texto.length
  return (
    <p className={fim ? undefined : 'jdb-datilo'} onClick={() => setN(texto.length)} aria-label={texto}>
      <span aria-hidden="true">{texto.slice(0, n)}</span>
    </p>
  )
}
