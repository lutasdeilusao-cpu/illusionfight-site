import { useLanguage } from '../../../../context/LanguageContext'
import { getCriaturaById, REACOES_GRID } from '../data/tama2Catalog'

// Linhas do sprite sheet animado 4x4 (0% = Idle, 33.333% = Comendo, 66.666% = Brincando, 100% = Banho)
const ANIM_4X4_ROWS = {
  feliz:     '0%',
  comendo:   '33.3333%',
  brincando: '66.6666%',
  banho:     '100%',
}

export default function TamaSprite6x({
  criaturaId,
  reacao = 'feliz',
  size = 176,
  active = true,
  className = '',
  onClick,
  onDoubleClick,
  title,
}) {
  const { t } = useLanguage()
  const criatura = getCriaturaById(criaturaId)
  const cell = REACOES_GRID[reacao] || REACOES_GRID.feliz
  const animRowY = ANIM_4X4_ROWS[reacao]
  const usarAnim4x4 = Boolean(criatura.animSheet && animRowY !== undefined)
  const reacaoLabel = t(`tama.reacoes.${reacao}`)

  return (
    <div
      className={`t2-sprite-wrap t2-anim-${reacao} ${active ? 'is-active' : 'is-side'} ${className}`}
      style={{ width: size, height: size }}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      title={title}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {usarAnim4x4 ? (
        <div
          className={`t2-sprite-sheet-4x4 t2-row-${reacao}`}
          style={{
            backgroundImage: `url(${criatura.animSheet})`,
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
      {reacao === 'sono' && <span className="t2-fx-zzz">💤</span>}
      {reacao === 'banho' && <span className="t2-fx-bubbles">🫧✨</span>}
      {reacao === 'comendo' && <span className="t2-fx-yum">🍖</span>}
    </div>
  )
}
