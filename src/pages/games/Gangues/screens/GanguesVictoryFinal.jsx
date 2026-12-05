import { useState } from 'react'
import { motion } from 'framer-motion'
import GanguesCutsceneFinal from './GanguesCutsceneFinal'
import './GanguesVictoryFinal.css'

// Fim da campanha, depois do Retalho (O Costura) cair na Laje — canon:
// Marélia não fica com você. Primeiro a cutscene em quadrinho, depois o texto
// final. Mesmo esqueleto do relatório de luta: texto numa chapa que rola e
// os botões presos embaixo.
export default function GanguesVictoryFinal({ t, gangName, podeRecrutar, recrutar, onNavigate }) {
  const [cutscene, setCutscene] = useState(true)
  const suaGangue = gangName || t('games.gangues.report.your_gang')
  const paragrafos = (t('games.gangues.story.final.paragrafos') || []).map(par =>
    String(par).replace(/\{gangue\}/g, suaGangue))
  if (cutscene) return <GanguesCutsceneFinal t={t} onFim={() => setCutscene(false)} />
  return (
    <main className="gang-fim">
      <motion.header className="gang-fim__topo" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <span className="gang-report-code">{t('games.gangues.story.final.code')}</span>
        <h1>{t('games.gangues.story.final.titulo')}</h1>
      </motion.header>
      <section className="gang-fim__texto gk-painel">
        {paragrafos.map((par, i) => (
          <motion.p key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.6 }}>
            {par}
          </motion.p>
        ))}
      </section>
      <motion.footer className="gang-fim__acoes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + paragrafos.length * 0.6 }}>
        <button type="button" className="gk-botao gang-fim__principal" onClick={() => onNavigate('story')}>{t('games.gangues.story.voltar_mapa')}</button>
        {podeRecrutar && <button type="button" className="gk-botao" onClick={recrutar}>{t('games.gangues.report.recrutar')}</button>}
      </motion.footer>
    </main>
  )
}
