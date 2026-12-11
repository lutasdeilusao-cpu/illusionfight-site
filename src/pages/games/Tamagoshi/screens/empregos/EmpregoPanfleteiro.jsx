// Emprego 7: Panfleteiro / Mascote de Rua (EmpregoPanfleteiro.cs). Retrato: palco 360x560, duas faixas de pedestres verticais.
// Toque (e SEGURE) numa faixa, ou segure o botão POSAR / Espaço, e SOLTE quando o pedestre estender a mão.
// Segurou demais = selfie e o cara vai embora sem o panfleto. ABANAR baixa o calor.
import { useEffect, useReducer, useRef } from 'react'
import { Barra, BotaoAcao, Controles, Palco, Peca, Placa, Seta, clamp, rand, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'
import './EmpregoPanfleteiro.css'

export const textos = {
  pt: { tutorial: 'Pedestres atravessam em duas faixas. Toque numa faixa para o mascote ir até ela e SEGURE o dedo (ou segure o botão POSAR; teclado: setas trocam de faixa, segure Espaço) para fazer pose. SOLTE quando o pedestre estender a mão: pose mais longa dá mais pontos, mas segurar demais vira selfie e ele vai embora sem o panfleto. Se o calor encher, o mascote fica tonto: toque em ABANAR (teclado: seta para baixo) para refrescar.', posar: 'Posar', abanar: 'Abanar', faixaEsq: 'Faixa da esquerda', faixaDir: 'Faixa da direita' },
  en: { tutorial: 'Pedestrians cross in two lanes. Tap a lane so the mascot walks to it and HOLD your finger (or hold the POSE button; keyboard: arrows switch lanes, hold Space) to strike a pose. RELEASE when the pedestrian reaches out a hand: a longer pose scores more, but holding too long becomes a selfie and he leaves without the flyer. If the heat bar fills up, the mascot gets dizzy: tap FAN (keyboard: down arrow) to cool off.', posar: 'Pose', abanar: 'Fan', faixaEsq: 'Left lane', faixaDir: 'Right lane' },
  es: { tutorial: 'Los peatones cruzan por dos carriles. Toca un carril para que la mascota vaya y MANTÉN el dedo (o mantén el botón POSAR; teclado: flechas cambian de carril, mantén Espacio) para hacer una pose. SUELTA cuando el peatón extienda la mano: una pose más larga da más puntos, pero si te pasas se vuelve selfie y se va sin el folleto. Si el calor se llena, la mascota se marea: toca ABANICAR (teclado: flecha abajo) para refrescarte.', posar: 'Posar', abanar: 'Abanicar', faixaEsq: 'Carril izquierdo', faixaDir: 'Carril derecho' },
  ja: { tutorial: '歩行者は2つの横断歩道を渡る。横断歩道をタップしてマスコットを移動させ、指を押したまま(または「ポーズ」ボタンを押したまま。キーボードは矢印で移動、スペース長押し)ポーズをとろう。歩行者が手を出したら離す。長いポーズほど高得点だが、長すぎると自撮りされてチラシを受け取らずに行ってしまう。暑さゲージが満タンになるとめまい。「あおぐ」(キーボードは下矢印)で涼もう。', posar: 'ポーズ', abanar: 'あおぐ', faixaEsq: '左の横断歩道', faixaDir: '右の横断歩道' },
  ko: { tutorial: '보행자들이 두 개의 횡단보도를 건너요. 횡단보도를 탭해 마스코트를 보내고 손가락을 꾹 누른 채(또는 "포즈" 버튼을 누른 채, 키보드는 방향키로 이동, 스페이스 길게) 포즈를 취하세요. 보행자가 손을 내밀면 떼세요. 포즈가 길수록 점수가 높지만 너무 오래 잡으면 셀카를 찍고 전단지 없이 가버려요. 더위 게이지가 차면 어지러워요. "부채질"(키보드는 아래 방향키)로 식혀 주세요.', posar: '포즈', abanar: '부채질', faixaEsq: '왼쪽 횡단보도', faixaDir: '오른쪽 횡단보도' },
  'zh-Hans': { tutorial: '行人从两条斑马线通过。点击斑马线让吉祥物过去，并按住手指（或按住“摆姿势”按钮；键盘：方向键换线，按住空格）摆姿势。行人伸手时松开：姿势越久得分越高，但按太久会变成自拍，他会不拿传单就走。热度条满了吉祥物会头晕：点“扇风”（键盘：下方向键）降温。', posar: '摆姿势', abanar: '扇风', faixaEsq: '左侧斑马线', faixaDir: '右侧斑马线' },
  'zh-Hant': { tutorial: '行人從兩條斑馬線通過。點擊斑馬線讓吉祥物過去，並按住手指（或按住「擺姿勢」按鈕；鍵盤：方向鍵換線，按住空白鍵）擺姿勢。行人伸手時放開：姿勢越久得分越高，但按太久會變成自拍，他會不拿傳單就走。熱度條滿了吉祥物會頭暈：點「搧風」（鍵盤：下方向鍵）降溫。', posar: '擺姿勢', abanar: '搧風', faixaEsq: '左側斑馬線', faixaDir: '右側斑馬線' },
}

const W = 360
const H = 560
const DURACAO = 66
const JANELA_MAO = 1.0
const TEMPO_SELFIE = 0.85
const LANE_X = [86, 274]
const Y_TOPO = 112
const Y_MEIO = 352
const Y_FIM = 560
const MASCOTE_Y = 436
const NTIPOS = 5
const HITBOX_SPRITE = 0.78

export default function EmpregoPanfleteiro({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) {
    S.current = { tempo: DURACAO, spawn: 0.8, semaforo: rand(10, 14), vermelho: true, poseT: 0, calor: 0, tontura: 0, selfieCd: 0, segurando: false, fonte: '', faixa: 0, mx: LANE_X[0], entregues: 0, selfies: 0, perdidos: 0, poseOk: 0, pontos: 0, peds: [], seq: 0, fim: false, iniciou: false, t: 0 }
  }
  const s = S.current
  const eixo = useRef({ x: 0, y: 0 })
  const gesto = useRef({ inicioX: null, mudouFaixa: false })

  useEffect(() => {
    if (s.iniciou) return
    s.iniciou = true
    api.setTempo(DURACAO); api.toast(t('tama.empregos.panfleteiro.inicio')); forcar()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function comecar(fonte) {
    if (pausado || s.fim || s.segurando || s.tontura > 0 || s.selfieCd > 0) return
    s.segurando = true; s.fonte = fonte; s.poseT = 0
    sfx.confirmar()
  }

  function soltar(fonte) {
    if (!s.segurando || s.fonte !== fonte) return
    s.segurando = false
    if (s.tontura > 0) return
    const alvo = s.peds.find((p) => !p.resolvido && p.faixa === s.faixa && p.maoT >= 0 && p.maoT <= JANELA_MAO)
    if (!alvo) {
      if (s.poseT > 0.3) { api.toast(t('tama.empregos.panfleteiro.poseVento')); sfx.erro() }
      else sfx.swipe()
      s.poseT = 0; return
    }
    const estilo = s.poseT >= 0.4
    alvo.resolvido = true; s.entregues += 1
    const g = estilo ? 16 : 10
    s.pontos += g
    if (estilo) s.poseOk += 1
    const x = LANE_X[alvo.faixa]
    const y = pedY(alvo.t)
    sfx.sucesso(); sfx.moeda(); fx.estouro(x, y - 30); fx.numero(`+${g}`, x, y - 70, '#ffc857')
    api.toast(t(estilo ? 'tama.empregos.panfleteiro.poseBoa' : 'tama.empregos.panfleteiro.pegou'))
    s.poseT = 0
    forcar()
  }

  function irFaixa(i) {
    if (pausado || s.fim) return
    if (s.faixa !== i) { s.faixa = i; sfx.navegar() }
  }

  function abanar() {
    if (pausado || s.fim) return
    s.calor = Math.max(0, s.calor - 0.12); s.poseT = 0
    sfx.banho(); api.toast(t('tama.empregos.panfleteiro.abanou')); fx.numero(`-${t('tama.empregos.panfleteiro.calor')}`, s.mx, MASCOTE_Y - 80, '#7dd3fc')
  }

  // Espaço/Enter seguram a pose (keydown/keyup), antes do useEntrada (que só trata o keydown de ação). Controle: botão A.
  useEffect(() => {
    if (pausado) return undefined
    const down = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); comecar('teclado') } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation() } }
    const up = (e) => { if (e.key === ' ' || e.key === 'Enter') soltar('teclado') }
    const solta = () => soltar('toque')
    const move = (e) => {
      if (!s.segurando || s.fonte !== 'toque' || gesto.current.inicioX == null) return
      const dx = e.clientX - gesto.current.inicioX
      if (!gesto.current.mudouFaixa && Math.abs(dx) >= 18) {
        gesto.current.mudouFaixa = true
        irFaixa(dx > 0 ? 1 : 0)
      }
    }
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', solta, true)
    window.addEventListener('pointercancel', solta, true)
    let raf = 0
    let antes = false
    const poll = () => {
      const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean)
      const a = Boolean(pad?.buttons[0]?.pressed)
      if (a && !antes) comecar('pad'); else if (!a && antes) soltar('pad')
      antes = a
      raf = requestAnimationFrame(poll)
    }
    raf = requestAnimationFrame(poll)
    return () => {
      window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true)
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', solta, true); window.removeEventListener('pointercancel', solta, true); cancelAnimationFrame(raf)
      if (s.segurando) { s.segurando = false; s.poseT = 0 }
    }
  }, [pausado]) // eslint-disable-line react-hooks/exhaustive-deps

  useEntrada({ nav: (dx, dy) => { if (dx) irFaixa(dx > 0 ? 1 : 0); else if (dy > 0) abanar() }, eixo }, !pausado)

  const aoToque = (x, y, e) => {
    const faixaHit = LANE_X.findIndex((cx) => (
      Math.abs(x - cx) <= (124 * HITBOX_SPRITE) / 2
      && y >= 44 + (500 * (1 - HITBOX_SPRITE)) / 2
      && y <= 44 + 500 - (500 * (1 - HITBOX_SPRITE)) / 2
    ))
    if (faixaHit < 0) return
    gesto.current = { inicioX: e?.clientX ?? null, mudouFaixa: false }
    irFaixa(faixaHit)
    comecar('toque')
  }

  function pedY(tt) {
    return tt <= 0.8 ? Y_TOPO + (Y_MEIO - Y_TOPO) * (tt / 0.8) : Y_MEIO + (Y_FIM - Y_MEIO) * ((tt - 0.8) / 0.5)
  }

  useLoop((dt) => {
    if (s.fim) return
    s.t += dt
    s.tempo -= dt
    api.setTempo(s.tempo)
    if (s.tempo <= 0) { terminar(); return }

    s.semaforo -= dt
    if (s.semaforo <= 0) {
      s.vermelho = !s.vermelho; s.semaforo = s.vermelho ? rand(10, 14) : rand(7, 10); sfx.notificacao()
    }

    s.calor = Math.min(1, s.calor + dt * (s.segurando ? 0.03 : 0.018))
    if (s.calor >= 1 && s.tontura <= 0) {
      s.tontura = 2.2; s.calor = 0.55; s.segurando = false; s.poseT = 0; sfx.drop(); fx.tremer(); api.toast(t('tama.empregos.panfleteiro.tontura'))
    }
    if (s.tontura > 0) s.tontura -= dt
    if (s.selfieCd > 0) s.selfieCd -= dt
    if (s.segurando) s.poseT += dt

    s.mx += (LANE_X[s.faixa] - s.mx) * Math.min(1, dt * 14)

    for (const p of s.peds) {
      if (p.resolvido || p.maoT < 0) continue
      if (s.segurando && p.faixa === s.faixa && s.poseT > TEMPO_SELFIE && p.maoT <= JANELA_MAO + 0.4) {
        p.resolvido = true; s.selfies += 1; s.pontos = Math.max(0, s.pontos - 3)
        const x = LANE_X[p.faixa]
        const y = pedY(p.t)
        fx.estouro(x, y - 30); fx.numero(t('tama.empregos.panfleteiro.selfie'), x, y - 70, '#7dd3fc'); sfx.minigameDerrota()
        api.toast(t('tama.empregos.panfleteiro.selfieMsg'))
        s.segurando = false; s.poseT = 0; s.selfieCd = 0.6
      }
    }

    s.spawn -= dt
    if (s.spawn <= 0) {
      const faixa = randInt(0, 1)
      s.peds.push({ id: ++s.seq, faixa, t: 0, vel: rand(0.16, 0.24) * (s.vermelho ? 1.1 : 1), maoT: -1, resolvido: false, tipo: randInt(1, NTIPOS) })
      s.spawn = s.vermelho ? rand(0.9, 1.8) : rand(2.2, 3.6)
    }

    for (let i = s.peds.length - 1; i >= 0; i--) {
      const p = s.peds[i]
      p.t += p.vel * dt
      if (p.maoT < 0 && p.t >= 0.5 && !p.resolvido) p.maoT = 0
      if (p.maoT >= 0) {
        p.maoT += dt
        if (p.maoT > JANELA_MAO && !p.resolvido) { p.resolvido = true; s.perdidos += 1; sfx.erro(); api.toast(t('tama.empregos.panfleteiro.ignorou')) }
      }
      if (p.t > 1.3) s.peds.splice(i, 1)
    }
    api.setCabecalho(t('tama.empregos.panfleteiro.cabecalho', { n: s.entregues }))
    forcar()
  }, !pausado)

  function terminar() {
    if (s.fim) return
    s.fim = true
    const visto = Math.max(1, s.entregues + s.selfies + s.perdidos)
    const taxa = s.entregues / visto
    const nota = clamp(Math.round(taxa * 50 + Math.min(s.entregues, 14) * 2.5 + s.poseOk * 1.5), 8, 100)
    const destaque = s.selfies >= 2 ? t('tama.empregos.panfleteiro.destaqueSelfie', { n: s.selfies }) : t('tama.empregos.panfleteiro.destaqueGeral', { entregues: s.entregues })
    api.finalizar({ desempenho: nota, feito: s.entregues >= 10 ? FEITOS_EMPREGO[6] : null, acertos: s.entregues, total: visto, destaque })
  }

  const tonto = s.tontura > 0
  const pose = s.segurando
  const rot = tonto ? Math.sin(s.t * 18) * 14 : pose ? 8 : 0
  const esc = pose ? 1.12 + Math.sin(s.t * 10) * 0.02 : 1
  const bob = pose ? 0 : Math.sin(s.t * 6) * 4
  const poseVal = clamp(s.poseT / TEMPO_SELFIE, 0, 1)

  return (
    <>
      <div className="emp-hud-duplo">
        <Placa>{t('tama.empregos.panfleteiro.hudResumo', { entregues: s.entregues, selfies: s.selfies })}</Placa>
        <Barra valor={s.calor} cor={s.calor > 0.8 ? '#ef4444' : '#f59e0b'} rotulo={t('tama.empregos.panfleteiro.calor')} />
      </div>
      <Palco largura={W} altura={H} onToque={aoToque} tremendo={fx.tremendo} className="emp-pan-palco">
        <Peca emprego="panfleteiro" nome="cenario" className="emp-pan-fundo" />
        <div className="emp-pan-escuro" />
        {LANE_X.map((x, i) => (
          <div key={x} className={`emp-pan-faixa ${s.faixa === i ? 'is-ativa' : ''}`} style={{ left: x - 62 }}>
            <Peca emprego="panfleteiro" nome="faixa-pedestre" />
          </div>
        ))}
        <div className="emp-pan-semaforo">
          <Peca emprego="panfleteiro" nome={s.vermelho ? 'semaforo-vermelho' : 'semaforo-verde'} />
          <Placa>{t(s.vermelho ? 'tama.empregos.panfleteiro.sinalVermelho' : 'tama.empregos.panfleteiro.sinalVerde')}</Placa>
        </div>
        {s.peds.map((p) => {
          const x = LANE_X[p.faixa] + Math.sin(p.t * 22) * 5
          const y = pedY(p.t)
          return (
            <div key={p.id} className="emp-pan-ped" style={{ transform: `translate(${x - 38}px, ${y - 100}px)`, opacity: p.resolvido && p.maoT >= 0 ? 0.6 : 1 }}>
              <Peca emprego="panfleteiro" nome={`pedestre-${p.tipo}`} />
              {p.maoT >= 0 && !p.resolvido && <Peca emprego="panfleteiro" nome="mao" className="emp-pan-mao" style={{ transform: `scale(${1 + Math.sin(p.maoT * 14) * 0.12})` }} />}
            </div>
          )
        })}
        <div className="emp-pan-mascote" style={{ transform: `translate(${s.mx - 55}px, ${MASCOTE_Y - 68 + bob}px) rotate(${rot}deg) scale(${esc})` }}>
          <Peca emprego="panfleteiro" nome="mascote" />
        </div>
        {pose && (
          <div className="emp-pan-pose" style={{ left: s.mx - 46, top: MASCOTE_Y - 96 }}>
            <Barra valor={poseVal} cor={s.poseT < 0.4 ? '#7dd3fc' : s.poseT < 0.7 ? '#4ade80' : '#f87171'} style={{ height: 22 }} />
          </div>
        )}
        {fx.camada}
      </Palco>
      <Controles className="emp-pan-ctl">
        <BotaoAcao className="is-estreito" onAcao={() => irFaixa(0)} aria-label={tw('faixaEsq')}><Seta dir="esquerda" /></BotaoAcao>
        <BotaoAcao className="is-estreito" onAcao={() => irFaixa(1)} aria-label={tw('faixaDir')}><Seta dir="direita" /></BotaoAcao>
        <BotaoAcao className="is-medio" onAcao={abanar}>{tw('abanar')}</BotaoAcao>
        <BotaoSegurar onSegura={() => comecar('toque')} ativo={pose}>{tw('posar')}</BotaoSegurar>
      </Controles>
    </>
  )
}

/** Botão de segurar: começa ao tocar, solta no pointerup global (feito acima). Arte UI/botao-foco. */
function BotaoSegurar({ children, onSegura, ativo }) {
  return (
    <button
      type="button"
      className={`emp-btn is-destaque is-largo ${ativo ? 'is-segurando' : ''}`}
      onPointerDown={(e) => { if (e.button > 0) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); onSegura() }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation() } }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span>{children}</span>
    </button>
  )
}
