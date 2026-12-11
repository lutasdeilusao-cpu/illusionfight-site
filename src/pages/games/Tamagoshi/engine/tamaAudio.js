/**
 * Motor de áudio do LDI Tama (Web):
 * - Música calma de menu (MusicaMenu/*.ogg) separada da gameplay, com crossfade ~1s
 * - Som ambiente por período (Ambiente/{dia,tarde,noite}.ogg), volume interno vs quintal
 * - SFX de navegação e ações (UI/*, Jogo/*) com sorteio de variante e pitch 0.95..1.05
 * - Vozes próprias dos pets por emoção (Pets/<slug>/<emocao>_N.ogg) com fallback _generico
 * - Fallback sintético Web Audio se o navegador não decodificar OGG
 */
import { SITE_CDN } from '../../../../lib/siteCdn'

const AUDIO_BASE = `${SITE_CDN}/audio/tama`

const UI_CLIPS = {
  navegar: 3,
  confirmar: 2,
  voltar: 2,
  abrirPainel: 2,
  fecharPainel: 2,
  alternar: 3,
  clique: 3,
  erro: 3,
  swipe: 2,
  notificacao: 2,
  mensagem: 4,
}

const JOGO_CLIPS = {
  sucesso: 2,
  conclusao: 2,
  levelUp: 2,
  drop: 2,
  compra: 2,
  passos: 3,
  comer: 1,
  beber: 2,
  banho: 2,
  brincar: 2,
  dormir: 1,
  acordar: 2,
  carinho: 2,
  moeda: 2,
  itemNovo: 2,
  minigameInicio: 2,
  minigameVitoria: 2,
  minigameDerrota: 2,
  contagem: 1,
  bauAbrir: 4,
  cavar: 4,
  cheirar: 4,
  coracaoPop: 4,
  estouroBrilho: 4,
  foto: 4,
  movelBalanca: 4,
  poca: 4,
}

const FALLBACK_SFX = {
  mensagem: 'notificacao',
  bauAbrir: 'moeda',
  cavar: 'drop',
  cheirar: 'carinho',
  coracaoPop: 'carinho',
  estouroBrilho: 'sucesso',
  foto: 'conclusao',
  movelBalanca: 'erro',
  poca: 'banho',
}

const ALIAS_SFX = {
  evoluir: 'levelUp',
  porta: 'fecharPainel',
  drag: 'swipe',
}

const MENU_TRACKS = [
  'MusicaMenu/menu_flutuante.ogg',
  'MusicaMenu/passeio_de_domingo.ogg',
  'MusicaMenu/janela_chuvosa.ogg',
  'MusicaMenu/biblioteca_tranquila.ogg',
]

const AMBIENTE_PERIODOS = new Set(['dia', 'tarde', 'noite'])
const PET_EMOCOES = new Set(['feliz', 'triste', 'comendo', 'brincando', 'dormindo', 'chamando'])
const PET_SLUGS = new Set(['kronik', 'ninka', 'kroum', 'draken', 'kaiser', 'lenna', 'yawaru', 'alion', 'indye', 'popystar'])

const GAIN_SFX = 0.50
const GAIN_VOZ = 0.38
const GAIN_MENU = 0.45
const GAIN_AMB_EXT = 0.25
const GAIN_AMB_INT = 0.10

let audioCtx = null
const bufferCache = new Map() // url -> AudioBuffer | null
const pendingFetches = new Map() // url -> Promise<AudioBuffer | null>

let sfxEnabled = true
let volumeEfeitos = 10 // 0..10
let volumeMusica = 10  // 0..10
let somFundo = 'ambiente' // 'ambiente' | 'radio'
let radioExternaTocando = false
let contextoAtual = 'off' // 'off' | 'menu' | 'gameplay'
let periodoAtual = null // 'dia' | 'tarde' | 'noite' | null
let ambienteInterno = true

let activeVoiceSource = null

// Loops via HTMLAudioElement (streaming leve + fade suave)
let menuAudio = null
let menuTrackIdx = -1
let menuFadeRaf = 0

let ambAudio = null
let ambKey = null
let ambFadeRaf = 0

let unlockBound = false

function clampVol(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return 10
  return Math.max(0, Math.min(10, Math.round(n)))
}

function getCtx() {
  if (typeof window === 'undefined') return null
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

function randomPitch() {
  return 0.95 + Math.random() * 0.1
}

function getSfxGain() {
  return sfxEnabled ? (clampVol(volumeEfeitos) / 10) : 0
}

function getMusicGain() {
  return clampVol(volumeMusica) / 10
}

function loadBuffer(url) {
  if (bufferCache.has(url)) return Promise.resolve(bufferCache.get(url))
  if (pendingFetches.has(url)) return pendingFetches.get(url)
  const ctx = getCtx()
  if (!ctx) return Promise.resolve(null)

  const p = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
    .then((buf) => {
      bufferCache.set(url, buf || null)
      return buf || null
    })
    .catch(() => {
      bufferCache.set(url, null)
      return null
    })
    .finally(() => {
      pendingFetches.delete(url)
    })

  pendingFetches.set(url, p)
  return p
}

function tocarSynthFallback(nome) {
  const g = getSfxGain()
  if (g <= 0) return
  const ctx = getCtx()
  if (!ctx) return

  const tone = (freq, dur, type = 'sine', vol = 0.18, delay = 0) => {
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const t0 = ctx.currentTime + delay
      osc.type = type
      osc.frequency.value = freq * randomPitch()
      gain.gain.setValueAtTime(Math.max(0.001, vol * g), t0)
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t0)
      osc.stop(t0 + dur)
    } catch { /* noop */ }
  }

  if (nome === 'erro') return tone(200, 0.16, 'sawtooth', 0.14)
  if (nome === 'levelUp') {
    tone(523, 0.1, 'triangle', 0.2, 0)
    tone(659, 0.1, 'triangle', 0.2, 0.09)
    tone(784, 0.12, 'triangle', 0.2, 0.18)
    tone(1046, 0.26, 'sine', 0.22, 0.28)
    return
  }
  if (nome === 'conclusao' || nome === 'minigameVitoria') {
    tone(523, 0.1, 'sine', 0.18, 0)
    tone(659, 0.1, 'sine', 0.18, 0.09)
    tone(784, 0.2, 'sine', 0.2, 0.18)
    return
  }
  if (nome === 'compra' || nome === 'moeda') {
    tone(740, 0.09, 'sine', 0.18, 0)
    tone(988, 0.16, 'sine', 0.2, 0.085)
    return
  }
  if (nome === 'sucesso' || nome === 'carinho' || nome === 'itemNovo') return tone(660, 0.16, 'sine', 0.18)
  if (nome === 'swipe' || nome === 'navegar') return tone(320, 0.07, 'triangle', 0.12)
  if (nome === 'passos') return tone(180, 0.07, 'square', 0.07)
  if (nome === 'notificacao') return tone(700, 0.1, 'sine', 0.16)
  tone(440, 0.08, 'sine', 0.14)
}

function playBuffer(buf, gainVal, { isVoice = false } = {}) {
  const ctx = getCtx()
  if (!ctx || !buf || gainVal <= 0) return false
  try {
    if (isVoice && activeVoiceSource) {
      try { activeVoiceSource.stop() } catch { /* noop */ }
      activeVoiceSource = null
    }
    const src = ctx.createBufferSource()
    const gain = ctx.createGain()
    src.buffer = buf
    src.playbackRate.value = randomPitch()
    gain.gain.value = gainVal
    src.connect(gain)
    gain.connect(ctx.destination)
    if (isVoice) {
      activeVoiceSource = src
      src.onended = () => {
        if (activeVoiceSource === src) activeVoiceSource = null
      }
    }
    src.start(0)
    return true
  } catch {
    return false
  }
}

export function tocarSfx(nomeBruto) {
  const g = getSfxGain()
  if (g <= 0) return
  const nome = ALIAS_SFX[nomeBruto] || nomeBruto
  let pasta = null
  let qtd = 0
  if (UI_CLIPS[nome]) { pasta = 'UI'; qtd = UI_CLIPS[nome] }
  else if (JOGO_CLIPS[nome]) { pasta = 'Jogo'; qtd = JOGO_CLIPS[nome] }

  if (!pasta || qtd <= 0) {
    tocarSynthFallback(nome)
    return
  }
  const n = 1 + Math.floor(Math.random() * qtd)
  const url = `${AUDIO_BASE}/${pasta}/${nome}_${n}.ogg`
  loadBuffer(url).then((buf) => {
    if (getSfxGain() <= 0) return
    if (!playBuffer(buf, GAIN_SFX * getSfxGain())) {
      const fallback = FALLBACK_SFX[nome]
      if (fallback) tocarSfx(fallback)
      else tocarSynthFallback(nome)
    }
  })
}

export function tocarVozPet(slugBruto, emocao) {
  const g = getSfxGain()
  if (g <= 0 || !PET_EMOCOES.has(emocao)) return
  const slug = slugBruto === 'kroniki' ? 'kronik' : String(slugBruto || '').toLowerCase()
  const n = 1 + Math.floor(Math.random() * 2)
  const primaryUrl = PET_SLUGS.has(slug)
    ? `${AUDIO_BASE}/Pets/${slug}/${emocao}_${n}.ogg`
    : `${AUDIO_BASE}/Pets/_generico/${emocao}_${n}.ogg`
  const fallbackUrl = `${AUDIO_BASE}/Pets/_generico/${emocao}_${n}.ogg`

  loadBuffer(primaryUrl).then((buf) => {
    if (getSfxGain() <= 0) return
    if (buf) {
      playBuffer(buf, GAIN_VOZ * getSfxGain(), { isVoice: true })
      return
    }
    if (primaryUrl !== fallbackUrl) {
      loadBuffer(fallbackUrl).then((fb) => {
        if (getSfxGain() <= 0 || !fb) return
        playBuffer(fb, GAIN_VOZ * getSfxGain(), { isVoice: true })
      })
    }
  })
}

function fadeAudio(el, targetVol, durationMs, setRaf, onDone) {
  if (!el) { onDone?.(); return }
  const startVol = Number.isFinite(el.volume) ? el.volume : 0
  const clampedTarget = Math.max(0, Math.min(1, targetVol))
  if (durationMs <= 0 || Math.abs(startVol - clampedTarget) < 0.005) {
    el.volume = clampedTarget
    onDone?.()
    return
  }
  const startTs = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - startTs) / durationMs)
    el.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * t))
    if (t < 1) {
      setRaf(requestAnimationFrame(step))
    } else {
      setRaf(0)
      onDone?.()
    }
  }
  setRaf(requestAnimationFrame(step))
}

function cancelarFadeMenu() {
  if (menuFadeRaf) { cancelAnimationFrame(menuFadeRaf); menuFadeRaf = 0 }
}

function cancelarFadeAmb() {
  if (ambFadeRaf) { cancelAnimationFrame(ambFadeRaf); ambFadeRaf = 0 }
}

function deveTocarMenu() {
  return contextoAtual === 'menu' && !radioExternaTocando && getMusicGain() > 0
}

function deveTocarAmbiente() {
  return (
    contextoAtual === 'gameplay' &&
    somFundo === 'ambiente' &&
    !radioExternaTocando &&
    AMBIENTE_PERIODOS.has(periodoAtual) &&
    getMusicGain() > 0
  )
}

function alvoVolMenu() {
  return deveTocarMenu() ? GAIN_MENU * getMusicGain() : 0
}

function alvoVolAmbiente() {
  if (!deveTocarAmbiente()) return 0
  return (ambienteInterno ? GAIN_AMB_INT : GAIN_AMB_EXT) * getMusicGain()
}

function garantirUnlock() {
  if (unlockBound || typeof window === 'undefined') return
  unlockBound = true
  const onGesture = () => {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
    if (menuAudio && deveTocarMenu() && menuAudio.paused) {
      menuAudio.play().catch(() => {})
    }
    if (ambAudio && deveTocarAmbiente() && ambAudio.paused) {
      ambAudio.play().catch(() => {})
    }
  }
  window.addEventListener('pointerdown', onGesture, { passive: true })
  window.addEventListener('keydown', onGesture, { passive: true })
}

function sincronizarMenu(forceNovaFaixa = false) {
  garantirUnlock()
  cancelarFadeMenu()
  if (!deveTocarMenu()) {
    if (menuAudio && !menuAudio.paused) {
      const el = menuAudio
      fadeAudio(el, 0, 750, (id) => { menuFadeRaf = id }, () => {
        if (!deveTocarMenu()) el.pause()
      })
    }
    return
  }

  if (forceNovaFaixa || !menuAudio || !menuAudio.src) {
    const n = MENU_TRACKS.length
    let idx = Math.floor(Math.random() * (n > 1 && menuTrackIdx >= 0 ? n - 1 : n))
    if (n > 1 && menuTrackIdx >= 0 && idx >= menuTrackIdx) idx += 1
    menuTrackIdx = idx
    if (!menuAudio) {
      menuAudio = new Audio()
      menuAudio.loop = true
      menuAudio.preload = 'auto'
    }
    menuAudio.pause()
    menuAudio.src = `${AUDIO_BASE}/${MENU_TRACKS[idx]}`
    menuAudio.volume = 0
  }

  menuAudio.play().catch(() => {})
  fadeAudio(menuAudio, alvoVolMenu(), 950, (id) => { menuFadeRaf = id })
}

function sincronizarAmbiente() {
  garantirUnlock()
  cancelarFadeAmb()
  if (!deveTocarAmbiente()) {
    if (ambAudio && !ambAudio.paused) {
      const el = ambAudio
      fadeAudio(el, 0, 750, (id) => { ambFadeRaf = id }, () => {
        if (!deveTocarAmbiente()) el.pause()
      })
    }
    return
  }

  const key = periodoAtual
  if (!ambAudio) {
    ambAudio = new Audio()
    ambAudio.loop = true
    ambAudio.preload = 'auto'
  }
  if (ambKey !== key || !ambAudio.src) {
    ambKey = key
    ambAudio.pause()
    ambAudio.src = `${AUDIO_BASE}/Ambiente/${key}.ogg`
    ambAudio.volume = 0
  }

  ambAudio.play().catch(() => {})
  fadeAudio(ambAudio, alvoVolAmbiente(), 800, (id) => { ambFadeRaf = id })
}

export function setTamaAudioConfig({
  soundEnabled: sfxOn,
  volumeEfeitos: vFx,
  volumeMusica: vMus,
  somFundo: fundo,
  radioTocando,
}) {
  if (sfxOn !== undefined) {
    sfxEnabled = Boolean(sfxOn)
    if (!sfxEnabled && activeVoiceSource) {
      try { activeVoiceSource.stop() } catch { /* noop */ }
      activeVoiceSource = null
    }
  }
  if (vFx !== undefined) volumeEfeitos = clampVol(vFx)
  if (vMus !== undefined) volumeMusica = clampVol(vMus)
  if (fundo !== undefined) somFundo = fundo === 'radio' ? 'radio' : 'ambiente'
  if (radioTocando !== undefined) radioExternaTocando = Boolean(radioTocando)

  sincronizarMenu(false)
  sincronizarAmbiente()
}

export function setTamaAudioContexto(novoContexto) {
  const prev = contextoAtual
  if (prev === novoContexto) return
  contextoAtual = novoContexto
  if (novoContexto !== 'gameplay') {
    periodoAtual = null
  }
  sincronizarMenu(novoContexto === 'menu' && prev !== 'menu')
  sincronizarAmbiente()
}

export function setTamaAmbiente(periodo, interno = true) {
  const p = AMBIENTE_PERIODOS.has(periodo) ? periodo : null
  const intFlag = Boolean(interno)
  if (periodoAtual === p && ambienteInterno === intFlag) return
  periodoAtual = p
  ambienteInterno = intFlag
  sincronizarAmbiente()
}

export function pararTudoTamaAudio() {
  contextoAtual = 'off'
  periodoAtual = null
  cancelarFadeMenu()
  cancelarFadeAmb()
  if (activeVoiceSource) {
    try { activeVoiceSource.stop() } catch { /* noop */ }
    activeVoiceSource = null
  }
  if (menuAudio) {
    menuAudio.pause()
    menuAudio.volume = 0
  }
  if (ambAudio) {
    ambAudio.pause()
    ambAudio.volume = 0
  }
}
