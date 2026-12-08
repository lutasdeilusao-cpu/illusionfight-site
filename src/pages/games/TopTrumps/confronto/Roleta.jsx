// Roleta caça-níquel (mock, arte vem depois): cada valor sorteado gira em
// 2 rolos de dígito e para um de cada vez, alternando você e a IA.
import { useEffect, useState } from 'react'

const GIRO_MS = 900, INTERVALO_MS = 650

function Rolo({ valor, parado }) {
  const [d, setD] = useState(0)
  useEffect(() => {
    if (parado) return
    const t = setInterval(() => setD(Math.floor(Math.random() * 100)), 50)
    return () => clearInterval(t)
  }, [parado])
  const txt = String(parado ? valor : d).padStart(2, '0')
  return (
    <span className={`cf-rolo${parado ? ' is-parado' : ''}`}>
      <i>{txt[0]}</i><i>{txt[1]}</i>
    </span>
  )
}

export default function Roleta({ item, nomes, onFim }) {
  const n = item.vJ.length
  const [parados, setParados] = useState(0)
  useEffect(() => {
    if (parados >= n * 2) return
    const t = setTimeout(() => setParados(parados + 1), parados === 0 ? GIRO_MS : INTERVALO_MS)
    return () => clearTimeout(t)
  }, [parados, n])
  const acabou = parados >= n * 2
  return (
    <div className="cf-roleta">
      <div className="cf-roleta-lin cf-roleta-cab"><span>Você</span><span /><span>IA</span></div>
      {item.vJ.map((v, i) => (
        <div key={i} className="cf-roleta-lin">
          <span><small>{nomes[item.kJ[i]]}</small><Rolo valor={v} parado={parados > i * 2} /></span>
          <span className="cf-roleta-x">×</span>
          <span><small>{nomes[item.kIA[i]]}</small><Rolo valor={item.vIA[i]} parado={parados > i * 2 + 1} /></span>
        </div>
      ))}
      <div className="cf-acoes">
        {acabou
          ? <button className="cf-btn" onClick={onFim}>Ver resultado</button>
          : <button className="cf-btn cf-btn-sec" onClick={() => setParados(n * 2)}>Parar tudo</button>}
      </div>
    </div>
  )
}
