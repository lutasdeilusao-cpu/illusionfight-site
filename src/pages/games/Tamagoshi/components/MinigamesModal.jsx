import { useEffect, useState } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { platform } from '../../../../platform'
import {
  PuzzleDecoder,
  PuzzleLabirinto,
  PuzzleSimonSays,
  PuzzleSlidingTiles,
  PuzzleStealthGrid,
} from '../../../../components/Puzzles'
import {
  MINIGAME_DIFICULDADES,
  TAMA_MINIGAMES,
  custoEnergiaMinigame,
} from '../data/tama2Economy'
import { getCriaturaById } from '../data/tama2Catalog'
import { useTama2Store } from '../store/useTama2Store'
import { sfx } from '../sfx'
import TamaSprite6x from './TamaSprite6x'
import { trackTama } from '../engine/tamaAnalytics'
import puzzlePicnic from '../arte/puzzle-picnic.webp'
import '../Tama2Minigames.css'

const MINI_ARTES_GLOB = import.meta.glob('../arte/mini-*.webp', {
  eager: true,
  import: 'default',
})

function arteDoMinigame(id) {
  const key = `../arte/mini-${id}.webp`
  return MINI_ARTES_GLOB[key] || null
}

const STEALTH_CFG = {
  easy:   { size: 4, hasTimer: true, timerSegundos: 35, cameraCount: 3, visionRange: 2 },
  medium: { size: 7, hasTimer: true, timerSegundos: 60, cameraCount: 5, visionRange: 2 },
  hard:   { size: 10, hasTimer: true, timerSegundos: 85, cameraCount: 7, visionRange: 3 },
}

function formatTempo(ms) {
  if (!ms) return '--'
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`
}

export default function MinigamesModal({ open, inicial, onClose }) {
  const { t } = useLanguage()
  const [fase, setFase] = useState('hub') // 'hub' | 'dificuldade' | 'jogando' | 'resultado'
  const [jogo, setJogo] = useState(null)
  const [dif, setDif] = useState('easy')
  const [inicioMs, setInicioMs] = useState(0)
  const [resultado, setResultado] = useState(null)
  const [erroEnergia, setErroEnergia] = useState(false)

  const {
    pets,
    activeIndex,
    moedas,
    minigameRecordes,
    consumirEnergiaMinigame,
    registrarResultadoMinigame,
  } = useTama2Store()

  useEffect(() => {
    const selecionado = open && inicial ? TAMA_MINIGAMES.find((g) => g.id === inicial) : null
    setFase(selecionado ? 'dificuldade' : 'hub')
    setJogo(selecionado || null)
    setResultado(null)
    setErroEnergia(false)
  }, [open, inicial])

  useEffect(() => {
    if (!open) return
    sfx.abrirPainel()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (fase === 'hub') {
          sfx.fecharPainel()
          onClose()
        } else {
          sfx.voltar()
          setFase('hub')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, fase, onClose])

  if (!open) return null

  const activePet = pets[activeIndex] || pets[0]
  const activeCriatura = activePet ? getCriaturaById(activePet.criaturaId) : null
  const petNome = activePet?.apelido || activeCriatura?.nome || ''
  const petEmoji = activeCriatura?.emoji || '🐾'
  const energiaPet = Math.round(activePet?.energia || 0)

  const abrirDificuldade = (g) => {
    sfx.clique()
    setErroEnergia(false)
    setJogo(g)
    setFase('dificuldade')
  }

  const iniciarPartida = (dificuldade) => {
    if (!jogo) return
    const ok = consumirEnergiaMinigame(jogo.id)
    if (!ok) {
      sfx.erro()
      platform.haptics.notification('error')
      setErroEnergia(true)
      return
    }
    sfx.minigameInicio()
    platform.haptics.impact('light')
    trackTama('minigame_start', { jogo: jogo.id, dificuldade })
    setErroEnergia(false)
    setDif(dificuldade)
    setInicioMs(Date.now())
    setResultado(null)
    setFase('jogando')
  }

  const finalizar = (venceu) => {
    const tempoMs = Math.max(500, Date.now() - inicioMs)
    const resumo = registrarResultadoMinigame({
      gameId: jogo.id,
      difficulty: dif,
      venceu,
      tempoMs,
    })
    if (venceu) {
      sfx.minigameVitoria()
      if (resumo?.novoRecorde) sfx.notificacao()
      if (resumo?.subiuNivel) sfx.levelUp()
      if (activeCriatura) sfx.vozPet(activeCriatura.slug, 'brincando')
      platform.haptics.notification('success')
    } else {
      sfx.minigameDerrota()
      platform.haptics.impact('medium')
    }
    setResultado({ venceu, tempoMs, ...resumo })
    setFase('resultado')
  }

  const renderPuzzle = () => {
    if (!jogo) return null
    const props = { onSolve: () => finalizar(true), onFail: () => finalizar(false) }
    const baseCfg = { theme: 'tama', petEmoji }
    switch (jogo.id) {
      case 'simon':
        return <PuzzleSimonSays {...props} config={{ ...baseCfg, difficulty: dif }} />
      case 'sliding':
        return (
          <PuzzleSlidingTiles
            {...props}
            config={{
              ...baseCfg,
              size: dif === 'hard' ? 5 : dif === 'medium' ? 4 : 3,
              puzzleImage: puzzlePicnic,
            }}
          />
        )
      case 'labirinto':
        return <PuzzleLabirinto {...props} config={{ ...baseCfg, difficulty: dif }} />
      case 'decoder':
        return <PuzzleDecoder {...props} config={{ ...baseCfg, difficulty: dif }} />
      case 'stealth':
        return <PuzzleStealthGrid {...props} config={{ ...baseCfg, ...(STEALTH_CFG[dif] || STEALTH_CFG.easy) }} />
      default:
        return null
    }
  }

  return (
    <div className="t2-qa-backdrop" onClick={fase === 'jogando' ? undefined : onClose}>
      <div className="t2-qa-panel t2-mini-panel" onClick={(e) => e.stopPropagation()}>
        <div className="t2-qa-header">
          <div>
            <strong>{t('tama.minigames.titulo')}</strong>
            <span className="t2-qa-sub">{t('tama.minigames.subtitulo', { nome: petNome })}</span>
          </div>
          <div className="t2-market-hero-right">
            <span className="t2-pill is-coin">🪙 {moedas}</span>
            <button className="t2-qa-close" onClick={onClose} aria-label={t('tama.opcoes.fecharAria')}>
              ✕
            </button>
          </div>
        </div>

        <div className="t2-mini-energy-bar">
          <span>{t('tama.minigames.energiaAtual', { nome: petNome, val: energiaPet })}</span>
          {erroEnergia && <strong className="t2-mini-warn">{t('tama.minigames.semEnergia', { nome: petNome })}</strong>}
        </div>

        {fase === 'hub' && (
          <div className="t2-mini-grid">
            {TAMA_MINIGAMES.map((g) => {
              const arte = arteDoMinigame(g.id)
              const rec = minigameRecordes?.[`${g.id}_easy`]
              return (
                <button
                  key={g.id}
                  type="button"
                  className="t2-mini-card"
                  style={{ '--mini-color': g.cor }}
                  onClick={() => abrirDificuldade(g)}
                >
                  <div className={`t2-mini-thumb ${arte ? 'has-art' : ''}`}>
                    {arte && <img src={arte} alt="" className="t2-thumb-img" decoding="sync" />}
                    <span className="t2-mini-emoji">{g.emoji}</span>
                    <span className="t2-mini-cost">{t('tama.minigames.custoEnergia', { custo: custoEnergiaMinigame(activePet, g) })}</span>
                  </div>
                  <div className="t2-mini-info">
                    <strong>{t(`tama.minigames.catalogo.${g.id}.nome`)}</strong>
                    <p>{t(`tama.minigames.catalogo.${g.id}.desc`)}</p>
                    {rec && <small>{t('tama.minigames.recorde', { tempo: formatTempo(rec) })}</small>}
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {fase === 'dificuldade' && jogo && (
          <div className="t2-mini-dif-wrap">
            <div className="t2-mini-dif-head">
              <h3>
                {jogo.emoji} {t(`tama.minigames.catalogo.${jogo.id}.nome`)}
              </h3>
              <p>{t('tama.minigames.escolhaDificuldade')}</p>
            </div>
            <div className="t2-mini-dif-list">
              {Object.values(MINIGAME_DIFICULDADES).map((d) => {
                const labelKey = d.id === 'easy' ? 'facil' : d.id === 'medium' ? 'medio' : 'dificil'
                const rec = minigameRecordes?.[`${jogo.id}_${d.id}`]
                return (
                  <button
                    key={d.id}
                    type="button"
                    className="t2-mini-dif-btn"
                    style={{ '--dif-color': d.cor }}
                    onClick={() => iniciarPartida(d.id)}
                  >
                    <strong>{t(`tama.minigames.${labelKey}`)}</strong>
                    <span>{t('tama.minigames.recompensa', { moedas: d.moedas, xp: d.xp })}</span>
                    {rec && <small>{t('tama.minigames.recorde', { tempo: formatTempo(rec) })}</small>}
                  </button>
                )
              })}
            </div>
            <button type="button" className="t2-btn-ghost" onClick={() => setFase('hub')}>
              {t('tama.minigames.voltarParque')}
            </button>
          </div>
        )}

        {fase === 'jogando' && jogo && (
          <div className="t2-mini-stage">
            <div className="t2-mini-stage-body t2-mini-stage-cozy">
              {arteDoMinigame(jogo.id) && (
                <img src={arteDoMinigame(jogo.id)} alt="" className="t2-mini-stage-bg" decoding="sync" />
              )}
              <div className="t2-mini-stage-veil" aria-hidden="true" />
              <div className="t2-mini-stage-inner">
                <div className="t2-mini-stage-banner">
                  {activePet && (
                    <div className="t2-mini-cheer-pet">
                      <TamaSprite6x criaturaId={activePet.criaturaId} reacao="brincando" size={56} active />
                    </div>
                  )}
                  <div className="t2-mini-stage-meta">
                    <strong>
                      {jogo.emoji} {t(`tama.minigames.catalogo.${jogo.id}.nome`)}
                    </strong>
                    <span>{t(`tama.minigames.${dif === 'easy' ? 'facil' : dif === 'medium' ? 'medio' : 'dificil'}`)}</span>
                  </div>
                </div>
                {renderPuzzle()}
              </div>
            </div>
            <button type="button" className="t2-btn-ghost" onClick={() => setFase('hub')}>
              {t('tama.minigames.voltarParque')}
            </button>
          </div>
        )}

        {fase === 'resultado' && resultado && jogo && (
          <div className="t2-mini-result">
            <div className="t2-mini-result-emoji">{resultado.venceu ? '🏆' : '💫'}</div>
            <h3>{resultado.venceu ? t('tama.minigames.vitoriaTitulo') : t('tama.minigames.derrotaTitulo')}</h3>
            {!resultado.venceu && <p>{t('tama.minigames.derrotaSub', { nome: petNome })}</p>}
            <div className="t2-mini-gains">
              {t('tama.minigames.ganhos', {
                moedas: resultado.moedasGanhas,
                diversao: resultado.diversaoGanho,
                xp: resultado.xpGanho,
              })}
            </div>
            {resultado.bonusPrimeiroDia > 0 && (
              <div className="t2-mini-bonus">
                {t('tama.minigames.bonusPrimeiroDia', { bonus: resultado.bonusPrimeiroDia })}
              </div>
            )}
            <div className="t2-mini-result-actions">
              <button type="button" className="t2-btn-primary" onClick={() => iniciarPartida(dif)}>
                {t('tama.minigames.jogarNovamente')}
              </button>
              <button type="button" className="t2-btn-ghost" onClick={() => setFase('hub')}>
                {t('tama.minigames.voltarParque')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
