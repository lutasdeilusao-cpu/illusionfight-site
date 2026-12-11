// Emprego 4: Servente de Obra (EmpregoServente.cs). Retrato: obra 360x560, pedreiro e pedido em cima, 3 pilhas de material embaixo.
// Toque numa pilha (servente anda e pega, até 3), toque no pedreiro (entrega na ordem pedida). A pilha balança: botões laterais
// (setas) contrapesam, senão ela cai. O botão do meio age no que está perto ou leva ao próximo passo. Teclado: setas/WASD andam
// e contrapesam, Espaço age.
import { useEffect, useReducer, useRef } from 'react'
import { BotaoAcao, Controles, Palco, Peca, Placa, Seta, clamp, rand, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'
import '../../Tama2Empregos3b.css'

export const textos = {
  pt: { tutorial: 'Leve o material do depósito ao pedreiro, na ordem do pedido dele. Toque numa pilha para pegar (até 3) e toque no pedreiro para entregar. Com carga, a pilha balança: toque nas setas dos lados ou deslize na horizontal sobre a obra para equilibrar, ou ela cai! O botão grande de baixo age no que está perto ou leva ao próximo passo (teclado: setas andam e equilibram, Espaço age).', pegar: 'Pegar', entregar: 'Entregar', irPegar: 'Ir pegar', irEntregar: 'Ir entregar', esq: 'Equilibrar à esquerda', dir: 'Equilibrar à direita' },
  en: { tutorial: 'Carry materials from the depot to the mason, in the order he asks. Tap a pile to grab it (up to 3) and tap the mason to deliver. While carrying, the stack wobbles: tap the side arrows or swipe sideways across the worksite to balance it, or it falls! The big button below acts on what is close or heads to the next step (keyboard: arrows walk and balance, Space acts).', pegar: 'Grab', entregar: 'Deliver', irPegar: 'Go grab', irEntregar: 'Go deliver', esq: 'Balance left', dir: 'Balance right' },
  es: { tutorial: 'Lleva material del depósito al albañil, en el orden que pide. Toca una pila para tomarla (hasta 3) y toca al albañil para entregar. Con carga, la pila se tambalea: toca las flechas de los lados o desliza el dedo horizontalmente sobre la obra para equilibrarla, ¡o se cae! El botón grande de abajo actúa sobre lo que está cerca o va al siguiente paso (teclado: flechas andan y equilibran, Espacio actúa).', pegar: 'Tomar', entregar: 'Entregar', irPegar: 'Ir a tomar', irEntregar: 'Ir a entregar', esq: 'Equilibrar a la izquierda', dir: 'Equilibrar a la derecha' },
  ja: { tutorial: '倉庫から親方へ、頼まれた順番に材料を運ぼう。山をタップして取り(最大3つ)、親方をタップして渡す。運んでいる間は荷が揺れるので、左右の矢印をタップするか、作業場を横にスワイプしてバランスをとろう。倒れちゃうよ! 下の大きなボタンは近くのものに合わせて動くか、次の行き先へ向かう(キーボードは矢印で移動・バランス、スペースで実行)。', pegar: '取る', entregar: '渡す', irPegar: '取りにいく', irEntregar: '渡しにいく', esq: '左にバランス', dir: '右にバランス' },
  ko: { tutorial: '창고에서 미장공에게 주문한 순서대로 자재를 날라주세요. 더미를 탭해 집고(최대 3개) 미장공을 탭해 전달하세요. 짐을 들면 더미가 흔들려요. 양옆 화살표를 탭하거나 작업장 위에서 옆으로 밀어 균형을 잡지 않으면 쓰러져요! 아래 큰 버튼은 가까운 대상에 동작하거나 다음 단계로 이동합니다(키보드는 방향키 이동·균형, 스페이스 실행).', pegar: '집기', entregar: '전달', irPegar: '가져오기', irEntregar: '전달하러', esq: '왼쪽 균형', dir: '오른쪽 균형' },
  'zh-Hans': { tutorial: '按泥瓦匠要求的顺序，把材料从仓库搬给他。点击材料堆来拿（最多3个），点击泥瓦匠来交付。搬运时材料堆会摇晃：点击两侧的箭头或在工地上横向滑动来保持平衡，不然会倒！下方大按钮会对附近目标执行动作，或前往下一步（键盘：方向键走动并平衡，空格执行）。', pegar: '拿取', entregar: '交付', irPegar: '去拿', irEntregar: '去交付', esq: '向左平衡', dir: '向右平衡' },
  'zh-Hant': { tutorial: '依泥水匠要求的順序，把材料從倉庫搬給他。點擊材料堆來拿（最多3個），點擊泥水匠來交付。搬運時材料堆會搖晃：點擊兩側的箭頭或在工地上橫向滑動來保持平衡，不然會倒！下方大按鈕會對附近目標執行動作，或前往下一步（鍵盤：方向鍵走動並平衡，空白鍵執行）。', pegar: '拿取', entregar: '交付', irPegar: '去拿', irEntregar: '去交付', esq: '向左平衡', dir: '向右平衡' },
}

const W = 360
const H = 560
const DURACAO = 65
const VEL = 250
const MAX_CARGA = 3
const MATS = ['tijolo', 'cimento', 'massa']
const ARTE = ['tijolo', 'cimento', 'balde-massa']
const PESOS = [0.28, 0.55, 0.4]
const PILHAS_X = [62, 180, 298]
const PILHA_Y = 438
const ENTREGA = [252, 338]
const PEDREIRO = { x: 288, y: 216, largura: 94, altura: 100 }
// Limites opacos da pilha no sprite de 80 px, sem os resíduos no topo da imagem.
const PILHAS = [
  { y: 496, largura: 60, altura: 51 },
  { y: 493, largura: 57, altura: 58 },
  { y: 493, largura: 58, altura: 56 },
]
const LIM = { x: [36, 324], y: [212, 442] }
const RAIO = 62

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const acertouSprite = (x, y, cx, sprite) =>
  Math.abs(x - cx) <= sprite.largura * 0.4 && Math.abs(y - sprite.y) <= sprite.altura * 0.4

function novoEstado() {
  return {
    tempo: DURACAO, pos: [120, 330], destino: null, pedido: [], carga: [], pac: 1, pacMax: 1, bal: 0, vbal: 0, proxRajada: 6,
    ordens: 0, itens: 0, quedas: 0, combo: 0, pontos: 0, passo: 0, fim: false, iniciou: false, tremePed: 0,
  }
}

export default function EmpregoServente({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) S.current = novoEstado()
  const s = S.current
  const eixo = useRef({ x: 0, y: 0 })
  const gesto = useRef(null)
  const nomeMat = (m) => t(`tama.empregos.servente.mat.${MATS[m]}`)

  useEffect(() => {
    if (s.iniciou) return
    s.iniciou = true
    api.setTempo(DURACAO); novoPedido(); api.toast(t('tama.empregos.servente.inicio')); forcar()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pausado) gesto.current = null
  }, [pausado])

  function novoPedido() {
    const qtd = s.ordens >= 2 ? randInt(2, 3) : 2
    s.pedido = Array.from({ length: qtd }, () => randInt(0, 2))
    s.pacMax = 18 + qtd * 4; s.pac = s.pacMax
    s.tremePed = 0.25
  }

  const peso = () => s.carga.reduce((p, m) => p + PESOS[m], 0)
  const pilhaPerto = () => {
    let melhor = -1
    let d0 = RAIO
    PILHAS_X.forEach((x, i) => { const d = dist(s.pos, [x, PILHA_Y]); if (d < d0) { d0 = d; melhor = i } })
    return melhor
  }
  const pertoPedreiro = () => dist(s.pos, ENTREGA) < RAIO

  function pegar(i) {
    if (s.carga.length >= MAX_CARGA) { sfx.erro(); api.toast(t('tama.empregos.servente.pilhaCheia')); return }
    s.carga.push(i); s.proxRajada = Math.max(s.proxRajada, 3)
    sfx.confirmar(); api.toast(t('tama.empregos.servente.pegou', { mat: nomeMat(i) }))
  }

  function derrubar() {
    s.quedas += 1; s.combo = 0; s.pontos = Math.max(0, s.pontos - 10); s.carga = []; s.bal = 0; s.vbal = 0
    sfx.drop(); fx.tremer(); fx.numero(t('tama.empregos.servente.derrubou'), s.pos[0], s.pos[1] - 100, '#fca5a5')
    api.toast(t('tama.empregos.servente.tijoloSentimento'))
  }

  function entregar() {
    if (!s.carga.length) { sfx.erro(); api.toast(t('tama.empregos.servente.maosVazias')); return }
    let certos = 0
    let exata = s.carga.length === s.pedido.length
    const resto = [...s.pedido]
    s.carga.forEach((m, i) => {
      if (i < s.pedido.length && m === s.pedido[i]) certos += 1
      else exata = false
      const k = resto.indexOf(m)
      if (k >= 0) resto.splice(k, 1)
    })
    const min = Math.min(s.carga.length, s.pedido.length)
    const acertouTipo = s.pedido.length - resto.length
    const [px, py] = [296, 60]
    if (exata && certos === s.pedido.length) {
      s.ordens += 1; s.itens += s.carga.length; s.combo += 1
      const ganho = 30 + s.carga.length * 8 + Math.min(15, s.combo * 3)
      s.pontos += ganho
      sfx.sucesso(); sfx.moeda(); fx.estouro(px, py); fx.numero(`+${ganho}`, px, py + 16); api.toast(t('tama.empregos.servente.ordemPerfeita'))
      s.carga = []; novoPedido()
    } else if (acertouTipo >= min && s.carga.length === s.pedido.length) {
      s.ordens += 1; s.itens += s.carga.length; s.combo = 0
      const ganho = 20 + s.carga.length * 4
      s.pontos += ganho
      sfx.conclusao(); fx.estouro(px, py, 'particula-brilho'); fx.numero(`+${ganho}`, px, py + 16, '#86efac'); api.toast(t('tama.empregos.servente.ordemTrocada'))
      s.carga = []; novoPedido()
    } else {
      s.combo = 0; sfx.erro(); fx.tremer(); api.toast(t('tama.empregos.servente.materialErrado')); s.carga = []
    }
    s.bal = 0; s.vbal = 0
  }

  function acaoAqui(que, i) {
    if (que === 'entregar') entregar()
    else if (que === 'pegar') pegar(i)
  }

  const proximoPasso = () => {
    if (s.carga.length && s.carga.length >= s.pedido.length) return { tipo: 'irEntregar', pos: ENTREGA, agir: 'entregar' }
    const falta = s.pedido[s.carga.length] ?? 0
    return { tipo: 'irPegar', pos: [PILHAS_X[falta], PILHA_Y], agir: 'pegar', i: falta }
  }

  function contexto() {
    if (pertoPedreiro() && s.carga.length) return { tipo: 'entregar' }
    if (s.carga.length && s.carga.length >= s.pedido.length) return { tipo: 'irEntregar' }
    const k = pilhaPerto()
    if (k >= 0 && s.carga.length < MAX_CARGA) return { tipo: 'pegar', i: k }
    return { tipo: 'irPegar' }
  }

  function agir() {
    if (pausado || s.fim) return
    const c = contexto()
    if (c.tipo === 'entregar') { entregar(); return }
    if (c.tipo === 'pegar') { pegar(c.i); return }
    const p = proximoPasso()
    s.destino = { pos: p.pos, agir: p.agir, i: p.i }
    sfx.navegar()
  }

  const contrapeso = (dx) => {
    if (!s.carga.length || !dx) return
    if (Math.sign(dx) !== Math.sign(s.bal) && Math.abs(s.bal) > 0.2) { s.bal -= Math.sign(s.bal) * 0.24; s.vbal *= 0.5; sfx.clique?.() }
  }
  const empurrar = (dx, dy) => { s.destino = null; s.pos = [clamp(s.pos[0] + dx * 26, ...LIM.x), clamp(s.pos[1] + dy * 26, ...LIM.y)] }
  const nav = (dx, dy) => { if (pausado || s.fim) return; contrapeso(dx); empurrar(dx, dy) }
  useEntrada({ nav, acao: agir, eixo }, !pausado)

  const aoToque = (x, y) => {
    if (pausado || s.fim) return
    const k = PILHAS_X.findIndex((px, i) => acertouSprite(x, y, px, PILHAS[i]))
    if (k >= 0) {
      if (dist(s.pos, [PILHAS_X[k], PILHA_Y]) < RAIO) { s.destino = null; pegar(k) } else { s.destino = { pos: [PILHAS_X[k], PILHA_Y], agir: 'pegar', i: k }; sfx.navegar() }
      return
    }
    if (acertouSprite(x, y, PEDREIRO.x, PEDREIRO)) {
      if (pertoPedreiro()) { s.destino = null; entregar() } else { s.destino = { pos: ENTREGA, agir: 'entregar' }; sfx.navegar() }
      return
    }
    s.destino = { pos: [clamp(x, ...LIM.x), clamp(y + 20, ...LIM.y)], agir: null }
  }

  function pontoNoPalco(e) {
    const r = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]
  }

  function iniciarGesto(e) {
    if (!e.isPrimary || e.button !== 0 || pausado || s.fim) return
    const [x, y] = pontoNoPalco(e)
    if (e.pointerType === 'mouse') { aoToque(x, y); return }
    gesto.current = { id: e.pointerId, x, y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function cancelarGesto(e) {
    if (gesto.current?.id === e.pointerId) gesto.current = null
  }

  function concluirGesto(e) {
    const inicio = gesto.current
    if (inicio?.id !== e.pointerId) return
    gesto.current = null
    if (pausado || s.fim) return
    const [x, y] = pontoNoPalco(e)
    const dx = x - inicio.x
    const dy = y - inicio.y
    if (Math.hypot(dx, dy) < 20) aoToque(x, y)
    else if (Math.abs(dx) > Math.abs(dy) && s.carga.length) contrapeso(Math.sign(dx))
    else {
      s.destino = { pos: [clamp(x, ...LIM.x), clamp(y + 20, ...LIM.y)], agir: null }
      sfx.navegar()
    }
  }

  useLoop((dt) => {
    if (s.fim) return
    s.tempo -= dt
    api.setTempo(s.tempo)
    if (s.tempo <= 0) { terminar(); return }
    s.tremePed = Math.max(0, s.tremePed - dt)
    s.pac -= dt
    if (s.pac <= 0) { s.combo = 0; sfx.erro(); api.toast(t('tama.empregos.servente.pedreiroReclamou')); novoPedido() }

    const p = peso()
    const vel = VEL * clamp(1 - p * 0.28, 0.52, 1)
    const mx = eixo.current.x
    const my = eixo.current.y
    if (mx || my) {
      s.destino = null
      const n = Math.hypot(mx, my) || 1
      s.pos = [clamp(s.pos[0] + (mx / n) * vel * dt, ...LIM.x), clamp(s.pos[1] + (my / n) * vel * dt, ...LIM.y)]
      s.passo += dt
    } else if (s.destino) {
      const d = dist(s.pos, s.destino.pos)
      if (d <= 4) { const dd = s.destino; s.destino = null; if (dd.agir) acaoAqui(dd.agir, dd.i) }
      else {
        const k = Math.min(1, (vel * dt) / d)
        s.pos = [s.pos[0] + (s.destino.pos[0] - s.pos[0]) * k, s.pos[1] + (s.destino.pos[1] - s.pos[1]) * k]
        s.passo += dt
      }
    }

    if (s.carga.length) {
      s.proxRajada -= dt
      if (s.proxRajada <= 0) {
        s.proxRajada = rand(3.2, 5.8)
        s.vbal += (Math.random() < 0.5 ? -1 : 1) * (0.45 + p * 0.45)
        sfx.notificacao()
      }
      s.vbal += (0.32 + p * 0.52) * Math.sin((performance.now() / 1000) * (2.6 + p * 1.4)) * dt
      if (Math.abs(mx) > 0.15 && Math.sign(mx) !== Math.sign(s.bal)) s.vbal -= Math.sign(s.bal) * 1.55 * dt
      else s.vbal += (0 - s.vbal) * Math.min(1, dt * 1.1)
      s.bal += s.vbal * dt
      if (Math.abs(s.bal) >= 1) derrubar()
    } else { s.bal = 0; s.vbal = 0 }
    api.setCabecalho(t('tama.empregos.servente.cabecalho', { n: s.itens }))
    forcar()
  }, !pausado)

  function terminar() {
    if (s.fim) return
    s.fim = true
    const nota = clamp(Math.round(s.pontos * 0.55 + (s.quedas === 0 && s.ordens > 0 ? 15 : 0) - s.quedas * 8), 10, 100)
    const destaque = s.quedas === 0 && s.ordens >= 3 ? t('tama.empregos.servente.destaqueSemQueda') : t('tama.empregos.servente.destaqueGeral', { ordens: s.ordens, itens: s.itens })
    api.finalizar({ desempenho: nota, feito: s.ordens >= 3 && s.quedas === 0 ? FEITOS_EMPREGO[3] : null, acertos: s.ordens, total: Math.max(1, s.ordens + s.quedas), destaque })
  }

  const ctx = contexto()
  const pacF = clamp(s.pac / s.pacMax, 0, 1)
  const kPerto = pilhaPerto()
  const bob = s.destino || eixo.current.x || eixo.current.y ? Math.abs(Math.sin(s.passo * 14)) * 4 : 0
  const corPonteiro = Math.abs(s.bal) > 0.7 ? 'is-perigo' : Math.abs(s.bal) > 0.45 ? 'is-alerta' : ''

  return (
    <>
      <div className="emp-hud-duplo emp-hud-unico">
        <Placa>{t('tama.empregos.servente.hudResumo', { ordens: s.ordens, quedas: s.quedas })}</Placa>
      </div>
      <Palco largura={W} altura={H} tremendo={fx.tremendo}>
        <style>{`
          .emp-palco .emp-ser-pedreiro { left: 238px; top: 162px; }
          .emp-palco .emp-ser-carrinho { left: 214px; top: 237px; }
          .emp-palco .emp-ser-pilha > .emp-peca { position: static; clip-path: inset(10% 0 0); }
          .emp-ser-toque { position: absolute; inset: 0; touch-action: none; }
        `}</style>
        <Peca emprego="servente" nome="cenario" className="emp-ser-fundo" />
        <div className={`emp-ser-pedreiro ${s.tremePed > 0 ? 'is-pulso' : ''}`}>
          <Peca emprego="servente" nome="pedreiro" />
        </div>
        <Peca emprego="servente" nome="carrinho" className="emp-ser-carrinho" />
        <div className="emp-ser-balao">
          <strong>{t('tama.empregos.servente.ordemPedreiro')}</strong>
          <div className="emp-ser-pedido">
            {s.pedido.map((m, i) => <Peca key={i} emprego="servente" nome={ARTE[m]} className={s.carga[i] === m ? 'is-ok' : ''} />)}
          </div>
          <i style={{ width: `${pacF * 100}%`, background: pacF > 0.45 ? '#4ade80' : pacF > 0.2 ? '#ffc857' : '#f87171' }} />
        </div>
        {s.carga.length > 0 && (
          <div className="emp-barra emp-ser-eq" aria-hidden="true">
            <b className="emp-ser-zona" />
            <Peca arte="VFX/particula-estrela" className={`emp-ser-ponteiro ${corPonteiro}`} style={{ left: `${50 + clamp(s.bal, -1, 1) * 46}%` }} />
            <span className="emp-barra-rot">{t('tama.empregos.servente.equilibrio')}</span>
          </div>
        )}
        {PILHAS_X.map((x, i) => (
          <div key={i} className={`emp-ser-pilha ${kPerto === i ? 'is-perto' : ''}`} style={{ left: x - 50 }}>
            <Peca emprego="servente" nome={ARTE[i]} />
            <span>{nomeMat(i)}</span>
          </div>
        ))}
        <div className="emp-ser-servente" style={{ transform: `translate(${s.pos[0] - 40}px, ${s.pos[1] - 92 - bob}px)` }}>
          <Peca emprego="servente" nome="servente" />
          {s.carga.length > 0 && (
            <div className="emp-ser-mao" style={{ transform: `rotate(${-s.bal * 28}deg)` }}>
              {s.carga.map((m, i) => <Peca key={i} emprego="servente" nome={ARTE[m]} style={{ bottom: i * 34 }} />)}
            </div>
          )}
        </div>
        {fx.camada}
        <div className="emp-ser-toque" onPointerDown={iniciarGesto} onPointerUp={concluirGesto}
          onPointerCancel={cancelarGesto} onLostPointerCapture={cancelarGesto} />
      </Palco>
      <Controles>
        <BotaoAcao onAcao={() => nav(-1, 0)} aria-label={tw('esq')}><Seta dir="esquerda" /></BotaoAcao>
        <BotaoAcao destaque className="is-largo" onAcao={agir}>{tw(ctx.tipo)}</BotaoAcao>
        <BotaoAcao onAcao={() => nav(1, 0)} aria-label={tw('dir')}><Seta dir="direita" /></BotaoAcao>
      </Controles>
    </>
  )
}
