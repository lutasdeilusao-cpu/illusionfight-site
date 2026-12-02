import { forwardRef } from 'react'
import { motion } from 'framer-motion'

// Registro da luta, embaixo do palco: só o resultado. Mensagem de sistema
// (item, cura, passiva, status) e uma linha por golpe — quem → em quem,
// talento, dano.
const GanguesCombatLogList = forwardRef(function GanguesCombatLogList({ log, t }, logEndRef) {
  return (
    <div className="gang-log-area">
      {log.map(entry => (entry.kind === 'system' ? (
        <motion.div key={entry.id} className="gang-msg-wrap gang-msg-wrap--system" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <span className="gang-bubble gang-bubble--system">{entry.text}</span>
        </motion.div>
      ) : (
        <motion.div key={entry.id} className={`gang-golpe gang-golpe--${entry.side}${entry.critical ? ' is-crit' : ''}`} initial={{ opacity: 0, x: entry.side === 'player' ? -10 : 10 }} animate={{ opacity: 1, x: 0 }}>
          <strong>{entry.actorName}</strong>
          <span aria-hidden="true">→</span>
          <strong>{entry.targetName}</strong>
          {entry.activeSpecialId && <em>{t(`games.gangues.progression.skills.${entry.activeSpecialId}`)}</em>}
          <b>{entry.dmg > 0 ? `−${entry.dmg}${entry.critical ? '!' : ''}` : entry.shieldConsumed > 0 ? '🛡' : '0'}</b>
        </motion.div>
      )))}
      <div ref={logEndRef} />
    </div>
  )
})

export default GanguesCombatLogList
