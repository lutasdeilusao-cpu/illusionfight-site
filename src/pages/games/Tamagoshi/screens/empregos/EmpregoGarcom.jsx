// Emprego 2: Garçom / Restaurante (EmpregoGarcom.cs). Retrato: salão 360x560, balcão em cima, 4 mesas 2x2.
// Toque num alvo (balcão, mesa, sujeira) e o garçom vai até lá e age; botão grande de ação embaixo; setas/WASD andam, Espaço age.
// "Entrega no susto": a bandeja inclina, toque no botão do lado certo (ou seta) antes de a barra acabar.
import { useEffect, useReducer, useRef } from 'react'
import { Barra, BotaoAcao, Controles, Palco, Peca, Placa, Seta, clamp, rand, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'

export const textos = {
  pt: { tutorial: 'Toque no balcão para pegar um prato, depois toque na mesa que pediu esse prato. Toque nas sujeiras (mesa suja ou chão) para limpar. O botão grande de baixo faz a ação do que está perto (teclado: setas andam, Espaço age). Se a bandeja inclinar no susto, toque rápido no botão do lado indicado!', pegar: 'Pegar prato', servir: 'Servir', limpar: 'Limpar', agir: 'Agir', esq: 'Inclinar à esquerda', dir: 'Inclinar à direita' },
  en: { tutorial: 'Tap the counter to grab a dish, then tap the table that ordered it. Tap messes (dirty table or floor) to clean them. The big button below does the action for whatever is close (keyboard: arrows walk, Space acts). If the tray tilts, quickly tap the button on the side shown!', pegar: 'Grab dish', servir: 'Serve', limpar: 'Clean', agir: 'Act', esq: 'Tilt left', dir: 'Tilt right' },
  es: { tutorial: 'Toca el mostrador para tomar un plato y luego la mesa que lo pidió. Toca las manchas (mesa sucia o suelo) para limpiar. El botón grande de abajo hace la acción de lo que está cerca (teclado: flechas andan, Espacio actúa). Si la bandeja se inclina, ¡toca rápido el botón del lado indicado!', pegar: 'Tomar plato', servir: 'Servir', limpar: 'Limpiar', agir: 'Actuar', esq: 'Inclinar a la izquierda', dir: 'Inclinar a la derecha' },
  ja: { tutorial: 'カウンターをタップして料理を取り、その料理を頼んだテーブルをタップしよう。汚れ(テーブルや床)をタップするとそうじできる。下の大きなボタンは近くのものに合わせて動く(キーボードは矢印で移動、スペースで実行)。トレーが傾いたら、示された側のボタンをすばやくタップ!', pegar: '料理を取る', servir: '出す', limpar: 'そうじ', agir: '実行', esq: '左に傾ける', dir: '右に傾ける' },
  ko: { tutorial: '카운터를 탭해 요리를 집고, 그 요리를 주문한 테이블을 탭하세요. 얼룩(테이블이나 바닥)을 탭하면 청소해요. 아래의 큰 버튼은 가까운 대상에 맞춰 동작합니다(키보드는 방향키 이동, 스페이스 실행). 쟁반이 기울면 표시된 쪽 버튼을 재빨리 탭하세요!', pegar: '요리 집기', servir: '서빙', limpar: '청소', agir: '실행', esq: '왼쪽으로 기울이기', dir: '오른쪽으로 기울이기' },
  'zh-Hans': { tutorial: '点击柜台拿起菜品，再点击点了这道菜的桌子。点击污渍（脏桌子或地面）来清理。下方的大按钮会对附近的目标执行动作（键盘：方向键走动，空格执行）。托盘倾斜时，快点点击提示一侧的按钮！', pegar: '拿菜', servir: '上菜', limpar: '清理', agir: '行动', esq: '向左倾斜', dir: '向右倾斜' },
  'zh-Hant': { tutorial: '點擊櫃檯拿起餐點，再點擊點了這道菜的桌子。點擊污漬（髒桌子或地面）來清理。下方的大按鈕會對附近的目標執行動作（鍵盤：方向鍵走動，空白鍵執行）。托盤傾斜時，快點點擊提示一側的按鈕！', pegar: '拿餐', servir: '上菜', limpar: '清理', agir: '行動', esq: '向左傾斜', dir: '向右傾斜' },
}

const W = 360
const H = 560
const DURACAO = 65
const VEL = 250
const PRATOS = ['pf', 'suco', 'sobremesa', 'cafe']
const MESAS_POS = [[95, 235], [265, 235], [95, 405], [265, 405]]
const SLOTS_X = [62, 180, 298]
const SLOT_Y = 64
const JANELA_SUSTO = 1.25
const LIMITES = { x: [28, 332], y: [124, 512] }
const ALCANCE = 64
const ZONAS_MANCHA = [[60, 300, 150, 164], [60, 300, 316, 334]]

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const acessoMesa = (m) => [m.x, m.y + 66]
const acessoSlot = (x) => [x, 140]

function novoEstado() {
  const ids = [0, 1, 2, 3]
  const cardapio = []
  for (let i = 0; i < 3; i++) cardapio.push(ids.splice(randInt(0, ids.length - 1), 1)[0])
  return {
    tempo: DURACAO, cardapio, pos: [W / 2, 340], destino: null, carregando: -1, proxMancha: 13, proxSusto: 5.5,
    susto: false, lado: 1, tSusto: 0, servidos: 0, limpos: 0, salvos: 0, quedas: 0, combo: 0, pontos: 0, fim: false, passo: 0,
    mesas: MESAS_POS.map(([x, y], i) => ({ i, x, y, estado: 'livre', prato: 0, timer: 1.2 + i * 1.8, max: 1 })),
    manchas: [], seq: 0, iniciou: false,
  }
}

export default function EmpregoGarcom({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) S.current = novoEstado()
  const s = S.current
  const eixo = useRef({ x: 0, y: 0 })
  const nomePrato = (id) => t(`tama.empregos.garcom.prato.${PRATOS[id]}`)

  useEffect(() => {
    if (s.iniciou) return
    s.iniciou = true
    api.setTempo(DURACAO); pedir(s.mesas[0]); pedir(s.mesas[1]); forcar()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function pedir(m) {
    m.estado = 'pedindo'; m.prato = s.cardapio[randInt(0, 2)]; m.max = rand(20, 27); m.timer = m.max
    sfx.notificacao()
  }

  function disparaSusto() {
    if (s.carregando < 0 || s.susto) return
    s.susto = true; s.lado = Math.random() < 0.5 ? -1 : 1; s.tSusto = JANELA_SUSTO
    sfx.notificacao(); fx.tremer()
  }

  function resolverSusto(salvou) {
    s.susto = false; s.proxSusto = rand(5.2, 8.2)
    const [px, py] = s.pos
    if (salvou) {
      s.salvos += 1; s.pontos += 6
      sfx.sucesso(); sfx.moeda(); fx.estouro(px, py - 60); fx.numero(t('tama.empregos.garcom.salvouAzeitona'), px, py - 90, '#86efac')
      api.toast(t('tama.empregos.garcom.clientesAplaudem'))
    } else {
      s.quedas += 1; s.combo = 0; s.pontos = Math.max(0, s.pontos - 4); s.carregando = -1
      sfx.erro(); sfx.drop(); fx.tremer(); fx.numero(t('tama.empregos.garcom.derrubou'), px, py - 90, '#fca5a5')
      api.toast(t('tama.empregos.garcom.caiuFeijao'))
    }
  }

  const inclinar = (dir) => { if (s.susto && !pausado && dir === -s.lado) resolverSusto(true) }

  const mesaPerto = () => {
    let melhor = null
    let d0 = ALCANCE
    for (const m of s.mesas) { const d = dist(s.pos, acessoMesa(m)); if (d < d0) { d0 = d; melhor = m } }
    return melhor
  }
  const slotPerto = () => {
    let melhor = -1
    let d0 = ALCANCE
    SLOTS_X.forEach((x, i) => { const d = dist(s.pos, acessoSlot(x)); if (d < d0) { d0 = d; melhor = i } })
    return melhor
  }
  const manchaPerta = () => s.manchas.find((c) => dist(s.pos, [c.x, c.y]) <= 56)

  // contexto = o que o botão de ação vai fazer agora
  const contexto = () => {
    if (s.manchas.length && manchaPerta()) return 'limpar'
    const m = mesaPerto()
    if (m) {
      if (m.estado === 'suja') return 'limpar'
      if (m.estado === 'pedindo' && s.carregando >= 0) return 'servir'
    }
    if (slotPerto() >= 0) return 'pegar'
    return 'agir'
  }

  function agir() {
    if (pausado || s.fim || s.susto) return
    const c = manchaPerta()
    if (c) {
      s.manchas = s.manchas.filter((x) => x !== c); s.limpos += 1; s.pontos += 7
      sfx.banho(); fx.estouro(c.x, c.y); fx.numero(t('tama.empregos.garcom.limpo'), c.x, c.y - 30, '#7dd3fc'); api.toast(t('tama.empregos.garcom.chaoBrilhando'))
      return
    }
    const m = mesaPerto()
    if (m) {
      if (m.estado === 'suja') {
        m.estado = 'livre'; m.timer = rand(2.4, 4.5); s.limpos += 1; s.pontos += 7
        sfx.banho(); fx.estouro(m.x, m.y); fx.numero(t('tama.empregos.garcom.mesaLimpa'), m.x, m.y - 50, '#7dd3fc'); api.toast(t('tama.empregos.garcom.salaoLimpo'))
        return
      }
      if (m.estado === 'pedindo' && s.carregando === m.prato) {
        s.carregando = -1; m.estado = 'comendo'; m.timer = rand(6.5, 9.5)
        s.servidos += 1; s.combo += 1; s.pontos += 14 + Math.min(s.combo, 4) * 2
        sfx.sucesso(); sfx.moeda(); fx.estouro(m.x, m.y - 20); fx.numero(t('tama.empregos.garcom.servido'), m.x, m.y - 60, '#86efac'); api.toast(t('tama.empregos.garcom.clienteSatisfeito'))
        return
      }
      if (m.estado === 'pedindo' && s.carregando >= 0 && s.carregando !== m.prato) {
        sfx.erro(); api.toast(t('tama.empregos.garcom.pratoErrado')); return
      }
    }
    const k = slotPerto()
    if (k >= 0) {
      s.carregando = s.cardapio[k]; s.proxSusto = rand(4, 6.8)
      sfx.confirmar(); api.toast(t('tama.empregos.garcom.pegouPrato', { prato: nomePrato(s.carregando) }))
      return
    }
    sfx.clique?.()
  }

  const nav = (dx) => { if (s.susto && dx) inclinar(dx) }
  useEntrada({ nav, acao: agir, eixo }, !pausado)

  const aoToque = (x, y) => {
    if (pausado || s.fim || s.susto) return
    let alvo = null
    let destino = [clamp(x, ...LIMITES.x), clamp(y, ...LIMITES.y)]
    const mancha = s.manchas.find((c) => Math.abs(c.x - x) < 46 && Math.abs(c.y - y) < 36)
    const mesa = s.mesas.find((m) => Math.abs(m.x - x) < 90 && Math.abs(m.y - 20 - y) < 78)
    const slot = y < 128 ? SLOTS_X.findIndex((sx) => Math.abs(sx - x) < 58) : -1
    if (mancha) { alvo = 'mancha'; destino = [mancha.x, mancha.y + 8] }
    else if (mesa) { alvo = 'mesa'; destino = acessoMesa(mesa) }
    else if (slot >= 0) { alvo = 'slot'; destino = acessoSlot(SLOTS_X[slot]) }
    s.destino = { pos: destino, agir: Boolean(alvo) }
    if (alvo) sfx.navegar()
  }

  useLoop((dt) => {
    if (s.fim) return
    s.tempo -= dt
    api.setTempo(s.tempo)
    if (s.tempo <= 0) { terminar(); return }

    // movimento (teclado/controle > toque)
    let mx = eixo.current.x
    let my = eixo.current.y
    if (!s.susto) {
      if (mx || my) {
        s.destino = null
        const n = Math.hypot(mx, my) || 1
        s.pos = [clamp(s.pos[0] + (mx / n) * VEL * dt, ...LIMITES.x), clamp(s.pos[1] + (my / n) * VEL * dt, ...LIMITES.y)]
        s.passo += dt
      } else if (s.destino) {
        const d = dist(s.pos, s.destino.pos)
        if (d <= 4) { const ag = s.destino.agir; s.destino = null; if (ag) agir() }
        else {
          const k = Math.min(1, (VEL * dt) / d)
          s.pos = [s.pos[0] + (s.destino.pos[0] - s.pos[0]) * k, s.pos[1] + (s.destino.pos[1] - s.pos[1]) * k]
          s.passo += dt
        }
      }
      if (s.carregando >= 0) {
        s.proxSusto -= dt
        const pisou = s.manchas.some((c) => dist(s.pos, [c.x, c.y]) < 34)
        if (s.proxSusto <= 0 || pisou) disparaSusto()
      }
    } else {
      s.tSusto -= dt
      mx = eixo.current.x
      if ((s.lado < 0 && mx > 0.45) || (s.lado > 0 && mx < -0.45)) resolverSusto(true)
      else if (s.tSusto <= 0) resolverSusto(false)
    }

    for (const m of s.mesas) {
      if (m.estado === 'livre') { m.timer -= dt; if (m.timer <= 0) pedir(m) }
      else if (m.estado === 'pedindo') {
        m.timer -= dt
        if (m.timer <= 0) {
          m.estado = 'livre'; m.timer = rand(3, 5); s.combo = 0; s.pontos = Math.max(0, s.pontos - 5)
          sfx.erro(); api.toast(t('tama.empregos.garcom.clienteSaiu'))
        }
      } else if (m.estado === 'comendo') { m.timer -= dt; if (m.timer <= 0) m.estado = 'suja' }
    }

    s.proxMancha -= dt
    if (s.proxMancha <= 0 && s.manchas.length < 2) {
      s.proxMancha = rand(14, 19)
      const z = ZONAS_MANCHA[randInt(0, 1)]
      s.manchas.push({ id: ++s.seq, x: rand(z[0], z[1]), y: rand(z[2], z[3]) })
      sfx.drop()
    }
    api.setCabecalho(t('tama.empregos.garcom.cabecalho', { salvos: s.salvos }))
    forcar()
  }, !pausado)

  function terminar() {
    if (s.fim) return
    s.fim = true
    const nota = clamp(s.pontos, 15, 100)
    const destaque = s.salvos >= 2 && s.quedas === 0 ? t('tama.empregos.garcom.destaqueAzeitona')
      : s.servidos >= 5 ? t('tama.empregos.garcom.destaqueSalao', { n: s.servidos })
        : t('tama.empregos.garcom.destaqueGeral', { servidos: s.servidos, limpos: s.limpos })
    api.finalizar({ desempenho: nota, feito: s.servidos >= 5 && s.quedas === 0 ? FEITOS_EMPREGO[1] : null, acertos: s.servidos, total: s.servidos + s.quedas, destaque })
  }

  const ctx = contexto()
  const mesaAlvo = mesaPerto()
  const ang = s.susto ? s.lado * (22 + Math.sin(performance.now() / 36) * 8) : (s.destino && s.carregando >= 0 ? clamp((s.destino.pos[0] - s.pos[0]) * -0.05, -10, 10) : 0)
  const bob = !s.susto && (s.destino || eixo.current.x || eixo.current.y) ? Math.abs(Math.sin(s.passo * 14)) * 4 : 0

  return (
    <>
      <div className="emp-hud-duplo emp-hud-unico">
        <Placa>{t('tama.empregos.garcom.hudResumo', { servidos: s.servidos, limpos: s.limpos })}</Placa>
      </div>
      <Palco largura={W} altura={H} onToque={aoToque} tremendo={fx.tremendo}>
        <Peca emprego="garcom" nome="cenario" className="emp-gar-fundo" />
        <Peca emprego="garcom" nome="balcao" className="emp-gar-balcao" />
        {SLOTS_X.map((x, i) => (
          <div key={x} className={`emp-gar-slot ${slotPerto() === i && !s.susto ? 'is-perto' : ''}`} style={{ left: x - 52, top: 18 }}>
            <Peca emprego="garcom" nome={`prato-${PRATOS[s.cardapio[i]]}`} />
            <span>{nomePrato(s.cardapio[i])}</span>
          </div>
        ))}
        {s.manchas.map((c) => (
          <Peca key={c.id} emprego="garcom" nome="sujeira-chao" style={{ width: 74, height: 50, left: 0, top: 0, transform: `translate(${c.x - 37}px, ${c.y - 25}px)` }} />
        ))}
        {s.mesas.map((m) => (
          <div key={m.i} className={`emp-gar-mesa ${mesaAlvo === m && (m.estado === 'suja' || (m.estado === 'pedindo' && s.carregando >= 0)) ? 'is-perto' : ''}`} style={{ left: m.x - 85, top: m.y - 53 }}>
            <Peca emprego="garcom" nome="mesa" className="emp-gar-mesa-img" />
            {m.estado === 'suja' && <Peca emprego="garcom" nome="sujeira-mesa" className="emp-gar-suja" />}
            {(m.estado === 'pedindo' || m.estado === 'comendo') && <Peca emprego="garcom" nome="cliente" className="emp-gar-cliente" />}
            {m.estado === 'pedindo' && (
              <div className="emp-gar-balao">
                <Peca emprego="garcom" nome={`prato-${PRATOS[m.prato]}`} />
                <span>{nomePrato(m.prato)}</span>
                <i style={{ width: `${clamp(m.timer / m.max, 0, 1) * 100}%`, background: m.timer / m.max > 0.5 ? '#4ade80' : m.timer / m.max > 0.25 ? '#ffc857' : '#f87171' }} />
              </div>
            )}
          </div>
        ))}
        <div className="emp-gar-garcom" style={{ transform: `translate(${s.pos[0] - 50}px, ${s.pos[1] - 100 - bob}px)` }}>
          <Peca emprego="garcom" nome="garcom" />
          {s.carregando >= 0 && (
            <div className="emp-gar-bandeja" style={{ transform: `rotate(${-ang}deg)` }}>
              <Peca emprego="garcom" nome="bandeja" />
              <Peca emprego="garcom" nome={`prato-${PRATOS[s.carregando]}`} className="emp-gar-prato" />
            </div>
          )}
        </div>
        {s.susto && (
          <div className="emp-gar-susto">
            <span>{t(s.lado < 0 ? 'tama.empregos.garcom.sustoDireita' : 'tama.empregos.garcom.sustoEsquerda')}</span>
            <Barra valor={s.tSusto / JANELA_SUSTO} cor="#ffc857" style={{ height: 22 }} />
          </div>
        )}
        {fx.camada}
      </Palco>
      <Controles>
        {s.susto ? (
          <>
            <BotaoAcao destaque onAcao={() => inclinar(-1)} aria-label={tw('esq')}><Seta dir="esquerda" /></BotaoAcao>
            <BotaoAcao destaque onAcao={() => inclinar(1)} aria-label={tw('dir')}><Seta dir="direita" /></BotaoAcao>
          </>
        ) : (
          <BotaoAcao destaque className="is-largo" onAcao={agir}>{tw(ctx)}</BotaoAcao>
        )}
      </Controles>
    </>
  )
}
