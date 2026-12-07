/**
 * SFX — Sons sinteticos via Web Audio API para o LDI Tama (100% offline).
 */

let audioCtx = null
let enabled = true

export function setTamaSfxEnabled(flag) {
  enabled = Boolean(flag)
}

function getCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return null
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function tocar(frequencia, duracao, tipo = 'sine', volume = 0.22) {
  if (!enabled) return
  try {
    const ctx = getCtx()
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = tipo
    osc.frequency.value = frequencia
    gain.gain.setValueAtTime(volume, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracao)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + duracao)
  } catch { /* AudioContext indisponivel */ }
}

export const sfx = {
  clique:      () => tocar(440, 0.08, 'sine', 0.16),
  sucesso:     () => tocar(660, 0.18, 'sine', 0.22),
  conclusao:   () => {
    tocar(523, 0.1, 'sine', 0.2)
    setTimeout(() => tocar(659, 0.1, 'sine', 0.2), 95)
    setTimeout(() => tocar(784, 0.2, 'sine', 0.22), 190)
  },
  levelUp:     () => {
    tocar(523, 0.1, 'triangle', 0.22)
    setTimeout(() => tocar(659, 0.1, 'triangle', 0.22), 90)
    setTimeout(() => tocar(784, 0.12, 'triangle', 0.22), 180)
    setTimeout(() => tocar(1046, 0.28, 'sine', 0.24), 280)
  },
  erro:        () => tocar(200, 0.18, 'sawtooth', 0.15),
  drag:        () => tocar(330, 0.08, 'triangle', 0.14),
  drop:        () => tocar(550, 0.14, 'sine', 0.2),
  compra:      () => {
    tocar(740, 0.09, 'sine', 0.2)
    setTimeout(() => tocar(988, 0.16, 'sine', 0.22), 85)
  },
  swipe:       () => tocar(300, 0.07, 'triangle', 0.14),
  passos:      () => tocar(180, 0.08, 'square', 0.08),
  notificacao: () => tocar(700, 0.1, 'sine', 0.18),
}
