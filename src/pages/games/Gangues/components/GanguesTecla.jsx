// Ícone do botão que faz a ação, no dispositivo que o jogador está usando
// (Kenney Input Prompts, CC0 — assets/ui/prompts). No toque não aparece nada.
import { useMarcaControle, useModoControle } from '../hooks/ganguesControle'

const SVG = import.meta.glob('../assets/ui/prompts/*.svg', { eager: true, import: 'default' })
const arte = nome => SVG[`../assets/ui/prompts/${nome}.svg`]

// ação → [teclado, xbox, playstation]
const MAPA = {
  confirmar: ['enter', 'xbox-a', 'ps-cross'],
  voltar: ['escape', 'xbox-b', 'ps-circle'],
  menu: ['escape', 'xbox-menu', 'ps-options'],
  briga: ['b', 'xbox-x', 'ps-square'],
  mochila: ['tab', 'xbox-y', 'ps-triangle'],
  ficha: ['f', 'xbox-view', 'ps-create'],
}

export default function GanguesTecla({ acao, className = '' }) {
  const modo = useModoControle()
  const marca = useMarcaControle()
  if (modo === 'toque' || !MAPA[acao]) return null
  const [kb, xb, ps] = MAPA[acao]
  const nome = modo === 'controle' ? (marca === 'ps' ? ps : xb) : `kb-${kb}`
  return <img className={`gang-tecla ${className}`} src={arte(nome)} alt="" aria-hidden="true" draggable="false" />
}
