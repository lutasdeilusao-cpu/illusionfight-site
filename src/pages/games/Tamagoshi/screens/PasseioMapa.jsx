// Passeio guiado top-down (Pracinha). Redesenho em RETRATO da TelaPasseio.cs da Unity:
// toque-para-andar (caminho em grade), WASD/setas + mouse no desktop, câmera que segue o pet.
// O laço de jogo roda em requestAnimationFrame mexendo direto no DOM (sem re-render por quadro);
// React só cuida do HUD/modais. Regras puras em engine/mapaPasseio.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTama2Store, calcularPeriodoDia } from '../store/useTama2Store'
import { getCriaturaById } from '../data/tama2Catalog'
import { tamaAsset, tamaAssetExiste } from '../engine/tamaAssets'
import { setTamaAmbiente } from '../engine/tamaAudio'
import { sfx } from '../sfx'
import {
  GASTO_ENERGIA_MIN, GASTO_FOME_MIN, PARADA_CANSACO, RAIO_PET, TETO_MOEDAS_MAPA, VEL_BASE,
  alvoCamera, carregarMapa, caminho, direcaoDe, enquadramento, mover, pertoDoPortao, pontoProximo,
  sortearPontos,
} from '../engine/mapaPasseio'
import { limitePasseios, passeiosPremiadosHoje } from '../store/passeioGuiado'
import { usePasseioTextos } from '../engine/passeioTextos'
import '../PasseioGuiado.css'

const TAM_PET = 150
const prop = (nome) => tamaAsset(`Passeio/Props/${nome}`)
const icone = (nome) => tamaAsset(`Icones/${nome}`)
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const COR = { cheirar: '#ff9ad5', cavar: '#ffd166', poca: '#6ec6ff', foto: '#ffe08a' }
const SFX_VOZ_PET = (c, e) => sfx.vozPet(c.slug, e)

function corPeriodo(p) {
  if (p === 'tarde') return 'rgba(255,220,194,0.14)'
  if (p === 'noite') return 'rgba(150,168,217,0.30)'
  return 'transparent'
}

export default function PasseioMapa({ lugarId = 'pracinha', onTerminar }) {
  const { t, tSite, pronto } = usePasseioTextos()
  const tSiteDiv = () => tSite('tama.stats.diversao')
  const mapa = useMemo(() => carregarMapa(lugarId), [lugarId])
  const store = useTama2Store
  const petAtivo = useTama2Store((s) => s.pets[s.activeIndex])
  const forcedTimeOfDay = useTama2Store((s) => s.forcedTimeOfDay)
  const tutorialsSeen = useTama2Store((s) => s.tutorialsSeen)
  const tutorialsSkipped = useTama2Store((s) => s.tutorialsSkipped)
  const periodo = calcularPeriodoDia(forcedTimeOfDay)
  const criatura = getCriaturaById(petAtivo?.criaturaId)

  // Sorteio fixo da sessão (pontos) e valores iniciais
  const pontos = useMemo(() => sortearPontos(mapa), [mapa])
  const sessao = useRef(null)
  if (!sessao.current) {
    const s0 = store.getState()
    sessao.current = {
      nivelInicial: s0.pets[s0.activeIndex]?.vinculoNivel || 1,
      podePremiar: passeiosPremiadosHoje(s0) < limitePasseios(s0.upgrades),
    }
  }

  const [medida, setMedida] = useState({ W: 390, H: 780 })
  const [feitos, setFeitos] = useState({}) // id -> true
  const [cavando, setCavando] = useState({}) // id -> 0..2
  const [proximo, setProximo] = useState(null) // ponto | 'portao' | null
  const [moedasMapa, setMoedasMapa] = useState(0)
  const [flutuantes, setFlutuantes] = useState([])
  const [fase, setFase] = useState('jogando') // jogando | confirmar | resumo
  const [resumo, setResumo] = useState(null)
  const [flash, setFlash] = useState(false)
  const [tut, setTut] = useState(() => !tutorialsSkipped && !tutorialsSeen.passeio_guiado)
  const [aviso, setAviso] = useState(false)
  const [toqueFino, setToqueFino] = useState(true)

  const rootRef = useRef(null)
  const mundoRef = useRef(null)
  const petRef = useRef(null)
  const spriteRef = useRef(null)
  const bichosRef = useRef([])
  const teclas = useRef(new Set())
  const faseRef = useRef(fase)
  const tutRef = useRef(tut)
  faseRef.current = fase
  tutRef.current = tut

  // estado mutável do laço
  const sim = useRef(null)
  if (!sim.current) {
    sim.current = {
      x: mapa.spawn.x, y: mapa.spawn.y, dir: 1, andando: false, anim: 0,
      trilha: [], alvoId: null, cam: null, camVel: { x: 0, y: 0 },
      concluidos: new Set(), cavar: {}, interacoes: 0, fotos: 0, moedas: 0, bonus: 0, xp: 0, div: 0,
      squashAte: 0, proximoId: null, ultimoPasso: 0, drenoEne: 0, drenoFome: 0, ultimoCommit: 0,
      encerrado: false, avisou: false, bichos: [], tempo: 0,
    }
    sim.current.bichos = (mapa.bichos || []).map((b, i) => ({
      ...b, i, px: b.x, py: b.y, fase: Math.random() * Math.PI * 2, fugindo: false, vx: 0, vy: 0, volta: 0, oculto: false,
    }))
  }

  // medição responsiva + modo de entrada
  useEffect(() => {
    const el = rootRef.current
    if (!el) return undefined
    const ler = () => setMedida({ W: el.clientWidth || 390, H: el.clientHeight || 780 })
    ler()
    const ro = new ResizeObserver(ler)
    ro.observe(el)
    setToqueFino(window.matchMedia?.('(pointer: coarse)').matches ?? false)
    return () => ro.disconnect()
  }, [])
  const enq = useMemo(() => enquadramento(mapa, medida.W, medida.H), [mapa, medida])
  const enqRef = useRef(enq)
  enqRef.current = enq

  // áudio ambiente externo durante o passeio; restaura ao sair
  useEffect(() => {
    setTamaAmbiente(periodo, false)
    return () => {
      const s = store.getState()
      setTamaAmbiente(calcularPeriodoDia(s.forcedTimeOfDay), (s.pets[s.activeIndex]?.comodo || 'sala') !== 'quintal')
    }
  }, [periodo, store])

  const posTela = useCallback((x, y) => {
    const { escala } = enqRef.current
    const c = sim.current.cam || { x: 0, y: 0 }
    const { H } = medidaRef.current
    return { x: (x - c.x) * escala, y: H - (y - c.y) * escala }
  }, [])
  const medidaRef = useRef(medida)
  medidaRef.current = medida

  const flutuar = useCallback((texto, x, y, cor = '#fff', grande = false, imagem = null) => {
    const p = posTela(x, y)
    const id = `${Date.now()}_${Math.random()}`
    setFlutuantes((l) => [...l.slice(-7), { id, texto, x: p.x, y: p.y, cor, grande, imagem }])
    setTimeout(() => setFlutuantes((l) => l.filter((f) => f.id !== id)), grande ? 1900 : 1300)
  }, [posTela])

  // ---- interações ----
  const aplicarGanho = useCallback((dEnergia, dFome, dHigiene, dDiversao, moedasDesejadas, xp, px, py, cor, imagem) => {
    const S = sim.current
    const permitidas = S.podePremiar ? Math.max(0, Math.min(moedasDesejadas, TETO_MOEDAS_MAPA - S.moedas)) : 0
    const r = store.getState().aplicarDeltaPasseioGuiado({ dEnergia, dFome, dHigiene, dDiversao, moedas: permitidas, xp })
    S.interacoes += 1
    S.moedas += r.moedasGanhas
    S.bonus += r.bonusVinculo
    S.div += Math.round(dDiversao)
    S.xp += r.xpGanho
    setMoedasMapa(S.moedas + S.bonus)
    const txt = r.moedasGanhas > 0
      ? `+${r.moedasGanhas} ${t('moedas')}  +${r.xpGanho} ${t('xp')}`
      : `+${Math.round(dDiversao)} ${tSiteDiv()}  +${r.xpGanho} ${t('xp')}`
    flutuar(txt, px, py + 60, cor, false, imagem)
    if (r.bonusVinculo > 0 || r.subiuNivel) {
      flutuar(r.bonusVinculo > 0 ? t('nivelMoedas', { nivel: r.nivel, n: r.bonusVinculo }) : t('nivel', { nivel: r.nivel }), S.x, S.y + 190, '#ffd166', true, icone('st-amizade'))
      sfx.levelUp()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flutuar, store, t])

  const interagir = useCallback((ponto) => {
    const S = sim.current
    if (!ponto || S.concluidos.has(ponto.id)) return
    S.squashAte = performance.now() + 220
    const base = { x: ponto.x, y: ponto.y }
    if (ponto.tipo === 'cheirar') {
      S.concluidos.add(ponto.id)
      setFeitos((f) => ({ ...f, [ponto.id]: true }))
      const m = S.podePremiar && Math.random() < 0.55 ? rnd(3, 5) : 0
      aplicarGanho(-1, -1, 0, 4, m, 6, base.x, base.y, COR.cheirar, icone('fx-coracoes'))
      sfx.carinho(); SFX_VOZ_PET(criatura, 'feliz')
    } else if (ponto.tipo === 'cavar') {
      const n = (S.cavar[ponto.id] || 0) + 1
      S.cavar[ponto.id] = n
      sfx.drop()
      if (n < 3) {
        setCavando((c) => ({ ...c, [ponto.id]: n }))
        flutuar(t('cavando', { n }), base.x, base.y + 60, '#fff')
        return
      }
      S.concluidos.add(ponto.id)
      setFeitos((f) => ({ ...f, [ponto.id]: true }))
      const m = S.podePremiar ? rnd(5, 10) : 0
      aplicarGanho(-3, -2, -2, 6, m, 8, base.x, base.y, COR.cavar, icone('st-moeda'))
      sfx.moeda()
    } else if (ponto.tipo === 'poca') {
      S.concluidos.add(ponto.id)
      setFeitos((f) => ({ ...f, [ponto.id]: true }))
      const m = S.podePremiar && Math.random() < 0.45 ? 4 : 0
      aplicarGanho(-2, 0, -3, 10, m, 8, base.x, base.y, COR.poca, icone('fx-brilho'))
      sfx.banho(); SFX_VOZ_PET(criatura, 'brincando')
    } else if (ponto.tipo === 'foto') {
      S.concluidos.add(ponto.id)
      setFeitos((f) => ({ ...f, [ponto.id]: true }))
      tirarFoto(true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aplicarGanho, criatura, flutuar, t])

  const panoramicaFeita = useRef(false)
  function tirarFoto(panoramica) {
    const S = sim.current
    S.fotos += 1
    S.squashAte = performance.now() + 240
    store.getState().registrarFotoPasseio(lugarId, S.fotos)
    setFlash(true)
    setTimeout(() => setFlash(false), 380)
    sfx.conclusao(); SFX_VOZ_PET(criatura, 'feliz')
    if (panoramica && !panoramicaFeita.current) {
      panoramicaFeita.current = true
      aplicarGanho(0, 0, 0, 8, 0, 10, S.x, S.y + 60, '#ffd166', icone('fx-brilho'))
    } else {
      flutuar(t('fotoTirada'), S.x, S.y + 120, '#ffd166', false, icone('fx-brilho'))
    }
  }

  const carinho = useCallback(() => {
    const S = sim.current
    S.squashAte = performance.now() + 220
    SFX_VOZ_PET(criatura, 'feliz')
    flutuar('', S.x, S.y + 110, '#ff7eb6', true, icone('fx-coracoes'))
  }, [criatura, flutuar])

  const encerrar = useCallback((cansaco) => {
    const S = sim.current
    if (S.encerrado) return
    S.encerrado = true
    const res = store.getState().finalizarPasseioGuiado({ interacoes: S.interacoes, fotos: S.fotos, lugarId })
    const pet = (() => { const s = store.getState(); return s.pets[s.activeIndex] })()
    setResumo({
      res, cansaco, feitos: S.interacoes, total: pontos.length, moedas: S.moedas + S.bonus,
      xp: S.xp, div: S.div, fotos: S.fotos, nivelAntes: sessao.current.nivelInicial, nivelDepois: pet?.vinculoNivel || 1,
    })
    setFase('resumo')
    sfx.conclusao()
  }, [lugarId, pontos.length, store])

  const acaoPrincipal = useCallback(() => {
    const S = sim.current
    if (faseRef.current !== 'jogando' || tutRef.current) return
    const p = pontoProximo(pontos, S.concluidos, S.x, S.y)
    if (p) { interagir(p); return }
    if (pertoDoPortao(mapa, S.x, S.y)) { setFase('confirmar'); sfx.abrirPainel() }
  }, [interagir, mapa, pontos])

  useEffect(() => {
    if (import.meta.env.DEV) window.__tpg = { sim: sim.current, mapa, pontos, enq: enqRef }
    return () => { if (import.meta.env.DEV) delete window.__tpg }
  }, [mapa, pontos])

  const H = useRef({})
  H.current = { interagir, encerrar }

  // ---- laço de jogo ----
  useEffect(() => {
    let raf = 0
    let ultimo = performance.now()
    const S = sim.current
    const loop = (agora) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((agora - ultimo) / 1000, 0.05)
      ultimo = agora
      const ativo = faseRef.current === 'jogando' && !tutRef.current && !S.encerrado
      const { escala, viewW, viewH } = enqRef.current

      if (ativo) {
        S.tempo += dt
        // gasto contínuo de energia/fome (commit a cada 2,5 s)
        S.drenoEne += (GASTO_ENERGIA_MIN / 60) * dt
        S.drenoFome += (GASTO_FOME_MIN / 60) * dt
        if (agora - S.ultimoCommit > 2500) {
          S.ultimoCommit = agora
          store.getState().aplicarDeltaPasseioGuiado({ dEnergia: -S.drenoEne, dFome: -S.drenoFome })
          S.drenoEne = 0; S.drenoFome = 0
          const st = store.getState(); const pet = st.pets[st.activeIndex]
          if (pet && (pet.energia <= PARADA_CANSACO || pet.fome <= PARADA_CANSACO)) { H.current.encerrar(true); return }
        }

        // entrada: teclado tem prioridade; senão segue o caminho do toque
        let ix = 0; let iy = 0
        const k = teclas.current
        if (k.has('a') || k.has('arrowleft')) ix -= 1
        if (k.has('d') || k.has('arrowright')) ix += 1
        if (k.has('s') || k.has('arrowdown')) iy -= 1
        if (k.has('w') || k.has('arrowup')) iy += 1
        let moveu = false
        if (ix || iy) {
          S.trilha = []; S.alvoId = null
          const n = Math.hypot(ix, iy)
          const r = mover(mapa, S.x, S.y, (ix / n) * VEL_BASE * dt, (iy / n) * VEL_BASE * dt)
          S.x = r.x; S.y = r.y; moveu = r.moveu
          S.dir = direcaoDe(ix, iy)
        } else if (S.trilha.length) {
          const alvo = S.trilha[0]
          const dx = alvo.x - S.x; const dy = alvo.y - S.y
          const d = Math.hypot(dx, dy)
          const passo = VEL_BASE * dt
          if (d <= passo + 2) {
            S.x = alvo.x; S.y = alvo.y; S.trilha.shift()
          } else {
            const r = mover(mapa, S.x, S.y, (dx / d) * passo, (dy / d) * passo)
            S.x = r.x; S.y = r.y; moveu = r.moveu
            if (!r.moveu) S.trilha = [] // preso: desiste
            S.dir = direcaoDe(dx, dy)
          }
          moveu = moveu || S.trilha.length > 0
        }
        S.andando = moveu
        if (moveu) {
          S.anim += dt
          if (agora - S.ultimoPasso > 380) { S.ultimoPasso = agora; sfx.passos() }
        }

        // chegou no ponto/portão tocado -> age sozinho
        if (!S.trilha.length && S.alvoId) {
          const id = S.alvoId; S.alvoId = null
          if (id === 'portao') { if (pertoDoPortao(mapa, S.x, S.y)) { setFase('confirmar'); sfx.abrirPainel() } }
          else { const p = pontoProximo(pontos, S.concluidos, S.x, S.y); if (p && p.id === id) H.current.interagir(p) }
        }

        // bichos
        for (const b of S.bichos) {
          if (b.tipo === 'borboleta') {
            b.px = b.x + Math.cos(S.tempo * 0.9 + b.fase) * 75
            b.py = b.y + Math.sin(S.tempo * 1.4 + b.fase) * 45
          } else if (b.tipo === 'pombo') {
            if (b.fugindo) {
              b.px += b.vx * dt; b.py += b.vy * dt
              if (S.tempo >= b.volta) { b.fugindo = false; b.px = b.x; b.py = b.y; b.oculto = false }
              else if (b.py > mapa.altura + 100 || b.px < -100 || b.px > mapa.largura + 100) b.oculto = true
            } else if (Math.hypot(S.x - b.px, S.y - b.py) < 190) {
              b.fugindo = true
              let dx = b.px - S.x; let dy = b.py - S.y
              const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n
              b.vx = dx * 260; b.vy = Math.abs(dy) * 220 + 240
              b.volta = S.tempo + 10
              sfx.swipe()
            }
          }
        }

        // proximidade (só re-renderiza quando muda)
        const p = pontoProximo(pontos, S.concluidos, S.x, S.y)
        const id = p ? p.id : pertoDoPortao(mapa, S.x, S.y) ? 'portao' : null
        if (id !== S.proximoId) { S.proximoId = id; setProximo(p || (id ? 'portao' : null)) }
        if (!S.avisou && S.concluidos.size >= Math.ceil(pontos.length * 0.75)) { S.avisou = true; setAviso(true); setTimeout(() => setAviso(false), 4200) }
      }

      // câmera suave (sempre, para resize/primeiro quadro)
      const alvo = alvoCamera(mapa, S.x, S.y, viewW, viewH, 130 / escala, 120 / escala)
      if (!S.cam) S.cam = { ...alvo }
      const k2 = 1 - Math.exp(-dt * 9)
      S.cam.x += (alvo.x - S.cam.x) * k2
      S.cam.y += (alvo.y - S.cam.y) * k2
      if (Math.abs(alvo.x - S.cam.x) < 0.2) S.cam.x = alvo.x
      if (Math.abs(alvo.y - S.cam.y) < 0.2) S.cam.y = alvo.y
      const mundo = mundoRef.current
      if (mundo) {
        mundo.style.transform = `translate3d(${(-S.cam.x * escala).toFixed(2)}px, ${(-(mapa.altura - (S.cam.y + viewH)) * escala).toFixed(2)}px, 0) scale(${escala})`
      }
      const pet = petRef.current
      if (pet) {
        pet.style.left = `${S.x - TAM_PET / 2}px`
        pet.style.top = `${mapa.altura - S.y - TAM_PET * 0.82}px`
        pet.style.zIndex = String(Math.round(3000 - S.y))
        const sq = agora < S.squashAte ? 1 + Math.sin(((S.squashAte - agora) / 220) * Math.PI) * 0.18 : 1
        const espelha = spriteRef.current?.dataset.espelha === '1' && S.dir === 3
        pet.style.transform = `scale(${(espelha ? -1 : 1) * (2 - sq)}, ${sq})`
        const sp = spriteRef.current
        if (sp) {
          const quadro = S.andando ? Math.floor((S.anim * 4) / 0.44) % 4 : 1
          const linha = sp.dataset.linha === 'dir' ? S.dir : Number(sp.dataset.linha)
          sp.style.backgroundPosition = `${(quadro / 3) * 100}% ${(linha / 3) * 100}%`
        }
      }
      for (const b of S.bichos) {
        const el = bichosRef.current[b.i]
        if (!el) continue
        el.style.display = b.oculto ? 'none' : 'block'
        const tam = b.tipo === 'borboleta' ? 56 : 68
        el.style.left = `${b.px - tam / 2}px`
        el.style.top = `${mapa.altura - b.py - tam / 2}px`
        el.style.zIndex = String(Math.round(3000 - b.py))
        if (b.tipo === 'borboleta') el.style.transform = `scaleX(${0.85 + Math.sin(S.tempo * 14 + b.fase) * 0.15})`
        else if (b.fugindo) el.style.transform = `scaleX(${b.vx < 0 ? -1 : 1})`
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mapa, pontos, store])

  // ---- teclado ----
  useEffect(() => {
    const MOV = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])
    const down = (e) => {
      const k = e.key.toLowerCase()
      if (faseRef.current === 'resumo') return
      if (k === 'escape') {
        e.preventDefault(); e.stopPropagation()
        if (tutRef.current) { fecharTutorial(false); return }
        if (faseRef.current === 'jogando') { setFase('confirmar'); sfx.abrirPainel() } else setFase('jogando')
        return
      }
      if (faseRef.current !== 'jogando' || tutRef.current) {
        return
      }
      if (MOV.has(k)) { e.preventDefault(); teclas.current.add(k) }
      else if (k === ' ' || k === 'enter' || k === 'e') { e.preventDefault(); acaoPrincipal() }
      else if (k === 'f') tirarFoto(false)
      else if (k === 'c') carinho()
    }
    const up = (e) => teclas.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acaoPrincipal, carinho])

  function fecharTutorial(pularTudo) {
    store.getState().dismissTutorial('passeio_guiado', pularTudo)
    setTut(false)
  }

  // ---- toque / clique no mapa ----
  const aoToque = (e) => {
    if (faseRef.current !== 'jogando' || tutRef.current) return
    const S = sim.current
    const r = rootRef.current.getBoundingClientRect()
    const { escala } = enqRef.current
    const wx = S.cam.x + (e.clientX - r.left) / escala
    const wy = S.cam.y + (r.height - (e.clientY - r.top)) / escala
    teclas.current.clear()
    if (Math.hypot(wx - S.x, wy - (S.y + 60)) < 70) { carinho(); return }
    const ponto = pontos.find((p) => !S.concluidos.has(p.id) && Math.hypot(wx - p.x, wy - p.y) <= Math.max(p.r, 70))
    const g = mapa.portaoSaida
    const noPortao = Math.hypot(wx - g.x, wy - g.y) <= g.r + 40
    const dest = ponto ? { x: ponto.x, y: ponto.y } : noPortao ? { x: g.x, y: g.y } : { x: wx, y: wy }
    S.trilha = caminho(mapa, S.x, S.y, dest.x, dest.y)
    S.alvoId = ponto ? ponto.id : noPortao ? 'portao' : null
    // já está perto do alvo e sem caminho: age na hora
    if (!S.trilha.length && S.alvoId) {
      if (ponto && pontoProximo([ponto], S.concluidos, S.x, S.y)) { S.alvoId = null; interagir(ponto) }
      else if (noPortao && pertoDoPortao(mapa, S.x, S.y)) { S.alvoId = null; setFase('confirmar') }
    }
    marcarToque(wx, wy)
  }
  const [marca, setMarca] = useState(null)
  function marcarToque(wx, wy) {
    const id = Date.now()
    setMarca({ id, x: wx, y: wy })
    setTimeout(() => setMarca((m) => (m && m.id === id ? null : m)), 650)
  }

  // ---- arte de UI (R2; fallback CSS escuro quando ainda não subiu) ----
  const estiloRaiz = useMemo(() => {
    const u = (n) => { const a = tamaAsset(n); return a ? `url(${a})` : 'none' }
    return { '--tpg-faixa': u('UI/faixa-dicas'), '--tpg-painel': u('UI/painel'), '--tpg-botao': u('UI/botao-normal'), '--tpg-botao-foco': u('UI/botao-foco') }
  }, [])

  // ---- sprite do pet ----
  const sprite = useMemo(() => {
    if (!criatura) return null
    const arq = criatura.arquivo || criatura.slug
    if (tamaAssetExiste(`Pets/tama-${arq}-andar4`)) return { url: tamaAsset(`Pets/tama-${arq}-andar4`), linha: 'dir', espelha: false }
    if (criatura.anim2Sheet) return { url: criatura.anim2Sheet, linha: 2, espelha: true }
    return null
  }, [criatura])

  const nomesAcao = { cheirar: t('acao.cheirar'), cavar: t('acao.cavar'), poca: t('acao.poca'), foto: t('acao.foto') }
  const pet = petAtivo
  const xpPct = pet ? Math.min(100, Math.round((pet.vinculoXp / (pet.vinculoNivel * 100)) * 100)) : 0
  const periodoTint = corPeriodo(periodo)
  if (!pronto) return <div className="tpg-root" ref={rootRef} style={estiloRaiz} />

  return (
    <div className="tpg-root" ref={rootRef} style={estiloRaiz} role="application" aria-label={t('lugar.pracinha')}>
      <div className="tpg-mapa" onPointerDown={aoToque}>
        <div className="tpg-mundo" ref={mundoRef} style={{ width: mapa.largura, height: mapa.altura }}>
          <img className="tpg-fundo" src={tamaAsset(`Passeio/Mapas/${mapa.id}`) || undefined} alt="" draggable={false} />
          <div className="tpg-portao" style={{ left: mapa.portaoSaida.x - 170, top: mapa.altura - mapa.portaoSaida.y - 42 }}>
            <span>{t('saida')}</span>
          </div>
          {pontos.map((p) => {
            const feito = feitos[p.id]
            const src = p.tipo === 'cavar' && feito ? prop('buraco_cavado') : prop(p.sprite)
            const perto = proximo && proximo !== 'portao' && proximo.id === p.id
            return (
              <img
                key={p.id}
                className={`tpg-ponto ${feito ? 'is-feito' : ''} ${perto ? 'is-perto' : ''} ${cavando[p.id] && !feito ? 'is-cavando' : ''}`}
                src={src || undefined}
                alt=""
                draggable={false}
                data-tipo={p.tipo}
                style={{ left: p.x - 55, top: mapa.altura - p.y - 55, zIndex: 2 }}
              />
            )
          })}
          {(mapa.propsFrente || []).map((pf, i) => (
            <img
              key={`pf${i}`}
              className="tpg-prop"
              src={prop(pf.sprite) || undefined}
              alt=""
              draggable={false}
              style={{ left: pf.x - pf.w / 2, top: mapa.altura - pf.y - pf.h * 0.85, width: pf.w, height: pf.h, zIndex: Math.round(3000 - pf.y) }}
            />
          ))}
          {(mapa.bichos || []).map((b, i) => (
            <img
              key={`b${i}`}
              ref={(el) => { bichosRef.current[i] = el }}
              className="tpg-bicho"
              src={prop(b.tipo) || undefined}
              alt=""
              draggable={false}
              style={{ width: b.tipo === 'borboleta' ? 56 : 68, height: b.tipo === 'borboleta' ? 56 : 68 }}
            />
          ))}
          <div className="tpg-pet" ref={petRef} style={{ width: TAM_PET, height: TAM_PET }}>
            <div
              ref={spriteRef}
              className="tpg-pet-sprite"
              data-linha={sprite?.linha ?? 2}
              data-espelha={sprite?.espelha ? '1' : '0'}
              style={sprite ? { backgroundImage: `url(${sprite.url})` } : undefined}
              role="img"
              aria-label={petAtivo?.apelido || criatura?.nome}
            />
          </div>
          {marca && <span className="tpg-toque" style={{ left: marca.x - 30, top: mapa.altura - marca.y - 30 }} />}
          <div className="tpg-tint" style={{ background: periodoTint }} />
        </div>
      </div>

      {flash && <div className="tpg-flash" aria-hidden="true" />}

      <div className="tpg-flutuantes" aria-live="polite">
        {flutuantes.map((f) => (
          <div key={f.id} className={`tpg-flutuante ${f.grande ? 'is-grande' : ''}`} style={{ left: f.x, top: f.y, color: f.cor }}>
            {f.imagem && <img src={f.imagem} alt="" />}<span>{f.texto}</span>
          </div>
        ))}
      </div>

      {/* HUD superior */}
      <header className="tpg-hud">
        <div className="tpg-hud-linha">
          <span className="tpg-chip">{t('hudPontos', { feitos: Object.keys(feitos).length, total: pontos.length })}</span>
          <span className="tpg-chip is-moeda">{icone('st-moeda') && <img src={icone('st-moeda')} alt="" />}+{moedasMapa} {t('moedas')}</span>
        </div>
        <div className="tpg-hud-linha">
          <span className="tpg-stat">{icone('st-energia') && <img src={icone('st-energia')} alt="" />}<b>{Math.round(pet?.energia ?? 0)}</b></span>
          <span className="tpg-stat">{icone('st-fome') && <img src={icone('st-fome')} alt="" />}<b>{Math.round(pet?.fome ?? 0)}</b></span>
          <span className="tpg-vinculo" title={`${pet?.vinculoXp ?? 0}/${(pet?.vinculoNivel ?? 1) * 100}`}>
            <i>{t('nivelCurto', { nivel: pet?.vinculoNivel ?? 1 })}</i>
            <em><u style={{ width: `${xpPct}%` }} /></em>
          </span>
        </div>
      </header>

      {aviso && <div className="tpg-aviso" role="status">{t('aproveitouWeb')}</div>}

      {/* barra de ações (embaixo, uma mão) */}
      <footer className="tpg-acoes">
        <p className="tpg-dica">{toqueFino ? t('toqueAndar') : `${t('toqueAndar')} · ${t('teclas')}`}</p>
        {proximo && proximo !== 'portao' && (
          <button type="button" className="tpg-principal" onClick={acaoPrincipal} data-testid="passeio-principal">
            {nomesAcao[proximo.tipo]}
          </button>
        )}
        <div className="tpg-secundarios">
          <button type="button" className="tpg-btn" onClick={() => tirarFoto(false)} data-testid="passeio-foto">{icone('fx-brilho') && <img src={icone('fx-brilho')} alt="" />}{t('foto')}</button>
          <button type="button" className="tpg-btn" onClick={carinho}>{icone('acao-carinho') && <img src={icone('acao-carinho')} alt="" />}{t('carinho')}</button>
          <button type="button" className="tpg-btn is-sair" onClick={() => { setFase('confirmar'); sfx.abrirPainel() }} data-testid="passeio-sair">{t('sair')}</button>
        </div>
      </footer>

      {tut && (
        <div className="tpg-modal" role="dialog" aria-modal="true" aria-labelledby="tpg-tut-t">
          <div className="tpg-folha">
            <h2 id="tpg-tut-t">{t('tutTitulo')}</h2>
            <p>{t('tutToque')}</p>
            {!toqueFino && <p>{t('tutTeclado')}</p>}
            <p>{t('tutDicas')}</p>
            <div className="tpg-folha-botoes">
              <button type="button" className="tpg-principal" onClick={() => fecharTutorial(false)}>{t('entendi')}</button>
              <button type="button" className="tpg-btn" onClick={() => fecharTutorial(false)}>{t('pular')}</button>
            </div>
          </div>
        </div>
      )}

      {fase === 'confirmar' && (
        <div className="tpg-modal" role="dialog" aria-modal="true" aria-labelledby="tpg-conf-t">
          <div className="tpg-folha">
            <h2 id="tpg-conf-t">{t('lugar.pracinha')}</h2>
            <p>{t('confirmarSair')}</p>
            <div className="tpg-folha-botoes">
              <button type="button" className="tpg-principal" onClick={() => { sfx.confirmar(); encerrar(false) }} data-testid="passeio-confirmar-sair">{t('sim')}</button>
              <button type="button" className="tpg-btn" onClick={() => { sfx.voltar(); setFase('jogando') }}>{t('continuar')}</button>
            </div>
          </div>
        </div>
      )}

      {fase === 'resumo' && resumo && (
        <div className="tpg-modal" role="dialog" aria-modal="true" aria-labelledby="tpg-res-t" data-testid="passeio-resumo">
          <div className="tpg-folha is-resumo">
            <h2 id="tpg-res-t">{t('resumoTitulo')}</h2>
            {resumo.cansaco && <p className="tpg-cansaco">{t('cansaco')}</p>}
            <p>{t('lugar.pracinha')} — {t('hudPontos', { feitos: resumo.feitos, total: resumo.total })}</p>
            <p className="tpg-destaque">+{resumo.moedas + resumo.res.moedasPresente} {t('moedas')} · +{resumo.xp} {t('xp')} · +{resumo.div} {tSiteDiv()}</p>
            {resumo.nivelDepois > resumo.nivelAntes && (
              <p className="tpg-nivel">{icone('st-amizade') && <img src={icone('st-amizade')} alt="" />}{t('nivel', { nivel: resumo.nivelDepois })}</p>
            )}
            {resumo.fotos > 0 && <p>{t('resumoFotos', { n: resumo.fotos })}<br /><small>{t('fotosGuardadas')}</small></p>}
            {resumo.res.itemPresenteId && <p>{t('presenteItem', { item: tSite(`tama.mercado.itens.${resumo.res.itemPresenteId}.nome`) })}</p>}
            {!resumo.res.itemPresenteId && resumo.res.moedasPresente > 0 && <p>{t('presenteMoedas', { n: resumo.res.moedasPresente })}</p>}
            {resumo.res.cotaCheia && <p>{t('cotaCheia')}</p>}
            <div className="tpg-folha-botoes">
              <button type="button" className="tpg-principal" onClick={() => onTerminar?.(resumo)} data-testid="passeio-voltar">{t('voltarSantuario')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
