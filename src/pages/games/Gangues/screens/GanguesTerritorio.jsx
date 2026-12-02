import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLanguage } from '../../../../context/LanguageContext'
import { useGanguesStore } from '../store/useGanguesStore'
import { sfx } from '../../../../lib/sfx'
import enemiesData from '../data/gangues-enemies.json'
import { GANGUES_TERRITORIO_POR_ID, estadoNo, estadoTerritorio, precisaVoltarNoInformante } from '../data/ganguesTerritorios.js'
import { getGanguesEnemyPortraitById } from '../data/ganguesEnemyPortraits.js'
import '../styles/tela-kit.css'
import './GanguesStory.css'

/* ══════════════════════════════════════════════════════════════
   MODO HISTÓRIA — dentro de um território
   Os pontos a dominar viram uma trilha. Cada ponto é uma luta;
   o último é o chefe, que só abre com todos os pontos dominados.

   Ao entrar num ponto: apresentação curta do desafiante (NeoGuide
   ou o próprio inimigo) e então a batalha. Aqui é só o esqueleto —
   o Isaias põe arte dos chefes e os diálogos depois.
   ══════════════════════════════════════════════════════════════ */

// Retrato do desafiante na apresentação pré-luta — extraído em componente
// próprio (com `key` no ponto de uso) pra falha de carregamento (rede ruim)
// de UM confronto não vazar pro próximo, já que o hook de estado teria que
// viver no componente pai (que nunca desmonta) se não fosse por isso.
function ConfrontoAvatar({ retrato, nome }) {
  const [falhou, setFalhou] = useState(false)
  return retrato && !falhou ? (
    <span className="gang-story-vs-avatar gang-story-vs-avatar--foto">
      <img src={retrato} alt="" onError={() => setFalhou(true)} />
    </span>
  ) : (
    <span className="gang-story-vs-avatar">{(nome || '?')[0]}</span>
  )
}

export default function GanguesTerritorio({ onNavigate, onVoltar }) {
  const { t } = useLanguage()
  const store = useGanguesStore()
  const terr = GANGUES_TERRITORIO_POR_ID[store.storyTarget?.territorioId] || null
  const [confronto, setConfronto] = useState(null) // { no, enemy, isChefe }

  if (!terr) {
    return (
      <main className="gang-tela">
        <p className="gang-tela__sub">{t('games.gangues.story.sem_territorio')}</p>
        <button type="button" className="gk-botao gang-tela__voltar" onClick={onVoltar || (() => onNavigate('story'))}>{t('games.gangues.btn_voltar')}</button>
      </main>
    )
  }

  const progresso = store.storyProgress
  const estadoTerr = estadoTerritorio(terr, progresso)
  const nos = [...terr.pontos.map(p => ({ ...p, isChefe: false })), { ...terr.chefe, isChefe: true }]
  const faltaInformante = precisaVoltarNoInformante(terr, progresso)

  const abrirConfronto = (no) => {
    const estado = estadoNo(terr, no.id, progresso)
    if (estado === 'trancado') { sfx.cancel(); return }
    sfx.select()
    const enemy = enemiesData.find(e => e.id === no.enemy)
    setConfronto({ no, enemy, isChefe: no.isChefe, estado })
  }

  const iniciarLuta = () => {
    if (!confronto) return
    sfx.vs?.()
    store.setStoryTarget({
      territorioId: terr.id,
      noId: confronto.no.id,
      enemyId: confronto.no.enemy,
      // Chefe é ficha fixa e sozinha (gerarBandoChefe, orçamento próprio);
      // treta comum é nível fixo single-enemy (GanguesRoute trata `fixo` +
      // `pontosFixos`), igual as tretas fixas da Pista — ver
      // ganguesTerritorios.js pra ladder de pontos.
      fixo: !confronto.isChefe,
      pontosFixos: confronto.isChefe ? null : confronto.no.pontosFixo,
      isChefe: confronto.isChefe,
    })
    // GanguesRoute lê o storyTarget e monta a batalha.
    onNavigate('story-combat')
  }

  return (
    <main className="gang-tela gang-story-terr-view" style={{ '--terr-cor': terr.cor }}>
      <header className="gang-tela__topo">
        <button type="button" className="gk-botao gang-tela__voltar" onClick={onVoltar || (() => onNavigate('story'))}>{t('games.gangues.btn_voltar')}</button>
      </header>

      <div className="gang-story-terr-hero gk-painel">
        <span className="gang-tela__rotulo">{t(`games.gangues.story.dificuldades.${terr.dificuldade}`)}</span>
        <h1 className="gang-story-terr-titulo">{t(`games.gangues.story.territorios.${terr.id}.nome`)}</h1>
        <p className="gang-story-terr-desc">{t(`games.gangues.story.territorios.${terr.id}.desc`)}</p>
        {estadoTerr === 'dominado' && <span className="gang-story-terr-dominado">⚑ {t('games.gangues.story.dominado')}</span>}
      </div>

      {/* ── A trilha de pontos ── */}
      <ol className="gang-story-trilha">
        {nos.map((no, i) => {
          const estado = estadoNo(terr, no.id, progresso)
          const enemy = enemiesData.find(e => e.id === no.enemy)
          return (
            <motion.li
              key={no.id}
              className={`gang-story-no gang-story-no--${estado} ${no.isChefe ? 'gang-story-no--chefe' : ''}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.06 * i }}
            >
              <button type="button" className="gk-botao gang-story-no-btn" onClick={() => abrirConfronto(no)} disabled={estado === 'trancado'}>
                <span className="gang-story-no-marca">
                  {estado === 'dominado' ? '✓' : no.isChefe ? '★' : i + 1}
                </span>
                <span className="gang-story-no-info">
                  <strong>
                    {no.isChefe ? t(`games.gangues.story.bosses.${no.boss}.nome`) : t(`games.gangues.story.gangues.${no.gangue}`)}
                  </strong>
                  <small>
                    {no.isChefe
                      ? t('games.gangues.story.boss_de', { gangue: t(`games.gangues.story.gangues.${no.gangue}`) })
                      : t('games.gangues.story.ponto_n', { n: i + 1 })}
                    {' · '}
                    <span className="gang-story-no-forca" aria-hidden="true">{'◆'.repeat(Math.min(5, no.forca || 1))}{'◇'.repeat(Math.max(0, 5 - (no.forca || 1)))}</span>
                  </small>
                </span>
                {estado === 'atual' && <span className="gang-story-no-vai">{t('games.gangues.story.enfrentar')} →</span>}
                {estado === 'trancado' && <span className="gang-story-no-lock" aria-hidden="true">🔒</span>}
              </button>
              {no.isChefe && faltaInformante && (
                <p className="gang-story-no-hint">{t('games.gangues.story.precisa_informante')}</p>
              )}
            </motion.li>
          )
        })}
      </ol>

      {/* ── Apresentação do desafiante antes da luta ── */}
      <AnimatePresence>
        {confronto && (
          <motion.div className="gang-story-vs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="gang-story-vs-bg" onClick={() => setConfronto(null)} />
            <motion.div
              className={`gk-painel gang-story-vs-card ${confronto.isChefe ? 'gang-story-vs-card--chefe' : ''}`}
              initial={{ opacity: 0, y: 30, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 210, damping: 20 }}
            >
              {(() => {
                const nome = confronto.isChefe
                  ? t(`games.gangues.story.bosses.${confronto.no.boss}.nome`)
                  : t(`games.gangues.story.gangues.${confronto.no.gangue}`)
                const params = {
                  territorio: t(`games.gangues.story.territorios.${terr.id}.nome`),
                  gangue: t(`games.gangues.story.gangues.${confronto.no.gangue}`),
                  suaGangue: store.gangName || t('games.gangues.report.your_gang'),
                }
                const fala = confronto.no.ehFinal
                  ? t('games.gangues.story.bosses.costura.fala', params)
                  : confronto.isChefe
                    ? t(`games.gangues.story.bosses.${confronto.no.boss}.fala`, params)
                    : t('games.gangues.story.falas.ponto', params)
                const retrato = confronto.enemy ? getGanguesEnemyPortraitById(confronto.enemy.id) : null
                return (<>
                  <ConfrontoAvatar key={confronto.enemy?.id ?? confronto.no?.boss ?? confronto.no?.gangue} retrato={retrato} nome={nome} />
                  <span className="gang-story-vs-tag">
                    {confronto.no.ehFinal
                      ? t('games.gangues.story.confronto_final')
                      : confronto.isChefe ? t('games.gangues.story.boss_tag') : t('games.gangues.story.desafiante')}
                  </span>
                  <h3 className="gang-story-vs-nome">{nome}</h3>
                  <p className="gang-story-vs-fala">{fala}</p>
                </>)
              })()}
              {/* Só o chefe (ficha fixa) mostra prévia de status — a treta
                  comum sorteia o bando na hora, então mostrar um status fixo
                  aqui seria mentira. */}
              {confronto.isChefe && confronto.enemy && (
                <span className="gang-story-vs-stats">
                  {['A', 'H', 'D', 'PV', 'PM'].map(a => (
                    <span key={a}><i>{a}</i>{confronto.enemy.stats?.[a] ?? '—'}</span>
                  ))}
                </span>
              )}
              <div className="gang-story-vs-acoes">
                <button type="button" className="gk-botao gang-story-vs-no" onClick={() => setConfronto(null)}>{t('games.gangues.story.agora_nao')}</button>
                <button type="button" className="gk-botao gang-story-vs-yes" onClick={iniciarLuta}>{t('games.gangues.story.brigar')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}
