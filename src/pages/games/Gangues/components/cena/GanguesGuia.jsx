// Orientação na rua: nome do objetivo enquanto a câmera mostra, e o botão de
// dica (só depois de empacar) que acende uma seta na borda pro lado do alvo.
import { AnimatePresence, motion } from 'framer-motion'
import iconeDica from '../../assets/ui/icone-dica.webp'

export default function GanguesGuia({ guia, player, alvo, t }) {
  const ang = alvo?.pos ? Math.atan2(alvo.pos.y - player.y, alvo.pos.x - player.x) : null
  return <>
    <AnimatePresence>{guia.mostrando && <motion.div key="guia-nome" className="gang-guia-nome" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <small>{t('games.gangues.cena.guia.mostrando')}</small><b>{guia.mostrando}</b><i>{t('games.gangues.cena.guia.pular')}</i>
    </motion.div>}</AnimatePresence>
    {guia.empacou && !guia.mostrando && ang !== null && <button type="button" className="gang-guia-dica" onClick={guia.mostrarSeta} aria-label={t('games.gangues.cena.guia.dica_aria')}><img src={iconeDica} alt="" />{t('games.gangues.cena.guia.dica')}</button>}
    {guia.setaAtiva && ang !== null && <div className="gang-guia-seta" style={{ '--ang': `${ang}rad` }} aria-hidden="true"><span /></div>}
  </>
}
