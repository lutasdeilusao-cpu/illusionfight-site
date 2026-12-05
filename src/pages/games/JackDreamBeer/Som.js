// Efeitos sonoros 8-bit sintetizados na hora (WebAudio): nenhum arquivo, nada pra carregar.
let ctx = null
let mudo = false
let mestre = null

export function silenciar(valor) { mudo = !!valor }

function audio() {
  if (mudo || typeof window === 'undefined') return null
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return null
    ctx = new C()
    mestre = ctx.createGain()
    mestre.gain.value = .22
    mestre.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tom(onda, de, ate, dur, vol = 1, atraso = 0) {
  const a = audio(); if (!a) return
  const t = a.currentTime + atraso
  const o = a.createOscillator(), g = a.createGain()
  o.type = onda
  o.frequency.setValueAtTime(de, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(.001, t + dur)
  o.connect(g).connect(mestre)
  o.start(t); o.stop(t + dur + .02)
}

function ruido(dur, vol = 1, corte = 1800, atraso = 0) {
  const a = audio(); if (!a) return
  const t = a.currentTime + atraso
  const n = Math.floor(a.sampleRate * dur)
  const buf = a.createBuffer(1, n, a.sampleRate)
  const d = buf.getChannelData(0)
  // ruído "8-bit": amostra e segura para soar granulado
  let v = 0
  for (let i = 0; i < n; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = corte
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur)
  s.connect(f).connect(g).connect(mestre)
  s.start(t)
}

export const sfx = {
  soco() { ruido(.09, .9, 2400); tom('square', 180, 60, .09, .5) },
  ferido() { tom('square', 320, 90, .16, .55); ruido(.12, .5, 900) },
  especial() { tom('sawtooth', 120, 900, .18, .5); tom('square', 900, 200, .3, .4, .16); ruido(.35, .8, 3200, .16) },
  gole() { [0, .07, .14].forEach((d, i) => tom('triangle', 500 + i * 140, 700 + i * 140, .07, .5, d)) },
  queda() { tom('square', 300, 40, .4, .5); ruido(.3, .4, 600, .05) },
  espolio() { tom('square', 880, 880, .06, .35); tom('square', 1320, 1320, .1, .35, .06) },
  vitoria() { [523, 659, 784, 1047].forEach((f, i) => tom('square', f, f, .14, .4, i * .11)) },
  derrota() { [392, 330, 262, 196].forEach((f, i) => tom('triangle', f, f * .97, .22, .45, i * .18)) },
  clique() { tom('square', 660, 660, .03, .2) },
}
