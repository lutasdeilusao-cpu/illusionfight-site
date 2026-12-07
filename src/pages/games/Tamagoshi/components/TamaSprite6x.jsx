import { getCriaturaById, REACOES_GRID } from '../data/tama2Catalog'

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
  const criatura = getCriaturaById(criaturaId)
  const cell = REACOES_GRID[reacao] || REACOES_GRID.feliz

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
      <div
        className="t2-sprite-sheet"
        style={{
          backgroundImage: `url(${criatura.sheet})`,
          backgroundPosition: cell.pos,
        }}
        aria-label={`${criatura.nome} (${cell.label})`}
      />
      {reacao === 'sono' && <span className="t2-fx-zzz">💤</span>}
      {reacao === 'banho' && <span className="t2-fx-bubbles">🫧✨</span>}
      {reacao === 'comendo' && <span className="t2-fx-yum">🍖</span>}
    </div>
  )
}
