// Palco da luta: o fundo do bairro e os dois que estão no lance agora, grandes,
// frente a frente (quem age × o alvo). Preenche o meio da tela da briga.
import { motion, AnimatePresence } from 'framer-motion'
import { fighterName } from '../engine/ganguesCombatPresentation.js'
import { getGanguesPortraitByTemplateId } from '../data/ganguesPortraits.js'
import { getGanguesEnemyPortraitById } from '../data/ganguesEnemyPortraits.js'
import { CENAS_POR_ID } from '../data/cenas/cenaHelpers.js'
import GanguesRetratoImg from './GanguesRetratoImg'

const vivo = m => m && m.pv > 0
const foto = (m, lado) => (lado === 'player' ? getGanguesPortraitByTemplateId(m.character_template_id) : getGanguesEnemyPortraitById(m.id))

function Lutador({ m, lado, t, vez }) {
  if (!m) return <div className={`gang-palco__lutador is-${lado}`} />
  const nome = fighterName(t, m)
  const pct = Math.max(0, Math.min(100, (m.pv || 0) / (m.pvMax || 1) * 100))
  return (
    <AnimatePresence mode="wait">
      <motion.div key={m.key} className={`gang-palco__lutador is-${lado}${vez ? ' is-vez' : ''}`} initial={{ opacity: 0, x: lado === 'player' ? -30 : 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
        <span className="gang-palco__foto"><GanguesRetratoImg src={foto(m, lado)} fallback={nome?.[0]} /></span>
        <b>{nome}</b>
        <i className="gang-palco__pv"><span style={{ width: `${pct}%` }} /></i>
        <small>{m.pv}/{m.pvMax}</small>
      </motion.div>
    </AnimatePresence>
  )
}

export default function GanguesCombatPalco({ t, players, enemies, actingKey, alvoKey, territorioId }) {
  const fundo = CENAS_POR_ID[territorioId]?.fundo?.blocos?.at(-1)
  const vezInimigo = enemies.some(e => e.key === actingKey)
  const eu = players.find(p => p.key === actingKey && vivo(p)) || players.find(vivo)
  const ele = enemies.find(e => e.key === actingKey && vivo(e)) || enemies.find(e => e.key === alvoKey && vivo(e)) || enemies.find(vivo)
  return (
    <div className="gang-palco" style={fundo ? { '--palco-fundo': `url(${fundo})` } : undefined} aria-hidden="true">
      <Lutador m={eu} lado="player" t={t} vez={!vezInimigo} />
      <span className="gang-palco__vs">VS</span>
      <Lutador m={ele} lado="enemy" t={t} vez={vezInimigo} />
    </div>
  )
}
