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

export default function QaHudModal() {
  const {
    qaOpen,
    setQaOpen,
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

  if (!qaOpen) return null

  return (
    <div className="t2-qa-backdrop" onClick={() => setQaOpen(false)}>
      <div className="t2-qa-panel" onClick={(e) => e.stopPropagation()}>
        <div className="t2-qa-header">
          <div>
            <strong>⚡ HUD de Teste & Modo Acelerado</strong>
            <span className="t2-qa-sub">Teste todas as reações, cenários e 3 pets na hora</span>
          </div>
          <button className="t2-qa-close" onClick={() => setQaOpen(false)} aria-label="Fechar">
            ✕
          </button>
        </div>

        <div className="t2-qa-section">
          <label>Velocidade do Tempo (Modo Acelerado)</label>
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
          <label>Cenário (Ciclo Dia / Tarde / Noite)</label>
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
          <label>Eventos & Grupo</label>
          <div className="t2-qa-grid-2">
            <button className="t2-qa-btn" onClick={dispararBanter}>
              🗣️ Conversa entre Pets
            </button>
            <button className="t2-qa-btn" onClick={subirAmizade}>
              ❤️ +1 Nível Amizade
            </button>
            <button className="t2-qa-btn is-warn" onClick={drenarBarras}>
              ⚠️ Drenar Barras (Crítico)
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
            <button
              className="t2-qa-btn"
              onClick={() => {
                setScreen('selecao')
                setQaOpen(false)
              }}
            >
              ➕ Abrir Seleção (10 Pets)
            </button>
            <button className="t2-qa-btn" onClick={resetarMissoes}>
              🎯 Resetar Missões
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
