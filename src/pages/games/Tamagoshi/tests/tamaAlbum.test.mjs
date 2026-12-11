import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { criarNucleo } from '../engine/tamaAlbumNucleo.js'
import { criarSlicesV5 } from '../store/tamaSaveV5.js'

const cat = JSON.parse(readFileSync(new URL('../conteudo/dados/Album/catalogo.json', import.meta.url)))
const A = criarNucleo(cat)
const pet = (uid, extra = {}) => ({ uid, criaturaId: 1, apelido: 'Kroniki', fome: 50, higiene: 50, energia: 50, diversao: 50, vinculoXp: 0, vinculoNivel: 1, dormindo: false, comodo: 'sala', saiuEm: 0, voltaEm: 0, acessorios: {}, ...extra })
const base = (o = {}) => { const s = criarSlicesV5(); return { moedas: 100, trabalho: { ...s.trabalho, saldo: 500 }, album: s.album, pets: [pet('a'), pet('b')], estatisticas: {}, progressoTrabalho: s.progressoTrabalho, retornosSaida: [], missaoRetorno: null, ...o } }
const evo = (p, xp) => ({ vinculoXp: p.vinculoXp + xp, vinculoNivel: p.vinculoNivel, bonusNivelMoedas: 0 })

test('catálogo: 72 entradas, 6 por mês', () => {
  assert.equal(cat.calendario.length, 72)
  for (let m = 1; m <= 12; m++) assert.equal(A.doMes(m).length, 6)
})
test('rolê: paga, parte, volta com figurinha e retorno; não duplica', () => {
  const e = A.doMes(12, 'role')[0]
  const r = A.iniciarSaida(base(), 'a', e.id, 1000, 12)
  assert.ok(r.ok); assert.equal(r.est.trabalho.saldo, 500 - e.preco)
  assert.equal(r.est.pets[0].voltaEm, 1000 + e.duracaoMin * 60000)
  const cedo = A.atualizarSaidaLonga(r.est, 'a', 2000, { evoluirVinculo: evo })
  assert.equal(cedo.mudou, false)
  const fim = A.atualizarSaidaLonga(r.est, 'a', 1000 + e.duracaoMin * 60000, { evoluirVinculo: evo })
  assert.ok(fim.mudou); assert.equal(fim.est.album.figurinhas.length, 1); assert.equal(fim.est.retornosSaida.length, 1)
  assert.equal(fim.est.pets[0].voltaEm, 0); assert.equal(fim.est.pets[0].diversao, 60)
  assert.equal(A.podeSair(fim.est, 'a', e, 12), 'jaTemFigurinha')
  const dup = A.atualizarSaidaLonga(fim.est, 'a', 9e9, { evoluirVinculo: evo }); assert.equal(dup.mudou, false)
})
test('negativas: saldo, mês, pet fora, só um por tipo, sem pet livre', () => {
  const e = A.doMes(12, 'ferias')[0]
  assert.equal(A.podeSair(base({ trabalho: { ...base().trabalho, saldo: 1 } }), 'a', e, 12), 'semSaldo')
  assert.equal(A.podeSair(base(), 'a', e, 11), 'foraDoMes')
  const r = A.iniciarSaida(base(), 'a', e.id, 1, 12)
  assert.equal(A.podeSair(r.est, 'a', A.doMes(12, 'ferias')[1], 12), 'petFora')
  assert.equal(A.podeSair(r.est, 'b', A.doMes(12, 'ferias')[1], 12), 'outroPetJaSaiu')
  assert.equal(A.podeSair(r.est, 'b', A.doMes(12, 'role')[0], 12), 'semPetLivre') // não esvazia a casa
  assert.equal(A.podeSair(base({ pets: [pet('a')] }), 'a', e, 12), 'ok') // pet único pode viajar
})
test('férias: barras >= 85, XP, relógio voltando não encurta', () => {
  const e = A.doMes(12, 'ferias')[0]
  const r = A.iniciarSaida(base({ pets: [pet('a')] }), 'a', e.id, 1e6, 12)
  const volta = A.atualizarSaidaLonga(r.est, 'a', 5e5, {})
  assert.equal(volta.est.pets[0].voltaEm - volta.est.pets[0].saiuEm, 1440 * 60000)
  const fim = A.atualizarSaidaLonga(r.est, 'a', 1e6 + 1440 * 60000, { evoluirVinculo: evo })
  assert.equal(fim.est.pets[0].fome, 85); assert.equal(fim.est.pets[0].vinculoXp, 30)
  const c = A.confirmarRetorno(fim.est, 'a', e.id)
  assert.ok(c.ok && c.convidar); assert.equal(c.est.retornosSaida.length, 0)
})
test('6 figurinhas do mês: prêmio único 150 + 25 e adesivo', () => {
  let est = base({ pets: [pet('a')] })
  for (const e of A.doMes(12)) est = A.adicionarFigurinha(est, est.pets[0], e.id, e.tipo, e.cenario, 'm12', 1, () => 0).est
  assert.equal(est.album.paginasPremiadas.length, 1); assert.equal(est.moedas, 250); assert.equal(est.trabalho.saldo, 525)
  assert.deepEqual(est.album.adesivosGanhos, [13])
  assert.equal(A.premiarPagina(est, 'm12'), null)
})
test('passeio: 1 por lugar por dia, máx 12, as velhas saem', () => {
  let est = base()
  const p = est.pets[0]
  const dia = (n) => new Date(2026, 0, 1 + n, 12).getTime()
  est = A.concederPasseio(est, p, 'pracinha', dia(0)).est
  const r2 = A.concederPasseio(est, p, 'pracinha', dia(0)); assert.equal(r2.nova, false)
  for (let i = 1; i <= 13; i++) est = A.concederPasseio(est, p, 'pracinha', dia(i)).est
  assert.equal(A.figurinhasPasseio(est.album).length, 12)
  assert.ok(!A.temFigurinha(est.album, 'p-pracinha-2026-01-01'))
  assert.equal(A.concederPasseio(est, p, 'inexistente', dia(1)).fig, null)
})
