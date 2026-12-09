import { useLanguage } from '../../../../context/LanguageContext'
import { getCriaturaById, REACOES_GRID } from '../data/tama2Catalog'

// Folha 1 (4x4): 0% Idle/Feliz, 33.3333% Comendo, 66.6666% Brincando, 100% Banho
const ANIM1_ROWS = {
  feliz:     '0%',
  comendo:   '33.3333%',
  brincando: '66.6666%',
  banho:     '100%',
}

// Folha 2 (4x4): 0% Sono, 33.3333% Fome/Triste, 66.6666% Andando, 100% Carinho
const ANIM2_ROWS = {
  sono:    '0%',
  fome:    '33.3333%',
  andando: '66.6666%',
  carinho: '100%',
  cutucar: '100%',
}

export default function TamaSprite6x({
  criaturaId,
  reacao = 'feliz',
  size = 176,
  active = true,
  flipX = false,
  className = '',
  onClick,
  onDoubleClick,
  title,
}) {
  const { t } = useLanguage()
  const criatura = getCriaturaById(criaturaId)

  // Decide qual folha 4x4 usar: -anim2 para sono/fome/andando/carinho quando existir,
  // senão -anim para feliz/comendo/brincando/banho (e fallbacks de carinho/cutucar/andando),
  // senão -6x estático com animação CSS suave.
  let sheetUrl = null
  let animRowY = null
  let rowClass = reacao

  if (criatura.anim2Sheet && ANIM2_ROWS[reacao] !== undefined) {
    sheetUrl = criatura.anim2Sheet
    animRowY = ANIM2_ROWS[reacao]
    rowClass = reacao === 'cutucar' ? 'carinho' : reacao
  } else if (criatura.animSheet && ANIM1_ROWS[reacao] !== undefined) {
    sheetUrl = criatura.animSheet
    animRowY = ANIM1_ROWS[reacao]
  } else if (criatura.animSheet && (reacao === 'carinho' || reacao === 'cutucar' || reacao === 'andando')) {
    const fallbackRow = reacao === 'carinho' ? 'feliz' : 'brincando'
    sheetUrl = criatura.animSheet
    animRowY = ANIM1_ROWS[fallbackRow]
    rowClass = reacao === 'andando' ? 'andando' : fallbackRow
  }

  const usarAnim4x4 = Boolean(sheetUrl && animRowY !== null)
  const cell = REACOES_GRID[reacao] || REACOES_GRID.feliz
  const reacaoLabel = t(`tama.reacoes.${reacao}`) || reacao

  return (
    <div
      className={`t2-sprite-wrap t2-anim-${rowClass} ${active ? 'is-active' : 'is-side'} ${flipX ? 'is-flipped' : ''} ${className}`}
      style={{ '--sprite-size': `${size}px` }}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      title={title}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {usarAnim4x4 ? (
        <div
          className={`t2-sprite-sheet-4x4 t2-row-${rowClass}`}
          style={{
            backgroundImage: `url(${sheetUrl})`,
            '--row-y': animRowY,
          }}
          aria-label={`${criatura.nome} (${reacaoLabel})`}
        />
      ) : (
        <div
          className="t2-sprite-sheet"
          style={{
            backgroundImage: `url(${criatura.sheet})`,
            backgroundPosition: cell.pos,
          }}
          aria-label={`${criatura.nome} (${reacaoLabel})`}
        />
      )}
      {reacao === 'sono' && !criatura.anim2Sheet && <span className="t2-fx-zzz">💤</span>}
      {reacao === 'banho' && <span className="t2-fx-bubbles">🫧✨</span>}
      {reacao === 'comendo' && <span className="t2-fx-yum">🍖</span>}
    </div>
  )
}
