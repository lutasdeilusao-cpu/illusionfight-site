import test from 'node:test'
import assert from 'node:assert/strict'
import { recuperarRascunho } from '../recuperacaoSave.js'

const versao = 8
const rascunho = {
  idBase: 'base',
  idEmTransito: 'autosave',
  dados: { revision: 5, schema_version: versao, state: { segundos: 120, idGravacao: 'saida' } },
}

test('recupera o progresso da aba se o PATCH de saída estiver pendente ou cancelado', () => {
  const remoto = { revision: 4, state: { segundos: 100, idGravacao: 'base' } }
  assert.deepEqual(recuperarRascunho(remoto, rascunho, versao), { ...rascunho.dados, revision: 4 })
})

test('recupera mesmo quando o autosave anterior vence a disputa com o PATCH de saída', () => {
  const remoto = { revision: 5, state: { segundos: 110, idGravacao: 'autosave' } }
  assert.deepEqual(recuperarRascunho(remoto, rascunho, versao), rascunho.dados)
})

test('mantém o save remoto ao encontrar a própria saída aceita, outro escritor ou slot apagado', () => {
  const outros = [
    null,
    { revision: 4, state: { idGravacao: 'slot-recriado' } },
    { revision: 5, state: { idGravacao: 'outra-aba' } },
    { revision: 5, state: { idGravacao: 'saida' } },
    { revision: 6, state: { idGravacao: 'autosave' } },
  ]
  for (const remoto of outros) assert.equal(recuperarRascunho(remoto, rascunho, versao), remoto)
})
