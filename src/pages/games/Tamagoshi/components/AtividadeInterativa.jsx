import { useEffect, useRef, useState } from 'react'
import { getCriaturaById } from '../data/tama2Catalog'
import TamaSprite6x from './TamaSprite6x'

const COMIDAS = [
  { id: 'petisco', emoji: '🍖', nome: 'Petisco' },
  { id: 'fruta',   emoji: '🍓', nome: 'Frutinha' },
  { id: 'bolinho', emoji: '🧁', nome: 'Bolinho' },
]

/**
 * Mini-atividades táteis direto no palco do Santuário:
 * - alimentar: arraste a comida até a boca do bichinho (3 mordidas) ou aperte Espaço/A
 * - banhar: esfregue a esponja sobre o bichinho até limpar 100% (ou mexa Setas/Analógico)
 * - brincar: clique/rebata a bolinha 5 vezes para o bichinho pegar (ou Espaço/A)
 */
export default function AtividadeInterativa({ modo, pet, onConcluir, onCancelar }) {
  const criatura = getCriaturaById(pet.criaturaId)
  const stageRef = useRef(null)
  const petZoneRef = useRef(null)

  const [progresso, setProgresso] = useState(0) // 0..100
  const [fxList, setFxList] = useState([])
  const [mastigando, setMastigando] = useState(false)

  // Estado Alimentar (drag da comida)
  const [comidaSel, setComidaSel] = useState(COMIDAS[0])
  const [draggingFood, setDraggingFood] = useState(false)
  const [foodPos, setFoodPos] = useState({ x: 50, y: 82 }) // %

  // Estado Banho (posição da esponja)
  const [scrubPos, setScrubPos] = useState({ x: 50, y: 50 })
  const lastScrubRef = useRef({ x: 0, y: 0, ts: 0 })

  // Estado Brincar (bolinha quicando)
  const [ballPos, setBallPos] = useState({ x: 25, y: 35 })
  const [acertos, setAcertos] = useState(0)

  const spawnFx = (emoji, xPct = 50, yPct = 45) => {
    const id = Date.now() + Math.random()
    setFxList((list) => [...list.slice(-8), { id, emoji, x: xPct, y: yPct }])
    setTimeout(() => {
      setFxList((list) => list.filter((item) => item.id !== id))
    }, 900)
  }

  // Finaliza automaticamente ao atingir 100%
  useEffect(() => {
    if (progresso >= 100) {
      const t = setTimeout(() => onConcluir(modo), 550)
      return () => clearTimeout(t)
    }
  }, [progresso, modo, onConcluir])

  // Move a bolinha a cada 1.4s no modo Brincar
  useEffect(() => {
    if (modo !== 'brincar' || progresso >= 100) return
    const id = setInterval(() => {
      setBallPos({
        x: 16 + Math.random() * 68,
        y: 20 + Math.random() * 48,
      })
    }, 1450)
    return () => clearInterval(id)
  }, [modo, progresso])

  // Suporte a Teclado & Gamepad dentro da atividade!
  useEffect(() => {
    const avancarTeclado = () => {
      if (progresso >= 100) return
      if (modo === 'alimentar') {
        darMordida()
      } else if (modo === 'banhar') {
        setProgresso((p) => Math.min(100, p + 14))
        spawnFx('🫧', 35 + Math.random() * 30, 35 + Math.random() * 30)
      } else if (modo === 'brincar') {
        acertarBolinha()
      }
    }

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancelar()
      } else if (e.key === ' ' || e.key === 'Enter' || e.key.startsWith('Arrow')) {
        e.preventDefault()
        avancarTeclado()
      }
    }
    window.addEventListener('keydown', onKey)

    let rafId = 0
    let prevA = true
    let prevB = true
    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      const pad = Array.from(pads || []).find(Boolean)
      if (pad) {
        const aDown = Boolean(pad.buttons?.[0]?.pressed)
        const bDown = Boolean(pad.buttons?.[1]?.pressed)
        if (bDown && !prevB) {
          onCancelar()
          return
        }
        if (aDown && !prevA) {
          avancarTeclado()
        }
        prevA = aDown
        prevB = bDown
      }
      rafId = requestAnimationFrame(poll)
    }
    rafId = requestAnimationFrame(poll)

    return () => {
      window.removeEventListener('keydown', onKey)
      cancelAnimationFrame(rafId)
    }
  }, [modo, progresso, onCancelar])

  const darMordida = () => {
    setMastigando(true)
    spawnFx(comidaSel.emoji, 50, 42)
    spawnFx('😋', 56, 34)
    setProgresso((p) => Math.min(100, p + 34))
    setTimeout(() => setMastigando(false), 450)
  }

  const acertarBolinha = () => {
    const prox = acertos + 1
    setAcertos(prox)
    spawnFx('⭐', ballPos.x, ballPos.y)
    spawnFx('✨', 50, 40)
    setProgresso(Math.min(100, prox * 20))
    setBallPos({
      x: 16 + Math.random() * 68,
      y: 20 + Math.random() * 48,
    })
  }

  const handlePointerMove = (e) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    const xPct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100))
    const yPct = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100))

    if (modo === 'alimentar' && draggingFood) {
      setFoodPos({ x: xPct, y: yPct })
      // Verifica se chegou na boca/centro do pet
      const petRect = petZoneRef.current?.getBoundingClientRect()
      if (
        petRect &&
        e.clientX >= petRect.left &&
        e.clientX <= petRect.right &&
        e.clientY >= petRect.top &&
        e.clientY <= petRect.bottom
      ) {
        setDraggingFood(false)
        setFoodPos({ x: 50, y: 82 })
        darMordida()
      }
    } else if (modo === 'banhar' && e.buttons > 0) {
      setScrubPos({ x: xPct, y: yPct })
      const petRect = petZoneRef.current?.getBoundingClientRect()
      if (
        petRect &&
        e.clientX >= petRect.left - 20 &&
        e.clientX <= petRect.right + 20 &&
        e.clientY >= petRect.top - 20 &&
        e.clientY <= petRect.bottom + 20
      ) {
        const now = performance.now()
        const dx = Math.abs(e.clientX - lastScrubRef.current.x)
        const dy = Math.abs(e.clientY - lastScrubRef.current.y)
        if (dx + dy > 16 && now - lastScrubRef.current.ts > 90) {
          lastScrubRef.current = { x: e.clientX, y: e.clientY, ts: now }
          setProgresso((p) => Math.min(100, p + 9))
          spawnFx('🫧', xPct, yPct)
        }
      }
    }
  }

  const reacaoAtual =
    progresso >= 100
      ? 'feliz'
      : modo === 'alimentar'
        ? mastigando
          ? 'comendo'
          : 'fome'
        : modo === 'banhar'
          ? 'banho'
          : 'brincando'

  const titulo =
    modo === 'alimentar'
      ? `🍖 Leve ${comidaSel.nome} até a boca de ${criatura.nome}!`
      : modo === 'banhar'
        ? `🛁 Esfregue a esponja em ${criatura.nome} até brilhar!`
        : `🎮 Toque na bolinha para brincar com ${criatura.nome} (${acertos}/5)!`

  return (
    <div
      className="t2-ativ-overlay"
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerUp={() => {
        setDraggingFood(false)
        setFoodPos({ x: 50, y: 82 })
      }}
    >
      <div className="t2-ativ-top">
        <div className="t2-ativ-title">{titulo}</div>
        <button className="t2-qa-close" onClick={onCancelar} aria-label="Sair da atividade">
          ✕
        </button>
      </div>

      <div className="t2-ativ-progress-track">
        <div className="t2-ativ-progress-fill" style={{ width: `${progresso}%` }} />
      </div>

      {/* Partículas da atividade */}
      <div className="t2-particles" aria-hidden="true">
        {fxList.map((f) => (
          <span key={f.id} className="t2-particle" style={{ left: `${f.x}%`, top: `${f.y}%`, bottom: 'auto' }}>
            {f.emoji}
          </span>
        ))}
      </div>

      {/* Pet central na atividade */}
      <div
        ref={petZoneRef}
        className={`t2-ativ-pet-zone ${mastigando ? 'is-chomp' : ''}`}
        onPointerDown={(e) => {
          if (modo === 'banhar') {
            setProgresso((p) => Math.min(100, p + 8))
            spawnFx('🫧', 50, 45)
          }
        }}
      >
        <TamaSprite6x criaturaId={pet.criaturaId} reacao={reacaoAtual} size={210} active />
        {modo === 'banhar' && progresso < 100 && (
          <div className="t2-dirt-overlay" style={{ opacity: Math.max(0, (100 - progresso) / 100) }}>
            <span>💩</span>
            <span>💨</span>
          </div>
        )}
      </div>

      {/* Controles específicos por atividade */}
      {modo === 'alimentar' && (
        <>
          <div
            className={`t2-drag-food ${draggingFood ? 'is-dragging' : ''}`}
            style={{ left: `${foodPos.x}%`, top: `${foodPos.y}%` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId)
              setDraggingFood(true)
            }}
            title="Arraste até a boca do bichinho!"
          >
            {comidaSel.emoji}
          </div>
          <div className="t2-food-tray">
            {COMIDAS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`t2-food-pill ${comidaSel.id === c.id ? 'is-on' : ''}`}
                onClick={() => setComidaSel(c)}
              >
                {c.emoji} {c.nome}
              </button>
            ))}
          </div>
        </>
      )}

      {modo === 'banhar' && (
        <div
          className="t2-sponge-cursor"
          style={{ left: `${scrubPos.x}%`, top: `${scrubPos.y}%` }}
          aria-hidden="true"
        >
          🧽
        </div>
      )}

      {modo === 'brincar' && progresso < 100 && (
        <button
          type="button"
          className="t2-bounce-ball"
          style={{ left: `${ballPos.x}%`, top: `${ballPos.y}%` }}
          onPointerDown={acertarBolinha}
          aria-label="Rebater bolinha"
        >
          ⚽
        </button>
      )}

      <div className="t2-ativ-hint">
        {modo === 'alimentar' && 'Arraste a comida até a boca • Teclado/Gamepad: Espaço ou A'}
        {modo === 'banhar' && 'Segure e esfregue em cima do pet • Teclado/Gamepad: Espaço ou A'}
        {modo === 'brincar' && 'Clique/toque na bolinha 5x • Teclado/Gamepad: Espaço ou A'}
      </div>
    </div>
  )
}
