import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { sfx } from '../../../../lib/sfx'
import { getGanguesNpcPortrait } from '../data/ganguesNpcPortraits.js'
import GanguesRetratoImg from './GanguesRetratoImg'
import useGanguesTeclado from '../hooks/useGanguesTeclado'

/* Dica do Nego Véio: o componente único de todo tutorial contextual.
   Overlay que pausa (o scrim bloqueia o toque no que está atrás), cartão no
   centro e o mesmo `.gang-dlg-skip` do GangDialog pra pular. Vai por portal
   pro <body> pra não ficar preso no stacking context de outro modal. */
export default function GangTip({ text, isLast, nextLabel, onNext, onSkip }) {
  const { t } = useLanguage()
  const advance = () => { sfx.click(); onNext?.() }
  const skip = (event) => { event.stopPropagation(); sfx.click(); onSkip?.() }

  // Fica na frente de tudo: Enter/Espaço/E avançam ela antes de qualquer tela de trás; Esc pula.
  // w/a/s/d engolidas: o boneco não anda por trás da dica.
  useGanguesTeclado({ enter: () => advance(), espaco: () => advance(), e: () => advance(), escape: () => { sfx.click(); onSkip?.() }, w: () => {}, a: () => {}, s: () => {}, d: () => {} }, true, 2)
  return createPortal(
    <motion.div
      className="gang-tip-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={advance}
    >
      <div className="gang-tip-card" onClick={event => event.stopPropagation()}>
        {/* a cabeça do Nego Véio: a dica é a voz dele */}
        <span className="gang-tip-portrait">
          <GanguesRetratoImg src={getGanguesNpcPortrait('nego_veio')} fallback={<b aria-hidden="true">N</b>} />
        </span>
        <p className="gang-tip-text">{text}</p>
        <button className="gang-tip-next" data-nav-inicio="" onClick={advance}>
          {nextLabel || (isLast ? t('games.gangues.dialogo.fechar') : t('games.gangues.dialogo.proximo'))}
        </button>
      </div>
      <button className="gang-dlg-skip" onClick={skip}>{t('games.gangues.dialogo.pular')}</button>
    </motion.div>,
    document.body
  )
}
