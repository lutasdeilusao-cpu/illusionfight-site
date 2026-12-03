// Rede (Fio Solto): placas de cabo vistas de cima. Tocar numa placa gira o
// cabo 90°. A energia sai do núcleo e tem que chegar na porta trancada por um
// caminho contínuo. Cada giro deixa rastro; passar do limite chama o ICE.
// O caminho aceso aparece em tempo real (as placas ligadas ao núcleo brilham).
// Níveis em dados.js. onFim({ ok, flags, ... }).
import { useEffect, useMemo, useState } from 'react'
import { REDES, TIPOS, TILES } from './dados'
import { focarPrimeiro } from '../../controle/lendasControle'
import { somEscolha } from '../../batalha/som'
import fundo from './arte/rede-fundo.webp'
import '../investigacao/investigacao.css'
import './rede.css'

// lados: 0 cima, 1 direita, 2 baixo, 3 esquerda
const ladosDe = (tipo, rot) => TIPOS[tipo].map(l => (l + rot) % 4)
const VIZ = [[-1, 0], [0, 1], [1, 0], [0, -1]]

function acesas(nivel, rots) {
  const { linhas, colunas, placas } = nivel
  const at = (r, c) => placas[r * colunas + c]
  const inicio = placas.findIndex(p => p.tipo === 'nucleo')
  const vistas = new Set([inicio]); const fila = [inicio]
  while (fila.length) {
    const i = fila.shift(); const r = Math.floor(i / colunas), c = i % colunas
    for (const l of ladosDe(at(r, c).tipo, rots[i])) {
      const [dr, dc] = VIZ[l]; const nr = r + dr, nc = c + dc
      if (nr < 0 || nc < 0 || nr >= linhas || nc >= colunas) continue
      const j = nr * colunas + nc
      if (vistas.has(j) || !at(nr, nc).tipo) continue
      if (ladosDe(at(nr, nc).tipo, rots[j]).includes((l + 2) % 4)) { vistas.add(j); fila.push(j) }
    }
  }
  return vistas
}

export default function Rede({ t, caso: casoId, onFim }) {
  const nivel = REDES[casoId]
  const T = (k, o) => t(`games.ldi.jogos.rede.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.rede.${k}`, o)
  const [rots, setRots] = useState(() => nivel.placas.map(p => p.rot || 0))
  const [giros, setGiros] = useState(0)
  const luz = useMemo(() => acesas(nivel, rots), [nivel, rots])
  const porta = nivel.placas.findIndex(p => p.tipo === 'porta')
  const venceu = luz.has(porta)
  const estourou = !venceu && giros > nivel.girosMax
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ldj-rede__placa:not([disabled])'), 300); return () => clearTimeout(tm) }, [])

  const girar = i => {
    if (venceu || estourou || nivel.placas[i].fixa) return
    somEscolha(); setRots(r => r.map((v, k) => (k === i ? (v + 1) % 4 : v))); setGiros(g => g + 1)
  }
  const reiniciar = () => { setRots(nivel.placas.map(p => p.rot || 0)); setGiros(0) }

  return (
    <div className="ldj ldj-rede" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('giros', { n: giros, max: nivel.girosMax })}</span>
      </header>
      <p className="ldj__dica">{venceu ? T('venceu') : estourou ? G('ice') : T('intro')}</p>
      <div className="ldj-rede__tabuleiro" style={{ '--colunas': nivel.colunas, backgroundImage: `url(${fundo})` }}>
        {nivel.placas.map((p, i) => (p.tipo ? (
          <button key={i} type="button" disabled={p.fixa || venceu || estourou}
            className={`ldj-rede__placa${luz.has(i) ? ' is-acesa' : ''}${p.fixa ? ' is-fixa' : ''}`}
            onClick={() => girar(i)} aria-label={G('placa', { n: i + 1 })}>
            <img src={TILES[p.tipo]} alt="" draggable="false" style={{ transform: `rotate(${rots[i] * 90}deg)` }} />
          </button>
        ) : <span key={i} className="ldj-rede__vazio" />))}
      </div>
      <div className="ldj__acoes">
        {!venceu && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('reiniciar')}</button>}
        {(venceu || estourou) && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: venceu, flags: venceu ? nivel.flags : [], itens: [], pistas: venceu ? [T('venceu')] : [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
