// Emprego 1: Entregador de App (EmpregoEntregador.cs). Retrato: palco 360x560 com o cenário 16:9 rolando na horizontal,
// 3 faixas empilhadas. Toque numa faixa (ou botões/setas) troca de pista; BUZINAR espanta cachorro; ENTREGAR na casa do cliente.
import { useEffect, useReducer, useRef } from 'react'
import { Barra, BotaoAcao, Controles, FundoRolante, Palco, Peca, Seta, clamp, rand, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'

export const textos = {
  pt: { tutorial: 'Aceite a corrida. Toque numa faixa da pista, ou use os botões de seta (teclado: setas), para trocar de faixa e desviar de buracos, poças, cones e carros. Pegue as gorjetas! Toque em BUZINAR para espantar cachorros. Quando a casa do cliente chegar, toque nela (ou em ENTREGAR) na hora certa.', subir: 'Faixa de cima', descer: 'Faixa de baixo', buzinar: 'Buzinar', entregar: 'Entregar!' },
  en: { tutorial: 'Accept the ride. Tap a lane on the road, or use the arrow buttons (keyboard: arrow keys), to switch lanes and dodge potholes, puddles, cones and cars. Grab the tips! Tap HONK to scare dogs away. When the customer\'s house arrives, tap it (or DELIVER) at the right moment.', subir: 'Upper lane', descer: 'Lower lane', buzinar: 'Honk', entregar: 'Deliver!' },
  es: { tutorial: 'Acepta el viaje. Toca un carril de la calle, o usa los botones de flecha (teclado: flechas), para cambiar de carril y esquivar baches, charcos, conos y coches. ¡Recoge las propinas! Toca BOCINA para espantar perros. Cuando llegue la casa del cliente, tócala (o ENTREGAR) en el momento justo.', subir: 'Carril de arriba', descer: 'Carril de abajo', buzinar: 'Bocina', entregar: '¡Entregar!' },
  ja: { tutorial: '配達を受けよう。道の車線をタップするか矢印ボタン(キーボードは矢印キー)で車線を変えて、穴・水たまり・コーン・車をよけよう。チップを集めよう! 「クラクション」で犬を追い払える。お客さんの家が来たら、ちょうどいいタイミングで家(または「届ける」)をタップ!', subir: '上の車線', descer: '下の車線', buzinar: 'クラクション', entregar: '届ける!' },
  ko: { tutorial: '배달을 수락하세요. 도로의 차선을 탭하거나 화살표 버튼(키보드는 방향키)으로 차선을 바꿔 구멍, 물웅덩이, 콘, 자동차를 피하세요. 팁을 모으세요! "경적"을 누르면 강아지가 비켜요. 고객의 집이 오면 알맞은 순간에 집(또는 "배달")을 탭하세요.', subir: '위 차선', descer: '아래 차선', buzinar: '경적', entregar: '배달!' },
  'zh-Hans': { tutorial: '接下订单。点击车道，或用箭头按钮（键盘方向键）换道，避开坑洞、水坑、锥桶和汽车，还能捡小费！点“鸣笛”可吓跑小狗。顾客的家出现时，在合适的时机点击房子（或“送达”）。', subir: '上方车道', descer: '下方车道', buzinar: '鸣笛', entregar: '送达！' },
  'zh-Hant': { tutorial: '接下訂單。點擊車道，或用箭頭按鈕（鍵盤方向鍵）換道，避開坑洞、水坑、錐桶和汽車，還能撿小費！點「鳴笛」可嚇跑小狗。顧客的家出現時，在適當的時機點擊房子（或「送達」）。', subir: '上方車道', descer: '下方車道', buzinar: '鳴笛', entregar: '送達！' },
}

const W = 360
const H = 560
const FAIXAS = [196, 277, 358]
const RIDER_X = 76
const TOTAL = 3
const TEMPO_MAX = 85
const PEDIDOS = ['acai', 'pizza', 'marmita', 'combo', 'sushi', 'pastel']
const ROTAS = ['ladeira', 'buracos', 'caramelo', 'pico']
const TAM = { carro: [150, 94], cachorro: [92, 92], cone: [72, 90], buraco: [118, 84], poca: [116, 84], gorjeta: [62, 62] }
const ARTE = { carro: 'obst-carro', cachorro: 'obst-cachorro', cone: 'obst-cone', buraco: 'obst-buraco', poca: 'obst-poca', gorjeta: 'gorjeta' }
const NORMAIS = ['buraco', 'cachorro', 'cone', 'poca', 'carro']

const sorteioSemRepetir = (n, usados) => {
  if (usados.length >= n) usados.length = 0
  let i = randInt(0, n - 1)
  for (let k = 0; k < n; k++) { const c = (i + k) % n; if (!usados.includes(c)) { usados.push(c); return c } }
  return i
}

function novoEstado() {
  return {
    fase: 'notificacao', // notificacao | correndo | transicao
    entrega: 0, faixa: 1, y: FAIXAS[1], tempo: 0, distRest: 0, distTotal: 1, integ: 100, velBase: 175,
    turbo: 0, cdTurbo: 0, invuln: 0, prox: 0, trans: 0, combo: 0, pontos: 0, perfeitas: 0, inteiras: 0, buzinados: 0,
    casa: false, casaX: 0, feita: false, pedido: 'acai', rota: 'ladeira', scroll: 0, ents: [], pacote: null, seq: 0,
    pedidosUsados: [], rotasUsadas: [], fim: false,
  }
}

export default function EmpregoEntregador({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) S.current = novoEstado()
  const s = S.current
  useEffect(() => { if (!s.iniciou) { s.iniciou = true; api.setTempo(TEMPO_MAX); proxima(s, api, t); forcar() } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function proxima(st, a, tt) {
    st.ents = []
    st.entrega += 1
    if (st.entrega > TOTAL) { finalizar(st, a, tt); return }
    st.fase = 'notificacao'
    st.pedido = PEDIDOS[sorteioSemRepetir(PEDIDOS.length, st.pedidosUsados)]
    st.rota = ROTAS[sorteioSemRepetir(ROTAS.length, st.rotasUsadas)]
    st.distTotal = 240 + (st.entrega - 1) * 45 + rand(0, 35)
    st.distRest = st.distTotal
    st.integ = 100; st.casa = false; st.feita = false
    a.setCabecalho(tt('tama.empregos.entregador.cabecalho', { n: st.entrega, total: TOTAL }))
    sfx.notificacao()
  }

  function finalizar(st, a, tt) {
    if (st.fim) return
    st.fim = true
    const nota = clamp(st.pontos, 15, 100)
    const destaque = st.inteiras >= TOTAL ? tt('tama.empregos.entregador.destaqueInteiro')
      : st.buzinados >= 2 ? tt('tama.empregos.entregador.destaqueCaramelo')
        : tt('tama.empregos.entregador.destaqueGeral', { n: st.perfeitas, total: TOTAL })
    a.finalizar({ desempenho: nota, feito: st.inteiras >= TOTAL ? FEITOS_EMPREGO[0] : null, acertos: st.perfeitas, total: TOTAL, destaque })
  }

  const aceitar = () => {
    if (s.fase !== 'notificacao' || pausado) return
    s.fase = 'correndo'
    s.velBase = 175 + (s.entrega - 1) * 15 + (s.rota === 'ladeira' ? 20 : 0)
    s.prox = 0.8; s.combo = 0
    sfx.confirmar(); fx.estouro(RIDER_X, s.y)
    api.toast(t('tama.empregos.entregador.partiu'))
    forcar()
  }

  const irFaixa = (n) => {
    if (s.fase !== 'correndo' || pausado) return
    const nova = clamp(n, 0, FAIXAS.length - 1)
    if (nova !== s.faixa) { s.faixa = nova; sfx.navegar() }
  }

  const entregar = (noTempo) => {
    s.feita = true; s.fase = 'transicao'; s.trans = 1.25
    s.pacote = { t: 0, de: [RIDER_X + 20, s.y], para: [s.casaX, 120] }
    let pts = Math.round(14 + (26 - 14) * (s.integ / 100))
    if (noTempo) {
      pts += 8; s.perfeitas += 1
      sfx.sucesso(); sfx.moeda()
      fx.estouro(s.casaX, 120); fx.numero(t('tama.empregos.entregador.entregaPerfeita'), W / 2, 60, '#86efac')
      api.toast(t('tama.empregos.entregador.clienteFeliz'))
    } else {
      pts = Math.max(8, pts - 6)
      sfx.drop()
      fx.numero(t('tama.empregos.entregador.jogouMuro'), RIDER_X + 90, s.y - 50)
      api.toast(t('tama.empregos.entregador.passouDireto'))
    }
    if (s.integ >= 80) s.inteiras += 1
    s.pontos += pts
  }

  const acao = () => {
    if (pausado || s.fim) return
    if (s.fase === 'notificacao') { aceitar(); return }
    if (s.fase !== 'correndo') return
    if (s.casa && !s.feita && Math.abs(s.casaX - RIDER_X) <= 74) { entregar(true); return }
    if (s.cdTurbo > 0) return
    s.turbo = 0.45; s.cdTurbo = 1.15
    sfx.swipe()
    let assustou = false
    for (const e of s.ents) {
      if (e.resolvido || e.tipo !== 'cachorro') continue
      if (e.x > RIDER_X - 20 && e.x < RIDER_X + 230 && Math.abs(e.faixa - s.faixa) <= 1) {
        e.assustado = true; e.resolvido = true; assustou = true; s.buzinados += 1; s.pontos += 4
        fx.estouro(e.x, FAIXAS[e.faixa]); fx.numero(t('tama.empregos.entregador.buzinouDog'), e.x, FAIXAS[e.faixa] - 40, '#7dd3fc')
      }
    }
    if (assustou) { sfx.brincar(); api.toast(t('tama.empregos.entregador.carameloFugiu')) }
  }

  const eixo = useRef({ x: 0, y: 0 })
  useEntrada({ nav: (dx, dy) => { if (dy) irFaixa(s.faixa + dy) }, acao, eixo }, !pausado)

  const aoToque = (x, y) => {
    if (pausado) return
    if (s.fase === 'notificacao') { aceitar(); return }
    if (s.fase !== 'correndo') return
    if (y < 150) { acao(); return } // calçada: casa/cachorro = ação
    let melhor = 0
    FAIXAS.forEach((fy, i) => { if (Math.abs(fy - y) < Math.abs(FAIXAS[melhor] - y)) melhor = i })
    irFaixa(melhor)
  }

  useLoop((dt) => {
    if (s.fim) return
    s.scroll += (s.fase === 'correndo' ? s.velBase * (s.turbo > 0 ? 1.42 : 1) : 40) * dt
    if (s.fase === 'notificacao') { forcar(); return }

    s.tempo += dt
    api.setTempo(TEMPO_MAX - s.tempo)
    if (s.tempo >= TEMPO_MAX) { finalizar(s, api, t); return }

    if (s.pacote) {
      s.pacote.t = Math.min(1, s.pacote.t + dt * 2.4)
      if (s.pacote.t >= 1) s.pacote = null
    }
    if (s.fase === 'transicao') {
      s.trans -= dt
      if (s.trans <= 0) proxima(s, api, t)
      forcar(); return
    }

    s.faixa = clamp(s.faixa, 0, 2)
    s.y += (FAIXAS[s.faixa] - s.y) * Math.min(1, dt * 14)
    if (s.invuln > 0) s.invuln -= dt
    if (s.turbo > 0) s.turbo -= dt
    if (s.cdTurbo > 0) s.cdTurbo -= dt
    const vel = s.velBase * (s.turbo > 0 ? 1.42 : 1)
    s.distRest = Math.max(0, s.distRest - (vel / s.velBase) * 19.4 * dt)

    if (!s.casa) {
      s.prox -= dt
      if (s.prox <= 0 && s.distRest > 38) {
        spawnar()
        const base = s.rota === 'pico' ? 0.88 : 1.05
        s.prox = Math.max(0.62, base - (s.entrega - 1) * 0.08 + rand(-0.12, 0.2))
      }
      if (s.distRest <= 28) {
        s.casa = true; s.casaX = W + 110
        sfx.notificacao(); api.toast(t('tama.empregos.entregador.casaChegando'))
      }
    } else if (!s.feita) {
      s.casaX -= vel * 0.82 * dt
      if (s.casaX < RIDER_X - 110) { entregar(false); forcar(); return }
    }

    for (let i = s.ents.length - 1; i >= 0; i--) {
      const e = s.ents[i]
      if (e.assustado) {
        e.x += vel * 1.4 * dt; e.yy -= 280 * dt
        if (e.yy < -60) s.ents.splice(i, 1)
        continue
      }
      e.x -= vel * (e.tipo === 'carro' ? 1.18 : e.tipo === 'cachorro' ? 1.08 : 1) * dt
      if (!e.resolvido && Math.abs(e.x - RIDER_X) < e.ax && Math.abs(FAIXAS[e.faixa] - s.y) < e.ay) {
        e.resolvido = true
        if (e.tipo === 'gorjeta') {
          s.combo += 1; s.pontos += 4
          sfx.moeda(); fx.estouro(e.x, FAIXAS[e.faixa], 'particula-moeda'); fx.numero('+4', e.x, FAIXAS[e.faixa] - 30)
          s.ents.splice(i, 1); continue
        } else if (s.invuln <= 0) impacto(e.tipo)
      }
      if (e.x < -90) s.ents.splice(i, 1)
    }
    forcar()
  }, !pausado)

  function spawnar() {
    const faixa = randInt(0, 2)
    const r = Math.random()
    let tipo
    if (r < 0.2) tipo = 'gorjeta'
    else if (s.rota === 'caramelo' && r < 0.56) tipo = 'cachorro'
    else if (s.rota === 'buracos' && r < 0.58) tipo = 'buraco'
    else if (s.rota === 'pico' && r < 0.55) tipo = 'carro'
    else tipo = NORMAIS[randInt(0, 4)]
    const [w, h] = TAM[tipo]
    s.ents.push({ id: ++s.seq, tipo, faixa, x: W + 70, yy: FAIXAS[faixa], w, h, ax: (120 + w) * 0.27, ay: (110 + h) * 0.2, resolvido: false, assustado: false })
  }

  function tocarSfxObstaculo(tipo) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) { sfx.erro(); return }
      if (!window.__tamaEmpAc) window.__tamaEmpAc = new AC()
      const ac = window.__tamaEmpAc
      if (ac.state === 'suspended') ac.resume()
      const now = ac.currentTime
      const g = ac.createGain()
      g.connect(ac.destination)
      if (tipo === 'poca') {
        const buf = ac.createBuffer(1, ac.sampleRate * 0.22, ac.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
        const src = ac.createBufferSource(); src.buffer = buf
        const flt = ac.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(1100, now); flt.frequency.exponentialRampToValueAtTime(320, now + 0.22)
        g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.22)
        src.connect(flt); flt.connect(g); src.start(now)
      } else if (tipo === 'buraco') {
        const osc = ac.createOscillator(); osc.type = 'triangle'
        osc.frequency.setValueAtTime(125, now); osc.frequency.exponentialRampToValueAtTime(38, now + 0.2)
        g.gain.setValueAtTime(0.35, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.2)
        osc.connect(g); osc.start(now); osc.stop(now + 0.2)
      } else if (tipo === 'carro') {
        const osc = ac.createOscillator(); osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(340, now); osc.frequency.setValueAtTime(280, now + 0.08)
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.26)
        osc.connect(g); osc.start(now); osc.stop(now + 0.26)
        sfx.erro()
      } else if (tipo === 'cone') {
        const osc = ac.createOscillator(); osc.type = 'sine'
        osc.frequency.setValueAtTime(360, now); osc.frequency.exponentialRampToValueAtTime(170, now + 0.14)
        g.gain.setValueAtTime(0.26, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.14)
        osc.connect(g); osc.start(now); osc.stop(now + 0.14)
      } else if (tipo === 'cachorro') {
        const osc = ac.createOscillator(); osc.type = 'square'
        osc.frequency.setValueAtTime(480, now); osc.frequency.exponentialRampToValueAtTime(680, now + 0.06); osc.frequency.exponentialRampToValueAtTime(320, now + 0.16)
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.16)
        osc.connect(g); osc.start(now); osc.stop(now + 0.16)
      } else {
        sfx.erro()
      }
    } catch {
      sfx.erro()
    }
  }

  function impacto(tipo) {
    s.invuln = 0.85; s.combo = 0
    const dano = tipo === 'poca' ? 12 : 22
    s.integ = Math.max(10, s.integ - dano)
    tocarSfxObstaculo(tipo); fx.tremer(); fx.numero(`-${dano}%`, RIDER_X + 20, s.y - 60, '#fca5a5')
    api.toast(t(tipo === 'cachorro' ? 'tama.empregos.entregador.hitDog' : tipo === 'poca' ? 'tama.empregos.entregador.hitPoca' : 'tama.empregos.entregador.hitBuraco'))
  }

  const prog = s.distTotal > 0 ? 1 - s.distRest / s.distTotal : 0
  const corInteg = s.integ > 60 ? '#4ade80' : s.integ > 30 ? '#ffc857' : '#f87171'
  const pertoCasa = s.casa && !s.feita && Math.abs(s.casaX - RIDER_X) <= 74
  const piscando = s.invuln > 0 && Math.floor(performance.now() / 70) % 2 === 0

  const swipeY = useRef(null)
  const swipeFeito = useRef(false)
  const aoSwipeInicio = (e) => { swipeY.current = e.clientY; swipeFeito.current = false }
  const aoSwipeMove = (e) => {
    if (swipeY.current == null || swipeFeito.current || s.fase !== 'correndo') return
    const dy = e.clientY - swipeY.current
    if (Math.abs(dy) >= 24) {
      swipeFeito.current = true
      irFaixa(s.faixa + (dy > 0 ? 1 : -1))
    }
  }
  const aoSwipeFim = () => { swipeY.current = null }

  return (
    <>
      <div className="emp-hud-duplo">
        <Barra valor={s.integ / 100} cor={corInteg} rotulo={t('tama.empregos.entregador.integridade', { v: Math.round(s.integ) })} />
        <Barra valor={prog} cor="#60a5fa" rotulo={t('tama.empregos.entregador.distancia', { m: Math.ceil(s.distRest) })} />
      </div>
      <div className="emp-ent-swipe" onPointerDown={aoSwipeInicio} onPointerMove={aoSwipeMove} onPointerUp={aoSwipeFim} onPointerCancel={aoSwipeFim}>
      <Palco largura={W} altura={H} onToque={aoToque} tremendo={fx.tremendo}>
        <FundoRolante emprego="entregador" altura={H} x={s.scroll} />
        {s.casa && !s.feita && (
          <>
            <Peca arte="VFX/particula-brilho" className={`emp-marcador ${pertoCasa ? 'is-ok' : ''}`} style={{ transform: `translate(${s.casaX - 40}px, 108px)` }} />
            <Peca emprego="entregador" nome="casa-cliente" style={{ width: 140, height: 112, left: 0, top: 0, transform: `translate(${s.casaX - 70}px, 24px)` }} />
          </>
        )}
        {s.casa && s.feita && <Peca emprego="entregador" nome="casa-cliente" style={{ width: 140, height: 112, left: 0, top: 0, transform: `translate(${s.casaX - 70}px, 24px)` }} />}
        {s.ents.map((e) => (
          <Peca key={e.id} emprego="entregador" nome={ARTE[e.tipo]} style={{ width: e.w, height: e.h, left: 0, top: 0, transform: `translate(${e.x - e.w / 2}px, ${e.yy - e.h / 2}px) ${e.assustado ? 'rotate(30deg)' : ''}`, opacity: e.assustado ? 0.8 : 1 }} />
        ))}
        {s.fase !== 'notificacao' && (
          <Peca emprego="entregador" nome={s.invuln > 0 ? 'entregador-hit' : s.turbo > 0 ? 'entregador-turbo' : 'entregador-moto'} style={{ width: 104, height: 104, left: 0, top: 0, opacity: piscando ? 0.65 : 1, transform: `translate(${RIDER_X - 52}px, ${s.y - 92 + Math.sin(performance.now() / 36) * 1.6}px) rotate(${clamp((FAIXAS[s.faixa] - s.y) * 0.12, -12, 12)}deg)` }} />
        )}
        {s.pacote && (
          <Peca emprego="entregador" nome="pacote" style={{ width: 44, height: 44, left: 0, top: 0, transform: `translate(${s.pacote.de[0] + (s.pacote.para[0] - s.pacote.de[0]) * s.pacote.t - 22}px, ${s.pacote.de[1] + (s.pacote.para[1] - s.pacote.de[1]) * s.pacote.t - Math.sin(s.pacote.t * Math.PI) * 70 - 22}px) rotate(${s.pacote.t * 360}deg)` }} />
        )}
        {fx.camada}
        {s.fase === 'notificacao' && (
          <div className="emp-ent-app">
            <Peca emprego="entregador" nome="app-tela" className="emp-app-tela" />
            <div className="emp-app-txt">
              <strong>{t('tama.empregos.entregador.appNome')}</strong>
              <span className="emp-app-pedido">{t(`tama.empregos.entregador.pedido.${s.pedido}`)}</span>
              <span className="emp-app-rota">{t('tama.empregos.entregador.rotaInfo', { rota: t(`tama.empregos.entregador.rota.${s.rota}`), dist: Math.round(s.distTotal) })}</span>
              <em>{t(`tama.empregos.entregador.obs.${s.pedido}`)}</em>
            </div>
          </div>
        )}
      </Palco>
      </div>
      <Controles>
        {s.fase === 'notificacao' ? (
          <BotaoAcao destaque className="is-largo" onAcao={aceitar}>{t('tama.empregos.entregador.aceitarCorrida')}</BotaoAcao>
        ) : (
          <>
            <BotaoAcao onAcao={() => irFaixa(s.faixa - 1)} aria-label={tw('subir')}><Seta dir="cima" /></BotaoAcao>
            <BotaoAcao destaque className="is-largo" onAcao={acao}>{pertoCasa ? tw('entregar') : tw('buzinar')}</BotaoAcao>
            <BotaoAcao onAcao={() => irFaixa(s.faixa + 1)} aria-label={tw('descer')}><Seta dir="baixo" /></BotaoAcao>
          </>
        )}
      </Controles>
    </>
  )
}

