// Controles do Lendas — mesmo padrão do LDI Gangues (ganguesControle.js), sem
// depender dele (o Gangues tem as próprias camadas e o LDI Controller).
//
// • Dispositivo detectado sozinho: celular = 'toque'; no computador vale o
//   último usado ('teclado' | 'mouse' | 'controle'). Liga no <html> as classes
//   `ld-teclado` (teclado ou controle: foco visível), `ld-controle` e `ld-ps`.
// • Controle (Gamepad API, mapping "standard") vira teclas: A/✕ Enter ·
//   B/○ Esc · Y/△ Tab (diário) · Menu/Options m (pausa) · X/□ a (vitória
//   automática) · direcional/analógico = setas. Tudo que funciona no teclado
//   funciona no controle.
// • Setas pulam pro botão mais próximo naquela direção, dentro da camada da
//   frente (decisão > pausa > diário > escolha > página).
import { ehPlaystation } from '../batalha/controlePistas'
import { useEffect, useSyncExternalStore } from 'react'

const ouvintes = new Set()
const avisar = () => ouvintes.forEach(fn => fn())
const assinar = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn) }

export const noComputador = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)

let atual = typeof window === 'undefined' ? 'toque' : (noComputador() ? 'teclado' : 'toque')
let marca = 'xbox'

function aplicarClasse() {
  if (typeof document === 'undefined') return
  const h = document.documentElement
  h.classList.toggle('ld-teclado', atual === 'teclado' || atual === 'controle')
  h.classList.toggle('ld-controle', atual === 'controle')
  h.classList.toggle('ld-ps', marca === 'ps')
}
function definir(modo) { if (modo !== atual) { atual = modo; aplicarClasse(); avisar() } }
function definirMarca(m) { if (m !== marca) { marca = m; aplicarClasse(); avisar() } }

export const modoControle = () => atual
export const marcaControle = () => marca
/** 'toque' | 'teclado' | 'mouse' | 'controle' — re-renderiza quando muda. */
export const useModoControle = () => useSyncExternalStore(assinar, modoControle, () => 'toque')
export const useMarcaControle = () => useSyncExternalStore(assinar, marcaControle, () => 'xbox')

// ── Camadas: a navegação fica presa na da frente ──────────────────────────
const CAMADAS = ['.lp-page', '.ldj-pista', '.ldj', '.ld-lab', '.ld-decisao', '.ld-bolso-overlay', '.ld-pausa', '.ld-opcoes', '.ld-diario', '.ld-escolha-overlay', '.ld-sumario', '.ld-titulo', '.ld-page', '.ld-lobby']
export function camadaDoTopo() {
  for (const sel of CAMADAS) {
    const els = [...document.querySelectorAll(sel)]
    const el = els[els.length - 1]
    if (el) return el
  }
  return document.body
}

const FOCAVEIS = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), [role="button"], [role="switch"], [role="option"]'
const visivel = el => {
  const r = el.getBoundingClientRect()
  if (r.width < 4 || r.height < 4) return false
  if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false
  return true
}
export const focaveis = raiz => [...raiz.querySelectorAll(FOCAVEIS)].filter(el => el.getAttribute('tabindex') !== '-1' && !el.closest('[aria-hidden="true"], [inert], .guest-notice') && visivel(el))

// Próximo botão na direção, medido pelas BORDAS (igual ao Gangues).
function maisPerto(atualEl, lista, dir) {
  const a = atualEl.getBoundingClientRect()
  const vert = dir === 'ArrowUp' || dir === 'ArrowDown'
  let melhor = null, nota = Infinity
  for (const el of lista) {
    if (el === atualEl || atualEl.contains(el)) continue
    const r = el.getBoundingClientRect()
    const frente = dir === 'ArrowDown' ? r.top - a.bottom : dir === 'ArrowUp' ? a.top - r.bottom : dir === 'ArrowRight' ? r.left - a.right : a.left - r.right
    if (frente < -4) continue
    const lado = vert ? Math.max(0, Math.max(a.left, r.left) - Math.min(a.right, r.right)) : Math.max(0, Math.max(a.top, r.top) - Math.min(a.bottom, r.bottom))
    const desvio = vert ? Math.abs((r.left + r.width / 2) - (a.left + a.width / 2)) : Math.abs((r.top + r.height / 2) - (a.top + a.height / 2))
    const n = Math.max(0, frente) + lado * 3 + desvio * 0.05
    if (n < nota) { nota = n; melhor = el }
  }
  return melhor
}

/** Coloca o seletor no primeiro botão da camada da frente (ou no `preferido`). */
export function focarPrimeiro(preferido) {
  const raiz = camadaDoTopo()
  const lista = focaveis(raiz)
  const alvo = (preferido && raiz.querySelector(preferido)) || lista[0]
  if (alvo && visivel(alvo)) alvo.focus({ preventScroll: false })
}

// Hook global: setas andam pelos botões da camada da frente. Na página da
// história sem nada aberto as setas ficam com a leitura (rolar).
// Janelas que pedem uma resposta: se o seletor ficou solto fora delas (foco na
// página), o primeiro Enter/Espaço/A só devolve o seletor pro primeiro botão
// da janela, nunca age no que está por trás.
const JANELAS = '.ld-decisao, .ld-pausa, .ld-opcoes, .ld-diario, .ld-escolha-overlay, .ld-bolso-overlay, .ldj-pista, .ld-sumario'
export function useNavegacaoLendas() {
  useEffect(() => {
    const devolver = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      const raiz = camadaDoTopo()
      if (!raiz.matches?.(JANELAS) || raiz.contains(document.activeElement)) return
      const lista = focaveis(raiz)
      if (!lista.length) return
      e.preventDefault(); e.stopPropagation()
      lista[0].focus()
    }
    window.addEventListener('keydown', devolver, true)
    // no teclado/controle, a seleção mora dentro da janela aberta: se o botão
    // selecionado sumir (a escolha fechou e voltou, o painel trocou), o
    // navegador solta o foco na página sem avisar; aqui ele volta pra janela.
    const guarda = setInterval(() => {
      if (atual !== 'teclado' && atual !== 'controle') return
      const raiz = camadaDoTopo()
      if (!raiz.matches?.(JANELAS) || raiz.contains(document.activeElement)) return
      const lista = focaveis(raiz)
      if (lista.length) lista[0].focus({ preventScroll: true })
    }, 400)
    return () => { window.removeEventListener('keydown', devolver, true); clearInterval(guarda) }
  }, [])
  useEffect(() => {
    const tecla = e => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
      // campo de texto fica com as setas; no deslizante, ←/→ mudam o valor e ↑/↓ navegam
      if (e.target?.matches?.('input:not([type="range"]), textarea')) return
      if (e.target?.matches?.('input[type="range"]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return
      const raiz = camadaDoTopo()
      if (raiz.matches('.ld-page') && !raiz.matches('.ld-page--menu')) return
      const lista = focaveis(raiz)
      if (!lista.length) return
      e.preventDefault()
      const el = document.activeElement
      if (!el || el === document.body || !raiz.contains(el)) { lista[0].focus(); return }
      const prox = maisPerto(el, lista, e.key)
      if (prox) prox.focus()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}

// ── Controle → teclas ─────────────────────────────────────────────────────
const BOTAO_TECLA = { 0: 'Enter', 1: 'Escape', 2: 'a', 3: 'Tab', 9: 'm', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' }
const ZONA_MORTA = 0.45
const segurando = new Set()
const enviar = (tipo, key) => window.dispatchEvent(new KeyboardEvent(tipo, { key, bubbles: true, cancelable: true }))
function apertar(key) {
  const el = document.activeElement
  // "A" num botão em foco aperta o botão (Enter sintético não clica sozinho).
  if (key === 'Enter' && el && el !== document.body && el.matches?.('button, a[href], [role="button"], [role="switch"], [role="option"]')) { el.click(); return }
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
    if (gp.buttons.some(b => b.pressed)) definirMarca(ehPlaystation(gp.id) ? 'ps' : 'xbox')
    gp.buttons.forEach((b, i) => { if (b.pressed && BOTAO_TECLA[i]) agora.add(BOTAO_TECLA[i]) })
    const [x = 0, y = 0] = gp.axes
    if (x < -ZONA_MORTA) agora.add('ArrowLeft'); if (x > ZONA_MORTA) agora.add('ArrowRight')
    if (y < -ZONA_MORTA) agora.add('ArrowUp'); if (y > ZONA_MORTA) agora.add('ArrowDown')
  }
  for (const k of agora) if (!segurando.has(k)) { definir('controle'); segurando.add(k); apertar(k) }
  for (const k of [...segurando]) if (!agora.has(k)) { segurando.delete(k); enviar('keyup', k) }
  laco = pads.some(Boolean) ? requestAnimationFrame(lerControles) : null
}

if (typeof window !== 'undefined' && !window.__ldLendasControle) {
  window.__ldLendasControle = true
  aplicarClasse()
  window.addEventListener('keydown', e => { if (e.isTrusted && !e.ctrlKey && !e.metaKey) definir('teclado') }, true)
  window.addEventListener('pointerdown', e => { if (e.isTrusted) definir(e.pointerType === 'mouse' ? 'mouse' : 'toque') }, true)
  // mouse e teclado dividem uma seleção: o botão sob o mouse ganha o foco
  window.addEventListener('pointermove', e => {
    if (!e.isTrusted || e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return
    definir('mouse')
    const alvo = e.target?.closest?.('button:not([disabled]), a[href], [role="button"]')
    if (alvo && alvo !== document.activeElement && alvo.closest('.ld-page, .ld-lobby, .ld-titulo, .ld-escolha-overlay, .ld-decisao, .ld-pausa, .ld-opcoes, .ld-diario')) alvo.focus({ preventScroll: true })
  }, true)
  // o evento de controle conectado sai uma vez por página: se o jogador já usou o
  // controle no site antes de abrir o Lendas, ele passou. Então o Lendas também
  // procura controle ao carregar e de segundo em segundo.
  const ligarLeitura = () => { if (!laco && (navigator.getGamepads?.() || []).some(Boolean)) laco = requestAnimationFrame(lerControles) }
  window.addEventListener('gamepadconnected', ligarLeitura)
  ligarLeitura()
  setInterval(ligarLeitura, 1000)
}
