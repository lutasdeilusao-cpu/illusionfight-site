// Andar sem rastro (Fio Solto): fuga por turnos dentro do sistema. A grade é
// o mapa (paredes #, saída S, início P). O ICE anda pela rota dele um passo por
// turno e enxerga as casas à frente (até `visao`, parede corta). O jogador anda
// uma casa por vez (setas/WASD/direcional ou tocando na casa vizinha) — parar
// também é jogada. Terminar o turno na vista de um ICE = pego. Chegou na saída = venceu.
// Níveis maiores: vários ICE (`rotas`, cada um com a sua ronda) e a chave K
// (cartão clonado) que abre as portas D — sem ela, porta é parede.
// Níveis em dados.js. onFim({ ok, flags, ... }).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FUGAS, SPRITES } from './dados'
import { somEscolha } from '../../batalha/som'
import fundo from '../rede/arte/rede-fundo.webp'
import '../investigacao/investigacao.css'
import './fuga.css'

const DIR = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1], W: [-1, 0], S: [1, 0], A: [0, -1], D: [0, 1] }

function lerMapa(linhas) {
  let inicio = null, saida = null, chave = null
  const paredes = new Set(), portas = new Set()
  linhas.forEach((l, r) => [...l].forEach((ch, c) => {
    if (ch === '#') paredes.add(`${r},${c}`)
    if (ch === 'P') inicio = [r, c]
    if (ch === 'S') saida = [r, c]
    if (ch === 'K') chave = [r, c]
    if (ch === 'D') portas.add(`${r},${c}`)
  }))
  return { paredes, portas, chave, inicio, saida, linhas: linhas.length, colunas: linhas[0].length }
}

export default function Fuga({ t, caso: casoId, onFim }) {
  const nivel = FUGAS[casoId]
  const T = (k, o) => t(`games.ldi.jogos.fuga.${casoId}.${k}`, o)
  const G = (k, o) => t(`games.ldi.jogos.fuga.${k}`, o)
  const mapa = useMemo(() => lerMapa(nivel.mapa), [nivel])
  const [eu, setEu] = useState(mapa.inicio)
  const [turno, setTurno] = useState(0)
  const [fim, setFim] = useState(null) // 'ok' | 'pego'
  const [chave, setChave] = useState(false)
  const [falhas, setFalhas] = useState(0) // vezes que o ICE te pegou: a partir da 1ª aparece o botão de dica
  const [dica, setDica] = useState(null) // { texto, casa }: a casa indicada pisca
  const rotas = nivel.rotas || [nivel.rota]
  const bloqueado = k => mapa.paredes.has(k) || (!chave && mapa.portas.has(k))

  const iceEm = (rota, n) => rota[n % rota.length]
  const direcaoIce = (rota, n) => { const a = iceEm(rota, n), b = iceEm(rota, n + 1); return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])] }
  const vista = useCallback(n => {
    const v = new Set()
    rotas.forEach(rota => {
      const [r, c] = iceEm(rota, n); const [dr, dc] = direcaoIce(rota, n); v.add(`${r},${c}`)
      for (let k = 1; k <= nivel.visao; k++) { const p = `${r + dr * k},${c + dc * k}`; if (mapa.paredes.has(p) || mapa.portas.has(p)) break; v.add(p) }
    })
    return v
  }, [nivel, mapa]) // eslint-disable-line react-hooks/exhaustive-deps
  const visto = vista(turno)

  const andar = useCallback((dr, dc) => {
    if (fim) return
    const [r, c] = eu; const nr = r + dr, nc = c + dc
    if (nr < 0 || nc < 0 || nr >= mapa.linhas || nc >= mapa.colunas || bloqueado(`${nr},${nc}`)) return
    somEscolha()
    const prox = turno + 1
    setEu([nr, nc]); setTurno(prox)
    if (mapa.chave && nr === mapa.chave[0] && nc === mapa.chave[1]) setChave(true)
    if (nr === mapa.saida[0] && nc === mapa.saida[1]) { setFim('ok'); return }
    if (vista(prox).has(`${nr},${nc}`)) { setFim('pego'); setFalhas(f => f + 1) }
  }, [eu, turno, fim, mapa, vista, chave])  // eslint-disable-line react-hooks/exhaustive-deps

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

  const reiniciar = () => { setEu(mapa.inicio); setTurno(0); setFim(null); setChave(false); setDica(null) }
  useEffect(() => { setDica(null) }, [turno])

  // dica: busca (largura) o caminho seguro até a saída a partir de AGORA — posição, turno e cartão — e
  // aponta só o próximo passo: ir pra uma casa vizinha ou esperar um turno
  const darDica = () => {
    const per = rotas.reduce((a, r) => { let x = a, y = r.length; while (y) [x, y] = [y, x % y]; return a / x * r.length }, 1)
    const cacheVista = new Map()
    const vistaEm = n => { const k = n % per; if (!cacheVista.has(k)) cacheVista.set(k, vista(k)); return cacheVista.get(k) }
    const bloq = (p, ch) => mapa.paredes.has(p) || (!ch && mapa.portas.has(p))
    const chave0 = chave
    const ini = { r: eu[0], c: eu[1], n: turno % per, ch: chave0, pai: null, mov: null, pegou: false }
    const vistos = new Set([`${ini.r},${ini.c},${ini.n},${ini.ch}`])
    const fila = [ini]
    let alvo = null
    for (let i = 0; i < fila.length && !alvo; i++) {
      const s = fila[i]
      for (const [dr, dc] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = s.r + dr, nc = s.c + dc, p = `${nr},${nc}`
        if (nr < 0 || nc < 0 || nr >= mapa.linhas || nc >= mapa.colunas || bloq(p, s.ch)) continue
        const ch = s.ch || Boolean(mapa.chave && nr === mapa.chave[0] && nc === mapa.chave[1])
        const prox = { r: nr, c: nc, n: (s.n + 1) % per, ch, pai: s, mov: [dr, dc], pegou: s.pegou || (ch && !s.ch) }
        if (nr === mapa.saida[0] && nc === mapa.saida[1]) { alvo = prox; break }
        if (vistaEm(prox.n).has(p)) continue
        const k = `${nr},${nc},${prox.n},${ch}`
        if (vistos.has(k)) continue
        vistos.add(k); fila.push(prox)
      }
    }
    if (!alvo) return setDica({ texto: G('dica_sem_saida'), casa: null })
    let s = alvo, primeiro = alvo, pegaCartao = false
    while (s.pai) { if (s.pegou && !s.pai.pegou) pegaCartao = true; if (!s.pai.pai) primeiro = s; s = s.pai }
    const [dr, dc] = primeiro.mov
    if (dr === 0 && dc === 0) return setDica({ texto: G('dica_esperar'), casa: `${eu[0]},${eu[1]}` })
    const lado = G(`lado.${dr < 0 ? 'cima' : dr > 0 ? 'baixo' : dc < 0 ? 'esquerda' : 'direita'}`)
    setDica({ texto: G(pegaCartao && !chave0 ? 'dica_cartao' : 'dica_ir', { lado }), casa: `${eu[0] + dr},${eu[1] + dc}` })
  }
  const celulas = []
  for (let r = 0; r < mapa.linhas; r++) for (let c = 0; c < mapa.colunas; c++) {
    const k = `${r},${c}`
    const vizinha = Math.abs(r - eu[0]) + Math.abs(c - eu[1]) === 1
    const minha = r === eu[0] && c === eu[1] // tocar na própria casa = esperar um turno (no celular não tem Espaço)
    celulas.push(
      <button key={k} type="button" tabIndex={-1} disabled={!(vizinha || minha) || (vizinha && bloqueado(k)) || Boolean(fim)}
        className={`ldj-fuga__casa${mapa.paredes.has(k) ? ' is-parede' : ''}${mapa.portas.has(k) ? (chave ? ' is-porta-aberta' : ' is-porta') : ''}${visto.has(k) ? ' is-vista' : ''}${vizinha ? ' is-vizinha' : ''}${dica?.casa === k ? ' is-dica' : ''}${r === mapa.saida[0] && c === mapa.saida[1] ? ' is-saida' : ''}`}
        onClick={() => andar(r - eu[0], c - eu[1])} aria-label={vizinha ? G('ir') : minha ? G('esperar') : undefined} />
    )
  }

  return (
    <div className="ldj ldj-fuga" role="dialog" aria-label={T('titulo')}>
      <header className="ldj__topo">
        <div><small>{G('rotulo')}</small><h2>{T('titulo')}</h2></div>
        <span className="ldj__placar">{G('turno', { n: turno })}</span>
      </header>
      <p className="ldj__dica">{fim === 'ok' ? T('venceu') : fim === 'pego' ? G('pego') : dica ? dica.texto : T('intro')}</p>
      <div className="ldj-fuga__mapa" style={{ '--colunas': mapa.colunas, '--linhas': mapa.linhas, backgroundImage: `url(${fundo})` }}>
        {celulas}
        <img className="ldj-fuga__ator" src={SPRITES.heroi} alt="" style={{ '--r': eu[0], '--c': eu[1] }} />
        {mapa.chave && !chave && <img className="ldj-fuga__ator is-chave" src={SPRITES.chave} alt="" style={{ '--r': mapa.chave[0], '--c': mapa.chave[1] }} />}
        {rotas.map((rota, i) => { const [r, c] = iceEm(rota, turno); return <img key={i} className="ldj-fuga__ator is-ice" src={SPRITES.ice} alt="" style={{ '--r': r, '--c': c }} /> })}
      </div>
      <p className="ldj-fuga__teclas">{G('teclas')}</p>
      <div className="ldj__acoes">
        {!fim && falhas > 0 && <button type="button" className="lk-botao lk-botao--papel" onClick={darDica}>{G('dica_botao')}</button>}
        {fim === 'pego' && <button type="button" className="lk-botao lk-botao--papel" onClick={reiniciar}>{G('tentar')}</button>}
        {fim && <button type="button" className="lk-botao lk-botao--principal" onClick={() => onFim({ ok: fim === 'ok', flags: fim === 'ok' ? nivel.flags : [], itens: [], pistas: [] })}>{G('continuar')}</button>}
      </div>
    </div>
  )
}
