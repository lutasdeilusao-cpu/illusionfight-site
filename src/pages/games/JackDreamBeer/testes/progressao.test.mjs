import assert from 'node:assert/strict'
import test from 'node:test'
import { atributosMembro, podeEquipar, recrutarMembro, restricaoDeCompra } from '../bando.js'
import { DEGRAU, NIVEL_MAX, criarBatalhaDeBando, nivelAberto } from '../combate.js'
import { avancar, migrarEstadoJack, muroAberto, novaPartida, reduzir, rotaLiberada, simular, treinoAtual } from '../engine.js'
import { MISSOES, atualizarMissoes } from '../missoes.js'
import { NIVEL_PERSONAGEM_MAX, ganharXp, nivelDoBando, xpDaVitoria, xpParaSubir } from '../progressao.js'
import { IDS_CIDADES, ITENS } from '../world.js'

function partida(nivel = 1) {
  const estado = novaPartida()
  estado.tela = 'mapa'
  estado.flags.bengala = true
  estado.saldo.cerveja = 100
  estado.bando.membros.jack.nivel = nivel
  return estado
}

function lutar(estado, id) {
  const inicio = reduzir(estado, { tipo: 'rota', id })
  assert.equal(inicio.batalha?.rota, id)
  const fim = avancar(inicio, 500)
  assert.equal(fim.resultado?.desfecho, 'vitoria')
  return reduzir(fim, { tipo: 'resultado' })
}

test('XP excedente atravessa vários níveis e para no teto', () => {
  const xp = xpParaSubir(1) + xpParaSubir(2) + 7
  assert.deepEqual(ganharXp({ nivel: 1, xp: 0 }, xp), { membro: { nivel: 3, xp: 7 }, subiu: 2 })
  assert.deepEqual(ganharXp({ nivel: 59, xp: 10 }, xpParaSubir(59)), {
    membro: { nivel: NIVEL_PERSONAGEM_MAX, xp: 0 }, subiu: 1,
  })
  assert.ok(xpDaVitoria(0, 1, 40) > 0)
  assert.ok(xpDaVitoria(0, 1, 40) < xpDaVitoria(0, 1, 1))
  assert.ok(xpDaVitoria(1, 2, 1) > xpDaVitoria(1, 1, 1))
})

test('vitória manual, simulação e ausência automática creditam o mesmo XP à party', () => {
  const inicial = partida(2)
  inicial.bando = recrutarMembro(inicial.bando, 'kim')
  inicial.concluidas.onibus = 1
  for (const membro of Object.values(inicial.bando.membros)) membro.xp = xpParaSubir(2) - 1
  const xp = xpDaVitoria(DEGRAU.onibus, 1, nivelDoBando(inicial))
  const simulado = simular(inicial, 'onibus')
  const manual = lutar(inicial, 'onibus')
  const auto = reduzir(inicial, { tipo: 'auto', id: 'onibus' })
  const ausente = avancar(auto, auto.rotas.onibus.proximo - auto.segundos)
  assert.equal(simulado.xp, xp)
  assert.equal(inicial.bando.membros.jack.nivel, 2)
  assert.deepEqual(simulado.subiram, [{ id: 'kim', nivel: 3 }, { id: 'jack', nivel: 3 }])
  for (const resultado of [simulado.estado, manual, ausente]) {
    assert.deepEqual(resultado.avisosNivel, { kim: 3, jack: 3 })
    assert.equal(resultado.bando.membros.jack.xp, xp - 1)
    assert.equal(resultado.bando.membros.kim.xp, xp - 1)
  }
})

test('recruta herda o menor nível ativo e os atributos crescem na ficha e no combate', () => {
  const estado = partida(12)
  estado.bando = recrutarMembro(estado.bando, 'kim')
  assert.equal(estado.bando.membros.kim.nivel, 12)
  estado.bando.membros.kim.nivel = 10
  estado.bando = recrutarMembro(estado.bando, 'nina')
  assert.equal(estado.bando.membros.nina.nivel, 10)
  assert.equal(estado.bando.membros.nina.xp, 0)
  const treino = atributosMembro(estado, 'jack')
  const base = atributosMembro(partida(), 'jack')
  assert.equal(treino.vida - base.vida, 33)
  assert.equal(treino.ataque - base.ataque, 9)
  assert.equal(treino.defesa - base.defesa, 3)
  const jack = criarBatalhaDeBando(estado, 'onibus').combatentes.find(m => m.id === 'jack')
  assert.equal(jack.ataque, treino.ataque)
  assert.equal(jack.vidaMax, treino.vida)
})

test('dono e nível controlam a compra e a bolsa, mesmo para caminhos diferentes', () => {
  const estado = partida(7)
  estado.bando = recrutarMembro(estado.bando, 'nina')
  estado.itens = { patua: true, navalhaAlfaiate: true, chavePista: true }
  assert.ok(podeEquipar(estado, 'nina', 'patua'))
  assert.ok(!podeEquipar(estado, 'jack', 'navalhaAlfaiate'))
  assert.ok(!podeEquipar(estado, 'nina', 'navalhaAlfaiate'))
  assert.ok(!podeEquipar(estado, 'nina', 'chavePista'))
  assert.ok(podeEquipar(estado, 'jack', 'chavePista'))
  assert.deepEqual(restricaoDeCompra(estado, 'socoIngles'), { chave: 'itemRecruta', membro: 'kim' })
  estado.saldo.cerveja = 100
  assert.ok(!reduzir(estado, { tipo: 'comprar', id: 'socoIngles' }).itens.socoIngles)
  estado.bando.membros.nina.nivel = 8
  assert.ok(podeEquipar(estado, 'nina', 'navalhaAlfaiate'))
  estado.bando = recrutarMembro(estado.bando, 'kim')
  const comprado = reduzir(estado, { tipo: 'comprar', id: 'socoIngles' })
  assert.equal(comprado.bando.membros.kim.equipado.arma, 'socoIngles')
})

test('muros e perigo usam nível do bando e deixam repetir o mesmo bilhete', () => {
  const estado = partida(4)
  estado.concluidas = { onibus: 1, becos: 1, boteco: 1 }
  assert.equal(muroAberto(estado, 'feira'), false)
  assert.deepEqual(treinoAtual(estado), { rota: 'becos', nivel: 5, proxima: 'feira' })
  assert.equal(nivelAberto(estado, 'onibus'), 2)
  const repeticoes = lutar(lutar(estado, 'onibus'), 'onibus')
  assert.equal(repeticoes.concluidas.onibus, 3)
  assert.equal(nivelAberto(repeticoes, 'onibus'), 2)
  estado.bando.membros.jack.nivel = 5
  assert.equal(rotaLiberada(estado, 'feira'), true)
  assert.equal(nivelAberto(estado, 'feira'), 1)
  assert.equal(nivelAberto(estado, 'onibus'), 3)
  estado.bando.membros.jack.nivel = NIVEL_PERSONAGEM_MAX
  assert.equal(nivelAberto(estado, 'festa'), NIVEL_MAX)
})

test('save anterior conserva o muro já transposto, equipamentos apropriados e progresso de missões', () => {
  const legado = partida()
  legado.bando.membros.jack.equipado.arma = 'socoIngles'
  legado.bando.membros.jack.melhorias.socoIngles = 3
  legado.itens.socoIngles = true
  legado.concluidas = { onibus: 4, becos: 4, boteco: 1, feira: 1 }
  legado.flags.sinal = true
  legado.niveis = { onibus: 5, becos: 3, feira: 4 }
  legado.vitoriasNivel = { feira: 1 }
  const estado = migrarEstadoJack(legado, 2)
  assert.ok(rotaLiberada(estado, 'cais'))
  assert.ok(nivelAberto(estado, 'onibus') >= 5)
  assert.equal(estado.bando.membros.kim.nivel, estado.bando.membros.jack.nivel)
  assert.equal(estado.bando.membros.jack.equipado.arma, null)
  assert.equal(estado.bando.membros.kim.melhorias.socoIngles, 3)
  assert.equal(estado.missoes.progresso[101], 3)
  assert.deepEqual(estado.missoes.concluidas, {})
  assert.ok(!Object.hasOwn(estado, 'niveis'))
  assert.ok(!Object.hasOwn(estado, 'vitoriasNivel'))
  assert.equal(legado.bando.membros.jack.equipado.arma, 'socoIngles')
})

test('missões acompanham vitórias, rivais, nível e materiais e só pagam uma vez', () => {
  assert.equal(new Set(MISSOES.map(missao => missao.id)).size, MISSOES.length)
  for (const bairro of IDS_CIDADES) assert.ok(MISSOES.filter(m => m.bairro === bairro).length >= 3)
  for (const { item } of MISSOES) if (item) assert.ok(ITENS[item].dono)
  let estado = partida(12)
  estado.concluidas = { onibus: 2, boteco: 1, feira: 1, cais: 1 }
  estado.saldo.material = 5
  assert.equal(reduzir(estado, { tipo: 'receberMissao', id: 101 }).missoes.concluidas[101], undefined)
  estado = lutar(estado, 'onibus')
  assert.equal(estado.missoes.progresso[101], 3)
  assert.equal(estado.missoes.progresso[103], 5)
  assert.equal(estado.missoes.progresso[109], 5)
  estado.saldo.material = 2
  assert.equal(atualizarMissoes(estado).missoes.progresso[109], 5)

  estado = lutar(estado, 'pontoPista')
  assert.equal(estado.album.rivais[1201], true)
  assert.equal(estado.missoes.progresso[102], 1)
  const recebido = reduzir(estado, { tipo: 'receberMissao', id: 102 })
  assert.equal(recebido.missoes.concluidas[102], true)
  assert.equal(recebido.itens.chavePista, true)
  assert.equal(recebido.bando.membros.jack.xp, estado.bando.membros.jack.xp + 48)
  assert.deepEqual(reduzir(recebido, { tipo: 'receberMissao', id: 102 }), recebido)

  const feira = lutar(recebido, 'pontoFeira')
  assert.equal(Object.keys(feira.album.rivais).length, 10)
  assert.equal(feira.album.marcos.album10, true)
  const outraVolta = lutar(feira, 'pontoFeira')
  assert.deepEqual(outraVolta.album, feira.album)
  assert.ok(outraVolta.saldo.cerveja - feira.saldo.cerveja < feira.saldo.cerveja - recebido.saldo.cerveja)
})
