import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { useGanguesStore } from '../store/useGanguesStore'
import { ganguesTemMultiplayer } from '../data/ganguesLoadout.js'
import { getGanguesPortraitByTemplateId } from '../data/ganguesPortraits.js'
import { sfx } from '../../../../lib/sfx'
import GanguesIcone from '../components/GanguesIcone'
import iconeGangue from '../assets/ui/icone-gangue.webp'
import iconeMapa from '../assets/ui/icone-mapa.webp'
import iconeBriga from '../assets/ui/icone-briga.webp'
import GangTip from '../components/GangTip'
import '../styles/tela-kit.css'
import './GanguesModes.css'

/* ══════════════════════════════════════════════════════════════
   SELEÇÃO DE MODO — depois que a dupla está montada.
   Dois caminhos: MODO HISTÓRIA (mapa de Marelia, progresso) e
   MODO BATALHA (confronto avulso 2×2, sem progresso).
   ══════════════════════════════════════════════════════════════ */

export default function GanguesModes({ onNavigate, onVoltar }) {
  const { t } = useLanguage()
  const store = useGanguesStore()
  const party = store.activeParty
  const [gangueAberta, setGangueAberta] = useState(false)
  // Dica de curiosidade (pedido do Isaias, 19/09/2026): os cards bloqueados
  // não escrevem mais a condição de liberação direto no card — o jogador
  // clica pra descobrir. Correção do próprio Isaias em seguida: o toast
  // pequeno embaixo da tela "tá horrível" — vira o MESMO GangTip usado nos
  // tutoriais (overlay centralizado, pausa o jogo, é o Nego Véio falando).
  const [avisoDoVeio, setAvisoDoVeio] = useState(null)
  const mostrarAviso = (texto) => { sfx.select?.(); setAvisoDoVeio(texto) }
  const fecharAviso = () => setAvisoDoVeio(null)

  if (party.length < 2) { onNavigate('lobby'); return null }

  const torreAberta = store.campaignClears >= 1
  const mpLiberado = ganguesTemMultiplayer(store.roster)

  const ir = () => {
    sfx.select?.()
    onNavigate('story')
  }

  return (
    <main className="gang-tela gang-modes-tela">
      <header className="gang-tela__topo">
        <button type="button" className="gk-botao gang-tela__voltar" onClick={onVoltar || (() => onNavigate('lobby'))}>{t('games.gangues.btn_voltar')}</button>
        <button type="button" className="gk-botao gang-tela__chip gang-modes-gang-button" onClick={() => setGangueAberta(true)}>
          <GanguesIcone arte={iconeGangue} emoji="👥" /><span><b>{store.gangName}</b><small>{t('games.gangues.modes.ver_escalacao', { n: party.length })}</small></span>
        </button>
      </header>

      <div className="gang-modes-acoes">
        {(() => {
          const modo = store.dificuldadeJogo?.() || 'medio'
          const opcoes = ['facil', 'medio', 'dificil']
          return (
            <section className="gang-modes-dif gk-painel">
              <h2 className="gang-tela__rotulo">{t('games.gangues.modes.dif_titulo')}</h2>
              <div className="gang-modes-dif-row">
                {opcoes.map(op => (
                  <button
                    key={op}
                    type="button"
                    className={`gk-botao gang-modes-dif-btn gang-modes-dif-btn--${op}${modo === op ? ' is-ativo' : ''}`}
                    onClick={() => { sfx.select?.(); store.setDificuldadeJogo(op) }}
                  >
                    <b>{t(`games.gangues.modes.dif_${op}`)}</b>
                    <small>{t(`games.gangues.modes.dif_${op}_sub`)}</small>
                  </button>
                ))}
              </div>
              <p className="gang-modes-dif-nota">{t(`games.gangues.modes.dif_${modo}_desc`)}</p>
            </section>
          )
        })()}

        <motion.button className="gk-botao is-principal gang-modes-card gang-modes-card--historia" onClick={ir}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, type: 'spring', stiffness: 240, damping: 20 }}>
          <GanguesIcone arte={iconeMapa} emoji="🗺" />
          <span className="gang-modes-card-texto">
            <small className="gang-modes-card-tag">{t('games.gangues.modes.historia_tag')}</small>
            <strong className="gang-modes-card-titulo">{t('games.gangues.modes.historia_titulo')}</strong>
            <small className="gang-modes-card-desc">{t('games.gangues.modes.historia_desc')}</small>
            <span className="gang-modes-card-cta">{t('games.gangues.modes.comecar_historia')} →</span>
          </span>
        </motion.button>

        <div className="gang-modes-par">
          {torreAberta ? (
            <motion.button className="gk-botao gang-modes-card gang-modes-card--batalha" onClick={() => { sfx.select?.(); onNavigate('batalha') }}
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
              <GanguesIcone arte={iconeBriga} emoji="⚔" />
              <span className="gang-modes-card-texto">
                <small className="gang-modes-card-tag">{t('games.gangues.modes.batalha_tag')}</small>
                <strong className="gang-modes-card-titulo">{t('games.gangues.modes.batalha_titulo')}</strong>
                <span className="gang-modes-card-cta">{t('games.gangues.modes.entrar_torre')} →</span>
              </span>
            </motion.button>
          ) : (
            <motion.button type="button" className="gk-botao gang-modes-card gang-modes-card--batalha gang-modes-card--locked"
              onClick={() => mostrarAviso(t('games.gangues.modes.batalha_bloqueada_toast'))}
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
              <span className="gang-modes-card-texto">
                <small className="gang-modes-card-tag">🔒 {t('games.gangues.modes.bloqueado')}</small>
                <strong className="gang-modes-card-titulo">{t('games.gangues.modes.batalha_titulo')}</strong>
                <span className="gang-modes-card-cta">{t('games.gangues.modes.modo_bloqueado_teaser')}</span>
              </span>
            </motion.button>
          )}

          <motion.button type="button" className={`gk-botao gang-modes-card gang-modes-card--multiplayer${mpLiberado ? '' : ' gang-modes-card--locked'}`}
            onClick={() => mostrarAviso(t(mpLiberado ? 'games.gangues.modes.multiplayer_liberado_toast' : 'games.gangues.modes.multiplayer_bloqueada_toast'))}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}>
            <span className="gang-modes-card-texto">
              <small className="gang-modes-card-tag">{mpLiberado ? t('games.gangues.modes.liberado') : `🔒 ${t('games.gangues.modes.bloqueado')}`}</small>
              <strong className="gang-modes-card-titulo">{t('games.gangues.modes.multiplayer_titulo')}</strong>
              <span className="gang-modes-card-cta">{t('games.gangues.modes.modo_bloqueado_teaser')}</span>
            </span>
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {avisoDoVeio && (
          <GangTip text={avisoDoVeio} isLast onNext={fecharAviso} onSkip={fecharAviso} />
        )}
      </AnimatePresence>

      {gangueAberta && <div className="gang-modes-party-modal" onClick={() => setGangueAberta(false)}>
        <section className="gk-painel" onClick={event => event.stopPropagation()}>
          <span className="gang-tela__rotulo">{store.gangName}</span>
          <h2>{t('games.gangues.modes.escalacao')}</h2>
          <div>{party.map(member => {
            const foto = getGanguesPortraitByTemplateId(member.character_template_id)
            return (
              <article key={member.id}>
                {foto ? <img className="gang-modes-party-foto" src={foto} alt="" /> : <i>{member.sheet_name[0]}</i>}
                <span><strong>{member.sheet_name}</strong><small>{t(`games.gangues.loadout.paths.${member.combat_path}.name`)}</small></span>
                <b>✓</b>
              </article>
            )
          })}</div>
          <button type="button" className="gk-botao" onClick={() => setGangueAberta(false)}>{t('games.gangues.ficha_fechar')}</button>
        </section>
      </div>}
    </main>
  )
}
