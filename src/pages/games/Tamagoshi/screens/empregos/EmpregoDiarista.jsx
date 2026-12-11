// Emprego 3: Diarista / Faxina (EmpregoDiarista.cs). Retrato: cômodo 360x560, cesto no canto de cima.
// Toque numa bagunça (meia, louça) e a diarista vai até lá e recolhe pro cesto; toque numa mancha e ela vai esfregar (toque de novo
// ou segure o botão para esfregar mais). O botão grande de baixo age no que está perto ou leva a diarista ao próximo item.
// Teclado: setas/WASD andam, Espaço age (segure para esfregar). Mouse = toque.
import { useEffect, useReducer, useRef } from 'react'
import { Barra, BotaoAcao, Controles, Palco, Peca, Placa, clamp, rand, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { useSegurar } from './empregoSegurar'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'
import '../../Tama2Empregos3b.css'

export const textos = {
  pt: { tutorial: 'Limpe 3 cômodos antes do tempo acabar. Toque numa meia ou louça para a diarista ir lá e jogar no cesto. Toque numa mancha para esfregar: continue tocando nela, ou segure o botão grande de baixo, até sumir. O botão também leva ao próximo item (teclado: setas andam, Espaço age; segure Espaço para esfregar).', recolher: 'Recolher', esfregar: 'Esfregar (segure)', proximo: 'Próximo item' },
  en: { tutorial: 'Clean 3 rooms before time runs out. Tap a sock or dirty dishes and the cleaner walks over and tosses them in the basket. Tap a stain to scrub: keep tapping it, or hold the big button below, until it is gone. The button also walks to the next item (keyboard: arrows walk, Space acts; hold Space to scrub).', recolher: 'Pick up', esfregar: 'Scrub (hold)', proximo: 'Next item' },
  es: { tutorial: 'Limpia 3 habitaciones antes de que se acabe el tiempo. Toca un calcetín o platos sucios y la limpiadora va y los echa al cesto. Toca una mancha para frotar: sigue tocándola, o mantén pulsado el botón grande de abajo, hasta que desaparezca. El botón también lleva al siguiente objeto (teclado: flechas andan, Espacio actúa; mantén Espacio para frotar).', recolher: 'Recoger', esfregar: 'Frotar (mantén)', proximo: 'Siguiente' },
  ja: { tutorial: '時間内に3つの部屋をきれいにしよう。くつ下やお皿をタップすると、そうじ屋さんが行ってカゴに入れるよ。汚れはタップをくり返すか、下の大きなボタンを押し続けてこすろう。ボタンで次のアイテムにも向かえる(キーボードは矢印で移動、スペースで実行、押し続けるとこする)。', recolher: 'かたづける', esfregar: 'こする(長押し)', proximo: '次へ' },
  ko: { tutorial: '시간이 끝나기 전에 방 3개를 청소하세요. 양말이나 그릇을 탭하면 청소부가 가서 바구니에 담아요. 얼룩은 계속 탭하거나 아래 큰 버튼을 길게 눌러 없앨 때까지 문지르세요. 버튼으로 다음 물건까지 갈 수도 있어요(키보드는 방향키 이동, 스페이스 실행, 길게 누르면 문지르기).', recolher: '치우기', esfregar: '문지르기(길게)', proximo: '다음' },
  'zh-Hans': { tutorial: '在时间用完前打扫3个房间。点击袜子或脏碗碟，清洁工会走过去扔进篮子。点击污渍来擦：连续点击，或按住下方的大按钮，直到擦干净。按钮还能带她去下一个物品（键盘：方向键走动，空格执行，按住空格擦拭）。', recolher: '收拾', esfregar: '擦拭（按住）', proximo: '下一个' },
  'zh-Hant': { tutorial: '在時間用完前打掃3個房間。點擊襪子或髒碗盤，清潔工會走過去丟進籃子。點擊污漬來擦：連續點擊，或按住下方的大按鈕，直到擦乾淨。按鈕還能帶她去下一個物品（鍵盤：方向鍵走動，空白鍵執行，按住空白鍵擦拭）。', recolher: '收拾', esfregar: '擦拭（按住）', proximo: '下一個' },
}

const W = 360
const H = 560
const DURACAO = 65
const TOTAL = 3
const VEL = 290
const COMODOS = ['sala', 'cozinha', 'quarto', 'banheiro']
const FILTROS = ['none', 'hue-rotate(18deg) saturate(1.05)', 'hue-rotate(-10deg)', 'hue-rotate(70deg) saturate(0.9)']
const TIPOS = {
  meia: { arte: 'bagunca-meia', w: 62, h: 62, esf: 0, cor: '#f472b6' },
  louca: { arte: 'bagunca-louca', w: 68, h: 68, esf: 0, cor: '#60a5fa' },
  leve: { arte: 'mancha-leve', w: 92, h: 72, esf: 1, cor: '#a16207' },
  dificil: { arte: 'mancha-dificil', w: 100, h: 78, esf: 1.75, cor: '#713f12' },
}
const CESTO = [304, 96]
const LIM = { x: [38, 322], y: [128, 512] }
const RAIO = 46

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const acesso = (a) => [clamp(a.x + (a.x > 180 ? -62 : 62), LIM.x[0], LIM.x[1]), clamp(a.y + 26, LIM.y[0], LIM.y[1])]

function novoEstado() {
  return {
    tempo: DURACAO, comodo: 0, comodoId: 0, usados: [], alvos: [], voando: [], pos: [60, 500], destino: null, trans: 0,
    limposTotal: 0, geradosTotal: 0, concluidos: 0, combo: 0, pontos: 0, sfxCd: 0, vass: 0, passo: 0, cestoPulso: 0, seq: 0,
    fim: false, iniciou: false,
  }
}

export default function EmpregoDiarista({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) S.current = novoEstado()
  const s = S.current
  const eixo = useRef({ x: 0, y: 0 })
  const segurando = useSegurar(!pausado)

  useEffect(() => {
    if (s.iniciou) return
    s.iniciou = true
    api.setTempo(DURACAO); proximoComodo(); forcar()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function proximoComodo() {
    s.alvos = []; s.voando = []
    s.comodo += 1
    if (s.comodo > TOTAL) { terminar(); return }
    if (s.usados.length >= COMODOS.length) s.usados = []
    let idx = randInt(0, COMODOS.length - 1)
    while (s.usados.includes(idx)) idx = (idx + 1) % COMODOS.length
    s.usados.push(idx); s.comodoId = idx
    s.pos = [60, 500]; s.destino = null
    const qtd = 5 + s.comodo + randInt(0, 1)
    const usadas = []
    for (let i = 0; i < qtd; i++) {
      let p = [0, 0]
      for (let tent = 0; tent < 40; tent++) {
        p = [rand(58, 302), rand(168, 452)]
        const folga = tent > 24 ? 66 : 92
        if (dist(p, s.pos) < 90) continue
        if (!usadas.some((u) => dist(p, u) < folga)) break
      }
      usadas.push(p)
      const r = randInt(0, 99)
      const tipo = r < 28 ? 'meia' : r < 54 ? 'louca' : r < 80 ? 'leve' : 'dificil'
      s.alvos.push({ id: ++s.seq, tipo, x: p[0], y: p[1], prog: 0, limpo: false })
    }
    s.geradosTotal += s.alvos.length
    api.setCabecalho(t('tama.empregos.diarista.cabecalho', { n: s.concluidos, total: TOTAL }))
    api.toast(t('tama.empregos.diarista.comentarioInicio'))
    sfx.notificacao()
  }

  const restantes = () => s.alvos.filter((a) => !a.limpo)
  const alvoPerto = () => {
    let melhor = null
    let d0 = RAIO
    for (const a of restantes()) { const d = dist(s.pos, acesso(a)); if (d < d0) { d0 = d; melhor = a } }
    return melhor
  }
  const maisProximo = () => {
    let melhor = null
    let d0 = Infinity
    for (const a of restantes()) { const d = dist(s.pos, acesso(a)); if (d < d0) { d0 = d; melhor = a } }
    return melhor
  }

  function concluirAlvo(a) {
    if (a.limpo) return
    a.limpo = true; s.limposTotal += 1; s.combo += 1
    const def = TIPOS[a.tipo]
    const ganho = (a.tipo === 'dificil' ? 18 : def.esf > 0 ? 14 : 10) + Math.min(10, s.combo * 2)
    s.pontos += ganho
    fx.estouro(a.x, a.y); fx.numero(`+${ganho}`, a.x, a.y - 30)
    if (def.esf <= 0) {
      s.voando.push({ id: a.id, tipo: a.tipo, x: a.x, y: a.y, t: 0 })
      sfx.sucesso(); api.toast(t('tama.empregos.diarista.recolheu'))
    } else {
      sfx.moeda(); api.toast(t(a.tipo === 'dificil' ? 'tama.empregos.diarista.manchaDificilLimpa' : 'tama.empregos.diarista.brilhando'))
    }
    if (!restantes().length) {
      s.concluidos += 1; s.pontos += 25; s.trans = 1.2; s.destino = null
      sfx.minigameVitoria(); fx.numero(t('tama.empregos.diarista.comodoLimpo'), W / 2, H / 2 - 40, '#86efac'); fx.estouro(W / 2, H / 2)
      api.toast(t('tama.empregos.diarista.comodoConcluido', { n: s.comodo }))
    }
  }

  function esfregar(a, delta) {
    if (!a || a.limpo) return
    const def = TIPOS[a.tipo]
    a.prog += delta; s.vass = 0.22
    if (s.sfxCd <= 0) { sfx.banho(); s.sfxCd = 0.22 }
    if (a.prog >= def.esf) concluirAlvo(a)
  }

  function agirEm(a) {
    if (TIPOS[a.tipo].esf <= 0) concluirAlvo(a)
    else esfregar(a, 0.48)
  }

  function agir() {
    if (pausado || s.fim || s.trans > 0) return
    const a = alvoPerto()
    if (a) { agirEm(a); return }
    const p = maisProximo()
    if (p) { s.destino = { pos: acesso(p), alvo: p.id }; sfx.navegar() } else sfx.swipe()
  }

  useEntrada({ nav: () => {}, acao: agir, eixo }, !pausado)

  const aoToque = (x, y) => {
    if (pausado || s.fim || s.trans > 0) return
    const a = s.alvos.find((c) => !c.limpo && Math.abs(c.x - x) < TIPOS[c.tipo].w / 2 + 8 && Math.abs(c.y - y) < TIPOS[c.tipo].h / 2 + 8)
    if (a) {
      if (dist(s.pos, acesso(a)) <= RAIO) { s.destino = null; agirEm(a) } else { s.destino = { pos: acesso(a), alvo: a.id }; sfx.navegar() }
      return
    }
    s.destino = { pos: [clamp(x, ...LIM.x), clamp(y + 20, ...LIM.y)], alvo: 0 }
  }

  useLoop((dt) => {
    if (s.fim) return
    if (s.sfxCd > 0) s.sfxCd -= dt
    s.vass = Math.max(0, s.vass - dt)
    s.cestoPulso = Math.max(0, s.cestoPulso - dt)
    for (const v of s.voando) v.t += dt / 0.45
    const antes = s.voando.length
    s.voando = s.voando.filter((v) => v.t < 1)
    if (s.voando.length < antes) s.cestoPulso = 0.2
    if (s.trans > 0) {
      s.trans -= dt
      if (s.trans <= 0) proximoComodo()
      forcar(); return
    }
    s.tempo -= dt
    api.setTempo(s.tempo)
    if (s.tempo <= 0) { terminar(); return }
    const mx = eixo.current.x
    const my = eixo.current.y
    if (mx || my) {
      s.destino = null
      const n = Math.hypot(mx, my) || 1
      s.pos = [clamp(s.pos[0] + (mx / n) * VEL * dt, ...LIM.x), clamp(s.pos[1] + (my / n) * VEL * dt, ...LIM.y)]
      s.passo += dt
    } else if (s.destino) {
      const d = dist(s.pos, s.destino.pos)
      if (d <= 4) {
        const id = s.destino.alvo
        s.destino = null
        const a = id ? s.alvos.find((c) => c.id === id && !c.limpo) : null
        if (a) agirEm(a)
      } else {
        const k = Math.min(1, (VEL * dt) / d)
        s.pos = [s.pos[0] + (s.destino.pos[0] - s.pos[0]) * k, s.pos[1] + (s.destino.pos[1] - s.pos[1]) * k]
        s.passo += dt
      }
    }
    if (segurando.current) {
      const a = alvoPerto()
      if (a && TIPOS[a.tipo].esf > 0) esfregar(a, dt * 1.15)
    }
    forcar()
  }, !pausado)

  function terminar() {
    if (s.fim) return
    s.fim = true
    const taxa = s.geradosTotal > 0 ? s.limposTotal / s.geradosTotal : 0
    const bonusTempo = s.concluidos >= TOTAL ? clamp(s.tempo * 0.6, 0, 15) : 0
    const nota = clamp(Math.round(taxa * 45 + (s.concluidos / TOTAL) * 45 + bonusTempo), 10, 100)
    const destaque = s.concluidos >= TOTAL ? t('tama.empregos.diarista.destaqueTestemunhas') : t('tama.empregos.diarista.destaqueGeral', { comodos: s.concluidos, itens: s.limposTotal })
    api.finalizar({ desempenho: nota, feito: s.concluidos >= TOTAL ? FEITOS_EMPREGO[2] : null, acertos: s.limposTotal, total: Math.max(1, s.geradosTotal), destaque })
  }

  const perto = alvoPerto()
  const ctx = perto ? (TIPOS[perto.tipo].esf > 0 ? 'esfregar' : 'recolher') : 'proximo'
  const limposAqui = s.alvos.filter((a) => a.limpo).length
  const bob = s.destino || eixo.current.x || eixo.current.y ? Math.abs(Math.sin(s.passo * 14)) * 4 : 0
  const nomeComodo = t(`tama.empregos.diarista.comodo.${COMODOS[s.comodoId]}`)

  return (
    <>
      <div className="emp-hud-duplo">
        <Placa>{t('tama.empregos.diarista.comodoTitulo', { n: Math.min(s.comodo, TOTAL), total: TOTAL, nome: nomeComodo })}</Placa>
        <Barra valor={s.alvos.length ? limposAqui / s.alvos.length : 1} cor="#4ade80" rotulo={t('tama.empregos.diarista.progressoComodo', { a: limposAqui, b: s.alvos.length })} />
      </div>
      <Palco largura={W} altura={H} onToque={aoToque} tremendo={fx.tremendo}>
        <Peca emprego="diarista" nome="cenario" className="emp-dia-fundo" style={{ filter: FILTROS[s.comodoId] }} />
        <Peca emprego="diarista" nome="cesto" className={`emp-dia-cesto ${s.cestoPulso > 0 ? 'is-pulso' : ''}`} />
        {s.alvos.filter((a) => !a.limpo).map((a) => {
          const def = TIPOS[a.tipo]
          const p = def.esf ? clamp(a.prog / def.esf, 0, 1) : 0
          return (
            <div key={a.id} className={`emp-dia-alvo ${perto === a ? 'is-perto' : ''}`} style={{ left: a.x - def.w / 2, top: a.y - def.h / 2, width: def.w, height: def.h }}>
              <Peca emprego="diarista" nome={def.arte} style={{ width: def.w, height: def.h, opacity: 1 - p * 0.65, objectFit: 'contain' }} />
              {def.esf > 0 && p > 0 && <i className="emp-dia-prog" style={{ '--p': `${p * 100}%` }} />}
            </div>
          )
        })}
        {s.voando.map((v) => {
          const def = TIPOS[v.tipo]
          const e = v.t * v.t
          return <Peca key={v.id} emprego="diarista" nome={def.arte} style={{ left: 0, top: 0, width: def.w, height: def.h, objectFit: 'contain', transform: `translate(${v.x + (CESTO[0] - v.x) * e - def.w / 2}px, ${v.y + (CESTO[1] - v.y) * e - def.h / 2 - Math.sin(v.t * Math.PI) * 50}px) scale(${1 - v.t * 0.55})` }} />
        })}
        <div className="emp-dia-diarista" style={{ transform: `translate(${s.pos[0] - 42}px, ${s.pos[1] - 92 - bob}px)` }}>
          <Peca emprego="diarista" nome="diarista" />
          <Peca emprego="diarista" nome="vassoura" className="emp-dia-vass" style={{ transform: `rotate(${s.vass > 0 ? Math.sin(performance.now() / 28) * 26 : Math.sin(performance.now() / 250) * 5}deg)` }} />
        </div>
        {fx.camada}
      </Palco>
      <Controles>
        <BotaoAcao destaque className="is-largo" onAcao={() => { if (ctx === 'esfregar') segurando.current = true; agir() }}>{tw(ctx)}</BotaoAcao>
      </Controles>
    </>
  )
}
