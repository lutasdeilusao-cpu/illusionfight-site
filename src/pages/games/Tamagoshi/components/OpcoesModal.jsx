import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { REACOES_GRID } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'

const SPEEDS = [
  { val: 1, label: '1x Normal' },
  { val: 10, label: '10x Rápido' },
  { val: 60, label: '60x Ágil' },
  { val: 300, label: '300x Turbo' },
]

const PERIODOS = [
  { val: 'auto', label: '🕒 Auto' },
  { val: 'dia', label: '☀️ Dia' },
  { val: 'tarde', label: '🌅 Tarde' },
  { val: 'noite', label: '🌙 Noite' },
]

export default function OpcoesModal() {
  const navigate = useNavigate()
  const [aba, setAba] = useState('jogo') // 'jogo' | 'acelerado'
  const {
    qaOpen,
    setQaOpen,
    soundEnabled,
    toggleSound,
    timeScale,
    setTimeScale,
    forcedTimeOfDay,
    setForcedTimeOfDay,
    forcarReacao,
    dispararBanter,
    drenarBarras,
    encherTudo,
    subirAmizade,
    sortearTresPets,
    setScreen,
    resetarMissoes,
  } = useTama2Store()

  // Permite fechar o modal de Opções com Esc (Teclado) ou B / Start (Gamepad)
  useEffect(() => {
    if (!qaOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'h') {
        e.preventDefault()
        setQaOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)

    let rafId = 0
    let prevB = true
    let prevStart = true
    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      const pad = Array.from(pads || []).find(Boolean)
      if (pad) {
        const bDown = Boolean(pad.buttons?.[1]?.pressed)
        const sDown = Boolean(pad.buttons?.[9]?.pressed)
        if ((bDown && !prevB) || (sDown && !prevStart)) {
          setQaOpen(false)
          return
        }
        prevB = bDown
        prevStart = sDown
      }
      rafId = requestAnimationFrame(poll)
    }
    rafId = requestAnimationFrame(poll)

    return () => {
      window.removeEventListener('keydown', onKey)
      cancelAnimationFrame(rafId)
    }
  }, [qaOpen, setQaOpen])

  if (!qaOpen) return null

  return (
    <div className="t2-qa-backdrop" onClick={() => setQaOpen(false)}>
      <div className="t2-qa-panel" onClick={(e) => e.stopPropagation()}>
        <div className="t2-qa-header">
          <div>
            <strong>⚙️ Opções do Jogo</strong>
            <span className="t2-qa-sub">Áudio, clima, controles e Modo Acelerado</span>
          </div>
          <button className="t2-qa-close" onClick={() => setQaOpen(false)} aria-label="Fechar">
            ✕
          </button>
        </div>

        <div className="t2-opt-tabs">
          <button
            className={`t2-opt-tab ${aba === 'jogo' ? 'is-on' : ''}`}
            onClick={() => setAba('jogo')}
          >
            🎮 Jogo
          </button>
          <button
            className={`t2-opt-tab ${aba === 'acelerado' ? 'is-on' : ''}`}
            onClick={() => setAba('acelerado')}
          >
            ⚡ Modo Acelerado
          </button>
        </div>

        {aba === 'jogo' ? (
          <>
            <div className="t2-qa-section">
              <label>Áudio & Efeitos</label>
              <button
                className={`t2-qa-btn ${soundEnabled ? 'is-ok' : ''}`}
                style={{ width: '100%' }}
                onClick={toggleSound}
              >
                {soundEnabled ? '🔊 Som Ligado' : '🔇 Som Mutado'}
              </button>
            </div>

            <div className="t2-qa-section">
              <label>Horário do Santuário</label>
              <div className="t2-qa-grid-4">
                {PERIODOS.map((p) => (
                  <button
                    key={p.val}
                    className={`t2-qa-btn ${forcedTimeOfDay === p.val ? 'is-on' : ''}`}
                    onClick={() => setForcedTimeOfDay(p.val)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>Navegação</label>
              <div className="t2-qa-grid-2">
                <button
                  className="t2-qa-btn"
                  onClick={() => {
                    setScreen('titulo')
                    setQaOpen(false)
                  }}
                >
                  🏠 Tela Inicial
                </button>
                <button
                  className="t2-qa-btn"
                  onClick={() => {
                    setScreen('selecao')
                    setQaOpen(false)
                  }}
                >
                  🐾 Trocar Grupo
                </button>
                <button
                  className="t2-qa-btn is-warn"
                  style={{ gridColumn: '1 / -1' }}
                  onClick={() => {
                    setQaOpen(false)
                    navigate('/games')
                  }}
                >
                  🚪 Sair para LDI Games
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="t2-qa-section">
              <label>Velocidade do Tempo</label>
              <div className="t2-qa-grid-4">
                {SPEEDS.map((s) => (
                  <button
                    key={s.val}
                    className={`t2-qa-btn ${timeScale === s.val ? 'is-on' : ''}`}
                    onClick={() => setTimeScale(s.val)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>Testar as 6 Reações do Sprite Ativo</label>
              <div className="t2-qa-grid-3">
                {Object.entries(REACOES_GRID).map(([key, info]) => (
                  <button key={key} className="t2-qa-btn" onClick={() => forcarReacao(key)}>
                    {info.emoji} {info.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>Ações Rápidas</label>
              <div className="t2-qa-grid-2">
                <button className="t2-qa-btn" onClick={dispararBanter}>
                  🗣️ Conversa entre Pets
                </button>
                <button className="t2-qa-btn" onClick={subirAmizade}>
                  ❤️ +1 Nível Amizade
                </button>
                <button className="t2-qa-btn is-warn" onClick={drenarBarras}>
                  ⚠️ Drenar Barras
                </button>
                <button className="t2-qa-btn is-ok" onClick={encherTudo}>
                  ✨ Encher Tudo (100%)
                </button>
                <button
                  className="t2-qa-btn"
                  onClick={() => {
                    sortearTresPets()
                    setQaOpen(false)
                  }}
                >
                  🎲 Sortear 3 Pets
                </button>
                <button className="t2-qa-btn" onClick={resetarMissoes}>
                  🎯 Resetar Missões
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
