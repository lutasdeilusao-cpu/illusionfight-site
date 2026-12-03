import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useGanguesStore } from '../store/useGanguesStore'
import { GANGUES_CHARACTER_CATALOG, getGanguesAvailableCharacterIds } from '../data/ganguesCharacters.js'
import { getGanguesPortrait, getGanguesCorpo } from '../data/ganguesPortraits.js'
import GanguesRetratoCorpo from '../components/GanguesRetratoCorpo'
import { GANGUES_MAX_PARTY_SIZE, GANGUES_STORY_ROSTER_BASE } from '../data/ganguesLoadout.js'
import { tetoDaRinha, GANGUES_TERRITORIOS } from '../data/ganguesTerritorios.js'
import { GANGUES_LEVEL_CAP } from '../data/ganguesCharacters.js'
import { sfx } from '../../../../lib/sfx'
import GanguesFichaCard from '../components/GanguesFichaCard'
import GanguesFichaBio from '../components/GanguesFichaBio'
import GanguesRetratoImg from '../components/GanguesRetratoImg'
import GangDialog from '../components/GangDialog'
import { getGanguesNpcPortrait } from '../data/ganguesNpcPortraits.js'
import { getGanguesBiografia } from '../data/ganguesBiografias.js'
import '../styles/tela-kit.css'
import './GanguesLobby.css' // .gang-recruit / .gang-fighter-card / .gang-sheet-modal moram lá

/** Quantos níveis abaixo do teto da Rinha do bairro o recruta novo chega. */
const GANGUES_RECRUTA_ABAIXO_DA_RINHA = 5

const PATH_MARKS = { atacante: 'A', defensor: 'D', mistico: 'M' }

export default function GanguesCreate({ onNavigate, onCreated }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const store = useGanguesStore()
  const [initialRecruitment] = useState(() => store.roster.length === 0)
  const required = initialRecruitment ? 2 : 1
  // Na fundação, o texto de abertura é falado pelo Nego Véio uma vez e some.
  const [introRecrutamento, setIntroRecrutamento] = useState(initialRecruitment)
  const fecharIntroRecrutamento = () => setIntroRecrutamento(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [detailId, setDetailId] = useState(null)
  const [bioAberta, setBioAberta] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const candidates = useMemo(() => {
    const recruited = new Set(store.roster.map(member => Number(member.character_template_id)).filter(Boolean))
    const available = new Set(getGanguesAvailableCharacterIds({
      campaignClears: store.campaignClears,
      storyProgress: store.storyProgress,
      eventCharacterIds: store.eventCharacterIds,
    }))
    return GANGUES_CHARACTER_CATALOG.filter(character => available.has(character.id) && !recruited.has(character.id))
  }, [store.roster, store.campaignClears, store.storyProgress, store.rep, store.eventCharacterIds])

  const detail = candidates.find(character => character.id === detailId) || null
  const at = offset => candidates[(activeIndex + offset + candidates.length) % candidates.length]
  const slides = candidates.length > 1
    ? [{ character: at(-1), position: 'prev' }, { character: at(0), position: 'current' }, { character: at(1), position: 'next' }]
    : candidates.map(character => ({ character, position: 'current' }))

  useEffect(() => {
    const close = event => { if (event.key === 'Escape') setDetailId(null) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  const move = direction => {
    if (candidates.length < 2) return
    sfx.select()
    setActiveIndex(index => (index + direction + candidates.length) % candidates.length)
  }

  const openSheet = character => {
    sfx.click()
    setDetailId(character.id)
  }

  const toggleSelection = character => {
    const selected = selectedIds.includes(character.id)
    if (selected) setSelectedIds(ids => ids.filter(id => id !== character.id))
    else if (selectedIds.length < required) setSelectedIds(ids => [...ids, character.id])
    else setSelectedIds(ids => [...ids.slice(1), character.id])
    sfx.select()
    setDetailId(null)
  }

  // A dupla fundadora nasce no nível 1. Cada vaga a mais é aberta ao dominar um
  // mundo, e o recruta dela tem nível FIXO desse mundo (teto da Rinha dele −
  // GANGUES_RECRUTA_ABAIXO_DA_RINHA), esteja a gangue onde estiver: a 3ª vaga é
  // a da Pista, a 4ª a da Feira, a 5ª a da Baixada...
  const nivelDoProximoRecruta = () => {
    if (initialRecruitment) return 1
    const vaga = useGanguesStore.getState().roster.length - GANGUES_STORY_ROSTER_BASE
    const mundo = GANGUES_TERRITORIOS[Math.max(0, Math.min(GANGUES_TERRITORIOS.length - 1, vaga))]
    return Math.max(1, tetoDaRinha(mundo.id, GANGUES_LEVEL_CAP) - GANGUES_RECRUTA_ABAIXO_DA_RINHA)
  }

  const confirmRecruitment = async () => {
    if (selectedIds.length !== required || saving) return
    setSaving(true)
    setError('')
    const saved = []
    for (const characterId of selectedIds) {
      const nivel = nivelDoProximoRecruta()
      const xpTotal = Math.max(0, nivel - 1)
      const member = await store.recruitTemplate(characterId, user?.id, xpTotal)
      if (!member) break
      saved.push(member)
    }
    setSaving(false)
    if (saved.length !== required) {
      setError(t('games.gangues.party.save_error'))
      return
    }
    // Recruta novo entra no time até o teto do elenco (GANGUES_MAX_PARTY_SIZE).
    const rosterAtual = useGanguesStore.getState().roster
    const cap = Math.min(rosterAtual.length, GANGUES_MAX_PARTY_SIZE)
    store.setActiveParty([...store.activeParty, ...saved].slice(0, cap))
    // O 1º personagem que o jogador escolheu (selectedIds[0] -> saved[0], a
    // ordem do for...of bate com a ordem da escolha) vira líder da gangue de
    // cara — só na fundação; recrutas depois disso não mexem no líder já
    // escolhido. Aviso disso aparece pro jogador em recruitment.lobby_pitch.
    if (initialRecruitment && saved[0]) store.definirLider(saved[0].id)
    sfx.reward()
    // 2º argumento: se essa foi a dupla fundadora (quem chama não consegue
    // mais saber pelo store, o time já foi preenchido acima).
    onCreated?.(saved[saved.length - 1], initialRecruitment)
    if (!onCreated) onNavigate('lobby')
  }

  return (
    <main className="gang-tela gang-recruit">
      <AnimatePresence>
        {introRecrutamento && (
          <GangDialog
            lines={t('games.gangues.recruitment.abertura')}
            speaker={t('games.gangues.dialogo.veio_nome')}
            sub={t('games.gangues.dialogo.veio_sub')}
            retrato={getGanguesNpcPortrait('nego_veio')}
            onFinish={fecharIntroRecrutamento}
            onSkip={fecharIntroRecrutamento}
          />
        )}
      </AnimatePresence>

      <header className="gang-tela__topo">
        <button type="button" className="gk-botao gang-tela__voltar" onClick={() => onNavigate('lobby')}>{t('games.gangues.btn_voltar')}</button>
      </header>
      <div className="gang-recruit__head">
        <h1 className="gang-tela__titulo">{initialRecruitment ? t('games.gangues.recruitment.title_initial') : t('games.gangues.recruitment.title')}</h1>
        {/* Na fundação o subtítulo é a fala do Nego Véio; no reforço fica o texto curto. */}
        {!initialRecruitment && <p className="gang-tela__sub">{t('games.gangues.recruitment.subtitle', { n: required })}</p>}
      </div>

      <section className="gang-recruit__stage" aria-label={t('games.gangues.recruitment.candidates')}>
        <button className="gk-botao gang-recruit__arrow gang-recruit__arrow--left" onClick={() => move(-1)} aria-label={t('games.gangues.recruitment.previous')}>‹</button>
        <div className="gang-recruit__slides">
          {slides.map(({ character, position }) => {
            const selected = selectedIds.includes(character.id)
            const isCurrent = position === 'current'
            // Corpo inteiro (cabeça só quando não há arte de corpo). A troca
            // de pose só existe no card do meio; os laterais só navegam.
            const foto = getGanguesPortrait(character.slug)
            const corpoFrente = getGanguesCorpo(character.slug, 'frente')
            const temCorpo = Boolean(corpoFrente)
            const Wrapper = isCurrent ? motion.div : motion.button
            return (
              <Wrapper
                key={`${position}-${character.id}`}
                className={`gang-fighter-card gang-fighter-card--${position} gang-fighter-card--${character.combat_path}${selected ? ' gang-fighter-card--selected' : ''}`}
                onClick={isCurrent ? () => openSheet(character) : () => move(position === 'prev' ? -1 : 1)}
                {...(isCurrent ? { role: 'button', tabIndex: 0, 'data-nav-inicio': '' } : {})}
                initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }}
              >
                <span className="gang-fighter-card__number">#{String(character.id).padStart(2, '0')}</span>
                {selected && <span className="gang-fighter-card__selected">✓ {t('games.gangues.recruitment.marked')}</span>}
                <span className={`gang-fighter-card__portrait${temCorpo ? ' gang-fighter-card__portrait--corpo' : foto ? ' gang-fighter-card__portrait--foto' : ''}`} aria-hidden={!isCurrent}>
                  {isCurrent && temCorpo ? (
                    <GanguesRetratoCorpo
                      slug={character.slug}
                      className="gang-fighter-card__corpo-wrap"
                      imgClassName="gang-fighter-card__corpo-img"
                      fallback={<GanguesRetratoImg src={foto} fallback={<i>{character.name[0]}</i>} />}
                      onCiclar={() => sfx.select()}
                    />
                  ) : (
                    <GanguesRetratoImg className="gang-fighter-card__corpo-img" src={corpoFrente || foto} fallback={<i>{character.name[0]}</i>} />
                  )}
                  <b>{PATH_MARKS[character.combat_path]}</b>
                </span>
                <span className="gang-fighter-card__copy"><small>{t(`games.gangues.loadout.paths.${character.combat_path}.name`)}</small><strong>{character.name}</strong><em>{t(`games.gangues.progression.paths.${character.special_path}`)}</em></span>
                <span className="gang-fighter-card__cta">{t('games.gangues.recruitment.open_sheet')} →</span>
              </Wrapper>
            )
          })}
        </div>
        <button className="gk-botao gang-recruit__arrow gang-recruit__arrow--right" onClick={() => move(1)} aria-label={t('games.gangues.recruitment.next')}>›</button>
      </section>

      <div className="gang-recruit__dots">{candidates.map((character, index) => <button key={character.id} tabIndex={-1} className={index === activeIndex ? 'is-active' : ''} onClick={() => setActiveIndex(index)} aria-label={character.name} />)}</div>

      <section className="gang-recruit__picks gk-painel">
        <div className="gang-recruit__picks-topo"><span>{t('games.gangues.recruitment.your_picks')}</span><strong>{selectedIds.length}/{required}</strong></div>
        <div className="gang-recruit__slots">
          {Array.from({ length: required }, (_, index) => {
            const character = candidates.find(item => item.id === selectedIds[index])
            const foto = character ? getGanguesPortrait(character.slug) : null
            return <button key={index} disabled={!character} onClick={() => character && openSheet(character)} className={`gk-botao${character ? ' is-filled' : ''}`}>{character ? <>{foto ? <img className="gang-recruit__slot-foto" src={foto} alt="" /> : <b>{character.name[0]}</b>}<span>{character.name}</span><i>✓</i></> : <><b>+</b><span>{t('games.gangues.recruitment.empty_slot')}</span></>}</button>
          })}
        </div>
        {error && <p className="gang-err">{error}</p>}
        <button className="gk-botao is-principal gang-recruit__confirm" disabled={selectedIds.length !== required || saving} onClick={confirmRecruitment}>{saving ? t('games.gangues.carregando') : t('games.gangues.recruitment.confirm', { n: required })}</button>
      </section>

      <AnimatePresence>
        {detail && <motion.div className="gang-sheet-modal" role="dialog" aria-modal="true" aria-labelledby="gang-sheet-name" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button className="gang-sheet-modal__scrim" onClick={() => { setDetailId(null); setBioAberta(false) }} aria-label={t('games.gangues.recruitment.close')} />
          <motion.article className={`gk-painel gang-sheet-modal__card gang-sheet-modal__card--${detail.combat_path}`} initial={{ y: 60, scale: .94 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 24 }}>
            <button className="gk-botao gang-sheet-modal__close" onClick={() => { setDetailId(null); setBioAberta(false) }} aria-label={t('games.gangues.recruitment.close')}>×</button>
            <GanguesFichaCard
              tituloId="gang-sheet-name"
              numero={detail.id}
              nome={detail.name}
              caminho={detail.combat_path}
              retrato={getGanguesPortrait(detail.slug)}
              corpoSlug={detail.slug}
              subcaminho={t(`games.gangues.progression.paths.${detail.special_path}`)}
              atributos={detail.base_stats}
              pv={{ max: detail.base_resources.pv_max }}
              pm={{ max: detail.base_resources.pm_max }}
              tecnica={{ nome: t(`games.gangues.progression.skills.${detail.base_technique.id}`), custo: detail.base_technique.pm_cost }}
            />
            <div className="gang-sheet-modal__actions-row">
              {getGanguesBiografia(detail.id) && (
                <button className="gk-botao gang-sheet-modal__historia" onClick={() => setBioAberta(true)}>{t('games.gangues.recruitment.bio_botao')}</button>
              )}
              <button className={`gk-botao gang-sheet-modal__select${selectedIds.includes(detail.id) ? ' is-selected' : ' is-principal'}`} onClick={() => toggleSelection(detail)}>{selectedIds.includes(detail.id) ? t('games.gangues.recruitment.remove') : t('games.gangues.recruitment.select')}</button>
            </div>
            <AnimatePresence>
              {bioAberta && <GanguesFichaBio characterTemplateId={detail.id} nome={detail.name} onClose={() => setBioAberta(false)} />}
            </AnimatePresence>
          </motion.article>
        </motion.div>}
      </AnimatePresence>
    </main>
  )
}
