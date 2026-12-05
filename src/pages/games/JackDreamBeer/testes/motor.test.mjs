import assert from 'node:assert/strict'
import test from 'node:test'
import { avancar, novaPartida, perigo, recrutarPorMarco, reduzir, simular } from '../engine.js'
import { atributosMembro, donoDoItem, podeEquipar, recrutarMembro } from '../bando.js'
import { CONFRONTOS, criarBatalhaDeBando, filaDeTurnos, GOLE, LIMITE_PASSOS, nivelAberto, passoCombate, resumirCombate } from '../combate.js'
import { ROTAS } from '../world.js'
import { DIA } from '../tempo.js'

function partida(quantidade = 1, nivel = 1) {
  const estado = novaPartida()
  estado.bando.membros.jack.nivel = nivel
  return {
    ...estado, tela: 'mapa', ato: 3, flags: { bengala: true, sinal: true },
    bando: ['kim', 'nina'].slice(0, quantidade - 1).reduce(recrutarMembro, estado.bando),
    saldo: { ...estado.saldo, cerveja: 30, notas: 30 },
  }
}

function emLuta(quantidade, porMembro = {}, campos = {}) {
  const batalha = criarBatalhaDeBando(partida(quantidade), 'onibus')
  return {
    ...batalha, vidaRival: 1000, distancia: 18, ...campos,
    combatentes: batalha.combatentes.map(membro => ({ ...membro, ...porMembro[membro.id] })),
  }
}

test('repetir a mesma saída do Boteco não cobra de novo, mesmo após a rodada terminar', () => {
  const estado = partida()
  estado.concluidas.becos = 1
  estado.segundos = DIA
  const acao = { tipo: 'rota', id: 'boteco', transacao: 1 }
  const iniciada = reduzir(estado, acao)
  assert.equal(iniciada.saldo.cerveja, estado.saldo.cerveja - ROTAS.boteco.custo.cerveja)
  assert.strictEqual(reduzir(iniciada, acao), iniciada)
  const concluida = avancar(iniciada, iniciada.rotas.boteco.proximo - iniciada.segundos)
  assert.equal(concluida.concluidas.boteco, 1)
  assert.strictEqual(reduzir(concluida, acao), concluida)
  const novaSaida = reduzir(concluida, { ...acao, transacao: 2 })
  assert.equal(novaSaida.saldo.cerveja, concluida.saldo.cerveja - ROTAS.boteco.custo.cerveja)
})

function fecharRota(estado, rota) {
  const emBatalha = reduzir(estado, { tipo: 'rota', id: rota })
  assert.equal(emBatalha.batalha?.rota, rota)
  return avancar(emBatalha, 260)
}

function packEquipamento(estado, membro, arma, cabeca, casaco, acessorio) {
  const equipado = { arma, cabeca, casaco, acessorio }
  const itens = { ...estado.itens }
  const melhorias = {}
  for (const id of Object.values(equipado).filter(Boolean)) {
    itens[id] = true
    melhorias[id] = 2
  }
  const membros = { ...estado.bando.membros, [membro]: { ...estado.bando.membros[membro], equipado, melhorias } }
  return { ...estado, itens, bando: { ...estado.bando, membros } }
}

test('Kim entra como Diabo depois do Carvão (Becos), Nina na Delegacia, uma vez só', () => {
  const onibus = fecharRota(partida(), 'onibus')
  assert.deepEqual(onibus.bando.party, ['jack'])
  assert.equal(onibus.saldo.cerveja, 30 + 26 + ROTAS.onibus.premio.cerveja)
  assert.equal(nivelAberto(onibus, 'onibus'), 1)
  const treino = fecharRota(reduzir(onibus, { tipo: 'resultado' }), 'onibus')
  const pronto = reduzir(treino, { tipo: 'resultado' })
  // os Becos (Carvão) pedem o bando no nível 3: farma o ônibus antes
  pronto.bando = { ...pronto.bando, membros: { ...pronto.bando.membros, jack: { ...pronto.bando.membros.jack, nivel: 3 } } }
  const becos = fecharRota(pronto, 'becos')
  assert.deepEqual(becos.bando.party, ['kim', 'jack'])
  assert.equal(becos.bando.membros.kim.visual, 'diabo')
  const vila = { ...reduzir(becos, { tipo: 'resultado' }), concluidas: { ...becos.concluidas, ferrovia: 1 }, cidade: 'vila', local: 'delegacia' }
  const nina = reduzir(vila, { tipo: 'interagir' })
  assert.deepEqual(nina.bando.party, ['kim', 'jack', 'nina'])
  assert.ok(nina.flags.ninaNoBando)
  assert.deepEqual(reduzir(nina, { tipo: 'interagir' }).bando, nina.bando)
  assert.equal(recrutarPorMarco(nina), nina)
  const repetir = fecharRota(reduzir(becos, { tipo: 'resultado' }), 'becos')
  assert.equal(repetir.concluidas.becos, 2)
  assert.equal(repetir.eventos.filter(e => e.tipo === 'recruta').length, 1)
})

test('atributos e melhorias por membro, restrição de dono e peça única', () => {
  let estado = partida(3)
  estado.itens = { socoIngles: true, guardaChuva: true, patua: true }
  estado.espolio = { navalha: 10 }
  assert.equal(podeEquipar(estado, 'nina', 'socoIngles'), false)
  assert.equal(podeEquipar(estado, 'kim', 'guardaChuva'), false)
  estado = reduzir(estado, { tipo: 'equipar', membro: 'kim', id: 'socoIngles' })
  assert.equal(donoDoItem(estado, 'socoIngles'), 'kim')
  assert.equal(podeEquipar(estado, 'jack', 'socoIngles'), false)
  const melhoria = { tipo: 'melhorar', membro: 'kim', id: 'socoIngles', transacao: 1 }
  estado = reduzir(estado, melhoria)
  assert.strictEqual(reduzir(estado, melhoria), estado)
  assert.equal(estado.espolio.navalha, 4)
  // soco-inglês 8 + poder 1 (+2) + melhoria +1
  assert.equal(atributosMembro(estado, 'kim').ataque, 11)
  assert.equal(atributosMembro(estado, 'jack').ataque, 5)
  estado = reduzir(estado, { tipo: 'equipar', membro: 'kim', id: 'socoIngles' })
  estado = reduzir(estado, { tipo: 'equipar', membro: 'jack', id: 'socoIngles' })
  assert.equal(donoDoItem(estado, 'socoIngles'), null)
  assert.equal(atributosMembro(estado, 'jack').ataque, 5)
  estado = reduzir(estado, { tipo: 'equipar', membro: 'nina', id: 'patua' })
  assert.equal(podeEquipar(estado, 'jack', 'patua'), false)
  assert.equal(donoDoItem(estado, 'patua'), 'nina')
  assert.equal(estado.bando.membros.kim.melhorias.socoIngles, 1)
})

test('1, 2 e 3 combatentes assumem faixas e podem reordenar em batalha', () => {
  for (let n = 1; n <= 3; n++) {
    const estado = partida(n)
    const batalha = criarBatalhaDeBando(estado, 'onibus')
    assert.deepEqual(batalha.combatentes.map(m => m.id), estado.bando.party)
    assert.deepEqual(batalha.combatentes.map(m => m.faixa), ['frente', 'meio', 'tras'].slice(0, n))
    assert.equal(simular(estado, 'onibus').distancia, 100)
  }

  const estado = { ...partida(3), batalha: emLuta(3) }
  const alterado = reduzir(estado, { tipo: 'formacao', party: ['nina', 'kim', 'jack'] })
  assert.deepEqual(alterado.batalha.combatentes.map(m => [m.id, m.faixa]), [
    ['nina', 'frente'], ['kim', 'meio'], ['jack', 'tras'],
  ])
  assert.equal(alterado.bando.membros.jack.faixa, 'tras')
  assert.equal(reduzir(alterado, { tipo: 'formacao', party: ['jack', 'jack', 'kim'] }), alterado)
})

test('a Ordem sai entre travessias e mantém Nina ausente até 50', () => {
  let estado = packEquipamento(partida(3), 'nina', null, 'fedora', null, null)
  estado = reduzir(estado, { tipo: 'rota', id: 'onibus' })
  estado = reduzir(estado, { tipo: 'ordem', delta: -50, motivo: 'servicoSujo' })
  assert.equal(estado.ordem, 10)
  assert.ok(estado.batalha.combatentes.some(m => m.id === 'nina'))
  assert.ok(estado.bando.party.includes('nina'))
  estado = avancar(estado, 150)
  assert.equal(estado.bando.party.includes('nina'), false)
  assert.deepEqual(estado.bando.ausentes, ['nina'])
  estado = reduzir(estado, { tipo: 'ordem', delta: 39 })
  assert.equal(estado.bando.party.includes('nina'), false)
  estado = reduzir(estado, { tipo: 'ordem', delta: 1 })
  assert.equal(estado.bando.membros.nina.faixa, 'tras')
  assert.equal(estado.bando.membros.nina.equipado.cabeca, 'fedora')
  assert.deepEqual(estado.bando.ausentes, [])
  assert.equal(reduzir(estado, { tipo: 'ordem', delta: 100 }).ordem, 100)
  assert.equal(reduzir(estado, { tipo: 'ordem', delta: -100 }).ordem, 0)
  assert.equal(estado.eventos.find(e => e.alvo === 'servicoSujo').delta, -50)
})

test('velocidade mantém cadência 9:6:4, Nina critica a cada quatro golpes e Kim tem Fúria', () => {
  const tanque = { vida: 1000, vidaMax: 1000, cargaMax: 200 }
  let batalha = emLuta(3, { jack: tanque, kim: tanque, nina: tanque })
  assert.deepEqual(filaDeTurnos(batalha).map(t => t.id), ['nina', 'jack', 'kim'])
  const criticosNina = []
  for (let i = 0; i < 19; i++) {
    batalha = passoCombate(batalha)
    if (batalha.ultimo.atacante === 'nina' && batalha.ultimo.critico) criticosNina.push(batalha.ultimo.dano)
  }
  assert.deepEqual(batalha.combatentes.map(m => m.golpes), [4, 6, 9])
  assert.deepEqual(criticosNina, [12, 12])

  const antes = emLuta(2, { kim: { vida: 13, proximoTurno: 1 } })
  assert.equal(passoCombate(antes).ultimo.dano, 11)
  assert.equal(passoCombate(emLuta(2, { kim: { vida: 14, proximoTurno: 1 } })).ultimo.dano, 7)
})

test('rival acerta o primeiro vivo e só derrota quando cai o último', () => {
  let batalha = emLuta(3, {
    kim: { vida: 1, defesa: 0 }, jack: { vida: 1 }, nina: { vida: 1 },
  }, { nivel: 5 })
  const caidos = []
  for (let i = 0; i < 14 && resumirCombate(batalha).desfecho === null; i++) {
    batalha = passoCombate(batalha)
    if (batalha.ultimo.recebeu) caidos.push(batalha.ultimo.alvoJack)
    if (caidos.length < 3) assert.equal(resumirCombate(batalha).desfecho, null)
  }
  assert.deepEqual(caidos, ['kim', 'jack', 'nina'])
  assert.ok(batalha.combatentes.every(m => m.ko))
  assert.equal(resumirCombate(batalha).desfecho, 'derrota')
  assert.equal(passoCombate(batalha), batalha)
})

test('combo a dois, espera de dois passos e entrada antecipada do terceiro', () => {
  const prontos = { kim: { carga: 3 }, jack: { carga: 4 } }
  let dupla = passoCombate(emLuta(2, prontos))
  assert.equal(dupla.ultimo.combo, true)
  assert.equal(dupla.ultimo.dano, 47)
  assert.deepEqual(dupla.ultimo.participantes, ['kim', 'jack'])
  assert.deepEqual(dupla.combatentes.map(m => m.carga), [0, 0])

  let trio = emLuta(3, prontos)
  for (let i = 0; i < 2; i++) {
    trio = passoCombate(trio)
    assert.equal(trio.ultimo.especial, false)
    assert.equal(trio.esperaCombo, i + 1)
  }
  trio = passoCombate(trio)
  assert.deepEqual(trio.ultimo.participantes, ['kim', 'jack'])

  const feridos = emLuta(3, { ...prontos, kim: { ...prontos.kim, vida: 1 }, nina: { vida: 1 } })
  const primeiroGole = passoCombate(feridos, { cerveja: 9 })
  const segundoGole = passoCombate(primeiroGole, { cerveja: 6 })
  assert.equal(segundoGole.esperaCombo, 2)
  assert.equal(passoCombate(segundoGole, { cerveja: 3 }).ultimo.combo, true)

  const sincronizado = emLuta(3, { ...prontos, nina: { carga: 5 } })
  trio = passoCombate(passoCombate(sincronizado))
  assert.deepEqual(trio.ultimo.participantes, ['kim', 'jack', 'nina'])
  assert.equal(trio.ultimo.dano, 101)

  dupla = passoCombate(emLuta(2, prontos), { comando: { tipo: 'especial', id: 'jack' } })
  assert.equal(dupla.ultimo.atacante, 'jack')
  assert.equal(dupla.ultimo.combo, false)
  assert.equal(dupla.combatentes[0].carga, 3)
  assert.equal(dupla.dadosViciados, true)
})

test('a política automática carrega o combo triplo em uma travessia real', () => {
  let estado = partida(3)
  estado = packEquipamento(estado, 'jack', 'guardaChuva', null, null, 'patua')
  estado = packEquipamento(estado, 'kim', 'socoIngles', null, 'sobretudo', 'mochila')
  estado = packEquipamento(estado, 'nina', null, 'fedora', 'capa', 'lanterna')
  let batalha = criarBatalhaDeBando(estado, 'onibus', { nivel: 7 })
  let houveComboTriplo = false
  while (!resumirCombate(batalha).desfecho) {
    batalha = passoCombate(batalha)
    houveComboTriplo ||= batalha.ultimo?.participantes?.length === 3
  }
  assert.equal(houveComboTriplo, true)
  assert.equal(batalha.distancia, 100)
})

test('goles compartilham teto, curam a menor fração de vida e avançam o mesmo passo', () => {
  let batalha = emLuta(3, { kim: { vida: 8 }, jack: { vida: 6 }, nina: { vida: 5 } })
  for (const [i, id] of ['nina', 'kim', 'jack'].entries()) {
    const anterior = batalha
    batalha = passoCombate(anterior, { cerveja: 30 })
    assert.deepEqual(batalha.ultimo.gole, { id, cura: 10 })
    assert.equal(batalha.goles, i + 1)
    assert.equal(batalha.passo, anterior.passo + 1)
    assert.equal(batalha.proximo, anterior.proximo + 1)
  }
  batalha = passoCombate(batalha, { cerveja: 30, comando: { tipo: 'gole', id: 'kim' } })
  assert.equal(batalha.goles, GOLE.maximo)
  assert.equal(batalha.ultimo.gole, null)

  const entrada = emLuta(2, { jack: { vida: 15 }, kim: { vida: 24 } })
  assert.deepEqual(passoCombate(entrada, { cerveja: 3, comando: { tipo: 'gole', id: 'kim' } }).ultimo.gole,
    { id: 'kim', cura: 10 })
  assert.equal(passoCombate(entrada, { cerveja: 2, comando: { tipo: 'gole' } }).ultimo.gole, null)
})

test('replay congelado é determinístico e igual na tela, fora dela e na simulação', () => {
  const estado = { ...partida(1, 49), cidade: 'morro', concluidas: { escadaria: 1 }, nivelEscolhido: { mina: 4 } }
  const abrindo = reduzir(estado, { tipo: 'rota', id: 'mina' })
  const original = JSON.stringify(abrindo.batalha)
  for (const membro of abrindo.batalha.combatentes) Object.freeze(membro)
  Object.freeze(abrindo.batalha.combatentes)
  Object.freeze(abrindo.batalha)
  const politica = { cerveja: 30 }
  assert.deepEqual(passoCombate(abrindo.batalha, politica), passoCombate(abrindo.batalha, politica))
  assert.equal(JSON.stringify(abrindo.batalha), original)

  const acompanhada = avancar(abrindo, 500)
  const distante = avancar(reduzir(abrindo, { tipo: 'tela', id: 'mapa' }), 500)
  assert.deepEqual(acompanhada.resultado, distante.resultado)
  assert.deepEqual(acompanhada.saldo, distante.saldo)
  const esperado = simular({ ...estado, saldo: abrindo.saldo }, 'mina')
  assert.equal(acompanhada.resultado.desfecho, esperado.desfecho)
  assert.equal(acompanhada.resultado.distancia, esperado.distancia)
  assert.deepEqual(acompanhada.resultado.espolio, esperado.espolio)
  assert.ok(esperado.goles > 0)
})

test('impasse no teto não dá vitória, prêmio ou nível', () => {
  const estado = partida()
  const batalha = { ...criarBatalhaDeBando(estado, 'onibus'), passo: LIMITE_PASSOS - 1, duracao: Infinity }
  const proxima = passoCombate(batalha)
  assert.equal(resumirCombate(proxima).desfecho, 'impasse')
  assert.equal(passoCombate(proxima), proxima)
  const encerrado = avancar({ ...estado, batalha }, 1)
  assert.equal(encerrado.resultado.desfecho, 'impasse')
  assert.ok(!encerrado.concluidas.onibus)
  assert.deepEqual(encerrado.bando, estado.bando)
  assert.deepEqual(encerrado.resultado.premio, {})
})

test('solo preserva desfechos, goles e margem de quatro PV frente ao motor anterior', () => {
  // Referência do motor anterior no nível 1, cidade Marelia, segundo zero e 30 cervejas.
  const referencias = {
    onibus: [true, 15, 0], cais: [true, 12, 0], porto: [true, 18, 3], ilha: [false, 0, 3],
    becos: [true, 15, 0], ferrovia: [true, 18, 3], telhados: [true, 16, 3],
    mina: [true, 5, 3], geleira: [false, 0, 3],
  }
  // Rotas cujo chefe mudou na campanha Marelia (Carvão, Michael, Fura-Bucho...) saem da comparação
  const iguais = ['onibus', 'ilha']
  for (const [rota, [venceu, vida, goles]] of Object.entries(referencias).filter(([r]) => iguais.includes(r))) {
    const resultado = simular(partida(), rota, 1)
    assert.equal(resultado.venceu, venceu, rota)
    assert.equal(resultado.goles, goles, rota)
    assert.ok(Math.abs(resultado.vida * 25 - vida) <= 4, rota)
  }
})

test('perigo varia com nível, formação e cerveja restante após pagar a rota', () => {
  const solo = partida()
  const trio = partida(3)
  // Relações (os números exatos mudam com o balanceamento da curva)
  assert.ok(perigo(solo, 'becos', 10) >= perigo(solo, 'becos', 1))
  assert.ok(perigo(trio, 'becos', 4) < perigo(solo, 'becos', 4))
  const semGoles = { ...solo, saldo: { ...solo.saldo, cerveja: ROTAS.becos.custo.cerveja } }
  assert.ok(perigo(semGoles, 'becos', 3) >= perigo(solo, 'becos', 3))
})

test('8h de ausência com 3 rotas e 3 membros em menos de 1,5 s', t => {
  let estado = partida(3, 26)
  estado = packEquipamento(estado, 'jack', 'guardaChuva', 'fedora', null, 'patua')
  estado = packEquipamento(estado, 'kim', 'socoIngles', null, 'sobretudo', 'mochila')
  estado = packEquipamento(estado, 'nina', null, null, 'capa', 'lanterna')
  estado.saldo.cerveja = 20000
  estado.concluidas = { onibus: 1, becos: 1, boteco: 1, feira: 1 }
  estado.nivelEscolhido = { becos: 3 }
  const rotas = ['onibus', 'becos', 'feira']
  for (const rota of rotas) estado = reduzir(estado, { tipo: 'auto', id: rota })

  const inicio = performance.now()
  const final = avancar(estado, 8 * 60 * 60)
  const duracao = performance.now() - inicio
  t.diagnostic(`${duracao.toFixed(1)} ms · ${rotas.map(rota => `${rota}: ${final.concluidas[rota] - 1}`).join(' · ')}`)
  assert.ok(duracao < 1500)
  assert.equal(final.segundos, 28800)
  assert.equal(final.bando.party.length, 3)
  for (const rota of rotas) {
    assert.ok(final.concluidas[rota] > 100, rota)
    assert.ok(final.rotas[rota].auto, rota)
  }
})
