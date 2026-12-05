// Dispositivo de controle do LDI Gangues — detectado sozinho, sem perguntar.
// • Celular: sempre 'toque'.
// • Computador: começa no 'teclado'; vira 'mouse' quando o mouse clica,
//   'controle' quando um botão/analógico do controle é usado, e volta pro
//   'teclado' na próxima tecla. Vale o último que o jogador mexeu.
//
// Teclado e controle ligam a classe `gang-teclado` no <html> (some o toque,
// setas andam pelos botões, foco visível); controle liga também `gang-controle`.
// O controle não tem lógica própria: vira teclas (setas, Enter, Esc, B, I, F),
// então tudo que funciona no teclado funciona no controle.
import { useSyncExternalStore } from 'react'

const ouvintes = new Set()

export const noComputador = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)

// Família do controle pros ícones de botão: 'xbox' (padrão, cobre Steam/
// genéricos) ou 'ps' (Sony, pelo id do Gamepad API).
let marca = 'xbox'
export const marcaControle = () => marca
function definirMarca(m) {
  if (m === marca) return
  marca = m
  aplicarClasse()
  ouvintes.forEach(fn => fn())
}

let atual = typeof window === 'undefined' ? 'toque' : (noComputador() ? 'teclado' : 'toque')

function aplicarClasse() {
  if (typeof document === 'undefined') return
  const h = document.documentElement
  h.classList.toggle('gang-teclado', atual === 'teclado' || atual === 'controle')
  h.classList.toggle('gang-controle', atual === 'controle')
  h.classList.toggle('gang-ps', marca === 'ps')
}

/** 'toque' | 'teclado' | 'mouse' | 'controle'. */
export const modoControle = () => atual

function definir(modo) {
  if (modo === atual) return
  atual = modo
  aplicarClasse()
  ouvintes.forEach(fn => fn())
}

const assinar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn) }

/** Hook: família do controle ('xbox' | 'ps'). */
export function useMarcaControle() {
  return useSyncExternalStore(assinar, marcaControle, () => 'xbox')
}

/** Hook: devolve o dispositivo atual e re-renderiza quando ele muda. */
export function useModoControle() {
  return useSyncExternalStore(assinar, modoControle, () => 'toque')
}

// ── Controle (Gamepad API, mapping "standard") ────────────────────────────
// Botões: 0 A/✕ confirmar · 1 B/○ voltar · 2 X/□ briga automática ·
// 3 Y/△ mochila · 8 View/Create ficha · 9 Menu/Options abre o menu (padrão
// de mercado: Start = pause) · 12–15 direcional.
const BOTAO_TECLA = { 0: 'Enter', 1: 'Escape', 2: 'b', 3: 'i', 8: 'f', 9: 'm', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' }
const ZONA_MORTA = 0.45
const segurando = new Set()

function enviar(tipo, key) {
  window.dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true, cancelable: true }))
}
function apertar(key) {
  // "A" num botão em foco aperta o botão (Enter sintético não clica sozinho).
  const el = document.activeElement
  if (key === 'Enter' && el && el !== document.body && el.matches?.('button, a[href], [role="button"], [role="switch"], [role="tab"], [role="option"], [role="radio"]')) { el.click(); return }
  const alvo = el && el !== document.body ? el : window
  alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

let laco = null
function lerControles() {
  const pads = navigator.getGamepads?.() || []
  if (document.querySelector('.lp-page')) {
    segurando.clear()
    laco = pads.some(Boolean) ? requestAnimationFrame(lerControles) : null
    return
  }
  const agora = new Set()
  for (const gp of pads) {
    if (!gp) continue
    if (gp.buttons.some(b => b.pressed)) definirMarca(/054c|playstation|dualsense|dualshock|wireless controller/i.test(gp.id) ? 'ps' : 'xbox')
    gp.buttons.forEach((b, i) => { if (b.pressed && BOTAO_TECLA[i]) agora.add(BOTAO_TECLA[i]) })
    const [x = 0, y = 0] = gp.axes
    if (x < -ZONA_MORTA) agora.add('ArrowLeft'); if (x > ZONA_MORTA) agora.add('ArrowRight')
    if (y < -ZONA_MORTA) agora.add('ArrowUp'); if (y > ZONA_MORTA) agora.add('ArrowDown')
  }
  for (const k of agora) if (!segurando.has(k)) { definir('controle'); segurando.add(k); apertar(k) }
  for (const k of [...segurando]) if (!agora.has(k)) { segurando.delete(k); enviar('keyup', k) }
  laco = pads.some(Boolean) ? requestAnimationFrame(lerControles) : null
}

if (typeof window !== 'undefined') {
  aplicarClasse()
  // só evento de verdade conta (o controle gera teclas sintéticas); celular
  // com teclado bluetooth também vira teclado, e volta pro toque no 1º toque.
  window.addEventListener('keydown', e => { if (e.isTrusted && !e.ctrlKey && !e.metaKey) definir('teclado') }, true)
  window.addEventListener('pointerdown', e => { if (e.isTrusted) definir(e.pointerType === 'mouse' ? 'mouse' : 'toque') }, true)
  // Mouse e teclado dividem UMA seleção: mexer o mouse vira modo mouse (some a
  // marca do teclado) e o botão sob o mouse ganha o foco — ao voltar pro
  // teclado, a navegação continua dali.
  window.addEventListener('pointermove', e => {
    if (!e.isTrusted || e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return
    definir('mouse')
    const alvo = e.target?.closest?.('button:not([disabled]), a[href], [role="button"], [role="switch"], [role="tab"], [role="option"]')
    if (alvo && alvo !== document.activeElement && alvo.closest('.gang-page, .gang-tela, .gang-titulo, [role="dialog"], .gang-tip-overlay, .gang-dlg-stage')) alvo.focus({ preventScroll: true, focusVisible: false })
  }, true)
  window.addEventListener('gamepadconnected', () => { if (!laco) laco = requestAnimationFrame(lerControles) })
}

// ── Celular como controle (LDI Controller, docs/Games/Gangues/PLANO_DESKTOP.md §7) ──
// Os botões do celular viram as mesmas teclas do controle (A=Enter, B=Esc,
// Y=mochila, ☰=menu). O analógico anda pelo mesmo ponto do analógico de toque
// (useGanguesCenaMovimento); fora da rua ele vira setas pra navegar menus.
import { celularComoTeclas } from '../../../../lib/ldiController/celularTeclas'
import { camadaDoTopo } from './useGanguesTeclado'

let naRua = false
/** A cena da rua avisa quando está aberta (lá o analógico é vetor, não seta). */
export function definirRuaAtiva(v) { naRua = v }

celularComoTeclas({
  id: 'gangues',
  botoes: { A: 'Enter', B: 'Escape', Y: 'i', M: 'm', X: 'b' },
  rotulos: { A: 'Ação', B: 'Voltar', Y: 'Mochila', X: 'Briga auto' },
  apertar, soltar: k => enviar('keyup', k),
  aoUsar: () => definir('controle'),
  // na rua sem nada aberto o analógico anda (useGanguesCenaMovimento); com
  // conversa/menu/mochila aberta ele vira seta
  setasLigadas: () => !naRua || Boolean(camadaDoTopo()),
  pausado: () => !document.querySelector('.gang-page'),
})
