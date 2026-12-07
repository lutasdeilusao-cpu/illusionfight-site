import { useNavigate } from 'react-router-dom'
import bgTitulo from '../arte/titulo-tama.webp'
import { useTama2Store } from '../store/useTama2Store'
import TamaSprite6x from '../components/TamaSprite6x'
import { useTamaInput } from '../components/useTamaInput'

export default function Titulo2() {
  const navigate = useNavigate()
  const { pets, setScreen, setQaOpen, qaOpen } = useTama2Store()
  const temSave = pets.length > 0

  const menuItems = [
    ...(temSave
      ? [{ id: 'continuar', emoji: '▶', label: `Continuar (${pets.length} ${pets.length === 1 ? 'pet' : 'pets'})`, primary: true }]
      : []),
    { id: 'novo', emoji: '✨', label: temSave ? 'Trocar / Adotar Bichinhos' : 'Novo Jogo', primary: !temSave },
    { id: 'opcoes', emoji: '⚙️', label: 'Opções' },
    { id: 'sair', emoji: '🚪', label: 'Sair para LDI Games' },
  ]

  const executarMenu = (id) => {
    if (id === 'continuar') setScreen('santuario')
    else if (id === 'novo') setScreen('selecao')
    else if (id === 'opcoes') setQaOpen(true)
    else if (id === 'sair') navigate('/games')
  }

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: menuItems.length,
    onSelect: (idx) => {
      const item = menuItems[idx]
      if (item) executarMenu(item.id)
    },
    onToggleQa: () => setQaOpen(!qaOpen),
    enabled: !qaOpen,
  })

  // Mostra os pets salvos ou um trio simpático de boas-vindas
  const previewIds = temSave ? pets.map((p) => p.criaturaId) : [8, 4, 10]

  return (
    <div className="t2-titulo" style={{ backgroundImage: `url(${bgTitulo})` }}>
      <div className="t2-titulo-overlay" />

      <div className="t2-titulo-content">
        <div className="t2-logo-wrap">
          <span className="t2-logo-eyebrow">LUTAS DE ILUSÃO</span>
          <h1 className="t2-logo-title">LDI TAMA</h1>
          <p className="t2-logo-sub">Santuário de Companheiros Virtuais</p>
        </div>

        <div className="t2-titulo-pets" aria-hidden="true">
          {previewIds.map((id, i) => (
            <TamaSprite6x
              key={`${id}-${i}`}
              criaturaId={id}
              reacao={i === 1 ? 'brincando' : 'feliz'}
              size={i === 1 ? 132 : 104}
              active={i === 1}
            />
          ))}
        </div>

        <nav className="t2-titulo-menu" aria-label="Menu principal">
          {menuItems.map((item, idx) => {
            const focused = inputMode !== 'pointer' && focusIndex === idx
            return (
              <button
                key={item.id}
                type="button"
                className={`t2-menu-btn ${item.primary ? 'is-primary' : ''} ${focused ? 'is-focused' : ''}`}
                onClick={() => executarMenu(item.id)}
              >
                <span className="t2-menu-emoji">{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="t2-titulo-footer">
          {gamepadName && <span className="t2-pad-badge">🎮 Gamepad conectado</span>}
          <span className="t2-titulo-hint">🖱️ Mouse/Toque • ⌨️ Setas + Enter • 🎮 D-Pad + A</span>
        </div>
      </div>
    </div>
  )
}
