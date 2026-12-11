import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import bgTitulo from '../arte/titulo-tama.webp'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import TamaSprite6x from '../components/TamaSprite6x'
import { rotuloSavesTama } from '../components/tamaSavesTextos'
import { TamaSavesPanel } from '../components/TamaSavesPanel'
import { useTamaInput } from '../components/useTamaInput'

export default function Titulo2() {
  const navigate = useNavigate()
  const { t, locale } = useLanguage()
  const [savesAberto, setSavesAberto] = useState(false)
  const { pets, setScreen, setQaOpen, qaOpen, creditosOpen, setCreditosOpen } = useTama2Store()
  const temSave = pets.length > 0
  const petWord = pets.length === 1 ? t('tama.titulo.petSingular') : t('tama.titulo.petPlural')

  const menuItems = [
    ...(temSave
      ? [{ id: 'continuar', emoji: '▶', label: t('tama.titulo.continuar', { count: pets.length, petWord }), primary: true }]
      : []),
    {
      id: 'novo',
      emoji: '✨',
      label: temSave ? t('tama.titulo.trocarAdotar') : t('tama.titulo.novoJogo'),
      primary: !temSave,
    },
    ...(import.meta.env.VITE_ENABLE_TAMA_CLOUD === 'true'
      ? [{ id: 'saves', label: rotuloSavesTama(locale) }]
      : []),
    { id: 'opcoes', emoji: '⚙️', label: t('tama.titulo.opcoes') },
    { id: 'creditos', emoji: '📜', label: t('tama.titulo.creditos') },
    ...(platform.features.showExitToPortal
      ? [{ id: 'sair', emoji: '🚪', label: t('tama.titulo.sairPortal') }]
      : []),
  ]

  const executarMenu = (id) => {
    sfx.confirmar()
    platform.haptics.impact('light')
    if (id === 'continuar') setScreen('santuario')
    else if (id === 'novo') setScreen('selecao')
    else if (id === 'saves') setSavesAberto(true)
    else if (id === 'opcoes') setQaOpen(true)
    else if (id === 'creditos') setCreditosOpen(true)
    else if (id === 'sair' && platform.features.showExitToPortal) navigate('/games')
  }

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: menuItems.length,
    onSelect: (idx) => {
      const item = menuItems[idx]
      if (item) executarMenu(item.id)
    },
    onToggleQa: () => setQaOpen(!qaOpen),
    enabled: !qaOpen && !creditosOpen && !savesAberto,
  })

  const previewIds = temSave ? pets.map((p) => p.criaturaId) : [8, 4, 10]

  return (
    <div className="t2-titulo" style={{ backgroundImage: `url(${bgTitulo})` }}>
      <div className="t2-titulo-overlay" />
      {savesAberto && <TamaSavesPanel onClose={() => setSavesAberto(false)} />}

      <div className="t2-titulo-content">
        <div className="t2-logo-wrap">
          <span className="t2-logo-eyebrow">{t('tama.brand.eyebrow')}</span>
          <h1 className="t2-logo-title">{t('tama.brand.title')}</h1>
          <p className="t2-logo-sub">{t('tama.brand.subtitle')}</p>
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

        <nav className="t2-titulo-menu" aria-label={t('tama.titulo.menuAria')}>
          {menuItems.map((item, idx) => {
            const focused = inputMode !== 'pointer' && focusIndex === idx
            return (
              <button
                key={item.id}
                type="button"
                className={`t2-menu-btn ${item.primary ? 'is-primary' : ''} ${focused ? 'is-focused' : ''}`}
                onClick={() => executarMenu(item.id)}
              >
                {platform.features.showPointerHints && (
                  <span className="t2-menu-emoji" aria-hidden="true">{item.emoji}</span>
                )}
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {(gamepadName || platform.features.showPointerHints) && (
          <div className="t2-titulo-footer">
            {gamepadName && <span className="t2-pad-badge">{t('tama.titulo.gamepadConectado')}</span>}
            {platform.features.showPointerHints && (
              <span className="t2-titulo-hint">{t('tama.titulo.dicaControles')}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
