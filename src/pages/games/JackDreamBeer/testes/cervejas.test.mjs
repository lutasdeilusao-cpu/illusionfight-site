import assert from 'node:assert/strict'
import test from 'node:test'
import { ACESSOS_CERVEJA, BARRIL, BOCK, CERVEJARIA, PREDIOS_CERVEJA, RECEITA_SONHO, abastecimento,
  espolioBock, novaCervejaria, novoBarril, rendimentoBarril } from '../cervejas.js'
import { avancar, bloqueioLocal, bloqueioRota, destinoLiberado, localDisponivel, migrarEstadoJack, novaPartida, reduzir,
  rotaLiberada, simular, VERSAO_SAVE } from '../engine.js'
import { recrutarMembro } from '../bando.js'
import { nivelMinimoDoItem } from '../progressao.js'
import { ITENS, ROTAS } from '../world.js'
import { simularCampanha } from './simularCampanha.mjs'

const agir = (estado, tipo, id) => reduzir(estado, { tipo, id })
const partida = (nivel, cidade, local, saldo = {}) => {
  const estado = novaPartida()
  estado.bando.membros.jack.nivel = nivel
  return { ...estado, cidade, local, tela: 'mapa', flags: { bengala: true }, saldo: { ...estado.saldo, ...saldo } }
}

test('a cervejaria compra, converte em lote e aplica os dois upgrades em puro malte', () => {
  const limite = CERVEJARIA.capacidade[0] * CERVEJARIA.pilsenPorLote
  const inicial = partida(5, 'feira', 'cervejaria', { cerveja: limite * 2, puroMalte: 100 })
  const preco = PREDIOS_CERVEJA.cervejaria.custo.cerveja
  const comprado = agir(inicial, 'comprarPredio', 'cervejaria')
  assert.equal(comprado.saldo.cerveja, inicial.saldo.cerveja - preco)
  assert.strictEqual(agir(comprado, 'comprarPredio', 'cervejaria'), comprado)
  const cheio = agir(comprado, 'abastecerCervejaria')
  assert.equal(cheio.cervejaria.pilsen, limite)
  assert.equal(cheio.saldo.cerveja, comprado.saldo.cerveja - limite)
  const intervalo = CERVEJARIA.intervalo[0]
  const espera = avancar(cheio, intervalo - 1)
  assert.equal(espera.saldo.puroMalte, 100)
  assert.deepEqual(avancar(espera, intervalo * 2 + 1), avancar(cheio, intervalo * 3))
  const produzido = avancar(espera, 1)
  assert.equal(produzido.saldo.puroMalte, 101)
  assert.equal(produzido.cervejaria.pilsen, limite - CERVEJARIA.pilsenPorLote)
  const maior = agir(produzido, 'melhorarCervejaria', 'capacidade')
  const veloz = agir(maior, 'melhorarCervejaria', 'velocidade')
  assert.equal(veloz.saldo.puroMalte, 101 - CERVEJARIA.melhorias.capacidade[0] - CERVEJARIA.melhorias.velocidade[0])
  assert.ok(abastecimento(maior.cervejaria, maior.saldo) > abastecimento(produzido.cervejaria, produzido.saldo))
  assert.equal(avancar(veloz, CERVEJARIA.intervalo[1]).saldo.puroMalte, veloz.saldo.puroMalte + 1)
})

test('Bock é rolada por capanga a partir do Porto, no nível 13, e entra no saldo no manual e no auto', () => {
  const n = 1000
  const total = Array.from({ length: n }, (_, s) => espolioBock(3.5, 13, 6, s)).reduce((a, b) => a + b)
  assert.ok(Math.abs(total / (n * 6) * 100 - BOCK.chance) < 1)
  assert.equal(espolioBock(2.5, 30, 6, 0), 0)
  assert.equal(espolioBock(undefined, 30, 6, 0), 0)
  assert.equal(espolioBock(3.5, 12, 6, 0), 0)
  assert.equal(espolioBock(3.5, 13, 0, 0), 0)
  const inicial = partida(25, 'baixada', 'porto', { notas: 100 })
  inicial.bando = recrutarMembro(inicial.bando, 'kim')
  inicial.concluidas = { cais: 1, porto: 1 }
  let loot = 0
  while (!loot && inicial.segundos < 100) {
    loot = simular(inicial, 'porto').espolio.escura ?? 0
    if (!loot) inicial.segundos++
  }
  assert.ok(loot > 0)
  const manual = avancar(agir(inicial, 'rota', 'porto'), 500)
  const auto = agir(inicial, 'auto', 'porto')
  const completado = avancar(auto, auto.rotas.porto.proximo - auto.segundos)
  assert.equal(manual.resultado.espolio.escura, loot)
  assert.equal(manual.saldo.escura, loot)
  assert.equal(completado.saldo.escura, loot)
  assert.equal(manual.espolio.escura, undefined)
  assert.equal(manual.resultado.premio.fragmentosChefe, 1)
  assert.equal(completado.saldo.fragmentosChefe, 1)
})

test('compras por faixa e acessos por nível cobram a cerveja uma vez', () => {
  for (const item of Object.values(ITENS)) {
    const nivel = nivelMinimoDoItem(item)
    if (item.preco && nivel >= 12) {
      assert.equal(item.moeda, nivel >= 30 ? 'barril' : nivel >= 20 ? 'escura' : 'puroMalte')
    }
  }
  for (const [local, { nivel, moeda, quantidade }] of Object.entries(ACESSOS_CERVEJA)) {
    const cidade = { barbearia: 'baixada', delegacia: 'vila', capela: 'morro', escritorio: 'alto' }[local]
    const estado = partida(nivel - 1, cidade, local, { [moeda]: quantidade })
    assert.equal(bloqueioLocal(estado, local).chave, 'bloqueioNivel')
    assert.strictEqual(agir(estado, 'abrirAcessoCerveja', local), estado)
    estado.bando.membros.jack.nivel++
    assert.equal(bloqueioLocal(estado, local).chave, 'bloqueioAcessoCerveja')
    const acesso = agir(estado, 'abrirAcessoCerveja', local)
    assert.ok(localDisponivel(acesso, local))
    assert.equal(acesso.saldo[moeda], 0)
    assert.strictEqual(agir(acesso, 'abrirAcessoCerveja', local), acesso)
  }
})

test('a Feira abre no nível 5 com ou sem vitórias', () => {
  const estado = partida(4, 'pista', 'paje')
  assert.equal(destinoLiberado({ ...estado, concluidas: { boteco: 12 } }, 'feira'), false)
  estado.bando.membros.jack.nivel++
  assert.equal(destinoLiberado(estado, 'feira'), true)
})

test('trigo vem de missões de nível do Diário e só é recebido uma vez', () => {
  const antes = partida(16, 'baixada', 'porto')
  antes.bando = recrutarMembro(antes.bando, 'kim')
  antes.bando.membros.jack.nivel = 30
  assert.equal(agir(antes, 'receberMissao', 122).saldo.trigo, 0)
  antes.bando.membros.kim.nivel = 17
  const depois = agir(antes, 'receberMissao', 122)
  assert.equal(depois.saldo.trigo, 10)
  assert.equal(agir(depois, 'receberMissao', 122).saldo.trigo, 10)
})

test('barril debita ingredientes, rende menos cedo e conserva o teto durante a ausência', () => {
  const saldo = { puroMalte: 100, escura: 100 }
  const inicial = partida(25, 'feira', 'barrilCarvalho', saldo)
  const comprado = agir(inicial, 'comprarPredio', 'barrilCarvalho')
  const cheio = agir(comprado, 'encherBarril')
  assert.strictEqual(agir(cheio, 'encherBarril'), cheio)
  const cedo = avancar(cheio, BARRIL.intervalo)
  assert.equal(agir(cedo, 'retirarBarril').saldo.barril, 1)
  assert.equal(cheio.saldo.puroMalte, comprado.saldo.puroMalte - BARRIL.custo.puroMalte)
  assert.equal(cheio.saldo.escura, comprado.saldo.escura - BARRIL.custo.escura)
  const tarde = avancar(avancar(cheio, 12 * 3600), 12 * 3600)
  assert.equal(rendimentoBarril(tarde.barrilCarvalho, tarde.segundos), BARRIL.max)
  const retirado = agir(tarde, 'retirarBarril')
  assert.equal(retirado.saldo.barril, BARRIL.max)
  assert.deepEqual(retirado.barrilCarvalho, novoBarril())
  assert.strictEqual(agir(retirado, 'retirarBarril'), retirado)
})

test('a receita do Sonho exige todos os ingredientes, o local e o nível', () => {
  const inicial = partida(44, 'pista', 'balcaoReceitas', RECEITA_SONHO)
  assert.strictEqual(agir(inicial, 'prepararSonho'), inicial)
  inicial.bando.membros.jack.nivel++
  assert.strictEqual(agir({ ...inicial, local: 'paje' }, 'prepararSonho').saldo, inicial.saldo)
  for (const id of Object.keys(RECEITA_SONHO)) {
    const semIngrediente = { ...inicial, saldo: { ...inicial.saldo, [id]: inicial.saldo[id] - 1 } }
    assert.equal(agir(semIngrediente, 'prepararSonho').saldo.sonho, 0)
  }
  const comFragmentosComuns = { ...inicial, saldo: { ...inicial.saldo, fragmentosChefe: 0, fragmentos: 1000 } }
  assert.equal(agir(comFragmentosComuns, 'prepararSonho').saldo.sonho, 0)
  const pronta = agir(inicial, 'prepararSonho')
  assert.equal(pronta.saldo.sonho, 1)
  for (const id of Object.keys(RECEITA_SONHO)) assert.equal(pronta.saldo[id], 0)
  assert.equal(agir(pronta, 'prepararSonho').saldo.sonho, 1)
})

test('a Festa libera no nível 50 com Sonho, sem exigir vitórias, e devolve a entrada na retirada', () => {
  const inicial = partida(49, 'laje', 'clube', { notas: ROTAS.festa.custo.notas, sonho: 1 })
  assert.equal(bloqueioRota(inicial, 'festa').nivel, 50)
  inicial.bando.membros.jack.nivel++
  const semSonho = { ...inicial, saldo: { ...inicial.saldo, sonho: 0 } }
  assert.equal(bloqueioRota(semSonho, 'festa').chave, 'bloqueioFestaSonho')
  assert.strictEqual(agir(semSonho, 'rota', 'festa'), semSonho)
  assert.ok(rotaLiberada(inicial, 'festa'))
  const emLuta = agir(inicial, 'rota', 'festa')
  assert.equal(emLuta.batalha.rota, 'festa')
  assert.equal(emLuta.saldo.sonho, 0)
  assert.equal(agir(emLuta, 'retirada').saldo.sonho, 1)
})

test('schema 5 preserva a pilsen, a cura, o XP e dá os prédios vazios pelo nível', () => {
  for (const nivel of [4, 5, 24, 25, 50]) {
    const salvo = partida(nivel, 'pista', 'paje', { cerveja: 92 })
    salvo.estoqueCura.cafe = 9
    salvo.bando.membros.jack.xp = 25
    const { cervejaria, barrilCarvalho, ...legado } = salvo
    legado.saldo = { cerveja: 92, notas: 4 }
    const migrado = migrarEstadoJack(legado, 4)
    assert.equal(migrado.saldo.cerveja, 92)
    assert.equal(migrado.saldo.sonho, 0)
    assert.equal(migrado.saldo.fragmentosChefe, 0)
    assert.equal(migrado.estoqueCura.cafe, 9)
    assert.equal(migrado.bando.membros.jack.xp, 25)
    assert.deepEqual(migrado.cervejaria, nivel >= 5 ? novaCervejaria() : null)
    assert.deepEqual(migrado.barrilCarvalho, nivel >= 25 ? novoBarril() : null)
    assert.deepEqual(migrarEstadoJack(migrado, VERSAO_SAVE), migrado)
  }
  const legado = partida(50, 'laje', 'clube', { sonho: 1, notas: ROTAS.festa.custo.notas })
  const emLuta = agir(legado, 'rota', 'festa')
  assert.equal(emLuta.batalha.rota, 'festa')
  const migrado = migrarEstadoJack(emLuta, 4)
  const retirado = agir(migrado, 'retirada')
  assert.equal(retirado.saldo.sonho, 0)
  assert.equal(retirado.saldo.notas, ROTAS.festa.custo.notas)
  const { fragmentosChefe, ...saldoSemFragmentos } = legado.saldo
  const atualizado = migrarEstadoJack({ ...legado, saldo: saldoSemFragmentos }, VERSAO_SAVE)
  assert.equal(atualizado.saldo.fragmentosChefe, 0)
})

test('a campanha completa a cadeia e abre a Festa entre 320 e 360 horas simuladas', t => {
  const { estado, entradaFesta } = simularCampanha()
  const horas = entradaFesta / 3600
  t.diagnostic(`Entrada da Festa em ${horas.toFixed(2)} h simuladas`)
  assert.ok(estado.concluidas.festa)
  assert.ok(estado.missoes.concluidas[122])
  assert.ok(estado.cervejaria)
  assert.ok(estado.barrilCarvalho)
  assert.equal(estado.saldo.sonho, 0)
  assert.ok(horas >= 320 && horas <= 360)
})
