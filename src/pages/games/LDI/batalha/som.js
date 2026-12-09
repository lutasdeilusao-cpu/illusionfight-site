// Som do Lendas: a música da luta (arquivo), os efeitos gravados (impacto, metal,
// explosão, passos, página virando — Kenney, CC0, em ./sfx) e, sintetizado na hora (Web
// Audio), a batida de reserva (quando a música não toca) e o peso grave por baixo
// de cada golpe. Efeito gravado que não carregou: fica só o sintetizado.
const CHAVE_MUDO = 'ldi-luta-mudo'
let ctx = null
let master = null
let mudo = (() => { try { return localStorage.getItem(CHAVE_MUDO) === '1' } catch { return false } })()
// Volume dos efeitos e da música (0–1), escolhidos nas Opções e lembrados no aparelho.
const lerVol = (k, p) => { try { const v = Number(localStorage.getItem(k)); return Number.isFinite(v) && localStorage.getItem(k) !== null ? v : p } catch { return p } }
let volEfeitos = lerVol('ldi-vol-efeitos', 1)
let volMusica = lerVol('ldi-vol-musica', 1)
const ganhoMaster = () => (mudo ? 0 : 0.7 * volEfeitos)
export const volumes = () => ({ efeitos: volEfeitos, musica: volMusica })
export function mudarVolume(qual, v) {
  const n = Math.max(0, Math.min(1, v))
  if (qual === 'efeitos') volEfeitos = n; else volMusica = n
  try { localStorage.setItem(qual === 'efeitos' ? 'ldi-vol-efeitos' : 'ldi-vol-musica', String(n)) } catch { /* sem storage */ }
  if (master) master.gain.value = ganhoMaster()
  if (faixa) faixa.volume = 0.6 * volMusica
}

// Precisa nascer num toque do jogador (o navegador bloqueia áudio antes disso).
export function ligarSom() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = ganhoMaster()
    master.connect(ctx.destination)
    carregarAmostras()
  }
  if (ctx.state === 'suspended') ctx.resume()
}

export const estaMudo = () => mudo
export function alternarMudo() {
  mudo = !mudo
  try { localStorage.setItem(CHAVE_MUDO, mudo ? '1' : '0') } catch { /* sem storage */ }
  if (master) master.gain.value = ganhoMaster()
  if (faixa) faixa.muted = mudo
  return mudo
}

// Música da luta (arquivo). Mudo só cala: ela continua andando, porque é ela que
// marca o tempo das notas.
let faixa = null
// `adiado`: só carrega; quem chama dá o play quando a luta estiver pronta.
// A CDN não responde Range: áudio em streaming não deixa pular pro trecho do
// round. Baixar a faixa inteira (blob) deixa o seek livre; precarregar antes
// da luta e o tocarMusica usa a cópia local se já chegou.
const musicasLocais = new Map()
export function precarregarMusica(url) {
  if (!url || musicasLocais.has(url)) return musicasLocais.get(url)
  const p = fetch(url).then(r => r.blob()).then(b => { const local = URL.createObjectURL(b); musicasLocais.set(url, local); return local }).catch(() => { musicasLocais.delete(url) })
  musicasLocais.set(url, p)
  return p
}
export function tocarMusica(url, velocidade = 1, adiado = false) {
  pararMusica()
  const local = musicasLocais.get(url)
  faixa = new Audio(typeof local === 'string' ? local : url)
  faixa.preload = 'auto'
  faixa.playbackRate = velocidade
  faixa.volume = 0.6 * volMusica
  faixa.muted = mudo
  if (adiado) faixa.load()
  else faixa.play().catch(() => {})
  return faixa
}
export function pararMusica() {
  if (!faixa) return
  faixa.pause(); faixa.removeAttribute('src'); faixa.load(); faixa = null
}

// Efeitos gravados: cada nome tem algumas variações (soco-1, soco-2...) e cada
// toque sorteia uma, pra não soar repetido.
const ARQUIVOS_SFX = import.meta.glob('./sfx/*.mp3', { eager: true, query: '?url', import: 'default' })
const amostras = {}
let sonsCarregados = 0
// todos os efeitos já baixados e decodificados (ou desistiu de algum)?
export const sonsProntos = () => sonsCarregados >= Object.keys(ARQUIVOS_SFX).length
function carregarAmostras() {
  for (const [caminho, url] of Object.entries(ARQUIVOS_SFX)) {
    const nome = caminho.match(/([a-z]+)-\d+\.mp3$/)[1]
    fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => { (amostras[nome] ||= []).push(buf) }).catch(() => {}).finally(() => { sonsCarregados++ })
  }
}
// toca uma variação do efeito; devolve false se ainda não tem (aí entra o sintetizado)
function amostra(nome, { vol = 1, quando = 0, tom: velocidade = 1 } = {}) {
  const lista = amostras[nome]
  if (!ctx || !lista?.length) return false
  const s = ctx.createBufferSource(), g = ctx.createGain()
  s.buffer = lista[Math.floor(Math.random() * lista.length)]
  s.playbackRate.value = velocidade * (0.95 + Math.random() * 0.1)
  g.gain.value = vol
  s.connect(g).connect(master)
  s.start(ctx.currentTime + quando)
  if (agendados) abertas.push(s)
  return true
}
let agendados = null // sons da abertura, pra o "Pular" calar tudo de uma vez

let ruidoCache = null
function ruido() {
  if (!ruidoCache) {
    ruidoCache = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = ruidoCache.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return ruidoCache
}

// Peças básicas: um tom que cai de altura e um sopro de ruído filtrado.
function tom(t, { f0, f1 = f0, dur, vol, tipo = 'sine' }) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = tipo
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master)
  o.start(t); o.stop(t + dur + 0.02)
}
function sopro(t, { dur, vol, filtro = 'bandpass', f0, f1 = f0, q = 1 }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = ruido()
  f.type = filtro; f.Q.value = q
  f.frequency.setValueAtTime(f0, t)
  f.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(master)
  s.start(t); s.stop(t + dur + 0.02)
}

// A cara sonora de cada golpe.
const TIMBRES = {
  soco: t => { sopro(t, { dur: 0.09, vol: 0.9, f0: 1400, q: 1.2 }); tom(t, { f0: 160, f1: 70, dur: 0.12, vol: 0.8 }) },
  cotovelo: t => { sopro(t, { dur: 0.05, vol: 1, filtro: 'highpass', f0: 2600 }); tom(t, { f0: 420, f1: 180, dur: 0.06, vol: 0.5, tipo: 'triangle' }) },
  joelho: t => { tom(t, { f0: 95, f1: 38, dur: 0.28, vol: 1 }); sopro(t, { dur: 0.12, vol: 0.5, filtro: 'lowpass', f0: 500 }) },
  chute: t => { sopro(t, { dur: 0.14, vol: 0.6, f0: 380, f1: 2200, q: 2 }); tom(t + 0.1, { f0: 120, f1: 55, dur: 0.16, vol: 0.85 }) },
  cabeca: t => { tom(t, { f0: 260, f1: 140, dur: 0.18, vol: 0.6, tipo: 'triangle' }); tom(t, { f0: 175, f1: 90, dur: 0.22, vol: 0.6 }); sopro(t, { dur: 0.04, vol: 0.5, f0: 900 }) },
}

// O golpe: o efeito gravado + o grave sintetizado por baixo (dá o peso).
const GRAVADO = { soco: ['soco', 1], chute: ['pesado', 1], cabecada: ['pesado', 0.85], super: ['laser', 0.8] }
export function somGolpe(tipo, quando = 0) {
  if (!ctx) return
  const [nome, velocidade] = GRAVADO[tipo] || GRAVADO.soco
  const tocou = amostra(nome, { vol: 1.1, quando, tom: velocidade })
  if (tipo === 'cabecada') amostra('macio', { vol: 0.8, quando })
  if (tocou) tom(ctx.currentTime + quando, { f0: 120, f1: 45, dur: 0.18, vol: 0.55 })
  else TIMBRES[{ soco: 'soco', chute: 'chute', cabecada: 'cabeca', super: 'joelho' }[tipo] || 'soco'](ctx.currentTime + quando)
}

// Você tomou: soco pesado + chapa de metal (o robô) + grave.
export function somApanhou() {
  if (!ctx) return
  const t = ctx.currentTime
  if (!amostra('pesado', { vol: 1.2, tom: 0.8 })) TIMBRES.joelho(t)
  amostra('placa', { vol: 0.6 })
  tom(t, { f0: 90, f1: 35, dur: 0.3, vol: 0.8 })
}

// Nocaute: explosão grave.
export function somNocaute() {
  if (!ctx) return
  amostra('explosao', { vol: 1.3 }); amostra('estalo', { vol: 0.8, quando: 0.05 })
  tom(ctx.currentTime, { f0: 70, f1: 25, dur: 1.2, vol: 1 })
}

// Graphic novel: a página virando e o baque da escolha (Kenney RPG Audio, CC0).
export function somPagina() { if (ctx) amostra('pagina', { vol: 0.9 }) }
export function somEscolha() { if (ctx) amostra('escolha', { vol: 0.8 }) }

// Passo do lutador andando no ringue (baixinho, de fundo).
export function somPasso() { if (ctx) amostra('passo', { vol: 0.22, tom: 0.8 }) }

export function somBloqueio(duro, quando = 0) {
  if (!ctx) return
  // a mão de metal do robô batendo na sua guarda
  if (amostra('metal', { vol: duro ? 1.1 : 0.8, quando })) return
  const t = ctx.currentTime + quando
  tom(t, { f0: 950, f1: 700, dur: 0.07, vol: 0.35, tipo: 'square' })
  sopro(t, { dur: 0.06, vol: 0.7, filtro: 'highpass', f0: 3000 })
  if (duro) tom(t + 0.05, { f0: 140, f1: 60, dur: 0.12, vol: 0.7 })
}

export function somEsquiva(quando = 0) {
  if (!ctx) return
  sopro(ctx.currentTime + quando, { dur: 0.22, vol: 0.5, f0: 2500, f1: 600, q: 3 })
}

// Super carregando (a luta para): campo de força + raio subindo.
export function somPoder() {
  if (!ctx) return
  const t = ctx.currentTime
  if (amostra('carga', { vol: 1 })) { amostra('raio', { vol: 0.7, quando: 0.15, tom: 0.8 }); return }
  for (let i = 0; i < 5; i++) tom(t + i * 0.05, { f0: 1200 + i * 380, f1: 2400 + i * 300, dur: 0.25, vol: 0.18, tipo: 'triangle' })
  tom(t + 0.2, { f0: 80, f1: 30, dur: 0.7, vol: 1 })
  sopro(t + 0.2, { dur: 0.6, vol: 0.6, filtro: 'lowpass', f0: 900, f1: 200 })
}

// Super solto (a apresentação): explosão grave, mais forte quanto mais carga.
export function somSuperSolta(carga) {
  if (!ctx) return
  const t = ctx.currentTime
  if (!amostra('explosao', { vol: 0.6 + carga * 0.8 })) sopro(t, { dur: 0.6, vol: 0.6, filtro: 'lowpass', f0: 900, f1: 200 })
  amostra('raio', { vol: 0.5 * carga })
  tom(t, { f0: 80, f1: 30, dur: 0.8, vol: 0.6 + carga * 0.4 })
}

// Batida de break (boom bap de b-boy/popping): bumbo no 1 e no "e" do 3,
// CAIXA forte no 2 e no 4, chimbal em colcheia. `passo` = colcheia dentro do
// compasso (0 a 7). As notas da luta caem na caixa.
const BUMBO = [0, 5]
const CAIXA = [2, 6]
export function somBatida(passo, quando = 0) {
  if (!ctx) return
  const t = ctx.currentTime + quando
  if (BUMBO.includes(passo)) { tom(t, { f0: 150, f1: 42, dur: 0.24, vol: 1.2 }); sopro(t, { dur: 0.03, vol: 0.4, filtro: 'lowpass', f0: 900 }) }
  if (CAIXA.includes(passo)) {
    sopro(t, { dur: 0.2, vol: 1.2, f0: 1900, f1: 1100, q: 0.7 })
    sopro(t, { dur: 0.05, vol: 0.6, filtro: 'highpass', f0: 4000 })
    tom(t, { f0: 240, f1: 170, dur: 0.11, vol: 0.6, tipo: 'triangle' })
  }
  sopro(t, { dur: passo % 2 ? 0.02 : 0.035, vol: passo % 2 ? 0.07 : 0.13, filtro: 'highpass', f0: 7500 })
}

// Vozes de luta (grunhidos, Gemini-TTS): nem todo golpe grita, pra não cansar.
// quem: 'jogador' | 'rival'; tipo: 'golpe' (bateu) | 'dor' (apanhou)
const CHANCE_VOZ = { golpe: 0.4, dor: 0.75 }
const ultimaVoz = { jogador: 0, rival: 0 }
export function somVoz(quem, tipo, quando = 0) {
  if (!ctx) return
  const agora = ctx.currentTime
  if (agora - ultimaVoz[quem] < 0.35 || Math.random() > CHANCE_VOZ[tipo]) return
  ultimaVoz[quem] = agora
  if (!vozPropria(quem, tipo, { quando })) amostra(`voz${quem}${tipo}`, { vol: quem === 'jogador' ? 0.9 : 0.8, quando, tom: quem === 'rival' ? 0.92 : 1.02 })
}

// ── Abertura estilo KOF e queda do K.O. (Isaias, 08/12/2026) ─────────────────
// Tempos casados com KoQueda.jsx: apresentação do jogador 0–2,4 s, do rival 2,4–4,8 s, VS em 4,8 s.
let esperaAbertura = 0
export function somAbertura({ rivalMetal = false } = {}, inicio = performance.now()) {
  if (!ctx) return
  clearTimeout(esperaAbertura)
  // 1ª luta: os efeitos ainda podem estar baixando; espera até 3 s e desconta o atraso
  if (!sonsProntos() && performance.now() - inicio < 3000) { esperaAbertura = setTimeout(() => somAbertura({ rivalMetal }, inicio), 100); return }
  pararAbertura()
  const atraso = (performance.now() - inicio) / 1000
  const amostraAb = (nome, o) => { const quando = o.quando - atraso; if (quando >= 0) amostra(nome, { ...o, quando }) }
  agendados = true
  for (const q of [0.05, 0.38, 0.71]) amostraAb('passo', { vol: 0.45, quando: q, tom: 0.9 })
  if (0.95 - atraso >= 0 && !vozPropria('jogador', 'provoca', { quando: 0.95 - atraso })) amostraAb('vozjogadorgolpe', { vol: 1, quando: 0.95 })  // o gesto
  amostraAb('macio', { vol: 0.5, quando: 1.0, tom: 1.2 })
  amostraAb('soco', { vol: 0.55, quando: 1.9, tom: 1.15 })          // fecha a guarda
  amostraAb(rivalMetal ? 'metal' : 'pesado', { vol: 0.7, quando: 2.5, tom: 0.85 })
  if (3.3 - atraso >= 0 && !vozPropria('rival', 'provoca', { quando: 3.3 - atraso })) amostraAb('vozrivalgolpe', { vol: 1, quando: 3.3 })  // a resposta do rival
  amostraAb('pesado', { vol: 0.6, quando: 4.3, tom: 1.1 })
  amostraAb('explosao', { vol: 0.9, quando: 4.8, tom: 1.25 })       // VS bate na tela
  if (4.95 - atraso >= 0) locutor('versus', 4.95 - atraso)
  amostraAb('estalo', { vol: 0.9, quando: 4.82 })
  agendados = null
}
export function pararAbertura() {
  clearTimeout(esperaAbertura)
  for (const s of abertas) { try { s.stop() } catch { /* já parou */ } }
  abertas.length = 0
}
const abertas = []
// O rival caindo em câmera lenta: grito, baque no chão (quadro 4 ≈ 1,45 s) e o quique.
export function somQueda({ rivalMetal = false } = {}) {
  if (!ctx) return
  if (!vozPropria('rival', 'ko', { quando: 0.02 })) amostra('vozrivaldor', { vol: 1.1, quando: 0.02, tom: 0.85 })
  amostra('pesado', { vol: 1.2, quando: 1.45, tom: 0.7 })
  if (rivalMetal) amostra('metal', { vol: 0.8, quando: 1.47 })
  tom(ctx.currentTime + 1.45, { f0: 80, f1: 30, dur: 0.6, vol: 0.9 })
  amostra('macio', { vol: 0.7, quando: 1.85, tom: 0.9 })
}

// ── Locutor da arena (voz oficial "Locutor caveira": Ryan – Event VOG, ElevenLabs) ──
// Uma fala por chave em cada idioma: locutor/<en|pt|es>/<chave>.mp3. Baixa sob demanda, só o idioma em uso.
const ARQUIVOS_LOCUTOR = import.meta.glob('./locutor/*/*.mp3', { query: '?url', import: 'default' })
const falas = {}
let idiomaLocutor = 'en'
// Locutor só em inglês, igual aos jogos de luta clássicos (Isaias, 08/12/2026)
export function prepararLocutor() {
  idiomaLocutor = 'en'
  if (!ctx) return
  for (const [caminho, carregar] of Object.entries(ARQUIVOS_LOCUTOR)) {
    if (!caminho.includes(`/locutor/${idiomaLocutor}/`) || falas[caminho]) continue
    falas[caminho] = 'baixando'
    carregar().then(url => fetch(url)).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b))
      .then(buf => { falas[caminho] = buf }).catch(() => { delete falas[caminho] })
  }
}
export function locutor(chave, quando = 0) {
  if (!ctx) return
  const buf = falas[`./locutor/${idiomaLocutor}/${chave}.mp3`]
  if (!(buf instanceof AudioBuffer)) return
  tocarComEco(buf, quando, chave === 'ko' ? 3 : 0, 1.15)
}

// O eco do K.O.: a mesma fala repete mais baixa e mais abafada ("K.O.… K.O.… K.O.")
function tocarComEco(buf, quando, ecos, vol, velocidade = 1) {
  for (let i = 0; i <= ecos; i++) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter()
    s.buffer = buf; s.playbackRate.value = velocidade
    f.type = 'lowpass'; f.frequency.value = i ? 3200 / i : 20000
    g.gain.value = vol * Math.pow(0.5, i)
    s.connect(f).connect(g).connect(master)
    s.start(ctx.currentTime + quando + i * Math.max(0.28, buf.duration * 0.55))
    if (agendados) abertas.push(s)
  }
}

// ── Voz própria de cada lutador (grunhidos ElevenLabs, 08/12/2026) ──────────
// grunhidos/<slug>/<golpe|dor|provoca|ko>-N.mp3; baixa só os dois lutadores da luta.
const ARQUIVOS_GRUNHIDO = import.meta.glob('./grunhidos/*/*.mp3', { query: '?url', import: 'default' })
const grunhidos = {}            // slug -> { tipo: [AudioBuffer] }
const vozDe = { jogador: 'protagonista', rival: null }
export function prepararVozes(slugRival, slugJogador = 'protagonista') {
  vozDe.jogador = slugJogador; vozDe.rival = slugRival
  if (!ctx) return
  for (const slug of [slugJogador, slugRival]) {
    if (!slug || grunhidos[slug]) continue
    grunhidos[slug] = {}
    for (const [caminho, carregar] of Object.entries(ARQUIVOS_GRUNHIDO)) {
      const m = caminho.match(/\/grunhidos\/([^/]+)\/([a-z]+)-\d+\.mp3$/)
      if (!m || m[1] !== slug) continue
      carregar().then(url => fetch(url)).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b))
        .then(buf => { (grunhidos[slug][m[2]] ||= []).push(buf) }).catch(() => {})
    }
  }
}
function vozPropria(quem, tipo, { quando = 0 } = {}) {
  const lista = grunhidos[vozDe[quem]]?.[tipo]
  if (!ctx || !lista?.length) return false
  // o grito do K.O. ecoa (marca de jogo de luta); o resto toca uma vez
  tocarComEco(lista[Math.floor(Math.random() * lista.length)], quando, tipo === 'ko' ? 2 : 0, tipo === 'ko' ? 1.1 : 0.95, 0.97 + Math.random() * 0.06)
  return true
}
