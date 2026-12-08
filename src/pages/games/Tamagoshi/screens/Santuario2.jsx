import { useEffect, useState } from 'react'
import bgDia from '../arte/cenario-dia.webp'
import bgTarde from '../arte/cenario-tarde.webp'
import bgNoite from '../arte/cenario-noite.webp'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { getCriaturaById, resolverFalaPet } from '../data/tama2Catalog'
import { BAU_DIARIO_RECOMPENSA, STREAK_RECOMPENSAS, dataLocalHoje } from '../data/tama2Economy'
import {
  calcularPeriodoDia,
  podeResgatarCheckin,
  resolverReacaoNatural,
  useTama2Store,
} from '../store/useTama2Store'
import { sincronizarNotificacoesTama } from '../engine/tamaNotifications'
import { sfx } from '../sfx'
import TamaSprite6x from '../components/TamaSprite6x'
import AtividadeInterativa from '../components/AtividadeInterativa'
import MercadoModal from '../components/MercadoModal'
import MinigamesModal from '../components/MinigamesModal'
import TamaTutorial from '../components/TamaTutorial'
import { trackTama } from '../engine/tamaAnalytics'
import { socialReward, streakStatus } from '../store/tamaProgress'
import { useTamaInput } from '../components/useTamaInput'

const CENARIOS = {
  dia:   { img: bgDia,   key: 'tama.cenarios.dia' },
  tarde: { img: bgTarde, key: 'tama.cenarios.tarde' },
  noite: { img: bgNoite, key: 'tama.cenarios.noite' },
}

const ACOES = [
  { id: 'alimentar', emoji: '🍖' },
  { id: 'brincar',   emoji: '🎮' },
  { id: 'banhar',    emoji: '🛁' },
  { id: 'dormir',    emoji: '💤' },
  { id: 'carinho',   emoji: '❤️' },
  { id: 'conversar', emoji: '💬' },
  { id: 'mercado',   emoji: '🏪' },
  { id: 'minigames', emoji: '🕹️' },
]

function StatBar({ icon, label, value, color }) {
  const pct = Math.round(value)
  const low = pct < 30
  return (
    <div className={`t2-stat ${low ? 'is-low' : ''}`}>
      <div className="t2-stat-head">
        <span>
          {icon} {label}
        </span>
        <strong>{pct}%</strong>
      </div>
      <div className="t2-stat-track">
        <div className="t2-stat-fill" style={{ width: `${pct}%`, background: low ? '#EF4444' : color }} />
      </div>
    </div>
  )
}

export default function Santuario2() {
  const { t, locale } = useLanguage()
  const {
    pets,
    activeIndex,
    setActiveIndex,
    ciclarPet,
    executarAcao,
    dispararBanter,
    setScreen,
    toggleQa,
    qaOpen,
    timeScale,
    forcedTimeOfDay,
    moedas,
    missoes,
    missoesData,
    bauDiarioResgatado,
    socialHistory,
    tutorialsSeen,
    tutorialsSkipped,
    dismissTutorial,
    verificarNovoDia,
    ultimoCheckin,
    ultimoToast,
    notificationsPrompted,
    setNotificationsEnabled,
    setNotificationsPrompted,
    resgatarCheckinDiario,
    resgatarBauDiario,
    renomearPet,
    limparToast,
    tick,
  } = useTama2Store()

  const [hearts, setHearts] = useState([])
  const [now, setNow] = useState(Date.now())
  const [atividade, setAtividade] = useState(null)
  const [mercadoOpen, setMercadoOpen] = useState(false)
  const [minigamesOpen, setMinigamesOpen] = useState(false)
  const [editandoNome, setEditandoNome] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [pendingLesson, setPendingLesson] = useState(null)
  const lesson = tutorialsSkipped ? null : !tutorialsSeen.santuario ? 'santuario' : pendingLesson

  useEffect(() => { tick() }, [tick])

  const closeLesson = (skipAll = false) => {
    tick(true)
    dismissTutorial(lesson, skipAll)
    setPendingLesson(null)
  }

  const teach = (id) => {
    if (tutorialsSkipped || tutorialsSeen[id]) return false
    setPendingLesson(id)
    return true
  }

  useEffect(() => {
    const id = setInterval(() => {
      tick(Boolean(lesson))
      if (missoesData !== dataLocalHoje()) verificarNovoDia()
      setNow(Date.now())
    }, 1000)
    return () => clearInterval(id)
  }, [tick, verificarNovoDia, missoesData, lesson])

  useEffect(() => {
    if (lesson || pets.length < 2) return
    const id = setInterval(() => {
      if (Math.random() < 0.45) dispararBanter()
    }, 16000)
    return () => clearInterval(id)
  }, [pets.length, dispararBanter, lesson])

  useEffect(() => {
    if (!ultimoToast) return
    const id = setTimeout(() => limparToast(), 3600)
    return () => clearTimeout(id)
  }, [ultimoToast, limparToast])

  // Botao Voltar fecha modais do Santuario antes de sair da tela
  useEffect(() => {
    if (!platform.features.supportsHardwareBack) return
    return platform.navigation.onBackButton(() => {
      if (lesson) { closeLesson(); return true }
      if (atividade) { setAtividade(null); return true }
      if (mercadoOpen) { setMercadoOpen(false); return true }
      if (minigamesOpen) { setMinigamesOpen(false); return true }
      if (editandoNome) { setEditandoNome(false); return true }
      return false
    })
  }, [atividade, mercadoOpen, minigamesOpen, editandoNome, lesson])

  const activePet = pets[activeIndex] || pets[0]
  const activeCriatura = activePet ? getCriaturaById(activePet.criaturaId) : null
  const activeNome = activePet?.apelido || activeCriatura?.nome || ''

  const spawnHeart = (emoji = '❤️') => {
    const id = Date.now() + Math.random()
    setHearts((h) => [...h.slice(-5), { id, emoji, x: 40 + Math.random() * 20 }])
    setTimeout(() => {
      setHearts((h) => h.filter((item) => item.id !== id))
    }, 1100)
  }

  const handleAction = (acaoId) => {
    if (acaoId === 'mercado') {
      sfx.clique()
      platform.haptics.impact('light')
      teach('mercado')
      setMercadoOpen(true)
      return
    }
    if (acaoId === 'minigames') {
      sfx.clique()
      platform.haptics.impact('light')
      teach('minigames')
      setMinigamesOpen(true)
      return
    }
    if (acaoId === 'alimentar' || acaoId === 'banhar' || acaoId === 'brincar') {
      sfx.clique()
      platform.haptics.impact('light')
      teach(acaoId)
      setAtividade(acaoId)
      return
    }
    const res = executarAcao(acaoId)
    if (res?.bloqueada) return
    if (res?.subiuNivel) {
      sfx.levelUp()
      platform.haptics.notification('success')
    } else {
      sfx.sucesso()
      platform.haptics.impact('light')
    }
    if (acaoId === 'carinho') spawnHeart('❤️')
    else if (acaoId === 'conversar') spawnHeart('💬')
    sincronizarNotificacoesTama(useTama2Store.getState(), t)
  }

  const handleConcluirAtividade = (modo, opts = {}) => {
    setAtividade(null)
    const res = executarAcao(modo, opts)
    if (res?.subiuNivel) {
      sfx.levelUp()
      platform.haptics.notification('success')
    } else {
      sfx.conclusao()
      platform.haptics.notification('success')
    }
    if (modo === 'alimentar') spawnHeart('🍖')
    else if (modo === 'banhar') spawnHeart('✨')
    else if (modo === 'brincar') spawnHeart('⭐')
    sincronizarNotificacoesTama(useTama2Store.getState(), t)
  }

  const handleAtivarNotifPrompt = async () => {
    sfx.clique()
    setNotificationsPrompted(true)
    const perm = await platform.notifications.requestPermission()
    trackTama('notifications_permission', { concedida: perm === 'granted', origem: 'convite' })
    setNotificationsEnabled(perm === 'granted')
    if (perm === 'granted') {
      platform.haptics.notification('success')
      sincronizarNotificacoesTama(useTama2Store.getState(), t)
    }
  }

  const { focusIndex, inputMode, gamepadName } = useTamaInput({
    itemCount: ACOES.length,
    onSelect: (idx) => {
      const a = ACOES[idx]
      if (a) handleAction(a.id)
    },
    onCancel: () => {
      if (qaOpen) toggleQa()
    },
    onPrevPet: () => ciclarPet(-1),
    onNextPet: () => ciclarPet(1),
    onSelectPetIndex: (idx) => {
      if (idx < pets.length) setActiveIndex(idx)
    },
    onPetAction: () => handleAction('carinho'),
    onTalkAction: () => handleAction('conversar'),
    onToggleQa: toggleQa,
    enabled: !lesson && !qaOpen && !atividade && !mercadoOpen && !minigamesOpen && !editandoNome,
  })

  if (!activePet || !activeCriatura) return null

  const periodo = calcularPeriodoDia(forcedTimeOfDay)
  const cenario = CENARIOS[periodo] || CENARIOS.dia
  const xpMeta = activePet.vinculoNivel * 100
  const xpPct = Math.min(100, Math.round((activePet.vinculoXp / xpMeta) * 100))
  const falaAtual = now < activePet.falaAte ? resolverFalaPet(activePet, locale, t) : ''

  const temCheckin = podeResgatarCheckin(ultimoCheckin)
  const { nextDay: proxDia } = streakStatus(useTama2Store.getState(), new Date(now))
  const premioHoje = STREAK_RECOMPENSAS[proxDia - 1] || STREAK_RECOMPENSAS[0]
  const todasMissoesFeitas = (missoes || []).length > 0 && missoes.every((m) => m.concluida)
  const mostrarPromptNotif = platform.features.supportsLocalNotifications && !notificationsPrompted

  return (
    <div className="t2-santuario" data-periodo={periodo}>
      <header className="t2-topbar">
        <div className="t2-pet-tabs" role="tablist" aria-label={t('tama.santuario.tabsAria')}>
          {pets.map((p, i) => {
            const c = getCriaturaById(p.criaturaId)
            const alerta = p.fome < 30 || p.higiene < 25 || p.diversao < 25
            return (
              <button
                key={p.uid}
                role="tab"
                aria-selected={i === activeIndex}
                className={`t2-pet-tab ${i === activeIndex ? 'is-active' : ''} ${alerta ? 'is-alert' : ''}`}
                style={{ '--pet-color': c.cor }}
                onClick={() => {
                  sfx.clique()
                  setActiveIndex(i)
                }}
              >
                <span>{c.emoji}</span>
                <span>{p.apelido || c.nome}</span>
                <small>{t('tama.santuario.nivelCurto', { nivel: p.vinculoNivel })}</small>
              </button>
            )
          })}
          {pets.length < 3 && (
            <button className="t2-pet-tab is-add" onClick={() => setScreen('selecao')}>
              {t('tama.santuario.adotarMais', { count: pets.length })}
            </button>
          )}
        </div>

        <div className="t2-top-meta">
          <span className="t2-pill">{t(cenario.key)}</span>
          <button
            type="button"
            className="t2-pill is-coin is-clickable"
            onClick={() => handleAction('mercado')}
            title={t('tama.mercado.titulo')}
          >
            🪙 {moedas}
          </button>
          {platform.features.showQaTools && timeScale > 1 && (
            <span className="t2-pill is-speed">⚡ {timeScale}x</span>
          )}
          {gamepadName && <span className="t2-pad-badge">{t('tama.santuario.gamepadBadge')}</span>}
          <button
            className="t2-btn-icon"
            onClick={() => {
              sfx.clique()
              setScreen('titulo')
            }}
            title={t('tama.santuario.telaInicialTitle')}
          >
            🏠
          </button>
          <button
            className="t2-btn-icon"
            onClick={() => {
              sfx.clique()
              toggleQa()
            }}
            title={t('tama.santuario.opcoesTitle')}
          >
            ⚙️
          </button>
        </div>
      </header>

      {ultimoToast && (
        <div className="t2-global-toast" role="status">
          {t(ultimoToast.key, ultimoToast.params)}
        </div>
      )}

      {mostrarPromptNotif && (
        <div className="t2-notif-banner">
          <div>
            <strong>{t('tama.notificacoesPrompt.titulo')}</strong>
            <p>{t('tama.notificacoesPrompt.texto')}</p>
          </div>
          <div className="t2-notif-actions">
            <button type="button" className="t2-btn-primary t2-btn-sm" onClick={handleAtivarNotifPrompt}>
              {t('tama.notificacoesPrompt.ativar')}
            </button>
            <button
              type="button"
              className="t2-btn-ghost t2-btn-sm"
              onClick={() => setNotificationsPrompted(true)}
            >
              {t('tama.notificacoesPrompt.agoraNao')}
            </button>
          </div>
        </div>
      )}

      {temCheckin && (
        <div className="t2-checkin-banner">
          <div className="t2-checkin-info">
            <strong>{t('tama.bonus.checkinTitulo', { dia: proxDia })}</strong>
            {premioHoje.itemBonus && <span>{t('tama.bonus.checkinDia7Extra')}</span>}
          </div>
          <button
            type="button"
            className="t2-btn-primary t2-btn-sm"
            onClick={() => {
              if (teach('checkin')) return
              const res = resgatarCheckinDiario()
              if (res) {
                sfx.levelUp()
                platform.haptics.notification('success')
                spawnHeart('🎁')
              }
            }}
          >
            {t('tama.bonus.checkinBotao', { moedas: premioHoje.moedas })}
          </button>
        </div>
      )}

      <main className="t2-main-grid">
        <section
          className="t2-stage"
          style={{ backgroundImage: `url(${cenario.img})` }}
          aria-label={t('tama.santuario.palcoAria')}
        >
          <div className="t2-stage-vignette" />

          <div className="t2-particles" aria-hidden="true">
            {hearts.map((h) => (
              <span key={h.id} className="t2-particle" style={{ left: `${h.x}%` }}>
                {h.emoji}
              </span>
            ))}
          </div>

          {falaAtual && (
            <div className="t2-speech-bubble" key={`${activePet.uid}-${activePet.falaAte}`}>
              <strong>{activeNome}:</strong> “{falaAtual}”
            </div>
          )}

          <div className={`t2-stage-pets count-${pets.length}`}>
            {pets.map((p, i) => {
              const isFocus = i === activeIndex
              const reacao = resolverReacaoNatural(p, now)
              const c = getCriaturaById(p.criaturaId)
              const pNome = p.apelido || c.nome
              return (
                <div key={p.uid} className={`t2-stage-slot ${isFocus ? 'is-center' : 'is-side'}`}>
                  <TamaSprite6x
                    criaturaId={p.criaturaId}
                    reacao={reacao}
                    size={isFocus ? 200 : 128}
                    active={isFocus}
                    title={
                      isFocus
                        ? t('tama.santuario.dicaCarinhoTitle')
                        : t('tama.santuario.trocarPara', { nome: pNome })
                    }
                    onClick={() => {
                      if (isFocus) handleAction('carinho')
                      else {
                        sfx.clique()
                        setActiveIndex(i)
                      }
                    }}
                    onDoubleClick={() => {
                      if (isFocus) {
                        sfx.sucesso()
                        platform.haptics.impact('medium')
                        executarAcao('cutucar')
                        spawnHeart('😆')
                      }
                    }}
                  />
                  <span className="t2-slot-name">
                    {pNome} {isFocus ? '★' : ''}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="t2-stage-tip">{t('tama.santuario.dicaToque', { nome: activeNome })}</div>

          {atividade && !lesson && (
            <AtividadeInterativa
              modo={atividade}
              pet={activePet}
              onConcluir={handleConcluirAtividade}
              onCancelar={() => setAtividade(null)}
            />
          )}
        </section>

        <aside className="t2-sidebar">
          <div className="t2-card-panel">
            <div className="t2-pet-header">
              <div>
                {editandoNome ? (
                  <form
                    className="t2-rename-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      renomearPet(activePet.uid, novoNome)
                      setEditandoNome(false)
                      sfx.sucesso()
                    }}
                  >
                    <input
                      type="text"
                      className="t2-rename-input"
                      value={novoNome}
                      maxLength={18}
                      placeholder={t('tama.bonus.renomearPlaceholder')}
                      onChange={(e) => setNovoNome(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="t2-btn-mini">
                      {t('tama.bonus.salvar')}
                    </button>
                    <button type="button" className="t2-btn-mini" onClick={() => setEditandoNome(false)}>
                      ✕
                    </button>
                  </form>
                ) : (
                  <div className="t2-pet-title-row">
                    <h2>
                      {activeCriatura.emoji} {activeNome}
                    </h2>
                    <button
                      type="button"
                      className="t2-btn-rename"
                      title={t('tama.bonus.renomearTitle')}
                      onClick={() => {
                        setNovoNome(activeNome)
                        setEditandoNome(true)
                      }}
                    >
                      ✏️
                    </button>
                  </div>
                )}
                <span className="t2-pers-tag" style={{ background: activeCriatura.cor }}>
                  {t(`tama.tipos.${activeCriatura.tipo}`)}
                </span>
              </div>
              <button className="t2-btn-mini" onClick={() => setScreen('selecao')}>
                {t('tama.santuario.trocarGrupo')}
              </button>
            </div>

            <div className="t2-bond-box">
              <div className="t2-stat-head">
                <span>{t('tama.santuario.amizadeNivel', { nivel: activePet.vinculoNivel })}</span>
                <strong>{t('tama.santuario.xpFormato', { xp: activePet.vinculoXp, meta: xpMeta })}</strong>
              </div>
              <div className="t2-stat-track">
                <div className="t2-stat-fill is-bond" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <div className="t2-stats-list">
              <StatBar icon="🍖" label={t('tama.stats.fome')} value={activePet.fome} color="#F59E0B" />
              <StatBar icon="🎮" label={t('tama.stats.diversao')} value={activePet.diversao} color="#8B5CF6" />
              <StatBar icon="🛁" label={t('tama.stats.higiene')} value={activePet.higiene} color="#06B6D4" />
              <StatBar icon="⚡" label={t('tama.stats.energia')} value={activePet.energia} color="#10B981" />
            </div>
          </div>

          <div className="t2-card-panel">
            <h3 className="t2-panel-title">{t('tama.santuario.missoesTitulo')}</h3>
            <ul className="t2-missions">
              {(missoes || []).map((m) => (
                <li key={m.id} className={m.concluida ? 'is-done' : ''}>
                  <span>
                    {m.concluida ? '✅' : '⬜'} {t(`tama.missoes.${m.id}`)}
                  </span>
                  <strong>
                    {m.atual}/{m.meta}
                  </strong>
                </li>
              ))}
            </ul>
            <div className="t2-chest-wrap">
              {bauDiarioResgatado ? (
                <span className="t2-chest-done">{t('tama.missoes.bauAberto')}</span>
              ) : todasMissoesFeitas ? (
                <button
                  type="button"
                  className="t2-btn-primary t2-btn-full"
                  onClick={() => {
                    if (resgatarBauDiario()) {
                      sfx.levelUp()
                      platform.haptics.notification('success')
                      spawnHeart('🎁')
                    }
                  }}
                >
                  {t('tama.missoes.bauPronto', { moedas: BAU_DIARIO_RECOMPENSA.moedas })}
                </button>
              ) : (
                <span className="t2-chest-hint">{t('tama.missoes.bauFalta')}</span>
              )}
            </div>
          </div>
        </aside>
      </main>

      <footer className="t2-dock-wrap">
        <div className="t2-action-dock t2-action-dock-8">
          {ACOES.map((a, idx) => {
            const focused = inputMode !== 'pointer' && focusIndex === idx
            const label =
              a.id === 'mercado'
                ? t('tama.dock.mercado')
                : a.id === 'minigames'
                  ? t('tama.dock.minigames')
                  : a.id === 'dormir' && activePet.dormindo
                    ? t('tama.acoes.acordar')
                    : t(`tama.acoes.${a.id}`)
            const reward = socialReward(socialHistory, a.id, now)
            const waitMs = reward.remainingMs || reward.fullRewardMs || 0
            const seconds = Math.ceil(waitMs / 1000)
            const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
            return (
              <button
                key={a.id}
                type="button"
                className={`t2-action-btn ${a.id === 'mercado' || a.id === 'minigames' ? 'is-feature' : ''} ${focused ? 'is-focused' : ''}`}
                aria-disabled={reward.remainingMs > 0 || undefined}
                onClick={() => handleAction(a.id)}
              >
                <span className="t2-action-emoji">{a.emoji}</span>
                <span className="t2-action-label">{label}</span>
                {waitMs > 0 && (
                  <small className="t2-social-countdown">
                    {t(reward.remainingMs ? 'tama.tutorial.cooldown' : 'tama.tutorial.reduced', { time: countdown })}
                  </small>
                )}
              </button>
            )
          })}
        </div>
        {(gamepadName || platform.features.showPointerHints) && (
          <div className="t2-input-hint">
            <span>{t('tama.santuario.dicaTeclado')}</span>
            <span>{t('tama.santuario.dicaGamepad')}</span>
          </div>
        )}
      </footer>

      <MercadoModal open={mercadoOpen && !lesson} onClose={() => setMercadoOpen(false)} />
      {lesson && <TamaTutorial lesson={lesson} onDismiss={closeLesson} />}
      <MinigamesModal open={minigamesOpen && !lesson} onClose={() => setMinigamesOpen(false)} />
    </div>
  )
}
