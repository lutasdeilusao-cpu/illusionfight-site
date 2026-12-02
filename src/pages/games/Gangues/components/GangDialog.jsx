import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { sfx } from '../../../../lib/sfx'
import GanguesRetratoImg from './GanguesRetratoImg'
import useGanguesTeclado from '../hooks/useGanguesTeclado'

const TYPE_SPEED = 20

/* Diálogo padrão do jogo: cabeça grande animada com o balão de fala saindo
   dela. `speaker`/`sub` = quem fala; `retrato` = PNG da cabeça (sem ele, a
   inicial no mesmo círculo). */
export default function GangDialog({ lines = [], speaker, sub, retrato, onFinish, onSkip }) {
  const { t } = useLanguage()
  const [lineIndex, setLineIndex] = useState(0)
  const [charIndex, setCharIndex] = useState(0)
  const [typing, setTyping] = useState(true)
  const line = lines[lineIndex] || ''
  const isLast = lineIndex + 1 >= lines.length
  const nome = speaker || t('games.gangues.dialogo.voz')

  useEffect(() => { setCharIndex(0); setTyping(true) }, [lineIndex])

  useEffect(() => {
    if (!typing || charIndex >= line.length) { if (charIndex >= line.length) setTyping(false); return }
    const timer = setTimeout(() => setCharIndex(i => i + 1), TYPE_SPEED)
    return () => clearTimeout(timer)
  }, [charIndex, typing, line])

  const advance = useCallback(() => {
    sfx.click()
    if (typing) { setCharIndex(line.length); setTyping(false); return }
    if (isLast) { onFinish?.(); return }
    setLineIndex(i => i + 1)
  }, [typing, line, isLast, onFinish])

  const skip = useCallback((event) => {
    event.stopPropagation()
    sfx.click()
    onSkip?.()
  }, [onSkip])

  useGanguesTeclado({ enter: () => advance(), espaco: () => advance(), e: () => advance(), w: () => {}, a: () => {}, s: () => {}, d: () => {}, escape: () => { sfx.click(); onSkip ? onSkip() : onFinish?.() } }, lines.length > 0, 2)

  if (!lines.length) return null

  return (
    <motion.div className="gang-dlg-overlay gang-brickwall-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={advance}>
      <div className="gang-dlg-stage" onClick={event => event.stopPropagation()}>
        <motion.div
          className={`gang-dlg-portrait${typing ? ' gang-dlg-portrait--falando' : ''}`}
          initial={{ opacity: 0, scale: .5, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 15 }}
        >
          <span className="gang-dlg-portrait-idle">
            <GanguesRetratoImg src={retrato} fallback={<b aria-hidden="true">{nome[0]}</b>} />
          </span>
        </motion.div>

        <motion.div className="gang-dlg-bubble" initial={{ opacity: 0, scale: .85, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: .1 }}>
          <span className="gang-dlg-bubble-tail" aria-hidden="true" />
          <span className="gang-dlg-bubble-name">
            {nome}{sub ? <em> · {sub}</em> : null}
          </span>
          <p className="gang-dlg-bubble-text">
            {line.slice(0, charIndex)}
            {typing && <motion.span className="gang-dlg-cursor" animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity, repeatType: 'reverse' }}>▌</motion.span>}
          </p>
          <div className="gang-dlg-footer">
            <span className="gang-dlg-dots">{lines.map((_, index) => <i key={index} className={index === lineIndex ? 'gang-dlg-dot gang-dlg-dot--active' : 'gang-dlg-dot'} />)}</span>
            <button className="gang-dlg-next" data-nav-inicio="" onClick={advance}>
              {typing ? '▸▸' : isLast ? t('games.gangues.dialogo.fechar') : t('games.gangues.dialogo.proximo')}
            </button>
          </div>
        </motion.div>

        {/* Pular: botão de verdade embaixo do balão. */}
        <button className="gang-dlg-skip" onClick={skip}>{t('games.gangues.dialogo.pular')}</button>
      </div>
    </motion.div>
  )
}
