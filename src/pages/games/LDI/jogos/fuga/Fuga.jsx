// Andar sem rastro (Fio Solto): fuga por turnos dentro do sistema. A grade é
// o mapa (paredes #, saída S, início P). O ICE anda pela rota dele um passo por
// turno e enxerga as casas à frente (até `visao`, parede corta). O jogador anda
// uma casa por vez (setas/WASD/direcional ou tocando na casa vizinha) — parar
// também é jogada. Terminar o turno na vista do ICE = pego. Chegou na saída = venceu.
// Níveis em dados.js. onFim({ ok, flags, ... }).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FUGAS, SPRITES } from './dados'
import { somEscolha } from '../../batalha/som'
import fundo from '../rede/arte/rede-fundo.webp'
import '../investigacao/investigacao.css'
import './fuga.css'

const DIR = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1], W: [-1, 0], S: [1, 0], A: [0, -1], D: [0, 1] }

function lerMapa(linhas) {
  let inicio = null, saida = null
  const paredes = new Set()
  linhas.forEach((l, r) => [...l].forEach((ch, c) => {
    if (ch === '#') paredes.add(`${r},${c}`)
    if (ch === 'P') inicio = [r, c]
    if (ch === 'S') saida = [r, c]
  }))
  return { paredes, inicio, saida, linhas: linhas.length, colunas: linhas[0].length }
}

export default function Fuga({ t, caso: casoId, onFim }) {
  const nivel = FUGAS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.fuga.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.fuga.${k}`, o)
  const mapa = useMemo(() => lerMapa(nivel.mapa), [nivel])
  const [eu, setEu] = useState(mapa.inicio)
  const [turno, setTurno] = useState(0)
  const [fim, setFim] = useState(null) // 'ok' | 'pego'

  const iceEm = n => nivel.rota[n % nivel.rota.length]
  const direcaoIce = n => { const a = iceEm(n), b = iceEm(n + 1); return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])] }
  const vista = useCallback(n => {
    const [r, c] = iceEm(n); const [dr, dc] = direcaoIce(n); const v = new Set([`${r},${c}`])
    for (let k = 1; k <= nivel.visao; k++) { const p = `${r + dr * k},${c + dc * k}`; if (mapa.paredes.has(p)) break; v.add(p) }
    return v
  }, [nivel, mapa]) // eslint-disable-line react-hooks/exhaustive-deps
  const visto = vista(turno)

  const andar = useCallback((dr, dc) => {
    if (fim) return
    const [r, c] = eu; const nr = r + dr, nc = c + dc
    if (nr < 0 || nc < 0 || nr >= mapa.linhas || nc >= mapa.colunas || mapa.paredes.has(`${nr},${nc}`)) return
    somEscolha()
    const prox = turno + 1
    setEu([nr, nc]); setTurno(prox)
    if (nr === mapa.saida[0] && nc === mapa.saida[1]) { setFim('ok'); return }
    if (vista(prox).has(`${nr},${nc}`)) setFim('pego')
  }, [eu, turno, fim, mapa, vista])

  // teclado/controle: setas/WASD andam (Espaço = ficar parado um turno)
  useEffect(() => {
    const h = e => {
      if (document.querySelector('.ld-pausa, .ld-opcoes')) return
      const d = DIR[e.key]
      if (d) { e.preventDefault(); e.stopPropagation(); andar(d[0], d[1]); return }
      if (e.key === ' ' && !fim) { e.preventDefault(); andar(0, 0) }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [andar, fim])

  const reiniciar = () => { setEu(mapa.inicio); setTurno(0); setFim(null) }
  const [ir, ic] = iceEm(turno)
  const celulas = []
  for (let r = 0; r < mapa.linhas; r++) for (let c = 0; c < mapa.colunas; c++) {
    const k = `${r},${c}`
    const vizinha = Math.abs(r - eu[0]) + Math.abs(c - eu[1]) === 1
    celulas.push(
      <button key={k} type="button" tabIndex={-1} disabled={!vizinha || mapa.paredes.has(k) || Boolean(fim)}
        className={`ldj-fuga__casa${mapa.paredes.has(k) ? ' is-parede' : ''}${visto.has(k) ? ' is-vista' : ''}${vizinha ? ' is-vizinha' : ''}${r === mapa.saida[0] && c === mapa.saida[1] ? ' is-saida' : ''}`}
        onClick={() => andar(r - eu[0], c - eu[1])} aria-label={vizinha ? G('ir') : undefined} />
    )
  }

  return (
    <div className="ldj ldj-fuga" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('turno', { n: turno })}</span>
      </header>
      <p className="ldj__dica">{fim === 'ok' ? T('venceu') : fim === 'pego' ? G('pego') : T('intro')}</p>
      <div className="ldj-fuga__mapa" style={{ '--colunas': mapa.colunas, '--linhas': mapa.linhas, backgroundImage: `url(${fundo})` }}>
        {celulas}
        <img className="ldj-fuga__ator" src={SPRITES.heroi} alt="" style={{ '--r': eu[0], '--c': eu[1] }} />
        <img className="ldj-fuga__ator is-ice" src={SPRITES.ice} alt="" style={{ '--r': ir, '--c': ic }} />
      </div>
      <p className="ldj-fuga__teclas">{G('teclas')}</p>
      <div className="ldj__acoes">
        {fim === 'pego' && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: fim === 'ok', flags: fim === 'ok' ? nivel.flags : [], itens: [], pistas: [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
