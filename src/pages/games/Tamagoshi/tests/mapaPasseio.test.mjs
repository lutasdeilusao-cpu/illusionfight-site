import test from 'node:test'
import assert from 'node:assert/strict'
import {
  carregarMapa, colide, mover, sortearPontos, pontoProximo, caminho, enquadramento, alvoCamera,
  pertoDoPortao, direcaoDe,
} from '../engine/mapaPasseio.js'

const mapa = carregarMapa('pracinha')

test('spawn é livre e fonte bloqueia', () => {
  assert.equal(colide(mapa, mapa.spawn.x, mapa.spawn.y), false)
  assert.equal(colide(mapa, 1280, 800), true)
})
test('mover desliza por eixo na parede', () => {
  const r = mover(mapa, 120, 500, -50, 20)
  assert.ok(r.x >= 90 + 26 - 1e-6)
})
test('sortearPontos: 8 comuns + foto; 10 com guia', () => {
  assert.equal(sortearPontos(mapa).length, 9)
  assert.equal(sortearPontos(mapa, { alvo: 10 }).length, 11)
})
test('pontoProximo respeita alcance e concluídos', () => {
  const p = mapa.pontos[0]
  assert.equal(pontoProximo(mapa.pontos, new Set(), p.x, p.y)?.id, p.id)
  assert.equal(pontoProximo(mapa.pontos, new Set([p.id]), p.x, p.y)?.id === p.id, false)
  assert.equal(pontoProximo([p], new Set(), p.x + p.r + 200, p.y), null)
})
test('portão perto do spawn', () => {
  assert.equal(pertoDoPortao(mapa, 1280, 140), true)
  assert.equal(pertoDoPortao(mapa, 1280, 800), false)
})
test('caminho contorna a fonte e nunca atravessa bloqueio', () => {
  const c = caminho(mapa, 1280, 600, 1280, 1000)
  assert.ok(c.length >= 2)
  let a = { x: 1280, y: 600 }
  for (const b of c) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8)
    for (let i = 0; i <= n; i += 1) assert.equal(colide(mapa, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n), false)
    a = b
  }
})
test('destino bloqueado vai pra célula livre mais próxima', () => {
  const c = caminho(mapa, 1280, 300, 1280, 800)
  assert.ok(c.length >= 1)
  const f = c[c.length - 1]
  assert.equal(colide(mapa, f.x, f.y), false)
})
test('enquadramento cobre a tela em retrato e paisagem', () => {
  for (const [W, H] of [[390, 844], [360, 740], [1366, 768], [1920, 1080]]) {
    const e = enquadramento(mapa, W, H)
    assert.ok(e.viewW <= mapa.largura + 1e-6 && e.viewH <= mapa.altura + 1e-6)
  }
  const e = enquadramento(mapa, 390, 844)
  assert.ok(e.viewW < 900.1)
  const cam = alvoCamera(mapa, 100, 100, e.viewW, e.viewH)
  assert.equal(cam.x, 0)
})
test('direcaoDe', () => {
  assert.equal(direcaoDe(5, 1), 2); assert.equal(direcaoDe(-5, 1), 3)
  assert.equal(direcaoDe(0, 5), 1); assert.equal(direcaoDe(0, -5), 0)
})
