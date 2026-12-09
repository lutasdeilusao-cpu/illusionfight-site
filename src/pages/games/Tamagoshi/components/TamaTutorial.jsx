import { useEffect, useRef } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { useTamaInput } from './useTamaInput'
import { trackTama } from '../engine/tamaAnalytics'
import { sfx } from '../sfx'

const DEMOS = {
  santuario: '🐾 → ❤️',
  casa: '🏠 → 🛋️',
  passear: '🌳 → 🎁',
  alimentar: '🍖 → 🐾',
  banhar: '🧽 ↔ 🐾',
  brincar: '🐾 ↔ ⚽',
  mercado: '🪙 → 🎒',
  minigames: '🕹️ → 🪙',
  checkin: '📅 → 🎁',
}

export default function TamaTutorial({ lesson, onDismiss }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  const { focusIndex, inputMode } = useTamaInput({
    itemCount: 3,
    keyboardEnabled: false,
    onSelect: (index) => onDismiss(index === 2),
    onCancel: () => onDismiss(false),
  })

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    sfx.abrirPainel()
    trackTama('tutorial_begin', { licao: lesson })
    return () => node.close()
  }, [lesson])

  useEffect(() => {
    if (inputMode === 'gamepad') dialog.current.querySelectorAll('button')[focusIndex]?.focus()
  }, [focusIndex, inputMode])

  return (
    <dialog
      ref={dialog}
      className="t2-tutorial"
      aria-labelledby="t2-tutorial-title"
      aria-describedby="t2-tutorial-body"
      onCancel={(event) => {
        event.preventDefault()
        onDismiss(false)
      }}
    >
      <div className="t2-tutorial-demo" aria-hidden="true">{DEMOS[lesson]}</div>
      <h2 id="t2-tutorial-title">{t(`tama.tutorial.${lesson}.title`)}</h2>
      <p id="t2-tutorial-body">{t(`tama.tutorial.${lesson}.body`)}</p>
      <div className="t2-tutorial-actions">
        <button type="button" className="t2-btn-primary" onClick={() => onDismiss(false)}>
          {t('tama.tutorial.continue')}
        </button>
        <button type="button" className="t2-btn-ghost" onClick={() => onDismiss(false)}>
          {t('tama.tutorial.skip')}
        </button>
        <button type="button" className="t2-btn-ghost" onClick={() => onDismiss(true)}>
          {t('tama.tutorial.skipAll')}
        </button>
      </div>
    </dialog>
  )
}
