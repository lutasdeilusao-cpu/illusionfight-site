import assert from 'node:assert/strict'
import test from 'node:test'
import { avancar, bloqueioLocal, limiteEstoqueCura, migrarEstadoJack, novaPartida, perigo, recrutarPorMarco, reduzir, simular,
  VERSAO_SAVE, ESPERA_DICA, precisaDeDica, tarefaAtual } from '../engine.js'
import { atributosMembro, donoDoItem, podeEquipar, recrutarMembro } from '../bando.js'
import { ALBUM } from '../album.js'
import { CONFRONTOS, criarBatalhaDeBando, filaDeTurnos, LIMITE_PASSOS, nivelAberto, passoCombate, resumirCombate, SEGUNDOS_POR_PASSO } from '../combate.js'
import { ITENS_CURA, LOJA_CURA, ROTAS } from '../world.js'
import { DIA } from '../tempo.js'
import { marcasDoPalco } from '../palco.js'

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
  const estado = partida(quantidade)
  const { rota = 'onibus', etapa = 0, ...opcoes } = campos
  const distancia = CONFRONTOS[rota][etapa].inicio
  let batalha = criarBatalhaDeBando(estado, rota, { anterior: { etapa, distancia, ...opcoes } })
  batalha = passoCombate({
    ...batalha,
    combatentes: batalha.combatentes.map(membro => ({ ...membro, ...porMembro[membro.id] })),
  })
  batalha = passoCombate(batalha)
  return { ...batalha, inimigos: batalha.inimigos.map(inimigo => ({ ...inimigo, vida: 1000, vidaMax: 1000 })) }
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
  pronto.bando.membros.jack.nivel = 5
  pronto.curaAuto = true
  pronto.estoqueCura.cafe = limiteEstoqueCura(pronto, 'cafe')
  const becos = fecharRota(pronto, 'becos')
  assert.deepEqual(becos.bando.party, ['kim', 'jack'])
  assert.equal(becos.bando.membros.kim.visual, 'diabo')
  const vila = { ...reduzir(becos, { tipo: 'resultado' }), cidade: 'vila', local: 'conjunto' }
  vila.bando.membros.jack.nivel = 17
  vila.saldo.escura = 8
  const delegacia = reduzir(vila, { tipo: 'abrirAcessoCerveja', id: 'delegacia' })
  const nina = reduzir(delegacia, { tipo: 'interagir' })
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
  while (filaDeTurnos(batalha)[0].turno <= 36) {
    batalha = passoCombate(batalha)
    criticosNina.push(...batalha.ultimo.golpes.filter(golpe => golpe.atacante === 'nina' && golpe.critico)
      .map(golpe => golpe.dano))
  }
  assert.deepEqual(batalha.combatentes.map(m => m.golpes), [4, 6, 9])
  assert.deepEqual(criticosNina, [12, 12])

  const antes = emLuta(2, { kim: { vida: 13, proximoTurno: 1 } })
  assert.equal(passoCombate(antes).ultimo.dano, 11)
  assert.equal(passoCombate(emLuta(2, { kim: { vida: 14, proximoTurno: 1 } })).ultimo.dano, 7)
})

test('cada encontro cria um rival do mesmo bairro por membro vivo, com o chefe contra o mais forte', () => {
  for (let n = 1; n <= 3; n++) {
    const batalha = emLuta(n, {}, { rota: 'conjunto', etapa: CONFRONTOS.conjunto.length - 1 })
    assert.equal(batalha.inimigos.length, n)
    assert.equal(batalha.inimigos[0].rival, 'duarte')
    assert.equal(batalha.inimigos[0].alvo, n > 1 ? 'kim' : 'jack')
    assert.equal(new Set(batalha.inimigos.map(inimigo => inimigo.rival)).size, n)
    for (const [i, inimigo] of batalha.inimigos.entries()) {
      const membro = batalha.combatentes.find(membro => membro.id === inimigo.alvo)
      assert.equal(membro.faixa, inimigo.faixa)
      assert.equal(membro.alvo, inimigo.id)
      if (i > 0) {
        assert.equal(ALBUM[inimigo.rival.slice(1)].bairro, 'vila')
        assert.ok(inimigo.dano < batalha.inimigos[0].dano)
      }
    }
  }
  const abatido = emLuta(3, { nina: { ko: true, vida: 0 } })
  assert.equal(abatido.inimigos.length, 2)
  assert.ok(abatido.inimigos.every(inimigo => inimigo.alvo !== 'nina'))
})

test('dano e defesa são individuais quando três pares agem no mesmo instante', () => {
  const batalha = emLuta(3, {
    jack: { ataque: 13, defesa: 2, proximoTurno: 1 },
    kim: { ataque: 17, defesa: 4, proximoTurno: 1 },
    nina: { ataque: 23, defesa: 6, proximoTurno: 1, golpes: 3 },
  })
  batalha.inimigos = batalha.inimigos.map(inimigo => ({ ...inimigo, dano: 10, proximoTurno: 1 }))
  const proxima = passoCombate(batalha)
  assert.deepEqual(proxima.ultimo.golpes.map(({ dano }) => dano), [17, 13, 46, 6, 8, 4])
  for (const membro of proxima.combatentes) {
    const antes = batalha.combatentes.find(aliado => aliado.id === membro.id)
    const rival = proxima.inimigos.find(inimigo => inimigo.alvo === membro.id)
    assert.equal(membro.vida, antes.vida - (10 - membro.defesa))
    assert.equal(rival.vida, 1000 - membro.ataque * (membro.id === 'nina' ? 2 : 1))
  }
})

test('quem derruba seu rival ajuda o aliado e a etapa só acaba quando cai o último inimigo', () => {
  let batalha = emLuta(2, { kim: { proximoTurno: 1 }, jack: { proximoTurno: 3 } })
  batalha.inimigos[0].vida = 1
  batalha = passoCombate(batalha)
  assert.equal(batalha.inimigos[0].vida, 0)
  assert.equal(batalha.etapa, 0)
  assert.equal(batalha.ultimo.derrotado, false)
  assert.equal(batalha.combatentes[0].alvo, batalha.inimigos[1].id)

  batalha.inimigos[1] = { ...batalha.inimigos[1], vida: 1, proximoTurno: 100 }
  batalha.combatentes[1] = { ...batalha.combatentes[1], proximoTurno: 12 }
  batalha = passoCombate(batalha)
  assert.deepEqual(batalha.ultimo.golpes.map(({ atacante, alvo, faixa }) => [atacante, alvo, faixa]), [
    ['kim', batalha.inimigos[1].id, 'meio'],
  ])
  assert.equal(batalha.etapa, 1)
  assert.equal(batalha.ultimo.derrotado, true)
})

test('inimigos mudam de alvo após o nocaute e só vencem quando cai o último membro', () => {
  let batalha = emLuta(3, { kim: { vida: 1 }, jack: { vida: 1 }, nina: { vida: 1 } })
  batalha = passoCombate(passoCombate(batalha))
  assert.equal(batalha.combatentes[0].ko, true)
  assert.equal(batalha.inimigos[0].alvo, 'jack')
  assert.equal(batalha.inimigos[0].faixa, 'meio')
  assert.equal(resumirCombate(batalha).desfecho, null)
  while (!resumirCombate(batalha).desfecho) batalha = passoCombate(batalha)
  assert.ok(batalha.combatentes.every(membro => membro.ko))
  assert.equal(resumirCombate(batalha).desfecho, 'derrota')
  assert.equal(passoCombate(batalha), batalha)
})

test('Carvão barra o nível 3 com estoque cheio e cede depois do treino', () => {
  const estado = { ...partida(1, 3), curaAuto: true }
  estado.concluidas.onibus = 1
  estado.estoqueCura.cafe = limiteEstoqueCura(estado, 'cafe')
  assert.equal(nivelAberto(estado, 'becos'), 1)
  const primeira = fecharRota(estado, 'becos')
  assert.equal(primeira.resultado.desfecho, 'derrota')
  assert.equal(primeira.resultado.distancia, CONFRONTOS.becos.at(-1).inicio)
  assert.equal(primeira.concluidas.becos, undefined)
  assert.equal(primeira.bando.membros.jack.xp, 0)
  const comPatua = packEquipamento(estado, 'jack', null, null, null, 'patua')
  comPatua.bando.membros.jack.melhorias = {}
  assert.equal(simular(comPatua, 'becos', 1).venceu, false)

  let treino = reduzir(primeira, { tipo: 'resultado' })
  for (let i = 0; i < 500 && treino.bando.membros.jack.nivel < 5; i++) {
    treino = avancar(treino, 20 * atributosMembro(treino, 'jack').vida)
    treino = fecharRota(treino, 'onibus')
    treino = reduzir(treino, { tipo: 'resultado' })
  }
  assert.equal(treino.bando.membros.jack.nivel, 5)
  treino = reduzir(treino, { tipo: 'local', id: LOJA_CURA })
  while (treino.estoqueCura.cafe < limiteEstoqueCura(treino, 'cafe')) {
    const compra = reduzir(treino, { tipo: 'comprar', id: 'cafe' })
    assert.ok(compra.estoqueCura.cafe > treino.estoqueCura.cafe)
    treino = compra
  }
  treino = avancar(treino, 20 * atributosMembro(treino, 'jack').vida)
  assert.equal(fecharRota(treino, 'becos').resultado.desfecho, 'vitoria')
})

test('Camarote e Ilha indicam o requisito de entrada no mapa', () => {
  const estado = partida(3, 42)
  assert.deepEqual(bloqueioLocal(estado, 'camarote'), { chave: 'bloqueioVitoria', alvo: 'portaAco' })
  assert.deepEqual(bloqueioLocal(estado, 'ilha'), { chave: 'bloqueioVitoria', alvo: 'festa' })
  estado.concluidas.portaAco = 1
  assert.deepEqual(bloqueioLocal(estado, 'camarote'), { chave: 'bloqueioNivel', nivel: 43 })
  estado.bando.membros.jack.nivel = 50
  estado.concluidas.festa = 1
  assert.equal(bloqueioLocal(estado, 'camarote'), null)
  assert.equal(bloqueioLocal(estado, 'ilha'), null)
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
  const politica = { estoque: { cafe: 3 }, curaAuto: true }
  const primeiraCura = passoCombate(feridos, politica)
  const segundaCura = passoCombate(primeiraCura, politica)
  assert.equal(segundaCura.esperaCombo, 2)
  assert.equal(passoCombate(segundaCura, politica).ultimo.combo, true)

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
  let batalha = criarBatalhaDeBando(estado, 'onibus', { nivel: 8 })
  let houveComboTriplo = false
  while (!resumirCombate(batalha).desfecho) {
    batalha = passoCombate(batalha)
    houveComboTriplo ||= batalha.ultimo?.participantes?.length === 3
  }
  assert.equal(houveComboTriplo, true)
  assert.equal(batalha.distancia, 100)
})

test('cura manual recupera só o alvo e debita um item, sem cobrar cerveja', () => {
  const batalha = emLuta(2, { jack: { vida: 5 }, kim: { vida: 20 } })
  const estado = { ...partida(2), batalha, segundos: batalha.proximo - 1, estoqueCura: { cafe: 1, caldo: 0, ressaca: 0 } }
  const comando = { tipo: 'cura', id: 'kim', extra: 'cafe', transacao: 1 }
  const semAlvo = reduzir(estado, { tipo: 'cura', extra: 'cafe' })
  assert.equal(semAlvo, estado)
  const enfileirado = reduzir(estado, comando)
  assert.equal(reduzir(enfileirado, comando), enfileirado)
  const curado = avancar(enfileirado, 1)
  assert.deepEqual(curado.batalha.ultimo.cura, { id: 'kim', item: 'cafe', cura: 9 })
  assert.deepEqual(curado.batalha.combatentes.map(membro => membro.vida), [29, 5])
  assert.equal(curado.batalha.passo, batalha.passo + 1)
  assert.equal(curado.estoqueCura.cafe, 0)
  assert.equal(curado.saldo.cerveja, estado.saldo.cerveja)
  assert.equal(reduzir(curado, { tipo: 'cura', id: 'kim', extra: 'cafe' }), curado)
})

test('balcão cobra por unidade, aplica níveis e aumenta o limite de estoque', () => {
  let estado = partida()
  estado.concluidas.onibus = 1
  estado.saldo.cerveja = 200
  const comprar = (e, id) => reduzir(e, { tipo: 'comprar', id })
  assert.equal(comprar(estado, 'cafe'), estado)
  estado = reduzir(estado, { tipo: 'local', id: LOJA_CURA })
  assert.equal(comprar(estado, 'caldo'), estado)
  assert.equal(comprar(estado, 'ressaca'), estado)
  for (let i = 0; i < 10; i++) estado = comprar(estado, 'cafe')
  assert.equal(comprar(estado, 'cafe'), estado)
  assert.equal(estado.estoqueCura.cafe, 10)
  assert.equal(estado.saldo.cerveja, 200 - 10 * ITENS_CURA.cafe.preco)
  estado.bando.membros.jack.nivel = 10
  estado = comprar(estado, 'caldo')
  assert.equal(estado.estoqueCura.caldo, 1)
  assert.equal(limiteEstoqueCura(estado, 'caldo'), 6)
  estado.bando.membros.jack.nivel = 11
  estado = comprar(estado, 'cafe')
  assert.equal(estado.estoqueCura.cafe, 11)
  estado.bando.membros.jack.nivel = 25
  estado.saldo.notas = 3 * ITENS_CURA.ressaca.preco
  for (let i = 0; i < 3; i++) estado = comprar(estado, 'ressaca')
  assert.equal(estado.estoqueCura.ressaca, 3)
  assert.equal(estado.saldo.notas, 0)
  assert.equal(comprar(estado, 'ressaca'), estado)
})

test('cura automática respeita o limite estrito, o botão e o item mais barato com estoque', () => {
  const entrada = emLuta(2, { jack: { vida: 30, vidaMax: 100 }, kim: { vida: 20 } })
  const estoque = { cafe: 1, caldo: 1, ressaca: 1 }
  assert.equal(passoCombate(entrada, { estoque, curaAuto: true }).ultimo.cura, null)
  const ferido = { ...entrada,
    combatentes: entrada.combatentes.map(membro => membro.id === 'jack' ? { ...membro, vida: 29 } : membro) }
  assert.equal(passoCombate(ferido, { estoque }).ultimo.cura, null)
  assert.equal(passoCombate(ferido, { curaAuto: true }).ultimo.cura, null)
  assert.deepEqual(passoCombate(ferido, { estoque, curaAuto: true }).ultimo.cura, { id: 'jack', item: 'cafe', cura: 25 })
  assert.deepEqual(passoCombate(ferido, { estoque: { ...estoque, cafe: 0 }, curaAuto: true }).ultimo.cura,
    { id: 'jack', item: 'caldo', cura: 50 })
})

test('ressaca reanima a meia vida e devolve um turno ao membro', () => {
  const entrada = emLuta(2, { kim: { vida: 0, ko: true }, jack: { vida: 10 } })
  const politica = { estoque: { cafe: 1, caldo: 1, ressaca: 1 } }
  const enviar = item => passoCombate(entrada, { ...politica, comando: { tipo: 'cura', id: 'kim', item } })
  for (const item of ['cafe', 'caldo']) {
    assert.equal(enviar(item).ultimo.cura, null)
  }
  const reanimado = enviar('ressaca')
  assert.deepEqual(reanimado.ultimo.cura, { id: 'kim', item: 'ressaca', cura: 17 })
  assert.equal(reanimado.combatentes[0].ko, false)
  assert.deepEqual(filaDeTurnos(reanimado).map(membro => membro.id), ['jack', 'kim'])
  assert.equal(reanimado.combatentes[1].vida, 10)
  assert.deepEqual(passoCombate(entrada, { ...politica, curaAuto: true }).ultimo.cura, reanimado.ultimo.cura)
  assert.equal(passoCombate(entrada, { ...politica, comando: { tipo: 'cura', id: 'jack', item: 'ressaca' } }).vida, 25)
})

test('a travessia conserva os ferimentos e só o bando se move na saída', () => {
  const estado = partida(3)
  const entrada = criarBatalhaDeBando(estado, 'becos', { anterior: { etapa: 2, distancia: 32, combatentes: [
    { id: 'kim', vida: 0 }, { id: 'jack', vida: 10 }, { id: 'nina', vida: 23 },
  ] } })
  const saindo = passoCombate(entrada)
  assert.equal(saindo.distancia, entrada.distancia)
  assert.equal(marcasDoPalco(saindo).saindo, true)
  assert.ok(marcasDoPalco(saindo).x > 100)
  assert.equal(marcasDoPalco(saindo).camera, marcasDoPalco(entrada).camera)
  const recuperado = passoCombate(saindo)
  assert.equal(recuperado.distancia, 33)
  assert.equal(marcasDoPalco(recuperado).saindo, false)
  assert.ok(marcasDoPalco(recuperado).x < 0)
  assert.deepEqual(recuperado.combatentes.map(membro => membro.vida), [0, 10, 23])
  assert.equal(recuperado.combatentes[0].ko, true)
  assert.deepEqual(passoCombate(recuperado).combatentes, recuperado.combatentes)
})

test('a próxima expedição mantém o dano e o descanso recupera vida aos poucos', () => {
  const saida = reduzir(partida(), { tipo: 'rota', id: 'onibus' })
  let emCurso = saida
  while (emCurso.batalha && emCurso.batalha.vida === saida.batalha.vida) emCurso = avancar(emCurso, 1)
  assert.ok(emCurso.batalha.vida < saida.batalha.vida)
  const vida = emCurso.batalha.vida
  const retirou = reduzir(emCurso, { tipo: 'retirada' })
  const naRua = reduzir(retirou, { tipo: 'resultado' })
  assert.equal(reduzir(naRua, { tipo: 'rota', id: 'onibus' }).batalha.vida, vida)
  assert.equal(reduzir(avancar(naRua, 20), { tipo: 'rota', id: 'onibus' }).batalha.vida, vida + 1)
})

test('a câmera só acompanha depois que Jack entra no quadro em cada trecho', () => {
  let batalha = criarBatalhaDeBando(partida(1, 49), 'onibus')
  const acompanhados = new Set()
  for (let i = 0; i < LIMITE_PASSOS; i++) {
    const anterior = marcasDoPalco(batalha)
    const proxima = passoCombate(batalha)
    if (proxima === batalha) break
    batalha = proxima
    const quadro = marcasDoPalco(batalha)
    if (quadro.trecho.transporte) continue
    if (quadro.trecho.inicio !== anterior.trecho.inicio) {
      assert.equal(quadro.camera, 0)
      assert.ok(quadro.x < 0)
    } else if (anterior.camera === 0 && quadro.camera > 0) {
      assert.ok(anterior.x >= 30)
      acompanhados.add(quadro.trecho.inicio)
    }
  }
  assert.equal(acompanhados.size, 3)
})

test('replay congelado é determinístico e igual na tela, fora dela e na simulação', () => {
  const estado = { ...partida(1, 49), cidade: 'morro', concluidas: { escadaria: 1 }, nivelEscolhido: { mina: 4 },
    curaAuto: true, estoqueCura: { cafe: 10, caldo: 6, ressaca: 3 } }
  const abrindo = reduzir(estado, { tipo: 'rota', id: 'mina' })
  const original = JSON.stringify(abrindo.batalha)
  for (const membro of abrindo.batalha.combatentes) Object.freeze(membro)
  Object.freeze(abrindo.batalha.combatentes)
  Object.freeze(abrindo.batalha)
  const politica = { estoque: estado.estoqueCura, curaAuto: estado.curaAuto }
  assert.deepEqual(passoCombate(abrindo.batalha, politica), passoCombate(abrindo.batalha, politica))
  assert.equal(JSON.stringify(abrindo.batalha), original)

  const acompanhada = avancar(abrindo, 500)
  const distante = avancar(reduzir(abrindo, { tipo: 'tela', id: 'mapa' }), 500)
  assert.deepEqual(acompanhada.resultado, distante.resultado)
  assert.deepEqual(acompanhada.saldo, distante.saldo)
  assert.deepEqual(acompanhada.estoqueCura, distante.estoqueCura)
  const esperado = simular({ ...estado, saldo: abrindo.saldo }, 'mina')
  assert.equal(acompanhada.resultado.desfecho, esperado.desfecho)
  assert.equal(acompanhada.resultado.distancia, esperado.distancia)
  assert.deepEqual(acompanhada.resultado.espolio, esperado.espolio)
  assert.deepEqual(acompanhada.estoqueCura, esperado.estoqueCura)
})

test('a rota automática consome o estoque da partida conforme a opção de cura', () => {
  const estado = { ...partida(1, 5), concluidas: { onibus: 1, becos: 1 }, curaAuto: true,
    estoqueCura: { cafe: 10, caldo: 0, ressaca: 0 } }
  const automatica = reduzir(estado, { tipo: 'auto', id: 'becos' })
  const proximo = automatica.rotas.becos.proximo
  const simulado = simular({ ...automatica, segundos: proximo }, 'becos')
  assert.ok(simulado.curas > 0)
  const duracao = proximo - automatica.segundos
  assert.deepEqual(avancar(automatica, duracao).estoqueCura, simulado.estoqueCura)
  const desligada = reduzir(automatica, { tipo: 'curaAuto', id: false })
  assert.deepEqual(avancar(desligada, duracao).estoqueCura, estado.estoqueCura)
})

test('duas rotas automáticas mostram passos reais, continuam fora do palco e reiniciam ao premiar', () => {
  const estado = { ...partida(3, 26), concluidas: { onibus: 1, becos: 1 } }
  const onibus = reduzir(estado, { tipo: 'auto', id: 'onibus', extra: 'assistir' })
  const inicial = reduzir(onibus, { tipo: 'auto', id: 'becos' })
  assert.equal(inicial.tela, 'automaticas')
  const rotas = ['onibus', 'becos']
  let atual = avancar(inicial, SEGUNDOS_POR_PASSO)
  for (const id of rotas) {
    const atividade = inicial.rotas[id]
    const { batalha } = atual.rotas[id]
    let esperada = atividade.batalha
    assert.ok(batalha.passo > 0)
    for (let i = 0; i < batalha.passo; i++) esperada = passoCombate(esperada)
    assert.deepEqual(batalha, esperada)
    assert.ok(batalha.distancia > 0)
  }

  let viuChegada = false
  let viuGolpe = false
  atual = reduzir(atual, { tipo: 'tela', id: 'bolsa' })
  while (atual.segundos < inicial.rotas.becos.proximo) {
    atual = avancar(atual, 1)
    viuChegada ||= atual.rotas.becos.batalha.inimigos.some(inimigo => inimigo.vida > 0)
    viuGolpe ||= !!atual.rotas.becos.batalha.ultimo?.golpes.some(golpe => golpe.dano > 0)
  }
  assert.ok(viuChegada)
  assert.ok(viuGolpe)
  assert.equal(atual.tela, 'bolsa')
  const retomada = reduzir(atual, { tipo: 'tela', id: 'automaticas' })
  assert.deepEqual(retomada.rotas, avancar(inicial, atual.segundos).rotas)
  assert.equal(retomada.batalha, null)
  assert.equal(retomada.resultado, null)
  for (const id of rotas) {
    assert.equal(retomada.concluidas[id], 2)
    assert.equal(retomada.rotas[id].batalha.inicio, inicial.rotas[id].proximo)
    assert.equal(retomada.resultadosAuto[id].desfecho, 'vitoria')
    assert.ok(retomada.resultadosAuto[id].xp > 0)
    assert.ok(retomada.resultadosAuto[id].premio.cerveja > 0)
  }
})

test('o save com cronômetro retoma a travessia na posição atual sem cobrar outra saída', () => {
  const estado = { ...partida(1, 10), segundos: 18, concluidas: { onibus: 1 },
    rotas: { onibus: { auto: true, estado: 'andamento', inicio: 0, proximo: 36 } } }
  const salvo = migrarEstadoJack(estado, VERSAO_SAVE)
  assert.equal(salvo.segundos, 18)
  assert.deepEqual(salvo.saldo, estado.saldo)
  assert.ok(salvo.rotas.onibus.batalha.distancia > 0)
  assert.ok(salvo.rotas.onibus.batalha.distancia < 100)
  assert.deepEqual(migrarEstadoJack(JSON.parse(JSON.stringify(salvo)), VERSAO_SAVE).rotas, salvo.rotas)
  assert.equal(avancar(salvo, salvo.rotas.onibus.proximo - salvo.segundos).concluidas.onibus, 2)
})

test('impasse no teto não dá vitória, prêmio ou nível', () => {
  const estado = partida()
  const batalha = { ...criarBatalhaDeBando(estado, 'onibus'), passo: LIMITE_PASSOS - 1, duracao: Infinity }
  const proxima = passoCombate(batalha)
  assert.equal(resumirCombate(proxima).desfecho, 'impasse')
  assert.equal(passoCombate(proxima), proxima)
  const encerrado = avancar({ ...estado, batalha }, SEGUNDOS_POR_PASSO)
  assert.equal(encerrado.resultado.desfecho, 'impasse')
  assert.ok(!encerrado.concluidas.onibus)
  assert.deepEqual(encerrado.bando, estado.bando)
  assert.deepEqual(encerrado.resultado.premio, {})
})

test('a primeira viagem é vencível sem itens de cura, mas a Ilha exige treino', () => {
  assert.equal(simular(partida(), 'onibus', 1).venceu, true)
  assert.equal(simular(partida(), 'ilha', 1).venceu, false)
})

test('perigo varia com nível, formação e cura disponível', () => {
  const solo = partida()
  const trio = partida(3)
  // Relações (os números exatos mudam com o balanceamento da curva)
  assert.ok(perigo(solo, 'becos', 10) >= perigo(solo, 'becos', 1))
  assert.ok(perigo(trio, 'becos', 1) < perigo(solo, 'becos', 1))
  const treinado = partida(1, 5)
  const comCura = { ...treinado, curaAuto: true, estoqueCura: { cafe: 10, caldo: 0, ressaca: 0 } }
  assert.ok(perigo(comCura, 'becos', 1) < perigo(treinado, 'becos', 1))
  assert.equal(perigo({ ...comCura, saldo: { ...comCura.saldo, cerveja: 0 } }, 'becos', 1), perigo(comCura, 'becos', 1))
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

test('oferece dica depois de 48 h no mesmo objetivo e respeita o "agora não"', () => {
  let estado = reduzir({ ...novaPartida(), tela: 'mapa' }, { tipo: 'dica', id: 'marcar' })
  const alvo = tarefaAtual(estado)
  assert.deepEqual(estado.dica, { alvo, desde: 0, adiada: null })
  assert.strictEqual(reduzir(estado, { tipo: 'dica', id: 'marcar' }), estado)
  estado = { ...estado, segundos: ESPERA_DICA - 1 }
  assert.equal(precisaDeDica(estado), false)
  estado = { ...estado, segundos: ESPERA_DICA }
  assert.equal(precisaDeDica(estado), true)
  estado = reduzir(estado, { tipo: 'dica', id: 'adiar' })
  assert.equal(precisaDeDica(estado), false)
  assert.equal(precisaDeDica({ ...estado, segundos: 2 * ESPERA_DICA }), true)
  // objetivo novo zera a contagem
  const outro = { ...estado, flags: { ...estado.flags, bengala: true } }
  assert.notEqual(tarefaAtual(outro), alvo)
  assert.equal(precisaDeDica(outro), false)
  assert.equal(reduzir(outro, { tipo: 'dica', id: 'marcar' }).dica.desde, outro.segundos)
})
