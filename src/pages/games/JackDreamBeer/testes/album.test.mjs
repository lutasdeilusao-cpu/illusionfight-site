import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  ALBUM, CONFRONTOS_ALBUM, DESCRICOES_ALBUM, ESPOLIO_ALBUM, MARCOS_ALBUM,
  ROTAS_ALBUM, TEXTOS_ALBUM, TRECHOS_ALBUM, rotaAlbumLiberada,
} from '../album.js'
import { CONFRONTOS, TRECHOS, nivelMinimoDaRota } from '../combate.js'
import { TRILHA, novaPartida } from '../engine.js'
import { MASMORRAS } from '../masmorras.js'
import { CIDADES, ESPOLIOS, ESPOLIO_DO_RIVAL, IDS_CIDADES, LOCAIS_DAS_ROTAS, ROTAS as ROTAS_MUNDO } from '../world.js'

const FAIXAS = [
  ['vigia', 1101, 1121], ['vapor', 1201, 1221], ['gerente', 1301, 1322],
  ['cobrador', 1401, 1414], ['general', 1451, 1464],
]
const IDS = FAIXAS.flatMap(([, inicio, fim]) =>
  Array.from({ length: fim - inicio + 1 }, (_, indice) => inicio + indice))
const ROTAS = Object.keys(ROTAS_ALBUM)
const FICHAS = Object.values(ALBUM)
const RIVAIS = IDS.map(id => `g${id}`)

function conferirTrio(traducoes, chave) {
  assert.ok(Array.isArray(traducoes) && traducoes.length === 3, chave)
  for (const [indice, idioma] of ['pt', 'en', 'es'].entries()) {
    const texto = traducoes[indice]
    assert.ok(typeof texto === 'string' && texto.trim(), `${chave} em ${idioma}`)
  }
}

test('o álbum tem os 92 IDs do Gangues, nos bairros e cargos canônicos', () => {
  const arquivo = new URL('../../Gangues/data/gangues-enemies.json', import.meta.url)
  const catalogo = new Map(JSON.parse(readFileSync(arquivo, 'utf8')).map(ficha => [ficha.id, ficha]))

  assert.equal(Object.keys(ALBUM).length, 92)
  assert.deepEqual(Object.keys(ALBUM).map(Number), IDS)
  for (const [cargo, inicio, fim] of FAIXAS) {
    for (let id = inicio; id <= fim; id++) {
      const ficha = ALBUM[id]
      const { weapon, album } = catalogo.get(id)
      assert.equal(ficha.bairro, IDS_CIDADES[album.territorioId - 1], String(id))
      assert.equal(ficha.cargo, cargo, String(id))
      if (weapon === null) assert.equal(ficha.arma, null, String(id))
      else assert.ok(ficha.arma?.trim(), String(id))
      assert.ok(ESPOLIOS.includes(ficha.espolio), String(id))
      assert.equal(ESPOLIO_ALBUM[`g${id}`], ficha.espolio, String(id))
      assert.equal(ESPOLIO_DO_RIVAL[`g${id}`], ficha.espolio, String(id))
    }
  }
  assert.deepEqual(Object.keys(ESPOLIO_ALBUM).sort(), RIVAIS)
})

test('os bairros têm ponto, boca e cobrança em locais válidos e de dificuldade crescente', () => {
  assert.equal(ROTAS.length, 21)
  for (const bairro of IDS_CIDADES) {
    const prefixos = ['ponto', 'boca', 'cobranca']
    const sufixo = bairro[0].toUpperCase() + bairro.slice(1)
    const ids = ROTAS.filter(id => ROTAS_ALBUM[id].bairro === bairro)
    assert.deepEqual(ids.sort(), prefixos.map(prefixo => prefixo + sufixo).sort())

    let anterior = 0
    for (const prefixo of prefixos) {
      const id = prefixo + sufixo
      const { local, degrau, duracao, premio, custo } = ROTAS_ALBUM[id]
      assert.ok(CIDADES[bairro].locais.includes(local), `${id}: local ${local}`)
      assert.ok(degrau > anterior, `${id}: degrau ${degrau}`)
      assert.ok(Number.isInteger(duracao) && duracao > 0, `${id}: duração`)
      assert.ok(Object.keys(premio).length > 0, `${id}: prêmio`)
      for (const valor of [...Object.values(premio), ...Object.values(custo)]) {
        assert.ok(Number.isInteger(valor) && valor > 0, `${id}: prêmio ou custo`)
      }
      anterior = degrau
    }
  }
})

test('cada requisito aponta para uma luta existente e o desbloqueio respeita nível e chefe', () => {
  const trilha = TRILHA.filter(rota => Object.hasOwn(CONFRONTOS, rota))
  const rotasValidas = new Set([...trilha, ...Object.keys(MASMORRAS), ...ROTAS])

  for (const [id, { degrau, requisito: { rota, nivelMin, chefe } }] of Object.entries(ROTAS_ALBUM)) {
    assert.ok(rotasValidas.has(rota), `${id}: rota exigida ${rota}`)
    assert.equal(nivelMinimoDaRota(id), nivelMin, id)
    if (Object.hasOwn(ROTAS_ALBUM, rota)) assert.ok(ROTAS_ALBUM[rota].degrau < degrau, id)
    if (chefe) assert.ok(trilha.includes(chefe), `${id}: chefe exigido ${chefe}`)

    const estado = novaPartida()
    estado.bando.membros.jack.nivel = nivelMin
    assert.equal(rotaAlbumLiberada(estado, id), false, id)
    estado.concluidas[rota] = 1
    if (chefe) {
      assert.equal(rotaAlbumLiberada(estado, id), false, id)
      estado.concluidas[chefe] = 1
    }
    assert.equal(rotaAlbumLiberada(estado, id), true, id)
    estado.bando.membros.jack.nivel--
    assert.equal(rotaAlbumLiberada(estado, id), false, id)
  }

  for (const [id, chefe] of [['bocaPista', 'telhados'], ['cobrancaPista', 'escadaria']]) {
    assert.equal(ROTAS_ALBUM[id].requisito.chefe, chefe)
  }
  assert.equal(rotaAlbumLiberada({}, 'rotaInexistente'), false)
})

test('as etapas de cada rota cobrem o álbum e cada general é o chefe de uma única rota', () => {
  const encontrados = new Set()
  const generaisChefes = []
  assert.deepEqual(Object.keys(CONFRONTOS_ALBUM).sort(), [...ROTAS].sort())

  for (const [id, rota] of Object.entries(CONFRONTOS_ALBUM)) {
    const [primeiro] = rota
    if (id === 'pontoPista' || id === 'pontoFeira') assert.ok(['rato', 'gatoBeco'].includes(primeiro.rival))
    const encontros = rota.filter(({ rival }) => rival.startsWith('g') && /^g\d+$/.test(rival))
    assert.equal(encontros.length, 5, id)
    assert.equal(CONFRONTOS[id], rota)
    assert.equal(TRECHOS[id], TRECHOS_ALBUM[id])
    assert.equal(ROTAS_MUNDO[id], ROTAS_ALBUM[id])
    assert.ok(LOCAIS_DAS_ROTAS[ROTAS_ALBUM[id].local].includes(id))
    const cargos = []
    let anterior = 0
    for (const [etapa, { rival, inicio, vida, dano, escala }] of encontros.entries()) {
      assert.match(rival, /^g\d{4}$/)
      const ficha = ALBUM[Number(rival.slice(1))]
      assert.equal(ficha?.bairro, ROTAS_ALBUM[id].bairro, `${id}: ${rival}`)
      assert.ok(inicio > anterior && inicio < 100, `${id}: início`)
      assert.ok(Number.isInteger(vida) && vida > 0 && Number.isInteger(dano) && dano > 0, `${id}: atributos`)
      assert.ok(escala >= .8 && escala <= 1, `${id}: escala`)
      if (ficha.cargo === 'general') {
        assert.equal(etapa, 4, `${id}: general fora da última etapa`)
        generaisChefes.push(rival)
      }
      anterior = inicio
      encontrados.add(rival)
      cargos.push(ficha.cargo)
    }

    if (id.startsWith('ponto')) {
      assert.deepEqual(cargos.sort(), ['vapor', 'vapor', 'vigia', 'vigia', 'vigia'], id)
    } else {
      const chefe = encontros.at(-1)
      assert.equal(cargos.at(-1), 'general', id)
      assert.ok(encontros.slice(0, -1).every(({ vida, dano }) => vida < chefe.vida && dano < chefe.dano), id)
      if (id.startsWith('boca')) assert.ok(cargos.slice(0, -1).every(cargo => cargo === 'gerente'), id)
      else assert.deepEqual(new Set(cargos.slice(0, -1)), new Set(['vapor', 'cobrador']), id)
    }
  }

  assert.deepEqual([...encontrados].sort(), RIVAIS)
  const generaisDoAlbum = IDS.filter(id => ALBUM[id].cargo === 'general').map(id => `g${id}`)
  assert.deepEqual(generaisChefes.sort(), generaisDoAlbum)
})

test('rotas, trechos e rivais têm nome e descrição em português, inglês e espanhol', () => {
  const chaves = new Set([...ROTAS, ...RIVAIS])
  assert.deepEqual(Object.keys(TRECHOS_ALBUM).sort(), [...ROTAS].sort())
  for (const [id, trechos] of Object.entries(TRECHOS_ALBUM)) {
    assert.deepEqual(trechos.map(({ inicio }) => inicio), [0, 33, 66], id)
    for (const [indice, { nome, arte }] of trechos.entries()) {
      assert.equal(arte, `via-${id}-${indice + 1}`, id)
      assert.ok(nome && !chaves.has(nome), `${id}: chave de trecho repetida ou vazia`)
      chaves.add(nome)
    }
  }

  for (const catalogo of [TEXTOS_ALBUM, DESCRICOES_ALBUM]) {
    assert.deepEqual(Object.keys(catalogo).sort(), [...chaves].sort())
    for (const chave of chaves) conferirTrio(catalogo[chave], chave)
  }
  for (const id of IDS) {
    assert.deepEqual(ALBUM[id].nome, TEXTOS_ALBUM[`g${id}`], `g${id}: nome`)
    assert.deepEqual(ALBUM[id].lore, DESCRICOES_ALBUM[`g${id}`], `g${id}: lore`)
  }
})

test('os marcos premiam a coleção por total, bairro e cargo', () => {
  const ids = new Set(MARCOS_ALBUM.map(({ id }) => id))
  const gerais = MARCOS_ALBUM.filter(({ bairro, cargo }) => !bairro && !cargo)
  assert.equal(ids.size, 16)
  assert.equal(ids.size, MARCOS_ALBUM.length)
  assert.deepEqual(gerais.map(({ total }) => total), [10, 25, 50, 92])

  for (const [campo, valores] of [['bairro', IDS_CIDADES], ['cargo', FAIXAS.map(([cargo]) => cargo)]]) {
    for (const valor of valores) {
      const marcos = MARCOS_ALBUM.filter(marco => marco[campo] === valor)
      assert.equal(marcos.length, 1, valor)
      assert.equal(marcos[0].total, FICHAS.filter(ficha => ficha[campo] === valor).length, valor)
    }
  }
  for (const { id, premio } of MARCOS_ALBUM) {
    assert.ok(Object.values(premio).length > 0, id)
    assert.ok(Object.values(premio).every(valor => Number.isInteger(valor) && valor > 0), id)
  }
})
