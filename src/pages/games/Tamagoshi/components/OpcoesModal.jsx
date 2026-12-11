import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../../../context/LanguageContext'
import { useRadio } from '../../../../components/RadioNina/RadioNinaContext'
import { platform } from '../../../../platform'
import { REACOES_GRID } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import { trackTama } from '../engine/tamaAnalytics'
import { TAMA_IDIOMAS, useTamaIdioma } from '../i18n/tamaIdioma'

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


export default function OpcoesModal() {
  const navigate = useNavigate()
  const { t, locale } = useLanguage()
  const { escolher: escolherIdioma } = useTamaIdioma()
  const radio = useRadio()
  const [aba, setAba] = useState('jogo') // 'jogo' | 'acelerado'
  const [permNegada, setPermNegada] = useState(false)
  const [confirmandoMenu, setConfirmandoMenu] = useState(false)

  const {
    screen,
    qaOpen,
    setQaOpen,
    setCreditosOpen,
    soundEnabled,
    toggleSound,
    volumeMusica,
    setVolumeMusica,
    volumeEfeitos,
    setVolumeEfeitos,
    somFundo,
    setSomFundo,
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
    if (!qaOpen) {
      setConfirmandoMenu(false)
      return
    }
    sfx.abrirPainel()
    const fechar = () => {
      sfx.fecharPainel()
      setQaOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'h') {
        e.preventDefault()
        if (confirmandoMenu) {
          sfx.voltar()
          setConfirmandoMenu(false)
        } else {
          fechar()
        }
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
          fechar()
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
  }, [qaOpen, confirmandoMenu, setQaOpen])

  if (!qaOpen) return null

  const emGameplay = screen === 'santuario'
  const fundoEfetivo = radio.tocando ? 'radio' : somFundo

  const fecharModal = () => {
    sfx.fecharPainel()
    setQaOpen(false)
  }

  const escolherSomFundo = (modo) => {
    sfx.alternar()
    platform.haptics.impact('light')
    setSomFundo(modo)
    if (modo === 'radio') {
      if (!radio.tocando) {
        if (radio.faixaAtual) radio.alternar()
        else radio.ligar('escolha')
      }
    } else if (radio.tocando) {
      radio.alternar()
    }
  }

  const handleToggleNotif = async () => {
    sfx.alternar()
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
    <div className="t2-qa-backdrop" onClick={fecharModal}>
      <div
        className="t2-qa-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t('tama.opcoes.titulo')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="t2-qa-header">
          <div>
            <strong>{t('tama.opcoes.titulo')}</strong>
            <span className="t2-qa-sub">{t('tama.opcoes.subtitulo')}</span>
          </div>
          <button
            type="button"
            className="t2-qa-close"
            onClick={fecharModal}
            aria-label={t('tama.opcoes.fecharAria')}
          >
            ✕
          </button>
        </div>

        {platform.features.showQaTools && (
          <div className="t2-opt-tabs">
            <button
              type="button"
              className={`t2-opt-tab ${aba === 'jogo' ? 'is-on' : ''}`}
              onClick={() => {
                sfx.swipe()
                setAba('jogo')
              }}
            >
              {t('tama.opcoes.abaJogo')}
            </button>
            <button
              type="button"
              className={`t2-opt-tab ${aba === 'acelerado' ? 'is-on' : ''}`}
              onClick={() => {
                sfx.swipe()
                setAba('acelerado')
              }}
            >
              {t('tama.opcoes.abaAcelerado')}
            </button>
          </div>
        )}

        {aba === 'jogo' || !platform.features.showQaTools ? (
          <>
            {/* ── SEÇÃO ÁUDIO ── */}
            <div className="t2-opt-group">
              <h3 className="t2-opt-group-title">{t('tama.opcoes.secaoAudio')}</h3>

              <div className="t2-qa-section">
                <label>{t('tama.opcoes.somFundoLabel')}</label>
                <div className="t2-qa-grid-2" role="radiogroup" aria-label={t('tama.opcoes.somFundoLabel')}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fundoEfetivo === 'ambiente'}
                    className={`t2-qa-btn ${fundoEfetivo === 'ambiente' ? 'is-ok' : ''}`}
                    onClick={() => escolherSomFundo('ambiente')}
                  >
                    {t('tama.opcoes.somFundoAmbiente')}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fundoEfetivo === 'radio'}
                    className={`t2-qa-btn ${fundoEfetivo === 'radio' ? 'is-on' : ''}`}
                    onClick={() => escolherSomFundo('radio')}
                  >
                    {t('tama.opcoes.somFundoRadio')}
                  </button>
                </div>
                <p className="t2-opt-hint">{t('tama.opcoes.somFundoHint')}</p>
              </div>

              <div className="t2-qa-section">
                <div className="t2-vol-head">
                  <label htmlFor="t2-vol-musica">{t('tama.opcoes.volumeMusicaLabel')}</label>
                  <span>{volumeMusica}/10</span>
                </div>
                <input
                  id="t2-vol-musica"
                  type="range"
                  className="t2-vol-slider"
                  min="0"
                  max="10"
                  step="1"
                  value={volumeMusica}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setVolumeMusica(v)
                    if (fundoEfetivo === 'radio') radio.setVolume(v / 10)
                  }}
                />
              </div>

              <div className="t2-qa-section">
                <label>{t('tama.opcoes.efeitosLabel')}</label>
                <button
                  type="button"
                  className={`t2-qa-btn t2-btn-full ${soundEnabled ? 'is-ok' : ''}`}
                  onClick={() => {
                    const proximo = !soundEnabled
                    toggleSound()
                    if (proximo) setTimeout(() => sfx.alternar(), 20)
                    platform.haptics.impact('light')
                  }}
                >
                  {soundEnabled ? t('tama.opcoes.efeitosLigados') : t('tama.opcoes.efeitosDesligados')}
                </button>
              </div>

              <div className="t2-qa-section">
                <div className="t2-vol-head">
                  <label htmlFor="t2-vol-efeitos">{t('tama.opcoes.volumeEfeitosLabel')}</label>
                  <span>{volumeEfeitos}/10</span>
                </div>
                <input
                  id="t2-vol-efeitos"
                  type="range"
                  className="t2-vol-slider"
                  min="0"
                  max="10"
                  step="1"
                  disabled={!soundEnabled}
                  value={volumeEfeitos}
                  onChange={(e) => {
                    setVolumeEfeitos(Number(e.target.value))
                    sfx.alternar()
                  }}
                />
              </div>
            </div>

            {/* ── SEÇÃO JOGO ── */}
            <div className="t2-opt-group">
              <h3 className="t2-opt-group-title">{t('tama.opcoes.secaoJogo')}</h3>

              <div className="t2-qa-section">
                <label>{t('tama.opcoes.idiomaLabel')}</label>
                <div className="t2-idiomas" role="group" aria-label={t('tama.opcoes.idiomaLabel')}>
                  {TAMA_IDIOMAS.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      lang={lang.code}
                      className={`t2-qa-btn t2-idioma-btn ${locale === lang.code ? 'is-on' : ''}`}
                      onClick={() => {
                        sfx.alternar()
                        trackTama('language_change', { idioma: lang.code })
                        escolherIdioma(lang.code)
                      }}
                    >
                      {lang.nativo}
                    </button>
                  ))}
                </div>
              </div>

              <div className="t2-qa-section">
                <label>{t('tama.opcoes.horarioLabel')}</label>
                <div className="t2-qa-grid-4">
                  {PERIODOS.map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      className={`t2-qa-btn ${forcedTimeOfDay === p.val ? 'is-on' : ''}`}
                      onClick={() => {
                        sfx.alternar()
                        setForcedTimeOfDay(p.val)
                      }}
                    >
                      {t(`tama.opcoes.${p.key}`)}
                    </button>
                  ))}
                </div>
              </div>

              {platform.features.supportsLocalNotifications && (
                <div className="t2-qa-section">
                  <label>{t('tama.opcoes.notificacoesLabel')}</label>
                  <button
                    type="button"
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
                  type="button"
                  className={`t2-qa-btn t2-btn-full ${estatisticasAtivas ? 'is-ok' : ''}`}
                  onClick={() => {
                    sfx.alternar()
                    setEstatisticasAtivas(!estatisticasAtivas)
                  }}
                >
                  {estatisticasAtivas ? t('tama.opcoes.estatisticasLigadas') : t('tama.opcoes.estatisticasDesligadas')}
                </button>
                <p className="t2-opt-hint">{t('tama.opcoes.estatisticasExplica')}</p>
              </div>
            </div>

            {/* ── SEÇÃO AÇÕES ── */}
            <div className="t2-opt-group">
              <h3 className="t2-opt-group-title">{t('tama.opcoes.secaoAcoes')}</h3>

              {confirmandoMenu ? (
                <div className="t2-confirm-box" role="alertdialog" aria-label={t('tama.opcoes.voltarMenu')}>
                  <p>{t('tama.opcoes.confirmarVoltarMenu')}</p>
                  <div className="t2-qa-grid-2">
                    <button
                      type="button"
                      className="t2-qa-btn"
                      onClick={() => {
                        sfx.voltar()
                        setConfirmandoMenu(false)
                      }}
                    >
                      {t('tama.bonus.cancelar')}
                    </button>
                    <button
                      type="button"
                      className="t2-qa-btn is-warn"
                      onClick={() => {
                        sfx.confirmar()
                        setConfirmandoMenu(false)
                        setQaOpen(false)
                        setScreen('titulo')
                      }}
                    >
                      {t('tama.opcoes.confirmar')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="t2-qa-grid-2">
                  {emGameplay && (
                    <>
                      <button
                        type="button"
                        className="t2-qa-btn"
                        onClick={() => {
                          sfx.confirmar()
                          setQaOpen(false)
                          setScreen('selecao')
                        }}
                      >
                        {t('tama.opcoes.trocarGrupo')}
                      </button>
                      <button
                        type="button"
                        className="t2-qa-btn"
                        onClick={() => {
                          sfx.abrirPainel()
                          setConfirmandoMenu(true)
                        }}
                      >
                        {t('tama.opcoes.voltarMenu')}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={`t2-qa-btn ${!emGameplay ? 't2-btn-span-all' : ''}`}
                    onClick={() => {
                      sfx.confirmar()
                      setQaOpen(false)
                      setCreditosOpen(true)
                    }}
                  >
                    {t('tama.opcoes.creditos')}
                  </button>
                  {emGameplay && (
                    <button
                      type="button"
                      className="t2-qa-btn"
                      onClick={fecharModal}
                    >
                      {t('tama.opcoes.fecharAria')}
                    </button>
                  )}
                  {platform.features.showExitToPortal && (
                    <button
                      type="button"
                      className="t2-qa-btn is-warn t2-btn-span-all"
                      onClick={() => {
                        sfx.voltar()
                        setQaOpen(false)
                        navigate('/games')
                      }}
                    >
                      {t('tama.opcoes.sairPortal')}
                    </button>
                  )}
                </div>
              )}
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
                    type="button"
                    className={`t2-qa-btn ${timeScale === s.val ? 'is-on' : ''}`}
                    onClick={() => {
                      sfx.alternar()
                      setTimeScale(s.val)
                    }}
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
                  <button key={key} type="button" className="t2-qa-btn" onClick={() => forcarReacao(key)}>
                    {info.emoji} {t(`tama.reacoes.${key}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="t2-qa-section">
              <label>{t('tama.opcoes.acoesRapidasLabel')}</label>
              <div className="t2-qa-grid-2">
                <button type="button" className="t2-qa-btn" onClick={dispararBanter}>
                  {t('tama.opcoes.conversaPets')}
                </button>
                <button type="button" className="t2-qa-btn" onClick={subirAmizade}>
                  {t('tama.opcoes.maisAmizade')}
                </button>
                <button type="button" className="t2-qa-btn is-warn" onClick={drenarBarras}>
                  {t('tama.opcoes.drenarBarras')}
                </button>
                <button type="button" className="t2-qa-btn is-ok" onClick={encherTudo}>
                  {t('tama.opcoes.encherTudo')}
                </button>
                <button
                  type="button"
                  className="t2-qa-btn"
                  onClick={() => {
                    sfx.itemNovo()
                    sortearTresPets()
                    setQaOpen(false)
                  }}
                >
                  {t('tama.opcoes.sortearPets')}
                </button>
                <button type="button" className="t2-qa-btn" onClick={resetarMissoes}>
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
