import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { useGanguesStore } from '../store/useGanguesStore'
import { sfx } from '../../../../lib/sfx'
import GangDialog from '../components/GangDialog'
import GanguesOpcoes from '../components/GanguesOpcoes'
import useGanguesTeclado from '../hooks/useGanguesTeclado'
import { getGanguesNpcPortrait } from '../data/ganguesNpcPortraits.js'
import logoPt from '../assets/logos/logo-pt.png'
import logoEn from '../assets/logos/logo-en.png'
import logoEs from '../assets/logos/logo-es.png'
import GanguesIcone from '../components/GanguesIcone'
import iconeGangue from '../assets/ui/icone-gangue.webp'
import iconeOpcoes from '../assets/ui/icone-opcoes.webp'
import './GanguesModes.css' // base do .gang-naming-campo
import '../styles/tela-kit.css'
import './GanguesNaming.css'

/* ══════════════════════════════════════════════════════════════
   BATIZAR A GANGUE — primeira coisa ao entrar no jogo. É o nome da
   gangue que os inimigos vão falar e que domina Marélia.
   Kit novo (styles/kit.css): fundo da tela de título, Voltar no alto,
   logo, painel `.gk-painel` com o campo e o botão `.gk-botao` de fundar
   na metade de baixo.
   ══════════════════════════════════════════════════════════════ */

const LOGOS = { pt: logoPt, en: logoEn, es: logoEs }

export default function GanguesNaming({ onDone, modoEdicao = false, onSair }) {
  const { t, locale } = useLanguage()
  const store = useGanguesStore()
  const [nome, setNome] = useState(store.gangName || '')
  const [intro, setIntro] = useState(!modoEdicao)
  const [opcoes, setOpcoes] = useState(false)
  useGanguesTeclado({ o: () => setOpcoes(true) }, !intro && !opcoes && !modoEdicao)
  const fecharIntro = () => setIntro(false)

  const limpo = nome.replace(/\s+/g, ' ').trim()
  const valido = limpo.length >= 2

  const confirmar = () => {
    if (!valido) { sfx.cancel(); return }
    sfx.select?.()
    store.setGangName(limpo)
    onDone()
  }

  return (
    <main className="gang-tela gang-naming">
      <AnimatePresence>
        {intro && (
          <GangDialog
            lines={t('games.gangues.naming.abertura')}
            speaker={t('games.gangues.dialogo.veio_nome')}
            sub={t('games.gangues.dialogo.veio_sub')}
            retrato={getGanguesNpcPortrait('nego_veio')}
            onFinish={fecharIntro}
            onSkip={fecharIntro}
          />
        )}
      </AnimatePresence>

      {/* O formulário só existe depois do diálogo: se o CSS do overlay
          chegar atrasado, o campo/botão não ficam clicáveis por trás dele. */}
      {!intro && (<>
        <header className="gang-tela__topo">
          {(modoEdicao || onSair) && <button type="button" className="gk-botao gang-tela__voltar" onClick={modoEdicao ? onDone : onSair}>{t('games.gangues.btn_voltar')}</button>}
          {!modoEdicao && (
            <button type="button" className="gk-botao gang-tela__chip gang-naming__opcoes" onClick={() => { sfx.select?.(); setOpcoes(true) }}>
              <GanguesIcone arte={iconeOpcoes} emoji="⚙" />{t('games.gangues.opcoes.titulo')}
            </button>
          )}
        </header>
        {opcoes && <GanguesOpcoes t={t} onFechar={() => setOpcoes(false)} />}

        <img className="gang-naming__logo" src={LOGOS[locale] || logoPt} alt="LDI Gangues" />

        <motion.section className="gk-painel gang-naming__painel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }}>
          <h1 className="gang-naming__titulo">
            <GanguesIcone arte={iconeGangue} emoji="👊" />
            {modoEdicao ? t('games.gangues.naming.titulo_editar') : t('games.gangues.naming.titulo')}
          </h1>
          <p className="gang-naming__pitch">{t('games.gangues.naming.poster_pitch')}</p>

          <div className="gang-naming-campo">
            <label htmlFor="gang-nome-input">{t('games.gangues.naming.label')}</label>
            <input
              id="gang-nome-input"
              type="text"
              value={nome}
              maxLength={28}
              autoComplete="off"
              placeholder={t('games.gangues.naming.placeholder')}
              onChange={e => setNome(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') confirmar() }}
            />
            <span className="gang-naming-contador">{limpo.length}/28</span>
          </div>
        </motion.section>

        {/* `gang-naming-spray` é o seletor do bot de QA (BOT_QA_PISTA.md). */}
        <button className="gk-botao is-principal gang-naming__cta gang-naming-spray" disabled={!valido} onClick={confirmar}>
          {modoEdicao ? t('games.gangues.naming.salvar') : t('games.gangues.naming.fundar')}
        </button>
      </>)}
    </main>
  )
}
