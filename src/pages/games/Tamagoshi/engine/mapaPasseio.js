// Passeio guiado: lógica PURA do mapa (sem React/DOM) para rodar em `node --test`.
// Espelha Core/MapaPasseio.cs + a parte de regras do TelaPasseio.cs da Unity.
// Coordenadas da Unity: origem embaixo-esquerda, Y para CIMA (a tela converte).
import mapaPracinha from '../conteudo/dados/Passeio/mapa-pracinha.json' with { type: 'json' }

export const MAPAS = Object.freeze({ pracinha: mapaPracinha })
export const RAIO_PET = 26
export const VEL_BASE = 260 // unidades do mundo por segundo
export const CELULA = 40 // grade do pathfinding
export const ENERGIA_MIN_INICIAR = 20
export const FOME_MIN_INICIAR = 15
export const PARADA_CANSACO = 5
export const GASTO_ENERGIA_MIN = 1.5 // por minuto
export const GASTO_FOME_MIN = 1.0
export const TETO_MOEDAS_MAPA = 18
export const ALVO_PONTOS = 8
export const INTERACOES_MIN_VALIDAR = 2

export function carregarMapa(id = 'pracinha') {
  return MAPAS[id] || MAPAS.pracinha
}

/** true se um círculo (pos, raio) bate nas bordas/bloqueios do mapa. */
export function colide(mapa, x, y, raio = RAIO_PET) {
  if (x - raio < 0 || x + raio > mapa.largura || y - raio < 0 || y + raio > mapa.altura) return true
  for (const r of mapa.bloqueiosRect || []) {
    const cx = Math.min(Math.max(x, r.x), r.x + r.w)
    const cy = Math.min(Math.max(y, r.y), r.y + r.h)
    const dx = x - cx
    const dy = y - cy
    if (dx * dx + dy * dy < raio * raio) return true
  }
  for (const c of mapa.bloqueiosCirculo || []) {
    const dx = x - c.x
    const dy = y - c.y
    const soma = raio + c.r
    if (dx * dx + dy * dy < soma * soma) return true
  }
  return false
}

/** Move com deslize por eixo (igual à Unity). Retorna { x, y, moveu }. */
export function mover(mapa, x, y, dx, dy, raio = RAIO_PET) {
  let nx = x
  let ny = y
  if (!colide(mapa, x + dx, y, raio)) nx = x + dx
  if (!colide(mapa, nx, y + dy, raio)) ny = y + dy
  return { x: nx, y: ny, moveu: nx !== x || ny !== y }
}

/** Embaralha e escolhe pontos comuns (8; 10 com guia_pano) + todas as fotos. rng injetável p/ teste. */
export function sortearPontos(mapa, { alvo = ALVO_PONTOS, rng = Math.random } = {}) {
  const fotos = mapa.pontos.filter((p) => p.tipo === 'foto')
  const comuns = mapa.pontos.filter((p) => p.tipo !== 'foto')
  for (let i = comuns.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[comuns[i], comuns[j]] = [comuns[j], comuns[i]]
  }
  return [...comuns.slice(0, Math.min(alvo, comuns.length)), ...fotos]
}

/** Ponto interativo mais próximo ao alcance (raio do ponto + 36), ignorando concluídos. */
export function pontoProximo(pontos, concluidos, x, y) {
  let melhor = null
  let melhorDist = Infinity
  for (const p of pontos) {
    if (concluidos.has(p.id)) continue
    const d = Math.hypot(x - p.x, y - p.y)
    if (d <= p.r + 36 && d < melhorDist) { melhor = p; melhorDist = d }
  }
  return melhor
}

export function pertoDoPortao(mapa, x, y) {
  const g = mapa.portaoSaida
  return Math.hypot(x - g.x, y - g.y) <= g.r + 30
}

// ---- Toque-para-andar: BFS em grade + suavização ----
function celulaDe(mapa, x, y) {
  return [Math.floor(x / CELULA), Math.floor(y / CELULA)]
}
function centro(c) { return CELULA * (c + 0.5) }

/**
 * Caminho (lista de waypoints {x,y}) de (x0,y0) até perto de (x1,y1) desviando dos bloqueios.
 * Se o destino está bloqueado, usa a célula livre mais próxima. [] se já está lá.
 */
export function caminho(mapa, x0, y0, x1, y1) {
  const cols = Math.ceil(mapa.largura / CELULA)
  const rows = Math.ceil(mapa.altura / CELULA)
  const livre = (cx, cy) => cx >= 0 && cy >= 0 && cx < cols && cy < rows && !colide(mapa, centro(cx), centro(cy))
  const idx = (cx, cy) => cy * cols + cx
  let [sx, sy] = celulaDe(mapa, x0, y0)
  let [tx, ty] = celulaDe(mapa, x1, y1)
  tx = Math.min(Math.max(tx, 0), cols - 1)
  ty = Math.min(Math.max(ty, 0), rows - 1)
  sx = Math.min(Math.max(sx, 0), cols - 1)
  sy = Math.min(Math.max(sy, 0), rows - 1)

  // destino bloqueado -> célula livre mais próxima (anéis crescentes)
  if (!livre(tx, ty)) {
    let achou = null
    for (let r = 1; r < 30 && !achou; r += 1) {
      let melhor = Infinity
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
          if (!livre(tx + dx, ty + dy)) continue
          const d = Math.hypot(centro(tx + dx) - x1, centro(ty + dy) - y1)
          if (d < melhor) { melhor = d; achou = [tx + dx, ty + dy] }
        }
      }
    }
    if (!achou) return []
    ;[tx, ty] = achou
  }
  // BFS 8-direções (diagonal só se os dois lados livres)
  const prev = new Int32Array(cols * rows).fill(-1)
  const vis = new Uint8Array(cols * rows)
  const fila = [[sx, sy]]
  vis[idx(sx, sy)] = 1
  let head = 0
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  let ok = false
  while (head < fila.length) {
    const [cx, cy] = fila[head]
    head += 1
    if (cx === tx && cy === ty) { ok = true; break }
    for (const [dx, dy] of D) {
      const nx = cx + dx
      const ny = cy + dy
      if (!livre(nx, ny) || vis[idx(nx, ny)]) continue
      if (dx && dy && (!livre(cx + dx, cy) || !livre(cx, cy + dy))) continue
      vis[idx(nx, ny)] = 1
      prev[idx(nx, ny)] = idx(cx, cy)
      fila.push([nx, ny])
    }
  }
  if (!ok) return []
  const cel = []
  for (let k = idx(tx, ty); k !== -1; k = prev[k]) cel.push([k % cols, Math.floor(k / cols)])
  cel.reverse()
  let pts = cel.map(([cx, cy]) => ({ x: centro(cx), y: centro(cy) }))
  // primeiro waypoint = a posição real; último = o destino exato quando livre
  pts[0] = { x: x0, y: y0 }
  if (!colide(mapa, x1, y1)) pts[pts.length - 1] = { x: x1, y: y1 }
  // suavização: pula waypoints com linha reta livre
  const retaLivre = (a, b) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12)
    for (let i = 1; i <= n; i += 1) {
      if (colide(mapa, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false
    }
    return true
  }
  const out = []
  let i = 0
  while (i < pts.length - 1) {
    let j = pts.length - 1
    while (j > i + 1 && !retaLivre(pts[i], pts[j])) j -= 1
    out.push(pts[j])
    i = j
  }
  return out
}

/** Direção da Unity: 0 baixo, 1 cima, 2 direita, 3 esquerda. */
export function direcaoDe(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 2 : 3
  return dy > 0 ? 1 : 0
}

/**
 * Câmera (canto inferior-esquerdo do recorte, em unidades do mundo) seguindo o pet.
 * viewW/viewH = tamanho do recorte em unidades do mundo.
 */
export function alvoCamera(mapa, x, y, viewW, viewH, padBaixo = 0, padCima = 0) {
  // padBaixo (unidades): deixa a câmera descer além do mapa para o pet ficar acima da barra de ações
  const maxX = Math.max(0, mapa.largura - viewW)
  const maxY = Math.max(0, mapa.altura - viewH)
  return {
    x: Math.min(Math.max(x - viewW / 2, 0), maxX),
    y: Math.min(Math.max(y - viewH / 2, -padBaixo), maxY + padCima),
  }
}

/**
 * Escala px/unidade e recorte em unidades do mundo para uma área de W×H px.
 * Retrato: ~900 unidades de largura visível (celular em uma mão); paisagem: 1920 como na Unity.
 * Sempre cobre a área (sem faixas) e nunca passa do mapa.
 */
export function enquadramento(mapa, W, H) {
  const larguraAlvo = H > W ? 560 : 1920
  const escala = Math.max(W / larguraAlvo, W / mapa.largura, H / mapa.altura)
  return { escala, viewW: W / escala, viewH: H / escala }
}
