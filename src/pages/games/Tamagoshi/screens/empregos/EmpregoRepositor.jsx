// Emprego 6: Repositor / Caixa de Mercado (EmpregoRepositor.cs). Retrato: palco 360x560.
// Metade do turno repondo (4 prateleiras 2x2: toque na seção certa ou escolha e GUARDAR); metade no caixa
// (toque no produto gira, toque no leitor escaneia; melancia vem com a etiqueta embaixo e precisa VIRAR). A ordem das fases sorteia.
import { useEffect, useReducer, useRef } from 'react'
import { BotaoAcao, Controles, Palco, Peca, Placa, Seta, clamp, randInt, sfx, useEfeitos, useEmpregosI18n, useEntrada, useLoop } from './EmpregoBase'
import { FEITOS_EMPREGO } from '../../engine/tamaEmpregos'
import './EmpregoRepositor.css'

export const textos = {
  pt: { tutorial: 'Na fase de REPOR, o produto aparece embaixo: toque na prateleira da seção certa (ou escolha com as setas e toque em GUARDAR; teclado: setas e Espaço). No CAIXA, toque no produto para girá-lo até a etiqueta ficar para baixo, depois toque no leitor (ou em ESCANEAR). A melancia esconde a etiqueta: toque em VIRAR. Três leituras de primeira seguidas dão bônus!', guardar: 'Guardar', escanear: 'Escanear', girarEsq: 'Girar para a esquerda', girarDir: 'Girar para a direita', virar: 'Virar', secaoEsq: 'Seção anterior', secaoDir: 'Próxima seção' },
  en: { tutorial: 'In the RESTOCK phase the product appears below: tap the shelf of the right section (or pick with the arrows and tap STORE; keyboard: arrows and Space). At the REGISTER, tap the product to turn it until the tag faces down, then tap the scanner (or SCAN). The watermelon hides its tag: tap FLIP. Three first-try scans in a row earn a bonus!', guardar: 'Store', escanear: 'Scan', girarEsq: 'Turn left', girarDir: 'Turn right', virar: 'Flip', secaoEsq: 'Previous section', secaoDir: 'Next section' },
  es: { tutorial: 'En la fase de REPONER, el producto aparece abajo: toca el estante de la sección correcta (o elige con las flechas y toca GUARDAR; teclado: flechas y Espacio). En la CAJA, toca el producto para girarlo hasta que la etiqueta quede abajo y toca el lector (o ESCANEAR). La sandía esconde la etiqueta: toca VOLTEAR. ¡Tres lecturas seguidas a la primera dan bonificación!', guardar: 'Guardar', escanear: 'Escanear', girarEsq: 'Girar a la izquierda', girarDir: 'Girar a la derecha', virar: 'Voltear', secaoEsq: 'Sección anterior', secaoDir: 'Siguiente sección' },
  ja: { tutorial: '補充フェーズでは商品が下に出る。正しいコーナーの棚をタップ(または矢印で選んで「しまう」をタップ。キーボードは矢印とスペース)。レジでは商品をタップして回し、タグが下を向いたらスキャナー(または「スキャン」)をタップ。スイカはタグが隠れているので「ひっくり返す」をタップ。一発スキャン3回連続でボーナス!', guardar: 'しまう', escanear: 'スキャン', girarEsq: '左に回す', girarDir: '右に回す', virar: 'ひっくり返す', secaoEsq: '前のコーナー', secaoDir: '次のコーナー' },
  ko: { tutorial: '진열 단계에서는 상품이 아래에 나타나요. 알맞은 코너의 선반을 탭하세요(또는 화살표로 고르고 "넣기" 탭, 키보드는 방향키와 스페이스). 계산대에서는 상품을 탭해 태그가 아래로 향하게 돌린 뒤 스캐너(또는 "스캔")를 탭하세요. 수박은 태그가 숨어 있어요: "뒤집기"를 탭하세요. 한 번에 3번 연속 스캔하면 보너스!', guardar: '넣기', escanear: '스캔', girarEsq: '왼쪽으로 돌리기', girarDir: '오른쪽으로 돌리기', virar: '뒤집기', secaoEsq: '이전 코너', secaoDir: '다음 코너' },
  'zh-Hans': { tutorial: '补货阶段，商品出现在下方：点击正确区域的货架（或用箭头选择后点“放好”；键盘：方向键和空格）。收银阶段，点击商品旋转，直到标签朝下，再点击扫描仪（或“扫描”）。西瓜的标签藏在下面：点“翻转”。连续三次一次扫描成功有奖励！', guardar: '放好', escanear: '扫描', girarEsq: '向左转', girarDir: '向右转', virar: '翻转', secaoEsq: '上一个区域', secaoDir: '下一个区域' },
  'zh-Hant': { tutorial: '補貨階段，商品出現在下方：點擊正確區域的貨架（或用箭頭選擇後點「放好」；鍵盤：方向鍵和空白鍵）。收銀階段，點擊商品旋轉，直到標籤朝下，再點擊掃描器（或「掃描」）。西瓜的標籤藏在下面：點「翻轉」。連續三次一次掃描成功有獎勵！', guardar: '放好', escanear: '掃描', girarEsq: '向左轉', girarDir: '向右轉', virar: '翻轉', secaoEsq: '上一個區域', secaoDir: '下一個區域' },
}

const W = 360
const H = 560
const DURACAO = 66
const DURACAO_FASE = 33
const SECOES = ['horti', 'laticinios', 'limpeza', 'padaria']
const CORES = ['#2E9E52', '#3B82C4', '#8B5CF6', '#D98A2B']
const PRODUTOS = [['banana', 'tomate', 'melancia'], ['leite', 'queijo', 'iogurte'], ['sabao', 'detergente', 'esponja'], ['pao', 'bolo', 'rosca']]
const POS_PRATELEIRA = [[16, 64], [194, 64], [16, 226], [194, 226]]
const TAM_PRAT = [150, 139]
const ETQ = [[0, -86], [86, 0], [0, 86], [-86, 0]] // cima, direita, baixo, esquerda
const HITBOX_SPRITE = 0.78

export default function EmpregoRepositor({ api, pausado }) {
  const { t, tw } = useEmpregosI18n(textos)
  const fx = useEfeitos()
  const [, forcar] = useReducer((n) => n + 1, 0)
  const S = useRef(null)
  if (!S.current) {
    S.current = { tempo: DURACAO, faseT: DURACAO_FASE, repor: Math.random() < 0.5, trocou: false, sel: 1, prod: null, dirEtq: 2, animT: 0, tentativas: 0, tres: false, guardados: 0, erros: 0, escaneados: 0, naoLeu: 0, seq: 0, pontos: 0, fim: false, iniciou: false, shake: -1, pulso: 0 }
  }
  const s = S.current
  const eixo = useRef({ x: 0, y: 0 })

  function novoProduto() {
    const secao = randInt(0, 3)
    const lista = PRODUTOS[secao]
    const id = lista[randInt(0, lista.length - 1)]
    s.prod = { id, secao, escondido: false }
    s.tentativas = 0; s.animT = 0
    if (!s.repor) {
      s.prod.escondido = id === 'melancia'
      s.dirEtq = randInt(0, 3)
      if (s.dirEtq === 2 && Math.random() < 0.6) s.dirEtq = randInt(0, 1) * 2 + 1
      if (s.prod.escondido) s.dirEtq = 2
    }
  }

  useEffect(() => {
    if (s.iniciou) return
    s.iniciou = true
    api.setTempo(DURACAO); novoProduto(); api.toast(t(s.repor ? 'tama.empregos.repositor.faseRepor' : 'tama.empregos.repositor.faseCaixa')); forcar()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const POS_PROD_REPOR = [W / 2, 478]
  const POS_PROD_CAIXA = [W / 2, 222]

  function guardar(i) {
    if (pausado || s.fim || !s.prod) return
    if (i != null) s.sel = i
    const [px, py] = POS_PROD_REPOR
    if (s.sel === s.prod.secao) {
      s.guardados += 1; s.pontos += 10
      const [sx, sy] = POS_PRATELEIRA[s.sel]
      sfx.sucesso(); fx.estouro(sx + TAM_PRAT[0] / 2, sy + 70); fx.numero('+10', sx + TAM_PRAT[0] / 2, sy + 30, '#ffc857'); api.toast(t('tama.empregos.repositor.guardou'))
      s.pulso = s.sel
      novoProduto()
    } else {
      s.erros += 1; s.pontos = Math.max(0, s.pontos - 4)
      sfx.erro(); s.shake = s.sel; setTimeout(() => { s.shake = -1 }, 260)
      api.toast(t('tama.empregos.repositor.secaoErrada', { secao: t(`tama.empregos.repositor.secao.${SECOES[s.prod.secao]}`) }))
      fx.numero('-4', px, py - 90, '#fca5a5')
    }
    forcar()
  }

  function escanear() {
    if (pausado || s.fim || !s.prod) return
    const [px, py] = POS_PROD_CAIXA
    if (s.prod.escondido || s.dirEtq !== 2) {
      s.tentativas += 1; s.naoLeu += 1; s.seq = 0
      sfx.drop(); fx.tremer(); api.toast(t(s.prod.escondido ? 'tama.empregos.repositor.etiquetaEscondida' : 'tama.empregos.repositor.naoLeu'))
      forcar(); return
    }
    const primeira = s.tentativas === 0
    s.escaneados += 1; s.pontos += primeira ? 12 : 8
    if (primeira) {
      s.seq += 1
      if (s.seq >= 3) { s.tres = true; s.seq = 0; s.pontos += 10; sfx.moeda(); api.toast(t('tama.empregos.repositor.jingle')) }
    }
    sfx.sucesso(); fx.estouro(px, py); fx.numero(`+${primeira ? 12 : 8}`, px, py - 80, '#ffc857')
    if (s.seq !== 0 || !primeira) api.toast(t('tama.empregos.repositor.bip'))
    novoProduto(); forcar()
  }

  function girar(d) {
    if (pausado || s.fim || s.repor || !s.prod) return
    if (s.prod.escondido) return virar()
    s.dirEtq = (s.dirEtq + (d > 0 ? 1 : 3)) % 4
    sfx.confirmar(); forcar()
  }

  function virar() {
    if (pausado || s.fim || s.repor || !s.prod || !s.prod.escondido) return
    s.prod.escondido = false; s.dirEtq = randInt(0, 3)
    sfx.swipe(); api.toast(t('tama.empregos.repositor.virouMelancia')); forcar()
  }

  function mover(d) {
    if (pausado || s.fim || !s.repor) return
    s.sel = clamp(s.sel + d, 0, 3); sfx.navegar(); forcar()
  }

  const nav = (dx, dy) => {
    if (s.repor) {
      if (dx) mover(dx)
      else if (dy) { const n = s.sel + dy * 2; if (n >= 0 && n <= 3) { s.sel = n; sfx.navegar(); forcar() } }
    } else if (dx) girar(dx)
    else if (dy && s.prod?.escondido) virar()
  }
  const acao = () => (s.repor ? guardar() : escanear())
  useEntrada({ nav, acao, eixo }, !pausado)

  const aoToque = (x, y) => {
    if (pausado || s.fim || !s.prod) return
    if (s.repor) {
      const i = POS_PRATELEIRA.findIndex(([px, py]) => {
        const cx = px + TAM_PRAT[0] / 2
        const cy = py + TAM_PRAT[1] / 2
        return Math.abs(x - cx) <= (TAM_PRAT[0] * HITBOX_SPRITE) / 2
          && Math.abs(y - cy) <= (TAM_PRAT[1] * HITBOX_SPRITE) / 2
      })
      if (i >= 0) guardar(i)
    } else {
      const [px, py] = POS_PROD_CAIXA
      const produtoRaio = tam * HITBOX_SPRITE / 2
      if (Math.abs(x - px) <= produtoRaio && Math.abs(y - py) <= produtoRaio) {
        if (s.prod.escondido) virar()
        else girar(1)
      } else {
        const scannerCx = 180
        const scannerCy = 453
        if (Math.abs(x - scannerCx) <= (160 * HITBOX_SPRITE) / 2
          && Math.abs(y - scannerCy) <= (122 * HITBOX_SPRITE) / 2) escanear()
      }
    }
  }

  useLoop((dt) => {
    if (s.fim) return
    s.tempo -= dt; s.faseT -= dt; s.animT += dt
    api.setTempo(s.tempo)
    if (s.tempo <= 0) { terminar(); return }
    if (s.faseT <= 0 && !s.trocou) {
      s.trocou = true; s.repor = !s.repor; s.faseT = 999
      sfx.notificacao(); api.toast(t('tama.empregos.repositor.chamaramCaixa')); novoProduto()
    }
    api.setCabecalho(t('tama.empregos.repositor.cabecalho', { n: s.guardados + s.escaneados }))
    forcar()
  }, !pausado)

  function terminar() {
    if (s.fim) return
    s.fim = true
    const feitos = s.guardados + s.escaneados
    const erros = s.erros + s.naoLeu
    const nota = clamp(Math.round(s.pontos * 0.85 - erros * 2), 8, 100)
    const destaque = erros === 0 && feitos >= 8 ? t('tama.empregos.repositor.destaqueImpecavel') : t('tama.empregos.repositor.destaqueGeral', { guardados: s.guardados, escaneados: s.escaneados })
    api.finalizar({ desempenho: nota, feito: s.tres ? FEITOS_EMPREGO[5] : null, acertos: feitos, total: Math.max(1, feitos + erros), destaque })
  }

  const prod = s.prod
  const pop = Math.min(1, s.animT / 0.25)
  const escala = 0.6 + 0.4 * (1 - (1 - pop) * (1 - pop)) + (pop < 1 ? 0.12 * Math.sin(pop * Math.PI) : 0)
  const bob = Math.sin(s.animT * 6) * 4
  const [ppx, ppy] = s.repor ? POS_PROD_REPOR : POS_PROD_CAIXA
  const tam = s.repor ? 120 : 150

  return (
    <>
      <div className="emp-hud-duplo emp-hud-unico">
        <Placa>{t('tama.empregos.repositor.hudResumo', { guardados: s.guardados, escaneados: s.escaneados })}</Placa>
      </div>
      <Palco largura={W} altura={H} onToque={aoToque} tremendo={fx.tremendo} className="emp-rep-palco">
        <Peca emprego="repositor" nome="cenario" className="emp-rep-fundo" />
        <div className="emp-rep-escuro" />
        <div className="emp-rep-fase"><Placa>{t(s.repor ? 'tama.empregos.repositor.faseRepor' : 'tama.empregos.repositor.faseCaixa')}</Placa></div>
        {s.repor ? POS_PRATELEIRA.map(([x, y], i) => (
          <div key={i} className={`emp-rep-prat ${s.sel === i ? 'is-sel' : ''} ${s.shake === i ? 'is-erro' : ''} ${s.pulso === i ? 'is-ok' : ''}`} style={{ left: x, top: y, width: TAM_PRAT[0], height: TAM_PRAT[1] }} onAnimationEnd={() => { if (s.pulso === i) s.pulso = -1 }}>
            <Peca emprego="repositor" nome={`prateleira-${SECOES[i]}`} />
            <span className="emp-rep-rot" style={{ '--emp-sec': CORES[i] }}>{t(`tama.empregos.repositor.secao.${SECOES[i]}`)}</span>
          </div>
        )) : (
          <>
            <Peca emprego="repositor" nome="esteira" className="emp-rep-esteira" />
            <Peca emprego="repositor" nome="scanner" className="emp-rep-scanner" />
            <div className="emp-rep-laser" />
          </>
        )}
        {prod && (
          <div className="emp-rep-prod" style={{ left: ppx - tam / 2, top: ppy - tam / 2 + bob, width: tam, height: tam, transform: `scale(${escala})` }}>
            <Peca emprego="repositor" nome={`produto-${prod.id}`} />
            {!s.repor && !prod.escondido && (
              <Peca emprego="repositor" nome="etiqueta" className="emp-rep-etq" style={{ left: tam / 2 - 31 + ETQ[s.dirEtq][0] * (tam / 170), top: tam / 2 - 17 + ETQ[s.dirEtq][1] * (tam / 170) }} />
            )}
          </div>
        )}
        {fx.camada}
      </Palco>
      <Controles>
        {s.repor ? (
          <>
            <BotaoAcao onAcao={() => mover(-1)} aria-label={tw('secaoEsq')}><Seta dir="esquerda" /></BotaoAcao>
            <BotaoAcao destaque className="is-largo" onAcao={() => guardar()}>{tw('guardar')}</BotaoAcao>
            <BotaoAcao onAcao={() => mover(1)} aria-label={tw('secaoDir')}><Seta dir="direita" /></BotaoAcao>
          </>
        ) : prod?.escondido ? (
          <>
            <BotaoAcao onAcao={virar}>{tw('virar')}</BotaoAcao>
            <BotaoAcao destaque className="is-largo" onAcao={escanear}>{tw('escanear')}</BotaoAcao>
          </>
        ) : (
          <>
            <BotaoAcao onAcao={() => girar(-1)} aria-label={tw('girarEsq')}><Seta dir="esquerda" /></BotaoAcao>
            <BotaoAcao destaque className="is-largo" onAcao={escanear}>{tw('escanear')}</BotaoAcao>
            <BotaoAcao onAcao={() => girar(1)} aria-label={tw('girarDir')}><Seta dir="direita" /></BotaoAcao>
          </>
        )}
      </Controles>
    </>
  )
}
