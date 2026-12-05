import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import test from 'node:test'
import { CONFRONTOS, DEGRAU, nivelMinimoDaRota } from '../combate.js'
import { TRILHA, novaPartida } from '../engine.js'
import {
  CONFRONTOS_MASMORRAS, DESCRICOES_MASMORRAS, ESPOLIO_MASMORRAS, MASMORRAS,
  TEXTOS_MASMORRAS, TRECHOS_MASMORRAS, masmorraLiberada,
} from '../masmorras.js'
import { CIDADES, ESPOLIOS, ESPOLIO_DO_RIVAL, LOCAIS_DAS_ROTAS } from '../world.js'

test('cada bairro tem duas masmorras em locais válidos e requisitos da própria trilha', () => {
  const degrausDaTrilha = TRILHA.filter(rota => Object.hasOwn(CONFRONTOS, rota)).map(rota => DEGRAU[rota])
  const porBairro = Object.fromEntries(Object.keys(CIDADES).map(bairro => [bairro, []]))

  for (const [id, { bairro, local, requisito, degrau }] of Object.entries(MASMORRAS)) {
    assert.ok(CIDADES[bairro]?.locais.includes(local), `${id}: local ${local} ausente no bairro ${bairro}`)
    assert.ok(Object.hasOwn(CONFRONTOS, requisito.rota), `${id}: confronto ausente em ${requisito.rota}`)
    assert.ok(TRILHA.includes(requisito.rota), `${id}: ${requisito.rota} não está na trilha`)
    assert.ok(CIDADES[bairro].locais.some(lugar => LOCAIS_DAS_ROTAS[lugar]?.includes(requisito.rota)),
      `${id}: ${requisito.rota} não pertence a ${bairro}`)
    assert.ok(degrausDaTrilha.some((anterior, indice) => anterior < degrau && degrau < degrausDaTrilha[indice + 1]),
      `${id}: degrau ${degrau} fora dos intervalos da trilha`)
    assert.equal(nivelMinimoDaRota(id), requisito.nivelMin)
    porBairro[bairro].push(requisito.nivelMin)
  }

  assert.equal(Object.keys(MASMORRAS).length, 14)
  for (const bairro of Object.keys(CIDADES)) {
    const [primeiro, segundo] = porBairro[bairro]
    assert.equal(porBairro[bairro].length, 2, bairro)
    assert.ok(primeiro < segundo, bairro)
  }
})

test('cada masmorra tem cinco encontros com arte e o chefe na última etapa', () => {
  const artes = new Set(readdirSync(new URL('../arte/', import.meta.url)))
  const chefes = {
    bueiros: 'guardaMargem', fundosAlfaiataria: 'agiota', trapiche: 'capanga', antenaRadio: 'vigia',
    valao: 'contrabandista', patioCarga: 'sentinela', pensaoLotada: 'capanga', xadrez: 'guardaFreio',
    cemiterio: 'corujao', mirante: 'custodioTorre', cassino: 'agiota', mansoes: 'rainhaGeada',
    adega: 'andre', terraco: 'custodioTorre',
  }

  assert.deepEqual(Object.keys(CONFRONTOS_MASMORRAS).sort(), Object.keys(MASMORRAS).sort())
  for (const [id, encontros] of Object.entries(CONFRONTOS_MASMORRAS)) {
    assert.equal(encontros.length, 5, id)
    assert.equal(encontros.at(-1).rival, chefes[id], id)
    let anterior = 0
    for (const { rival, inicio, vida, dano, escala } of encontros) {
      assert.ok(artes.has(`rival-${rival}.webp`), `${id}: rival-${rival}.webp ausente`)
      assert.ok(inicio > anterior && inicio < 100, `${id}: posição inválida de ${rival}`)
      assert.ok(Number.isInteger(vida) && vida > 0 && Number.isInteger(dano) && dano > 0, `${id}: atributos de ${rival}`)
      assert.ok(escala > 0 && escala <= 1, `${id}: escala de ${rival}`)
      anterior = inicio
    }
  }
})

test('cada masmorra tem três trechos com arte nomeada e textos em português, inglês e espanhol', () => {
  const chaves = new Set(Object.keys(MASMORRAS))
  assert.deepEqual(Object.keys(TRECHOS_MASMORRAS).sort(), [...chaves].sort())

  for (const [id, trechos] of Object.entries(TRECHOS_MASMORRAS)) {
    assert.deepEqual(trechos.map(trecho => trecho.inicio), [0, 33, 66], id)
    for (const [indice, { nome, arte }] of trechos.entries()) {
      assert.equal(arte, `via-${id}-${indice + 1}`, nome)
      assert.ok(nome && !chaves.has(nome), `${id}: chave de trecho vazia ou repetida`)
      chaves.add(nome)
    }
  }

  for (const [tipo, catalogo] of [['nome', TEXTOS_MASMORRAS], ['descrição', DESCRICOES_MASMORRAS]]) {
    assert.deepEqual(Object.keys(catalogo).sort(), [...chaves].sort(), tipo)
    for (const chave of chaves) {
      const traducoes = catalogo[chave]
      assert.ok(Array.isArray(traducoes) && traducoes.length === 3, `${chave}: ${tipo}`)
      for (const [indice, idioma] of ['pt', 'en', 'es'].entries()) {
        assert.ok(typeof traducoes[indice] === 'string' && traducoes[indice].trim(), `${chave}: ${tipo} em ${idioma}`)
      }
    }
  }
})

test('os espólios das masmorras complementam o catálogo de rivais', () => {
  const rivais = new Set(Object.values(CONFRONTOS_MASMORRAS).flatMap(encontros => encontros.map(({ rival }) => rival)))
  for (const rival of Object.keys(ESPOLIO_MASMORRAS)) assert.ok(rivais.has(rival), rival)
  for (const rival of rivais) {
    assert.ok(ESPOLIOS.includes(ESPOLIO_MASMORRAS[rival] ?? ESPOLIO_DO_RIVAL[rival]), rival)
  }
})

test('a liberação pede nível do bando e uma volta completa na rota exigida', () => {
  for (const [id, { requisito: { rota, nivelMin } }] of Object.entries(MASMORRAS)) {
    const estado = novaPartida()
    estado.bando.membros.jack.nivel = nivelMin
    assert.equal(masmorraLiberada(estado, id), false, id)
    estado.concluidas[rota] = 1
    assert.equal(masmorraLiberada(estado, id), true, id)
    estado.bando.membros.jack.nivel--
    assert.equal(masmorraLiberada(estado, id), false, id)
  }
  assert.equal(masmorraLiberada({}, 'desconhecida'), false)
})
