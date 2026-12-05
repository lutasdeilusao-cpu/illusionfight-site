import { useEffect, useState } from 'react'

// Ícone do Gangues: arte oficial quando existe, emoji quando não.
// Arte que não carregou (internet caiu na hora) mostra o emoji e tenta de novo
// quando a conexão volta.
export default function GanguesIcone({ arte, emoji, className = '' }) {
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    if (!falhou) return
    const volta = () => setFalhou(false)
    window.addEventListener('online', volta)
    return () => window.removeEventListener('online', volta)
  }, [falhou])
  if (arte && !falhou) return <img className={`gang-icone ${className}`} src={arte} alt="" loading="lazy" draggable="false" onError={() => setFalhou(true)} />
  return <>{emoji}</>
}

// Carta: moldura do espaço + a cara do inimigo na janela.
export function GanguesCartaArte({ moldura, rosto, className = '' }) {
  if (!moldura) return <>🃏</>
  return (
    <span className={`gang-carta-arte ${className}`}>
      <img src={moldura} alt="" loading="lazy" draggable="false" />
      {rosto && <img className="gang-carta-arte__rosto" src={rosto} alt="" loading="lazy" draggable="false" />}
    </span>
  )
}
