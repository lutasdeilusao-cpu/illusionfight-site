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

// dica: acha o caminho núcleo → porta que exige menos giros a partir do estado atual
// e devolve a primeira placa (saindo do núcleo) que ainda está na rotação errada.
function proximoGiro(nivel, rots) {
  const { linhas, colunas, placas } = nivel
  const ini = placas.findIndex(p => p.tipo === 'nucleo'), fim = placas.findIndex(p => p.tipo === 'porta')
  const tem = (i, rot, l) => ladosDe(placas[i].tipo, rot).includes(l)
  let melhor = null, nos = 0
  const vis = new Set([ini])
  const rec = (i, cam, custo) => {
    if (nos++ > 250000 || (melhor && custo >= melhor.custo)) return
    const r = Math.floor(i / colunas), c = i % colunas
    // lados de saída possíveis da placa i (a do núcleo é fixa; as outras escolhem a rotação)
    for (let l = 0; l < 4; l++) {
      const [dr, dc] = VIZ[l]; const nr = r + dr, nc = c + dc
      if (nr < 0 || nc < 0 || nr >= linhas || nc >= colunas) continue
      const j = nr * colunas + nc, pj = placas[j]
      if (!pj.tipo || vis.has(j) || pj.tipo === 'nucleo') continue
      const entra = (l + 2) % 4
      if (j === fim) {
        if (!tem(j, rots[j], entra)) continue
        if (i === ini ? !tem(i, rots[i], l) : false) continue
        const final = [...cam, { i, saida: l }]
        if (!melhor || custo < melhor.custo) melhor = { custo, cam: final }
        continue
      }
      if (i === ini && !tem(i, rots[i], l)) continue
      vis.add(j); rec2(j, entra, [...cam, { i, saida: l }], custo)
      vis.delete(j)
    }
  }
  // placa intermediária j entrando por `entra`: escolhe a saída e a rotação que serve (custo 1 se precisa girar)
  const rec2 = (j, entra, cam, custo) => {
    const r = Math.floor(j / colunas), c = j % colunas
    for (let l = 0; l < 4; l++) {
      if (l === entra) continue
      const [dr, dc] = VIZ[l]; const nr = r + dr, nc = c + dc
      if (nr < 0 || nc < 0 || nr >= linhas || nc >= colunas) continue
      const k = nr * colunas + nc, pk = placas[k]
      if (!pk.tipo || vis.has(k) || pk.tipo === 'nucleo') continue
      // rotação que liga entra e l nesta placa
      let cj = null
      for (let rot = 0; rot < 4; rot++) {
        if (placas[j].fixa && rot !== rots[j]) continue
        if (tem(j, rot, entra) && tem(j, rot, l)) { const pc = rot === rots[j] ? 0 : 1; if (!cj || pc < cj.pc) cj = { rot, pc } }
      }
      if (!cj) continue
      const novo = [...cam]; novo.push({ i: j, entra, saida: l, rot: cj.rot })
      const ce = custo + cj.pc
      const entraK = (l + 2) % 4
      if (k === fim) {
        if (tem(k, rots[k], entraK) && (!melhor || ce < melhor.custo)) melhor = { custo: ce, cam: novo }
        continue
      }
      vis.add(k); rec3(k, entraK, novo, ce); vis.delete(k)
    }
  }
  const rec3 = (k, entra, cam, custo) => { if (nos++ > 250000 || (melhor && custo >= melhor.custo)) return; rec2(k, entra, cam, custo) }
  rec(ini, [], 0)
  if (!melhor) return null
  for (const p of melhor.cam) if (p.rot !== undefined && p.rot !== rots[p.i]) return { i: p.i, n: (p.rot - rots[p.i] + 4) % 4 }
  return null
}

export default function Rede({ t, caso: casoId, onFim }) {
  const nivel = REDES[casoId]
  const T = (k, o) => t(`games.ldi.jogos.rede.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.rede.${k}`, o)
  const [rots, setRots] = useState(() => nivel.placas.map(p => p.rot || 0))
  const [giros, setGiros] = useState(0)
  const [reinicios, setReinicios] = useState(0)
  const [dica, setDica] = useState(null) // { texto, i }
  const luz = useMemo(() => acesas(nivel, rots), [nivel, rots])
  const porta = nivel.placas.findIndex(p => p.tipo === 'porta')
  const venceu = luz.has(porta)
  const estourou = !venceu && giros > nivel.girosMax
  useEffect(() => { const tm = setTimeout(() => focarPrimeiro('.ldj-rede__placa:not([disabled])'), 300); return () => clearTimeout(tm) }, [])

  const girar = i => {
    if (venceu || estourou || nivel.placas[i].fixa) return
    setDica(null); somEscolha(); setRots(r => r.map((v, k) => (k === i ? (v + 1) % 4 : v))); setGiros(g => g + 1)
  }
  const reiniciar = () => { setRots(nivel.placas.map(p => p.rot || 0)); setGiros(0); setReinicios(n => n + 1); setDica(null) }
  const darDica = () => {
    const d = proximoGiro(nivel, rots)
    if (d) setDica({ texto: G('dica_girar', { placa: d.i + 1, n: d.n }), i: d.i })
    else setDica({ texto: G('dica_ok'), i: null })
  }

  return (
    <div className="ldj ldj-rede" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('giros', { n: giros, max: nivel.girosMax })}</span>
      </header>
      <p className="ldj__dica">{venceu ? T('venceu') : estourou ? G('ice') : dica ? dica.texto : T('intro')}</p>
      <div className="ldj-rede__tabuleiro" style={{ '--colunas': nivel.colunas, backgroundImage: `url(${fundo})` }}>
        {nivel.placas.map((p, i) => (p.tipo ? (
          <button key={i} type="button" disabled={p.fixa || venceu || estourou}
            className={`ldj-rede__placa${luz.has(i) ? ' is-acesa' : ''}${p.fixa ? ' is-fixa' : ''}${dica?.i === i ? ' is-dica' : ''}`}
            onClick={() => girar(i)} aria-label={G('placa', { n: i + 1 })}>
            <img src={TILES[p.tipo]} alt="" draggable="false" style={{ transform: `rotate(${rots[i] * 90}deg)` }} />
          </button>
        ) : <span key={i} className="ldj-rede__vazio" />))}
      </div>
      <div className="ldj__acoes">
        {!venceu && !estourou && (giros >= 4 || reinicios > 0) && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {!venceu && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('reiniciar')}</button>}
        {(venceu || estourou) && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: venceu, flags: venceu ? nivel.flags : [], itens: [], pistas: venceu ? [T('venceu')] : [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
