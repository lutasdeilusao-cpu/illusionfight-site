function gerarLabirinto(rows, cols) {
  const grid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({ r, c, n: true, s: true, e: true, w: true, visited: false }))
  )
  const vizinhos = (r, c) => [
    { r: r-1, c, dir: 'n', opp: 's' }, { r: r+1, c, dir: 's', opp: 'n' },
    { r, c: c+1, dir: 'e', opp: 'w' }, { r, c: c-1, dir: 'w', opp: 'e' },
  ].filter(v => v.r >= 0 && v.r < rows && v.c >= 0 && v.c < cols && !grid[v.r][v.c].visited)
  const stack = []
  grid[0][0].visited = true
  stack.push(grid[0][0])
  while (stack.length) {
    const cur = stack[stack.length - 1]
    const nb = vizinhos(cur.r, cur.c)
    if (nb.length === 0) { stack.pop(); continue }
    const next = nb[Math.floor(Math.random() * nb.length)]
    grid[cur.r][cur.c][next.dir] = false
    grid[next.r][next.c][next.opp] = false
    grid[next.r][next.c].visited = true
    stack.push(grid[next.r][next.c])
  }
  return grid
}

function bfsPath(maze, start, goal, rows, cols) {
  const queue = [{ r: start.r, c: start.c, path: [start] }]
  const visited = new Set([`${start.r},${start.c}`])
  const dirMap = [
    { dr: -1, dc: 0, wall: 'n' }, { dr: 1, dc: 0, wall: 's' },
    { dr: 0, dc: 1, wall: 'e' }, { dr: 0, dc: -1, wall: 'w' },
  ]
  while (queue.length) {
    const { r, c, path } = queue.shift()
    if (r === goal.r && c === goal.c) return path
    for (const { dr, dc, wall } of dirMap) {
      const nr = r + dr, nc = c + dc
      const key = `${nr},${nc}`
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited.has(key) && !maze[r][c][wall]) {
        visited.add(key)
        queue.push({ r: nr, c: nc, path: [...path, { r: nr, c: nc }] })
      }
    }
  }
  return []
}

import './Puzzles.css'
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react'
import { useSwipe } from '../../hooks/useSwipe'
import { useLanguage } from '../../context/LanguageContext'
import { sfxMinigames } from './sfx-minigames'

const MAZE_CONFIGS = {
  easy:   { rows: 8,  cols: 8,  cellPx: 36, timer: null,  policeDelay: 30, policeSpeed: 1500 },
  medium: { rows: 12, cols: 12, cellPx: 32, timer: 90,    policeDelay: 20, policeSpeed: 1000 },
  hard:   { rows: 16, cols: 16, cellPx: 28, timer: 60,    policeDelay: 12, policeSpeed: 600 },
}

export default function PuzzleLabirinto({ onSolve, onFail, config = {} }) {
  const { t } = useLanguage()
  const isTama = config.theme === 'tama'
  const petEmoji = config.petEmoji || '🐾'
  const difficulty = config.difficulty || 'easy'
  const cfg = MAZE_CONFIGS[difficulty]
  const { rows, cols } = cfg

  const containerRef = useRef(null)
  const viewportRef = useRef(null)

  const [maze] = useState(() => gerarLabirinto(rows, cols))
  const [playerPos, setPlayerPos] = useState({ r: 0, c: 0 })
  const [done, setDone] = useState(false)
  const [moves, setMoves] = useState(0)
  const [timeLeft, setTimeLeft] = useState(cfg.timer)
  const [dica, setDica] = useState(false)
  const [dicaPath, setDicaPath] = useState([])
  const [policeCountdown, setPoliceCountdown] = useState(cfg.policeDelay)
  const [policeActive, setPoliceActive] = useState(false)
  const [policePos, setPolicePos] = useState({ r: 0, c: 0 })
  const [policeAlert, setPoliceAlert] = useState(false)
  const lastMovimentoSfx = useRef(0)

  const goalPos = { r: rows - 1, c: cols - 1 }

  // Uma visão só (o portal é mobile only — nada de decidir por largura da
  // janela): o labirinto INTEIRO cabe na largura disponível do container, com
  // a casa encolhendo até caber (teto = cellPx da dificuldade). Antes, com a
  // janela < 600px, mostrava só um recorte de 7×7 sem as setas (e o arrastar
  // não pegava dentro do modal — ninguém conseguia andar); com ≥ 600px
  // ("site para computador" no celular) desenhava o labirinto em tamanho fixo,
  // maior que a coluna do app, desenquadrado.
  const [largura, setLargura] = useState(0)
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const medir = () => setLargura(el.clientWidth)
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const cellPx = largura ? Math.max(14, Math.min(cfg.cellPx, Math.floor((largura - 8) / cols))) : cfg.cellPx

  useEffect(() => {
    if (!cfg.timer || done) return
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { setDone(true); setTimeout(() => onFail?.(), 500); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [done, cfg.timer])

  // Police countdown
  useEffect(() => {
    if (done || policeActive) return
    if (policeCountdown <= 0) {
      setPoliceActive(true)
      setPolicePos({ r: 0, c: 0 })
      if (playerPos.r === 0 && playerPos.c === 0) {
        setDone(true)
        sfxMinigames.alarme()
        setTimeout(() => onFail?.(), 500)
        return
      }
      setPoliceAlert(true)
      sfxMinigames.alarme()
      setTimeout(() => setPoliceAlert(false), 2000)
      return
    }
    const t = setTimeout(() => setPoliceCountdown(p => p - 1), 1000)
    return () => clearTimeout(t)
  }, [done, policeActive, policeCountdown])

  // Police movement (BFS toward player) — usar refs para evitar reset do intervalo
  const policePosRef = useRef(policePos)
  policePosRef.current = policePos
  const playerPosRef = useRef(playerPos)
  playerPosRef.current = playerPos
  const mazeRef = useRef(maze)
  mazeRef.current = maze
  useEffect(() => {
    if (done || !policeActive) return
    const interval = setInterval(() => {
      const path = bfsPath(mazeRef.current, policePosRef.current, playerPosRef.current, rows, cols)
      if (path.length > 1) {
        const next = path[1]
        if (next.r === playerPosRef.current.r && next.c === playerPosRef.current.c) {
          setDone(true)
          sfxMinigames.alarme()
          setTimeout(() => onFail?.(), 500)
          return
        }
        setPolicePos(next)
      }
    }, cfg.policeSpeed)
    return () => clearInterval(interval)
  }, [done, policeActive, rows, cols, cfg.policeSpeed])

  useEffect(() => {
    if (difficulty === 'easy' || done) return
    const calcDica = () => {
      const path = bfsPath(maze, playerPos, goalPos, rows, cols)
      setDicaPath(path.slice(1, Math.min(5, path.length)))
      setDica(true)
      setTimeout(() => setDica(false), 3000)
    }
    const dicaInt = setInterval(calcDica, 15000)
    return () => clearInterval(dicaInt)
  }, [done, playerPos, difficulty])

  const handleMove = useCallback((dr, dc) => {
    if (done) return
    const { r, c } = playerPos
    const cell = maze[r][c]
    const dirMap = [
      { dr: -1, dc: 0, wall: 'n' }, { dr: 1, dc: 0, wall: 's' },
      { dr: 0, dc: 1, wall: 'e' }, { dr: 0, dc: -1, wall: 'w' },
    ]
    const move = dirMap.find(d => d.dr === dr && d.dc === dc)
    if (!move || cell[move.wall]) {
      // SFX: bater na parede — erro com volume baixo
      sfxMinigames.erro()
      return
    }
    const nr = r + dr, nc = c + dc
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return

    // SFX: passo com throttle 200ms
    const agora = Date.now()
    if (agora - lastMovimentoSfx.current > 200) {
      lastMovimentoSfx.current = agora
      sfxMinigames.movimento()
    }

    setPlayerPos({ r: nr, c: nc })
    setMoves(m => m + 1)
    if (policeActive && nr === policePos.r && nc === policePos.c) {
      setDone(true)
      sfxMinigames.alarme()
      setTimeout(() => onFail?.(), 500)
      return
    }
    if (nr === goalPos.r && nc === goalPos.c) {
      setDone(true)
      sfxMinigames.vitoria()
      setTimeout(() => onSolve?.(), 400)
    }
  }, [playerPos, maze, done, rows, cols, policeActive, policePos])

  useEffect(() => {
    const handleKey = (e) => {
      if (done) return
      const moves = { ArrowUp:[-1,0], ArrowDown:[1,0], ArrowLeft:[0,-1], ArrowRight:[0,1], w:[-1,0], s:[1,0], a:[0,-1], d:[0,1] }
      const delta = moves[e.key]
      if (delta) { e.preventDefault(); handleMove(delta[0], delta[1]) }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleMove])

  useSwipe(viewportRef, handleMove)

  const timerColor = timeLeft <= 10 ? '#DC143C' : timeLeft <= 20 ? '#F5A623' : '#555'

  return (
    <div ref={containerRef} className={`puzzle-container ${isTama ? 't2-puz t2-puz-maze' : ''}`} data-usa-setas style={{ userSelect: 'none' }}>
      {!isTama && <div className="puzzle-title">{t('games.minigames.labirinto.titulo_jogo')}</div>}
      <p className={isTama ? 't2-puz-desc' : 'puzzle-desc'}>
        {isTama ? t('tama.minigames.cozy.labirintoInstrucao') : t('games.minigames.labirinto.instrucao')}
      </p>
      <div className={isTama ? 't2-maze-hud' : undefined} style={isTama ? undefined : { display: 'flex', justifyContent: 'space-between', padding: '0 0.5rem', marginBottom: '0.3rem' }}>
        <span style={{ fontFamily: isTama ? 'inherit' : "'Share Tech Mono',monospace", fontSize: isTama ? '0.8rem' : '0.65rem', color: cfg.timer ? timerColor : isTama ? '#FEF3C7' : '#555', animation: cfg.timer && timeLeft <= 10 ? 'timer-urgent 0.5s infinite' : 'none' }}>
          {cfg.timer ? t('games.minigames.timer', { s: timeLeft }) : t('games.minigames.sliding.movimentos', { n: moves })}
        </span>
        <span style={{ fontFamily: isTama ? 'inherit' : "'Share Tech Mono',monospace", fontSize: isTama ? '0.78rem' : '0.65rem', color: isTama ? '#BBF7D0' : '#555' }}>{difficulty.toUpperCase()} · {rows}×{cols}</span>
      </div>
      {!policeActive && policeCountdown > 0 && (
        <p className={isTama ? 't2-maze-alert' : undefined} style={isTama ? undefined : { fontFamily:"'Share Tech Mono',monospace", fontSize:'0.7rem', color:'#DC143C', textAlign:'center', marginBottom:'0.3rem' }}>
          {isTama ? t('tama.minigames.cozy.abelhaChegando', { n: policeCountdown }) : t('games.minigames.labirinto.policial_chegando', { n: policeCountdown })}
        </p>
      )}
      {policeAlert && (
        <p className={isTama ? 't2-maze-alert is-hot' : undefined} style={isTama ? undefined : { fontFamily:"'Share Tech Mono',monospace", fontSize:'0.75rem', color:'#DC143C', textAlign:'center', marginBottom:'0.3rem', animation:'timer-urgent 0.5s infinite' }}>
          {isTama ? t('tama.minigames.cozy.abelhaAlerta') : t('games.minigames.labirinto.policial_alerta')}
        </p>
      )}
      <div ref={viewportRef} className={`puzzle-stealth-viewport ${isTama ? 't2-maze-board' : ''}`}
        style={{ width: cols * cellPx, height: rows * cellPx, overflow: 'hidden', position: 'relative', margin: '0 auto', cursor: 'crosshair' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, width: cols * cellPx, height: rows * cellPx }}>
          {maze.map((row, r) => row.map((cell, c) => {
            const isPlayer = playerPos.r === r && playerPos.c === c
            const isPolice = policeActive && policePos.r === r && policePos.c === c
            const isGoal = goalPos.r === r && goalPos.c === c
            const isDica = dica && dicaPath.some(p => p.r === r && p.c === c)
            const wallColor = isTama ? '#D9F99D' : '#2a2a2a'
            const bgColor = isTama
              ? (isPlayer ? 'rgba(251,191,36,0.48)' : isPolice ? 'rgba(244,63,94,0.38)' : isGoal ? 'rgba(56,189,248,0.4)' : isDica ? 'rgba(253,224,71,0.3)' : 'rgba(6,78,59,0.58)')
              : (isPlayer ? 'rgba(245,166,35,0.2)' : isPolice ? 'rgba(220,20,60,0.25)' : isGoal ? 'rgba(34,197,94,0.15)' : isDica ? 'rgba(168,85,247,0.15)' : '#0a0a0a')
            return (
              <div key={`${r},${c}`} style={{
                position: 'absolute', top: r * cellPx, left: c * cellPx, width: cellPx, height: cellPx,
                background: bgColor,
                borderTop: cell.n ? `${isTama ? 3 : 2}px solid ${wallColor}` : `${isTama ? 3 : 2}px solid transparent`,
                borderBottom: cell.s ? `${isTama ? 3 : 2}px solid ${wallColor}` : `${isTama ? 3 : 2}px solid transparent`,
                borderRight: cell.e ? `${isTama ? 3 : 2}px solid ${wallColor}` : `${isTama ? 3 : 2}px solid transparent`,
                borderLeft: cell.w ? `${isTama ? 3 : 2}px solid ${wallColor}` : `${isTama ? 3 : 2}px solid transparent`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: cellPx * 0.56, transition: 'background 0.15s', boxSizing: 'border-box',
              }}>
                {isPlayer ? (isTama ? petEmoji : '🕵️') : isPolice ? (isTama ? '🐝' : '👮') : isGoal ? <span className="puzzle-stealth-goal-icon">{isTama ? '⛲' : '🚪'}</span> : ''}
                {isDica && !isPlayer && !isPolice && !isGoal && <span style={{ opacity: 0.75, fontSize: cellPx * 0.42 }}>{isTama ? '🐾' : '👣'}</span>}
              </div>
            )
          }))}
        </div>
      </div>
      <div className={`puzzle-dpad ${isTama ? 't2-cozy-dpad' : ''}`}>
        <button className="puzzle-dpad-btn puzzle-dpad-btn--up" onClick={() => handleMove(-1,0)} disabled={done} aria-label="▲">▲</button>
        <button className="puzzle-dpad-btn puzzle-dpad-btn--left" onClick={() => handleMove(0,-1)} disabled={done} aria-label="◀">◀</button>
        <button className="puzzle-dpad-btn puzzle-dpad-btn--down" onClick={() => handleMove(1,0)} disabled={done} aria-label="▼">▼</button>
        <button className="puzzle-dpad-btn puzzle-dpad-btn--right" onClick={() => handleMove(0,1)} disabled={done} aria-label="▶">▶</button>
      </div>
    </div>
  )
}
