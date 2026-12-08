import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import { REACOES_GRID } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import { trackTama } from '../engine/tamaAnalytics'

const SPEEDS = [
  { val: 1,   key: 'vel1' },
  { val: 10,  key: 'vel10' },
  { val: 60,  key: 'vel60' },
  { val: 300, key: 'vel300' },
]

const PERIODOS = [
  { val: 'auto',  key: 'periodoAuto' },
  { val: 'dia',   key: 'periodoDia' },
  { val: 'tarde', key: 'periodoTarde' },
  { val: 'noite', key: 'periodoNoite' },
]

const IDIOMAS = [
  { code: 'pt', label: '🇧🇷 PT' },
  { code: 'en', label: '🇺🇸 EN' },
  { code: 'es', label: '🌎 ES' },
]

export default function OpcoesModal() {
  const navigate = useNavigate()
  const { t, locale, changeLocale } = useLanguage()
  const [aba, setAba] = useState('jogo') // 'jogo' | 'acelerado'
  const [permNegada, setPermNegada] = useState(false)

  const {
    qaOpen,
    setQaOpen,
    soundEnabled,
    toggleSound,
    notificationsEnabled,
    setNotificationsEnabled,
    estatisticasAtivas,
    setEstatisticasAtivas,
    timeScale,
    setTimeScale,
    forcedTimeOfDay,
    setForcedTimeOfDay,
    forcarReacao,
    dispararBanter,
    drenarBarras,
    encherTudo,
    subirAmizade,
    sortearTresPets,
    setScreen,
    resetarMissoes,
  } = useTama2Store()

  useEffect(() => {
    if (!qaOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'h') {
        e.preventDefault()
        setQaOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)

    let rafId = 0
    let prevB = true
    let prevStart = true
    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      const pad = Array.from(pads || []).find(Boolean)
      if (pad) {
        const bDown = Boolean(pad.buttons?.[1]?.pressed)
        const sDown = Boolean(pad.buttons?.[9]?.pressed)
        if ((bDown && !prevB) || (sDown && !prevStart)) {
          setQaOpen(false)
          return
        }
        prevB = bDown
        prevStart = sDown
      }
      rafId = requestAnimationFrame(poll)
    }
    rafId = requestAnimationFrame(poll)

    return () => {
      window.removeEventListener('keydown', onKey)
      cancelAnimationFrame(rafId)
    }
  }, [qaOpen, setQaOpen])

  if (!qaOpen) return null

  const handleToggleNotif = async () => {
    sfx.clique()
    if (notificationsEnabled) {
      setNotificationsEnabled(false)
      setPermNegada(false)
      await platform.notifications.cancelAll()
      return
    }
    const perm = await platform.notifications.requestPermission()
    trackTama('notifications_permission', { concedida: perm === 'granted', origem: 'opcoes' })
    if (perm === 'granted') {
      setNotificationsEnabled(true)
      setPermNegada(false)
      platform.haptics.notification('success')
    } else {
      setNotificationsEnabled(false)
      setPermNegada(true)
    }
  }

  return (
    <div className="t2-qa-backdrop" onClick={() => setQaOpen(false)}>
      <div className="t2-qa-panel" onClick={(e) => e.stopPropagation()}>
        <div className="t2-qa-header">
          <div>
            <strong>{t('tama.opcoes.titulo')}</strong>
            <span className="t2-qa-sub">{t('tama.opcoes.subtitulo')}</span>
          </div>
          <button
            className="t2-qa-close"
            onClick={() => setQaOpen(false)}
            aria-label={t('tama.opcoes.fecharAria')}
          >
            ✕
          </button>
        </div>

        {platform.features.showQaTools && (
          <div className="t2-opt-tabs">
            <button
              className={`t2-opt-tab ${aba === 'jogo' ? 'is-on' : ''}`}
              onClick={() => setAba('jogo')}
            >
              {t('tama.opcoes.abaJogo')}
            </button>
            <button
              className={`t2-opt-tab ${aba === 'acelerado' ? 'is-on' : ''}`}
              onClick={() => setAba('acelerado')}
            >
              {t('tama.opcoes.abaAcelerado')}
            </button>
          </div>
        )}

        {aba === 'jogo' || !platform.features.showQaTools ? (
          <>
            <div className="t2-qa-section">
              <label>{t('tama.opcoes.audioLabel')}</label>
              <button
                className={`t2-qa-btn t2-btn-full ${soundEnabled ? 'is-ok' : ''}`}
                onClick={() => {
                  toggleSound()
                  platform.haptics.impact('light')
                }}
              >
                {soundEnabled ? t('tama.opcoes.somLigado') : t('tama.opcoes.somMutado')}
              </button>
            </div>

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.idiomaLabel')}</label>
              <div className="t2-qa-grid-3">
                {IDIOMAS.map((lang) => (
                  <button
                    key={lang.code}
                    className={`t2-qa-btn ${locale === lang.code ? 'is-on' : ''}`}
                    onClick={() => {
                      sfx.clique()
                      trackTama('language_change', { idioma: lang.code })
                      changeLocale(lang.code)
                    }}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            {platform.features.supportsLocalNotifications && (
              <div className="t2-qa-section">
                <label>{t('tama.opcoes.notificacoesLabel')}</label>
                <button
                  className={`t2-qa-btn t2-btn-full ${notificationsEnabled ? 'is-ok' : ''}`}
                  onClick={handleToggleNotif}
                >
                  {notificationsEnabled ? t('tama.opcoes.notifLigadas') : t('tama.opcoes.notifDesligadas')}
                </button>
                {permNegada && <p className="t2-opt-warn">{t('tama.opcoes.notifPermissaoNegada')}</p>}
              </div>
            )}

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.estatisticasLabel')}</label>
              <button
                className={`t2-qa-btn t2-btn-full ${estatisticasAtivas ? 'is-ok' : ''}`}
                onClick={() => {
                  sfx.clique()
                  setEstatisticasAtivas(!estatisticasAtivas)
                }}
              >
                {estatisticasAtivas ? t('tama.opcoes.estatisticasLigadas') : t('tama.opcoes.estatisticasDesligadas')}
              </button>
              <p className="t2-opt-hint">{t('tama.opcoes.estatisticasExplica')}</p>
            </div>

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.horarioLabel')}</label>
              <div className="t2-qa-grid-4">
                {PERIODOS.map((p) => (
                  <button
                    key={p.val}
                    className={`t2-qa-btn ${forcedTimeOfDay === p.val ? 'is-on' : ''}`}
                    onClick={() => {
                      sfx.clique()
                      setForcedTimeOfDay(p.val)
                    }}
                  >
                    {t(`tama.opcoes.${p.key}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.navegacaoLabel')}</label>
              <div className="t2-qa-grid-2">
                <button
                  className="t2-qa-btn"
                  onClick={() => {
                    sfx.clique()
                    setScreen('titulo')
                    setQaOpen(false)
                  }}
                >
                  {t('tama.opcoes.telaInicial')}
                </button>
                <button
                  className="t2-qa-btn"
                  onClick={() => {
                    sfx.clique()
                    setScreen('selecao')
                    setQaOpen(false)
                  }}
                >
                  {t('tama.opcoes.trocarGrupo')}
                </button>
                {platform.features.showExitToPortal && (
                  <button
                    className="t2-qa-btn is-warn t2-btn-span-all"
                    onClick={() => {
                      sfx.clique()
                      setQaOpen(false)
                      navigate('/games')
                    }}
                  >
                    {t('tama.opcoes.sairPortal')}
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="t2-qa-section">
              <label>{t('tama.opcoes.velocidadeLabel')}</label>
              <div className="t2-qa-grid-4">
                {SPEEDS.map((s) => (
                  <button
                    key={s.val}
                    className={`t2-qa-btn ${timeScale === s.val ? 'is-on' : ''}`}
                    onClick={() => setTimeScale(s.val)}
                  >
                    {t(`tama.opcoes.${s.key}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.reacoesLabel')}</label>
              <div className="t2-qa-grid-3">
                {Object.entries(REACOES_GRID).map(([key, info]) => (
                  <button key={key} className="t2-qa-btn" onClick={() => forcarReacao(key)}>
                    {info.emoji} {t(`tama.reacoes.${key}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.acoesRapidasLabel')}</label>
              <div className="t2-qa-grid-2">
                <button className="t2-qa-btn" onClick={dispararBanter}>
                  {t('tama.opcoes.conversaPets')}
                </button>
                <button className="t2-qa-btn" onClick={subirAmizade}>
                  {t('tama.opcoes.maisAmizade')}
                </button>
                <button className="t2-qa-btn is-warn" onClick={drenarBarras}>
                  {t('tama.opcoes.drenarBarras')}
                </button>
                <button className="t2-qa-btn is-ok" onClick={encherTudo}>
                  {t('tama.opcoes.encherTudo')}
                </button>
                <button
                  className="t2-qa-btn"
                  onClick={() => {
                    sortearTresPets()
                    setQaOpen(false)
                  }}
                >
                  {t('tama.opcoes.sortearPets')}
                </button>
                <button className="t2-qa-btn" onClick={resetarMissoes}>
                  {t('tama.opcoes.resetarMissoes')}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
