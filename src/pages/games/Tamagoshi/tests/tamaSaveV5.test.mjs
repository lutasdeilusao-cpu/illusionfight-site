import test from 'node:test'
import assert from 'node:assert/strict'
import { migrarV4ParaV5, creditarTrabalho, gastarTrabalho, criarTrabalho } from '../store/tamaSaveV5.js'

const v4 = () => ({
  pets: [{ uid: 'a', criaturaId: 1, vinculoNivel: 7, fome: 50, acessorios: undefined }],
  moedas: 321, inventario: { fruta_doce: 3 }, streakDias: 4, tutorialsSeen: { x: true },
  minigameRecordes: { simon: 9 },
})

test('v4 -> v5 preserva progresso e adiciona defaults', () => {
  const o = migrarV4ParaV5(v4())
  assert.equal(o.moedas, 321); assert.equal(o.streakDias, 4)
  assert.equal(o.pets[0].vinculoNivel, 7); assert.deepEqual(o.pets[0].buffs, [])
  assert.equal(o.esquema, 7); assert.equal(o.trabalho.saldo, 0)
  assert.deepEqual(o.album.figurinhas, []); assert.deepEqual(o.conquistas, [])
  assert.deepEqual(o.tutorialsSeen, { x: true })
})

test('idempotente', () => {
  const a = migrarV4ParaV5(v4()); const b = migrarV4ParaV5(a)
  assert.deepEqual(a, b)
})

test('não sobrescreve dados já v5', () => {
  const s = migrarV4ParaV5({ ...v4(), trabalho: { saldo: 99, historico: [{ chave: 'x', valor: 1, trabalho: true }] }, conquistas: ['t_01'] })
  assert.equal(s.trabalho.saldo, 99); assert.equal(s.trabalho.contasPagas, 0); assert.deepEqual(s.conquistas, ['t_01'])
})

test('creditar/gastar trabalho + gancho de compra', () => {
  let t = creditarTrabalho(criarTrabalho(), 50, 'compra', 'pack_100')
  assert.equal(t.saldo, 50); assert.equal(t.historico[0].chave, 'iap:pack_100')
  assert.equal(gastarTrabalho(t, 60), null)
  t = gastarTrabalho(t, 30, 'chapeu'); assert.equal(t.saldo, 20); assert.equal(t.historico[0].valor, -30)
  assert.equal(creditarTrabalho(t, -5), null)
})
