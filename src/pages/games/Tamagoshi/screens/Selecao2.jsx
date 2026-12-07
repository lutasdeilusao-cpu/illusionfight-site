import { TAMA2_CRIATURAS } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import TamaSprite6x from '../components/TamaSprite6x'
import { useTamaInput } from '../components/useTamaInput'

const RESP_LABEL = [
  { texto: 'Escolha de 1 a 3 bichinhos para começar!', cls: 'is-0' },
  { texto: '1 bichinho • Ritmo Tranquilo', cls: 'is-1' },
  { texto: '2 bichinhos • Agito em Dobro (eles conversam entre si!)', cls: 'is-2' },
  { texto: '3 bichinhos • Caos Fofo! (Alta responsabilidade)', cls: 'is-3' },
]

export default function Selecao2() {
  const { pets, adotarPet, removerPet, setScreen, sortearTresPets, toggleQa } = useTama2Store()

  const handleToggleCriatura = (criaturaId) => {
    const jaTem = pets.find((p) => p.criaturaId === criaturaId)
    if (jaTem) {
      removerPet(jaTem.uid)
    } else if (pets.length < 3) {
      adotarPet(criaturaId)
    }
  }

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: TAMA2_CRIATURAS.length,
    onSelect: (idx) => {
      const c = TAMA2_CRIATURAS[idx]
      if (c) handleToggleCriatura(c.id)
    },
    onCancel: () => {
      if (pets.length > 0) setScreen('santuario')
    },
    onToggleQa: toggleQa,
    enabled: true,
  })

  const resp = RESP_LABEL[pets.length] || RESP_LABEL[3]

  return (
    <div className="t2-selecao">
      <header className="t2-sel-header">
        <div className="t2-sel-title-wrap">
          <span className="t2-badge-v2">LDI TAMA 2.0</span>
          <h1>Escolha seus Bichinhos</h1>
          <p className={`t2-resp-pill ${resp.cls}`}>{resp.texto}</p>
        </div>

        <div className="t2-sel-actions">
          {gamepadName && <span className="t2-pad-badge">🎮 Gamepad ativo</span>}
          <button className="t2-btn-ghost" onClick={() => setScreen('titulo')}>
            ← Início
          </button>
          <button className="t2-btn-ghost" onClick={sortearTresPets}>
            🎲 Sortear 3
          </button>
          <button className="t2-btn-icon" onClick={toggleQa} title="Opções">
            ⚙️
          </button>
          {pets.length > 0 && (
            <button className="t2-btn-primary" onClick={() => setScreen('santuario')}>
              Ir pro Santuário ({pets.length}/3) →
            </button>
          )}
        </div>
      </header>

      <div className="t2-sel-grid">
        {TAMA2_CRIATURAS.map((c, idx) => {
          const adotado = pets.some((p) => p.criaturaId === c.id)
          const bloqueado = !adotado && pets.length >= 3
          const focused = inputMode !== 'pointer' && focusIndex === idx

          return (
            <button
              key={c.id}
              type="button"
              className={`t2-pet-card ${adotado ? 'is-selected' : ''} ${bloqueado ? 'is-full' : ''} ${focused ? 'is-focused' : ''}`}
              style={{ '--pet-color': c.cor }}
              onClick={() => handleToggleCriatura(c.id)}
              disabled={bloqueado}
            >
              <div className="t2-card-top">
                <span className="t2-card-rarity">{c.raridade}</span>
                {adotado && <span className="t2-card-check">✓ No Grupo</span>}
              </div>

              <div className="t2-card-sprite">
                <TamaSprite6x criaturaId={c.id} reacao={adotado ? 'brincando' : 'feliz'} size={116} />
              </div>

              <div className="t2-card-info">
                <strong>
                  {c.emoji} {c.nome}
                </strong>
                <span className="t2-card-type">{c.tipo}</span>
                <p>{c.tagline}</p>
              </div>
            </button>
          )
        })}
      </div>

      {pets.length > 0 && (
        <div className="t2-sel-bottom-cta">
          <button className="t2-btn-primary" style={{ width: '100%', maxWidth: 360, padding: '14px 20px', fontSize: '1rem' }} onClick={() => setScreen('santuario')}>
            ▶ Ir pro Santuário ({pets.length}/3)
          </button>
        </div>
      )}

      <footer className="t2-input-hint">
        <span>🖱️ Clique/Toque</span>
        <span>⌨️ Setas/WASD + Enter</span>
        <span>🎮 D-Pad + A (B voltar)</span>
      </footer>
    </div>
  )
}
