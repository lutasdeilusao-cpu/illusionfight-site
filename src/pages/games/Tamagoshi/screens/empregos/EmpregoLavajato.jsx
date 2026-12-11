// Emprego 5: Lava-Jato (EmpregoLavajato.cs). Retrato: carro de lado no meio do palco 360x560 dividido em 5 zonas.
// 3 etapas por carro: ensaboar (segure o dedo/mouse na zona; arraste para outra), esfregar manchas (toques) e enxaguar (segure).
// Botão grande de baixo = ação da etapa na zona escolhida (segure para ensaboar/enxaguar); setas trocam de zona.
// Teclado: setas esquerda/direita trocam de zona, Espaço age (segure para ensaboar/enxaguar, aperte para esfregar).
import { useEffect, useReducer, useRef } from 'react'
import { Barra, BotaoAcao, Controles, Palco, Peca, Placa, Seta, clamp, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { useSegurar } from './empregoSegurar'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'
import '../../Tama2Empregos3b.css'

export const textos = {
  pt: { tutorial: 'Lave os carros da fila em 3 etapas, zona por zona. 1) Ensaboar: segure o dedo (ou o mouse) sobre o carro e arraste por todas as 5 partes. 2) Esfregar: toque várias vezes em cada mancha até sumir. 3) Enxaguar: segure e arraste de novo. O botão grande de baixo faz a mesma ação na zona marcada e as setas trocam de zona (teclado: setas trocam, segure Espaço para ensaboar e enxaguar, aperte para esfregar).', esq: 'Zona anterior', dir: 'Próxima zona', dicaEnsaboar: 'Segure e arraste sobre o carro', dicaEsfregar: 'Toque várias vezes na mancha', dicaEnxaguar: 'Segure e arraste para enxaguar' },
  en: { tutorial: 'Wash the queued cars in 3 steps, zone by zone. 1) Soap: hold your finger (or mouse) on the car and drag over all 5 parts. 2) Scrub: tap each stain several times until it is gone. 3) Rinse: hold and drag again. The big button below does the same action on the marked zone and the arrows switch zones (keyboard: arrows switch, hold Space to soap and rinse, tap it to scrub).', esq: 'Previous zone', dir: 'Next zone', dicaEnsaboar: 'Hold and drag over the car', dicaEsfregar: 'Tap the stain several times', dicaEnxaguar: 'Hold and drag to rinse' },
  es: { tutorial: 'Lava los coches de la fila en 3 pasos, zona por zona. 1) Enjabonar: mantén el dedo (o el ratón) sobre el coche y arrastra por las 5 partes. 2) Frotar: toca cada mancha varias veces hasta que salga. 3) Enjuagar: mantén y arrastra otra vez. El botón grande de abajo hace la misma acción en la zona marcada y las flechas cambian de zona (teclado: flechas cambian, mantén Espacio para enjabonar y enjuagar, púlsalo para frotar).', esq: 'Zona anterior', dir: 'Zona siguiente', dicaEnsaboar: 'Mantén y arrastra sobre el coche', dicaEsfregar: 'Toca la mancha varias veces', dicaEnxaguar: 'Mantén y arrastra para enjuagar' },
  ja: { tutorial: '順番待ちの車を3ステップ、ゾーンごとに洗おう。1) 泡立て: 車の上を指(またはマウス)で押さえたまま5か所すべてになぞる。2) こする: 汚れを何回かタップして落とす。3) すすぎ: もう一度押さえたままなぞる。下の大きなボタンも選んだゾーンで同じ動作をし、矢印でゾーンを切り替えられる(キーボードは矢印で切替、スペース長押しで泡立て・すすぎ、連打でこする)。', esq: '前のゾーン', dir: '次のゾーン', dicaEnsaboar: '車の上を押さえたままなぞる', dicaEsfregar: '汚れを何回もタップ', dicaEnxaguar: '押さえたままなぞってすすぐ' },
  ko: { tutorial: '줄 선 차를 3단계로 구역별로 씻으세요. 1) 거품내기: 손가락(또는 마우스)을 차 위에 누른 채 5곳 모두 드래그하세요. 2) 문지르기: 얼룩을 여러 번 탭해 없애세요. 3) 헹구기: 다시 누른 채 드래그하세요. 아래 큰 버튼도 선택한 구역에서 같은 동작을 하고 화살표로 구역을 바꿔요(키보드는 방향키로 전환, 스페이스를 길게 눌러 거품내기·헹구기, 눌러서 문지르기).', esq: '이전 구역', dir: '다음 구역', dicaEnsaboar: '차 위를 누른 채 드래그', dicaEsfregar: '얼룩을 여러 번 탭', dicaEnxaguar: '누른 채 드래그해서 헹구기' },
  'zh-Hans': { tutorial: '把排队的汽车分3步逐个区域清洗。1）打泡沫：手指（或鼠标）按在车上，拖过全部5个部分。2）擦拭：对每个污渍连续点击直到消失。3）冲洗：再次按住并拖动。下方大按钮会在选中的区域执行同样的动作，箭头可切换区域（键盘：方向键切换，按住空格打泡沫和冲洗，点按空格擦拭）。', esq: '上一区域', dir: '下一区域', dicaEnsaboar: '按住并在车上拖动', dicaEsfregar: '连续点击污渍', dicaEnxaguar: '按住并拖动来冲洗' },
  'zh-Hant': { tutorial: '把排隊的汽車分3步逐個區域清洗。1）打泡沫：手指（或滑鼠）按在車上，拖過全部5個部分。2）擦拭：對每個污漬連續點擊直到消失。3）沖洗：再次按住並拖動。下方大按鈕會在選中的區域執行同樣的動作，箭頭可切換區域（鍵盤：方向鍵切換，按住空白鍵打泡沫和沖洗，點按空白鍵擦拭）。', esq: '上一區域', dir: '下一區域', dicaEnsaboar: '按住並在車上拖動', dicaEsfregar: '連續點擊污漬', dicaEnxaguar: '按住並拖動來沖洗' },
}

const W = 360
const H = 560
const DURACAO = 65
const NZ = 5
const CARROS = ['hatch', 'sedan', 'pickup', 'kombi']
// Largura opaca de cada carro no quadro de 1900 × 500, exibido a 28%.
const LARGURAS_CARRO = [823, 1135, 992, 900]
const CY = 323
const ALTURA_CARRO = 132
const CENTRO_CARRO_Y = 315
const TOQUE = { x: 15, y: 205, largura: 330, altura: 190 }
const MANCHAS = ['barro', 'pombo', 'adesivo']
const ETAPAS = ['Ensaboar', 'Esfregar', 'Enxaguar']

function novoEstado() {
  return {
    tempo: DURACAO, etapa: 0, sel: 2, zonas: [], carro: 0, carrosLavados: 0, carrosVistos: 0, manchasTiradas: 0, manchasTotais: 0, pontos: 0,
    tCarro: 22, tCarroTotal: 22, carX: -460, trans: 0, saindo: false, sfxCd: 0, esp: 0, fim: false, iniciou: false, filaPuls: 0,
  }
}

export default function EmpregoLavajato({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) S.current = novoEstado()
  const s = S.current
  const segurando = useSegurar(!pausado)
  const ponteiro = useRef(null)
  const larguraHit = LARGURAS_CARRO[s.carro] * 0.28 * 0.8
  const passo = larguraHit / NZ
  const zonaX = (i) => W / 2 + (i - (NZ - 1) / 2) * passo

  useEffect(() => {
    if (s.iniciou) return
    s.iniciou = true
    api.setTempo(DURACAO); proximoCarro(); forcar()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const soltar = () => { ponteiro.current = null }
    if (pausado) soltar()
    window.addEventListener('blur', soltar)
    return () => window.removeEventListener('blur', soltar)
  }, [pausado])

  function proximoCarro() {
    s.saindo = false; s.carrosVistos += 1
    s.carro = randInt(0, CARROS.length - 1); s.etapa = 0; s.sel = 2
    s.zonas = Array.from({ length: NZ }, () => ({ espumou: 0, esfregou: 0, enxaguou: 0, precisa: 0, mancha: '' }))
    const n = randInt(1, 2) + (s.carrosVistos > 2 ? 1 : 0)
    const usadas = []
    for (let i = 0; i < n; i++) {
      const zi = randInt(0, NZ - 1)
      if (usadas.includes(zi)) continue
      usadas.push(zi)
      const tipo = MANCHAS[randInt(0, 2)]
      s.zonas[zi].precisa = tipo === 'adesivo' ? 8 : 5
      s.zonas[zi].mancha = tipo
      s.manchasTotais += 1
    }
    s.tCarro = s.tCarroTotal = 22; s.carX = -460; s.trans = 0.6; s.filaPuls = 0
    sfx.passos(); api.toast(t('tama.empregos.lavajato.chegou'))
  }

  const etapaCompleta = () => s.zonas.every((z) => (s.etapa === 0 ? z.espumou >= 1 : s.etapa === 1 ? z.precisa <= 0 : z.enxaguou >= 1))
  const ativo = () => !pausado && !s.fim && s.trans <= 0 && !s.saindo

  function esfregarHit() {
    if (!ativo() || s.etapa !== 1) return
    const z = s.zonas[s.sel]
    if (z.precisa <= 0) { sfx.erro(); return }
    z.esfregou += 1; s.esp = 0.15
    sfx.swipe()
    if (z.esfregou >= z.precisa) {
      z.precisa = 0; z.mancha = ''
      s.manchasTiradas += 1; s.pontos += 12
      fx.estouro(zonaX(s.sel), CY); fx.numero('+12', zonaX(s.sel), CY - 60)
      sfx.sucesso(); api.toast(t('tama.empregos.lavajato.manchaSaiu'))
    }
  }

  function agir() { esfregarHit() }
  function trocar(dx) {
    if (!dx || pausado || s.fim) return
    s.sel = clamp(s.sel + (dx > 0 ? 1 : -1), 0, NZ - 1); sfx.navegar()
  }
  useEntrada({ nav: (dx) => trocar(dx), acao: agir, eixo: null }, !pausado)

  const zonaDoPonteiro = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = TOQUE.x + (e.clientX - r.left) * TOQUE.largura / r.width
    const y = TOQUE.y + (e.clientY - r.top) * TOQUE.altura / r.height
    const rel = x - (W - larguraHit) / 2
    if (rel < 0 || rel >= larguraHit || Math.abs(y - CENTRO_CARRO_Y) > ALTURA_CARRO * 0.4) return -1
    const i = Math.floor(rel / passo)
    if (s.etapa === 1) {
      const z = s.zonas[i]
      const escala = z.esfregou ? 1.06 : 1
      const larguraMancha = z.mancha === 'adesivo' ? 32.2 : 40.4
      if (Math.abs(x - zonaX(i)) > larguraMancha * escala * 0.4 || Math.abs(y - CY) > 31.5 * escala * 0.4) return -1
    }
    return i
  }
  const aoApertar = (e) => {
    if (!e.isPrimary || e.button !== 0 || !ativo()) return
    const zona = zonaDoPonteiro(e)
    if (zona < 0) { sfx.erro(); return }
    s.sel = zona
    if (s.etapa === 1) { esfregarHit(); return }
    ponteiro.current = { id: e.pointerId, zona }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const aoArrastar = (e) => {
    const gesto = ponteiro.current
    if (gesto?.id !== e.pointerId || !ativo()) return
    gesto.zona = zonaDoPonteiro(e)
    if (gesto.zona >= 0) s.sel = gesto.zona
  }
  const aoSoltar = (e) => {
    if (ponteiro.current?.id === e.pointerId) ponteiro.current = null
  }

  useLoop((dt) => {
    if (s.fim) return
    if (s.sfxCd > 0) s.sfxCd -= dt
    s.esp = Math.max(0, s.esp - dt)
    s.tempo -= dt
    api.setTempo(s.tempo)
    if (s.tempo <= 0) { terminar(); return }
    if (s.trans > 0) {
      s.trans -= dt
      s.carX += (0 - s.carX) * Math.min(1, dt * 9)
      if (s.trans <= 0) s.carX = 0
      forcar(); return
    }
    if (s.saindo) {
      s.carX += 1500 * dt
      if (s.carX > 560) proximoCarro()
      forcar(); return
    }
    s.tCarro -= dt
    const zonaAtiva = ponteiro.current?.zona ?? (segurando.current ? s.sel : -1)
    const z = s.zonas[zonaAtiva]
    if (z && s.etapa === 0 && z.espumou < 1) {
      z.espumou = Math.min(1, z.espumou + dt * 1.1); s.esp = 0.15
      if (s.sfxCd <= 0) { sfx.banho(); s.sfxCd = 0.25 }
    } else if (z && s.etapa === 2 && z.enxaguou < 1) {
      z.enxaguou = Math.min(1, z.enxaguou + dt * 1.4); s.esp = 0.15
      if (s.sfxCd <= 0) { sfx.beber(); s.sfxCd = 0.25 }
    }
    if (etapaCompleta()) {
      ponteiro.current = null
      s.sfxCd = 0
      if (s.etapa === 2) lavou()
      else {
        s.etapa += 1; s.pontos += 6; sfx.notificacao()
        if (s.etapa === 1 && !s.zonas.some((q) => q.precisa > 0)) s.etapa = 2
      }
    }
    const nomeEtapa = ETAPAS[s.etapa]
    api.setCabecalho(t('tama.empregos.lavajato.cabecalho', { n: s.carrosLavados }) + ` · ${t(`tama.empregos.lavajato.etapa${nomeEtapa}`)}`)
    forcar()
  }, !pausado)

  function lavou() {
    s.carrosLavados += 1
    const ganho = 20 + Math.round(clamp(s.tCarro / s.tCarroTotal, 0, 1) * 15)
    s.pontos += ganho
    fx.estouro(W / 2, CY); fx.numero(`+${ganho}`, W / 2, CY - 80, '#ffc857'); fx.numero(t('tama.empregos.lavajato.brilhando'), W / 2, CY - 120, '#7dd3fc')
    sfx.minigameVitoria(); api.toast(t('tama.empregos.lavajato.donoGostou'))
    s.saindo = true
  }

  function terminar() {
    if (s.fim) return
    s.fim = true
    const porManchas = s.manchasTotais > 0 ? s.manchasTiradas / s.manchasTotais : 0
    const nota = clamp(Math.round(s.carrosLavados * 22 + porManchas * 14 + s.pontos * 0.12), 8, 100)
    const destaque = s.carrosLavados >= 3 ? t('tama.empregos.lavajato.destaqueFila') : t('tama.empregos.lavajato.destaqueGeral', { carros: s.carrosLavados, manchas: s.manchasTiradas })
    api.finalizar({ desempenho: nota, feito: s.carrosLavados >= 3 ? FEITOS_EMPREGO[4] : null, acertos: s.carrosLavados, total: Math.max(1, s.carrosVistos), destaque })
  }

  const prog = s.zonas.length ? s.zonas.reduce((p, z) => p + (s.etapa === 0 ? z.espumou : s.etapa === 2 ? z.enxaguou : z.precisa > 0 ? 0 : 1) / NZ, 0) : 0
  const nomeEtapa = ETAPAS[s.etapa]
  const fila = Math.max(0, 3 - (s.carrosVistos % 4))
  const verbo = s.etapa === 1 ? 'Esfregar' : nomeEtapa

  return (
    <>
      <div className="emp-hud-duplo">
        <Placa>{t('tama.empregos.lavajato.hudResumo', { carros: s.carrosLavados, manchas: s.manchasTiradas })}</Placa>
        <Barra valor={prog} cor="#60a5fa" rotulo={t(`tama.empregos.lavajato.etapa${nomeEtapa}`)} />
      </div>
      <Palco largura={W} altura={H} tremendo={fx.tremendo}>
        <style>{`
          .emp-palco .emp-lav-carro-img { left: -86px; top: 245px; width: 532px; height: 140px; }
          .emp-palco .emp-lav-zona { top: 239px; }
          .emp-palco .emp-lav-espuma { left: 50%; transform: translateX(-50%); }
          .emp-palco .emp-lav-mancha { width: 46px; height: 34px; }
          .emp-palco .emp-lav-realce { top: 205px; }
        `}</style>
        <Peca emprego="lavajato" nome="cenario" className="emp-lav-fundo" />
        <div className="emp-lav-fila"><Placa>{t('tama.empregos.lavajato.fila', { n: fila })}</Placa></div>
        <div className="emp-lav-carro" style={{ transform: `translate(${s.carX}px, 0)` }}>
          <Peca emprego="lavajato" nome={`carro-${CARROS[s.carro]}`} className="emp-lav-carro-img" />
          <div className="emp-lav-nome"><Placa>{t(`tama.empregos.lavajato.carro.${CARROS[s.carro]}`)}</Placa></div>
          {s.zonas.map((z, i) => (
            <div key={i} className={`emp-lav-zona ${s.sel === i && !s.saindo && s.trans <= 0 ? 'is-sel' : ''}`} style={{ left: zonaX(i) - passo / 2, width: passo }}>
              <Peca emprego="lavajato" nome="espuma" className="emp-lav-espuma" style={{ opacity: (s.etapa === 2 ? 1 - z.enxaguou : z.espumou) * 0.92 }} />
              {z.precisa > 0 && <Peca emprego="lavajato" nome={`mancha-${z.mancha}`} className="emp-lav-mancha" style={{ opacity: 1 - (z.esfregou / z.precisa) * 0.85, transform: `translate(-50%, -50%) scale(${1 + (z.esfregou ? 0.06 : 0)})` }} />}
              {z.precisa > 0 && s.etapa === 1 && <i className="emp-lav-prog" style={{ '--p': `${(z.esfregou / z.precisa) * 100}%` }} />}
            </div>
          ))}
        </div>
        <div className="emp-lav-toque" onPointerDown={aoApertar} onPointerMove={aoArrastar}
          onPointerUp={aoSoltar} onPointerCancel={aoSoltar} onLostPointerCapture={aoSoltar} />
        <Peca arte="VFX/particula-brilho" className="emp-lav-realce" style={{ left: zonaX(s.sel) - 27, opacity: s.trans <= 0 && !s.saindo ? 0.8 : 0 }} />
        <Peca emprego="lavajato" nome="esponja" className="emp-lav-esponja" style={{ left: zonaX(s.sel) - 48, transform: `translateY(${Math.sin(performance.now() / 80) * 4}px) rotate(${s.esp > 0 ? Math.sin(performance.now() / 30) * 14 : 0}deg)` }} />
        <div className="emp-lav-dica"><Placa>{tw(`dica${nomeEtapa}`)}</Placa></div>
        {fx.camada}
      </Palco>
      <Controles>
        <BotaoAcao onAcao={() => trocar(-1)} aria-label={tw('esq')}><Seta dir="esquerda" /></BotaoAcao>
        <BotaoAcao destaque className="is-largo" onAcao={() => { segurando.current = true; esfregarHit() }}>{t(`tama.empregos.lavajato.etapa${verbo}`)}</BotaoAcao>
        <BotaoAcao onAcao={() => trocar(1)} aria-label={tw('dir')}><Seta dir="direita" /></BotaoAcao>
      </Controles>
    </>
  )
}
