import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { useAuth } from '../../../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import GanguesNaming from './GanguesNaming'
import { sfx } from '../../../../lib/sfx'
import { useGanguesStore } from '../store/useGanguesStore'
import { GANGUES_INITIAL_PARTY_SIZE, GANGUES_MAX_PARTY_SIZE, getGanguesProgression, getGanguesRosterLimitComHistoria } from '../data/ganguesLoadout.js'
import { getGanguesSpecials } from '../data/ganguesSpecials.js'
import { GANGUES_ALBUM_TOTAL } from '../data/ganguesInimigos.js'
import { getGanguesPortraitByTemplateId } from '../data/ganguesPortraits.js'
import enemiesData from '../data/gangues-enemies.json'
import logoPt from '../assets/logos/logo-pt.png'
import logoEn from '../assets/logos/logo-en.png'
import logoEs from '../assets/logos/logo-es.png'
import GanguesRetratoImg from '../components/GanguesRetratoImg'
import GanguesIcone from '../components/GanguesIcone'
import iconeOpcoes from '../assets/ui/icone-opcoes.webp'
import iconeMapa from '../assets/ui/icone-mapa.webp'
import iconeGangue from '../assets/ui/icone-gangue.webp'
import iconeCaderno from '../assets/ui/icone-caderno.webp'
import iconeBriga from '../assets/ui/icone-briga.webp'
import GanguesEscalacao, { GanguesEscalacaoTutorial } from '../components/GanguesEscalacao'

const LOGOS = { pt: logoPt, en: logoEn, es: logoEs }

/** Nomes dos lutadores da party que têm poder ATIVO comprado mas ainda com
 *  vaga livre pra equipar. Sem equipar, eles só usam ataque normal. */
function lutadoresComPoderPraEquipar(party) {
  return party
    .filter(member => {
      const prog = getGanguesProgression(member)
      if ((prog.selected_specials?.length || 0) >= 2) return false
      const specials = getGanguesSpecials(member)
      return specials.some(s =>
        (prog.special_levels?.[s.id] || 0) > 0 &&
        !prog.selected_specials?.includes(s.id))
    })
    .map(member => member.sheet_name)
}
import '../styles/tela-kit.css'
import './GanguesLobby.css'
import GanguesOpcoes from '../components/GanguesOpcoes'
import useGanguesTeclado from '../hooks/useGanguesTeclado'
import './GanguesProgressionFlow.css'

const PATH_MARKS = { atacante: 'A', defensor: 'D', mistico: 'M' }

export default function GanguesLobby({ onNavigate }) {
  const { t, locale } = useLanguage()
  const navigate = useNavigate()
  const { user, perfil } = useAuth()
  const store = useGanguesStore()
  // Opções (som, Rádio Nina, controles) — tecla O abre.
  const [opcoes, setOpcoes] = useState(false)
  useGanguesTeclado({ o: () => setOpcoes(true) }, !opcoes)
  const [loading, setLoading] = useState(Boolean(user))
  const [avisoParty, setAvisoParty] = useState('')
  const [avisoPoderes, setAvisoPoderes] = useState(null) // { nomes } — poderes por equipar
  const [renomeando, setRenomeando] = useState(false)
  const [rosterIndex, setRosterIndex] = useState(0)
  const [escalacao, setEscalacao] = useState(false)
  const roster = store.roster
  const party = store.activeParty
  // Cresce por tier pago OU por território dominado na história — vale o maior.
  const rosterLimit = getGanguesRosterLimitComHistoria(perfil?.tier, store.storyProgress)
  // Time de batalha = quantos você recrutou, até o teto — não depende mais
  // de XP acumulado. Antes era "cresce só grindando", o que não bate com a
  // fantasia de "recrutar mais = levar mais gente pra briga".
  const partyLimit = Math.min(roster.length, GANGUES_MAX_PARTY_SIZE)

  // Abre a tela dedicada de progressão pra essa ficha.
  const abrirProgressao = (member) => {
    sfx.click()
    store.setProgressionTarget(member.id)
    onNavigate('progression')
  }

  // O elenco já foi carregado pela tela de save (GanguesSaveSelect.selecionarSave)
  // pra quem tem conta — aqui só recarrega se por algum motivo chegou no lobby
  // sem passar por lá (ex: guest, que não tem save nenhum).
  useEffect(() => {
    store.setEnemyCatalog(enemiesData)
    if (!user || store._saveId) { setLoading(false); return }
    setLoading(false)
  }, [user])

  // Sem elenco pra escolher de verdade (tudo que existe cabe no limite da
  // gangue), não faz sentido obrigar o jogador a marcar manualmente quem vai
  // pra batalha — os únicos lutadores que tem já são os que têm que ir. Só
  // preenche sozinho quando ninguém nunca escolheu nada (não briga com quem
  // já desmarcou alguém de propósito).
  useEffect(() => {
    if (party.length === 0 && roster.length > 0) store.restaurarTime()
  }, [roster.length, partyLimit])

  const startRecruitment = () => {
    if (roster.length >= rosterLimit) return
    sfx.click()
    store.newSheet()
    onNavigate('create')
  }

  const toggleParty = (member) => {
    const selected = party.some(item => item.id === member.id)
    // Nunca deixa cair abaixo do mínimo pra batalhar — com só 2 recrutados,
    // desmarcar um não faz sentido nenhum (não sobra ninguém pra completar
    // a dupla). Some silenciosamente: não é erro, é regra do próprio botão.
    if (selected) {
      if (party.length <= GANGUES_INITIAL_PARTY_SIZE) return
      store.setActiveParty(party.filter(item => item.id !== member.id))
      return
    }
    if (party.length >= partyLimit) return
    sfx.select()
    store.setActiveParty([...party, member])
  }

  // Clicar no card só seleciona/deseleciona pra batalha. A progressão é
  // uma parada consciente pelo botão LEVEL UP — nunca por engano.
  const handleSheetClick = (member) => { setAvisoParty(''); toggleParty(member) }

  // O botão de batalha só avisa quando falta lutador — nunca bloqueia a tela.
  const tentarBatalha = () => {
    if (roster.length < GANGUES_INITIAL_PARTY_SIZE) {
      sfx.cancel(); setAvisoParty(t('games.gangues.party.need_two', { n: roster.length })); return
    }
    if (party.length < GANGUES_INITIAL_PARTY_SIZE) {
      sfx.cancel(); setAvisoParty(t('games.gangues.party.select_two', { n: party.length })); return
    }
    setAvisoParty('')

    // Poderes ativos comprados mas não equipados: em batalha só sobra o
    // ataque normal. Avisa antes — dá pra equipar diferente por confronto.
    const nomes = lutadoresComPoderPraEquipar(party)
    if (nomes.length > 0) {
      sfx.notification?.()
      setAvisoPoderes({ nomes })
      return
    }
    onNavigate('modes')
  }

  const equiparAgora = () => {
    const alvo = party.find(m => avisoPoderes?.nomes.includes(m.sheet_name)) || party[0]
    setAvisoPoderes(null)
    if (alvo) abrirProgressao(alvo)
  }
  const entrarAssimMesmo = () => { setAvisoPoderes(null); onNavigate('modes') }

  if (loading) return <main className="gang-lobby"><div className="gang-lobby-empty">{t('games.gangues.carregando')}</div></main>

  // Primeira coisa ao entrar: batizar a gangue. `onSair` leva pro mesmo
  // destino do Voltar do lobby (seletor de saves ou catálogo, se convidado).
  if (!store.gangName) return <GanguesNaming onDone={() => {}} onSair={() => store._saveId ? onNavigate('save-select') : navigate('/games')} />
  if (renomeando) return <GanguesNaming modoEdicao onDone={() => setRenomeando(false)} />

  const sair = () => store._saveId ? onNavigate('save-select') : navigate('/games')

  return (
    <main className={`gang-tela gang-lobby-tela${roster.length === 0 ? ' gang-lobby-tela--vazio' : ''}`}>
      {/* Voltar sempre no topo: com conta volta pro seletor de gangues, convidado sai pro catálogo. */}
      <header className="gang-tela__topo">
        <button type="button" className="gk-botao gang-tela__voltar" onClick={sair}>{t('games.gangues.btn_voltar')}</button>
        <button type="button" className="gk-botao gang-tela__chip" onClick={() => { sfx.select?.(); setOpcoes(true) }}>
          <GanguesIcone arte={iconeOpcoes} emoji="⚙" />{t('games.gangues.opcoes.titulo')}
        </button>
      </header>
      {opcoes && <GanguesOpcoes t={t} onFechar={() => setOpcoes(false)} />}

      {/* Convite só com o elenco VAZIO. Com 1 ficha o jogador continua na
          lista (pode excluir até a última sem ser empurrado pra criação). */}
      {roster.length === 0 ? (
        <section className="gang-lobby-convite gk-painel">
          <img className="gang-lobby-convite__logo" src={LOGOS[locale] || logoPt} alt="LDI Gangues" />
          <h2>{t('games.gangues.recruitment.assemble')}</h2>
          <p>{t('games.gangues.recruitment.lobby_pitch')}</p>
          <div className="gang-lobby-convite__slots" aria-hidden="true"><i>?</i><span>+</span><i>?</i></div>
          <button type="button" className="gk-botao is-principal gang-lobby-convite__entrar" onClick={startRecruitment}>{t('games.gangues.recruitment.enter')}</button>
        </section>
      ) : (
        <>
          <div className="gang-lobby-cabeca">
            <h1 className="gang-lobby-cabeca__nome">{store.gangName}</h1>
            <div className="gang-lobby-cabeca__links">
              {store._saveId && <button type="button" className="gk-botao gang-lobby-link" onClick={() => { sfx.select?.(); onNavigate('story') }}><GanguesIcone arte={iconeMapa} emoji="🗺" />{t('games.gangues.story.voltar_mapa')}</button>}
              <button type="button" className="gk-botao gang-lobby-link" onClick={() => setRenomeando(true)}>✎ {t('games.gangues.naming.renomear')}</button>
            </div>
          </div>

          <RosterCarousel
            roster={roster}
            party={party}
            partyLimit={partyLimit}
            rosterLimit={rosterLimit}
            rosterIndex={rosterIndex}
            setRosterIndex={setRosterIndex}
            handleSheetClick={handleSheetClick}
            abrirProgressao={abrirProgressao}
            startRecruitment={startRecruitment}
            liderId={store.getLiderId()}
            definirLider={store.definirLider}
            t={t}
          />

          {/* Ações na metade de baixo, ao alcance do dedão. */}
          <div className="gang-lobby-acoes">
            {avisoParty && <p className="gang-err">{avisoParty}</p>}
            <div className="gang-lobby-acoes__par">
              <button type="button" className="gk-botao gang-escalacao-abrir gang-lobby-acao" onClick={() => { sfx.click(); setEscalacao(true) }}>
                <GanguesIcone arte={iconeGangue} emoji="👥" />
                <span>{t('games.gangues.escalacao.botao')}</span>
                <b>{party.length}/{partyLimit}</b>
              </button>
              <button type="button" className="gk-botao gang-lobby-acao" onClick={() => { sfx.select?.(); onNavigate('album') }}>
                <GanguesIcone arte={iconeCaderno} emoji="📓" />
                <span>{t('games.gangues.album.titulo')}</span>
                <b>{(store.storyProgress.__album || []).length}/{GANGUES_ALBUM_TOTAL}</b>
              </button>
            </div>
            <button type="button" className="gk-botao is-principal gang-lobby-brigar" onClick={tentarBatalha}>
              <GanguesIcone arte={iconeBriga} emoji="⚔" />{t('games.gangues.modes.abrir')}
            </button>
          </div>
        </>
      )}
      {escalacao && <GanguesEscalacao t={t} onFechar={() => setEscalacao(false)} />}
      {!escalacao && roster.length > GANGUES_INITIAL_PARTY_SIZE && <GanguesEscalacaoTutorial t={t} onAbrir={() => setEscalacao(true)} />}
      {avisoPoderes && (
        <div className="gang-progression-prompt" role="dialog" aria-modal="true" aria-labelledby="gang-poderes-prompt-title">
          <div className="gang-progression-prompt__card">
            <span className="gang-progression-prompt__icon">⚔</span>
            <h2 id="gang-poderes-prompt-title">{t('games.gangues.party.equipar_titulo')}</h2>
            <p>{t('games.gangues.party.equipar_corpo', { nomes: avisoPoderes.nomes.join(', ') })}</p>
            <button className="gang-progression-prompt__confirm" onClick={equiparAgora}>{t('games.gangues.party.equipar_agora')}</button>
            <button onClick={entrarAssimMesmo}>{t('games.gangues.party.equipar_depois')}</button>
          </div>
        </div>
      )}
    </main>
  )
}

/** Elenco em carrossel de cartinhas — mesma linguagem visual do recrutamento
 *  (GanguesCreate): 3 cartas visíveis (prev/current/next), tocar na do meio
 *  marca/desmarca pra batalha, tocar nas laterais só navega. */
function RosterCarousel({ roster, party, partyLimit, rosterLimit, rosterIndex, setRosterIndex, handleSheetClick, abrirProgressao, startRecruitment, liderId, definirLider, t }) {
  useEffect(() => {
    if (rosterIndex >= roster.length) setRosterIndex(0)
  }, [roster.length, rosterIndex])

  const move = (direction) => {
    sfx.select()
    setRosterIndex(index => (index + direction + roster.length) % roster.length)
  }

  const at = (offset) => roster[(rosterIndex + offset + roster.length) % roster.length]
  const slides = roster.length > 1
    ? [{ member: at(-1), position: 'prev' }, { member: at(0), position: 'current' }, { member: at(1), position: 'next' }]
    : roster.map(member => ({ member, position: 'current' }))

  return (
    <section className="gang-roster-carousel">
      <div className="gang-roster-carousel__rotulo"><span className="gang-tela__rotulo">{t('games.gangues.party.roster')}</span><span>{roster.length}/{rosterLimit}</span></div>

      <div className="gang-recruit__stage">
        {roster.length > 1 && <button className="gk-botao gang-recruit__arrow gang-recruit__arrow--left" onClick={() => move(-1)}>‹</button>}
        <div className="gang-recruit__slides">
          {slides.map(({ member, position }) => {
            const selected = party.some(item => item.id === member.id)
            const travado = selected
              ? party.length <= GANGUES_INITIAL_PARTY_SIZE
              : party.length >= partyLimit
            if (position !== 'current') {
              return (
                <motion.button
                  key={`${position}-${member.id}`}
                  className={`gang-fighter-card gang-fighter-card--${position} gang-fighter-card--${member.combat_path}${selected ? ' gang-fighter-card--selected' : ''}`}
                  onClick={() => move(position === 'prev' ? -1 : 1)}
                  initial={{ opacity: 0, scale: .9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <span className="gang-fighter-card__number">#{String(roster.indexOf(member) + 1).padStart(2, '0')}</span>
                  {selected && <span className="gang-fighter-card__selected">✓ {t('games.gangues.party.selected')}</span>}
                  <span className={`gang-fighter-card__portrait${getGanguesPortraitByTemplateId(member.character_template_id) ? ' gang-fighter-card__portrait--foto' : ''}`} aria-hidden="true">
                    <GanguesRetratoImg src={getGanguesPortraitByTemplateId(member.character_template_id)} fallback={<i>{member.sheet_name[0].toUpperCase()}</i>} />
                    <b>{PATH_MARKS[member.combat_path]}</b>
                  </span>
                  <span className="gang-fighter-card__copy">
                    <small>{t(`games.gangues.loadout.paths.${member.combat_path}.name`)}</small>
                    <strong>{member.sheet_name}</strong>
                    <em>{['A', 'H', 'D', 'PV', 'PM'].map(attr => `${attr}${member.attributes[attr]}`).join(' · ')}</em>
                  </span>
                </motion.button>
              )
            }
            const xpMembro = getGanguesProgression(member).xp_unspent
            return (
              <motion.div
                key={`${position}-${member.id}`}
                className={`gang-fighter-card gang-fighter-card--${position} gang-fighter-card--${member.combat_path}${selected ? ' gang-fighter-card--selected' : ''}`}
                initial={{ opacity: 0, scale: .9 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <span className="gang-fighter-card__number">#{String(roster.indexOf(member) + 1).padStart(2, '0')}</span>
                <button
                  type="button"
                  className={`gang-fighter-card__team-toggle${selected ? ' is-selected' : ''}`}
                  disabled={travado}
                  aria-label={selected ? t('games.gangues.party.remover') : t('games.gangues.party.select')}
                  onClick={() => handleSheetClick(member)}
                >
                  {selected ? '✓' : '+'}
                </button>
                {/* Líder: prioridade de sobrevivência futura (tanque protege
                    ele primeiro) e a cara que flutua navegando pela cena —
                    ver getLiderId()/definirLider() em ganguesStorySlice.js.
                    Só troca, nunca "desliga" (sempre tem que ter um). */}
                <button
                  type="button"
                  className={`gang-fighter-card__lider-toggle${liderId === member.id ? ' is-lider' : ''}`}
                  aria-label={liderId === member.id ? t('games.gangues.recruitment.lider_atual') : t('games.gangues.recruitment.tornar_lider')}
                  onClick={() => definirLider(member.id)}
                >
                  {liderId === member.id ? '★' : '☆'}
                </button>
                <button type="button" className="gang-fighter-card__tapzone" onClick={() => abrirProgressao(member)}>
                  <span className={`gang-fighter-card__portrait${getGanguesPortraitByTemplateId(member.character_template_id) ? ' gang-fighter-card__portrait--foto' : ''}`} aria-hidden="true">
                    <GanguesRetratoImg src={getGanguesPortraitByTemplateId(member.character_template_id)} fallback={<i>{member.sheet_name[0].toUpperCase()}</i>} />
                    <b>{PATH_MARKS[member.combat_path]}</b>
                  </span>
                  <span className="gang-fighter-card__copy">
                    <small>{t(`games.gangues.loadout.paths.${member.combat_path}.name`)}{liderId === member.id ? ` · ★ ${t('games.gangues.recruitment.lider_tag')}` : ''}</small>
                    <strong>{member.sheet_name}</strong>
                    <em>{['A', 'H', 'D', 'PV', 'PM'].map(attr => `${attr}${member.attributes[attr]}`).join(' · ')}</em>
                  </span>
                  <span className="gang-fighter-card__cta">{xpMembro > 0 ? t('games.gangues.progression.xp_badge', { n: xpMembro }) : t('games.gangues.progression.open_sheet')}</span>
                </button>
              </motion.div>
            )
          })}
        </div>
        {roster.length > 1 && <button className="gk-botao gang-recruit__arrow gang-recruit__arrow--right" onClick={() => move(1)}>›</button>}
      </div>

      {roster.length > 1 && <div className="gang-recruit__dots">
        {/* tabIndex -1: no teclado/controle o carrossel anda pelas setas ‹ › */}
        {roster.map((member, index) => <button key={member.id} tabIndex={-1} className={index === rosterIndex ? 'is-active' : ''} onClick={() => setRosterIndex(index)} />)}
      </div>}

      {roster.length < rosterLimit && <button type="button" className="gk-botao gang-roster-carousel__recrutar" onClick={startRecruitment}><b>+</b>{t('games.gangues.recruitment.title')}</button>}
    </section>
  )
}
