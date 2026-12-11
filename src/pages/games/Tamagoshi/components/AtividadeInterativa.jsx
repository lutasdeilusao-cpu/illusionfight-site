import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { getCriaturaById } from '../data/tama2Catalog'
import { getItemMercado, MERCADO_ITENS } from '../data/tama2Economy'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import TamaSprite6x from './TamaSprite6x'

const COMIDA_BASICA = { id: 'petisco', emoji: '🍖', basica: true }

export default function AtividadeInterativa({ modo, pet, itemId, onConcluir, onCancelar }) {
  const { t } = useLanguage()
  const inventario = useTama2Store((s) => s.inventario)
  const criatura = getCriaturaById(pet.criaturaId)
  const petNome = pet.apelido || criatura.nome
  const stageRef = useRef(null)
  const petZoneRef = useRef(null)

  const comidasDisponiveis = [
    COMIDA_BASICA,
    ...MERCADO_ITENS.filter((i) => i.categoria === 'comida' && (inventario?.[i.id] || 0) > 0).map(
      (i) => ({ id: i.id, emoji: i.emoji, qty: inventario[i.id], basica: false })
    ),
  ]

  const [progresso, setProgresso] = useState(0)
  const [fxList, setFxList] = useState([])
  const [mastigando, setMastigando] = useState(false)

  const [comidaSel, setComidaSel] = useState(() => comidasDisponiveis.find((comida) => comida.id === itemId) || COMIDA_BASICA)
  const itemAtivo = getItemMercado(modo === 'alimentar' ? comidaSel.id : itemId)
  const [draggingFood, setDraggingFood] = useState(false)
  const [foodPos, setFoodPos] = useState({ x: 50, y: 82 })

  const [scrubPos, setScrubPos] = useState({ x: 50, y: 50 })
  const lastScrubRef = useRef({ x: 0, y: 0, ts: 0 })

  const [ballPos, setBallPos] = useState({ x: 25, y: 35 })
  const [acertos, setAcertos] = useState(0)

  const spawnFx = (emoji, xPct = 50, yPct = 45) => {
    const id = Date.now() + Math.random()
    setFxList((list) => [...list.slice(-8), { id, emoji, x: xPct, y: yPct }])
    setTimeout(() => {
      setFxList((list) => list.filter((item) => item.id !== id))
    }, 900)
  }

  useEffect(() => {
    if (progresso >= 100) {
      const timer = setTimeout(
        () => onConcluir(modo, { itemId: modo === 'alimentar' ? comidaSel.id : itemId }),
        520
      )
      return () => clearTimeout(timer)
    }
  }, [progresso, modo, comidaSel, itemId, onConcluir])

  useEffect(() => {
    if (modo !== 'brincar' || progresso >= 100) return
    const id = setInterval(() => {
      setBallPos({ x: 16 + Math.random() * 68, y: 20 + Math.random() * 48 })
    }, itemAtivo?.intervalo ? itemAtivo.intervalo * 1000 : 1450)
    return () => clearInterval(id)
  }, [modo, progresso, itemAtivo])

  const darMordida = () => {
    if (comidaSel.id === 'nectar_ancestral' || comidaSel.id === 'soneca_dourada') sfx.beber()
    else sfx.comer()
    platform.haptics.impact('medium')
    setMastigando(true)
    spawnFx(comidaSel.emoji, 50, 42)
    spawnFx('😋', 56, 34)
    setProgresso((p) => Math.min(100, p + (itemAtivo?.passo || 34)))
    setTimeout(() => setMastigando(false), 450)
  }

  const acertarBolinha = () => {
    sfx.brincar()
    platform.haptics.impact('light')
    const prox = acertos + 1
    setAcertos(prox)
    spawnFx('⭐', ballPos.x, ballPos.y)
    spawnFx('✨', 50, 40)
    setProgresso(Math.min(100, prox * (itemAtivo?.passo || 20)))
    setBallPos({ x: 16 + Math.random() * 68, y: 20 + Math.random() * 48 })
  }

  useEffect(() => {
    const avancarTeclado = () => {
      if (progresso >= 100) return
      if (modo === 'alimentar') {
        darMordida()
      } else if (modo === 'banhar') {
        sfx.banho()
        platform.haptics.impact('light')
        setProgresso((p) => Math.min(100, p + (itemAtivo?.esfrega || 14)))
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
        if (aDown && !prevA) avancarTeclado()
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
  }, [modo, progresso, onCancelar, comidaSel, acertos, ballPos])

  const handlePointerMove = (e) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    const xPct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100))
    const yPct = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100))

    if (modo === 'alimentar' && draggingFood) {
      setFoodPos({ x: xPct, y: yPct })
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
          sfx.banho()
          platform.haptics.impact('light')
          setProgresso((p) => Math.min(100, p + (itemAtivo?.esfrega || 9)))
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

  const nomeComidaSel = comidaSel.basica
    ? t('tama.comidas.petisco')
    : t(`tama.mercado.itens.${comidaSel.id}.nome`)

  const titulo =
    modo === 'alimentar'
      ? t('tama.atividade.tituloAlimentar', { comida: nomeComidaSel, nome: petNome })
      : modo === 'banhar'
        ? t('tama.atividade.tituloBanhar', { nome: petNome })
        : t('tama.atividade.tituloBrincar', { nome: petNome, acertos })

  const dicaKey =
    modo === 'alimentar'
      ? platform.features.showPointerHints ? 'dicaAlimentarFull' : 'dicaAlimentarTouch'
      : modo === 'banhar'
        ? platform.features.showPointerHints ? 'dicaBanharFull' : 'dicaBanharTouch'
        : platform.features.showPointerHints ? 'dicaBrincarFull' : 'dicaBrincarTouch'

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
        <button className="t2-qa-close" onClick={onCancelar} aria-label={t('tama.atividade.sairAria')}>
          ✕
        </button>
      </div>

      <div className="t2-ativ-progress-track">
        <div className="t2-ativ-progress-fill" style={{ width: `${progresso}%` }} />
      </div>

      <div className="t2-particles" aria-hidden="true">
        {fxList.map((f) => (
          <span key={f.id} className="t2-particle t2-particle-xy" style={{ left: `${f.x}%`, top: `${f.y}%` }}>
            {f.emoji}
          </span>
        ))}
      </div>

      <div
        ref={petZoneRef}
        className={`t2-ativ-pet-zone ${mastigando ? 'is-chomp' : ''}`}
        onPointerDown={() => {
          if (modo === 'banhar') {
            sfx.banho()
            platform.haptics.impact('light')
            setProgresso((p) => Math.min(100, p + (itemAtivo?.esfrega || 8)))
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

      {modo === 'alimentar' && (
        <>
          <div
            className={`t2-drag-food ${draggingFood ? 'is-dragging' : ''}`}
            style={{ left: `${foodPos.x}%`, top: `${foodPos.y}%` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId)
              sfx.drag()
              setDraggingFood(true)
            }}
            title={t('tama.atividade.arrastarTitle')}
          >
            {comidaSel.emoji}
          </div>
          <div className="t2-food-tray">
            {comidasDisponiveis.map((c) => {
              const label = c.basica
                ? t('tama.comidas.petisco')
                : `${t(`tama.mercado.itens.${c.id}.nome`)} ×${c.qty}`
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`t2-food-pill ${comidaSel.id === c.id ? 'is-on' : ''}`}
                  onClick={() => {
                    sfx.clique()
                    setComidaSel(c)
                  }}
                >
                  {c.emoji} {label}
                </button>
              )
            })}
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
          aria-label={t('tama.atividade.rebaterAria')}
        >
          ⚽
        </button>
      )}

      <div className="t2-ativ-hint">{t(`tama.atividade.${dicaKey}`)}</div>
    </div>
  )
}
