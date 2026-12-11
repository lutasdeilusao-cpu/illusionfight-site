import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarLocaleTama, resolverLocaleTama } from '../engine/tamaLocale.js'

test('reconhece idiomas do Android e variantes chinesas', () => {
  for (const [input, expected] of [
    ['pt-BR', 'pt'],
    ['ja-JP', 'ja'],
    ['ko-KR', 'ko'],
    ['zh-CN', 'zh-Hans'],
    ['zh-SG', 'zh-Hans'],
    ['zh-TW', 'zh-Hant'],
    ['zh-HK', 'zh-Hant'],
    ['zh-Hans-CN', 'zh-Hans'],
    ['zh-Hant-TW', 'zh-Hant'],
  ]) {
    assert.equal(normalizarLocaleTama(input), expected, input)
  }
})

test('desconhecidos retornam null', () => {
  assert.equal(normalizarLocaleTama('fr-FR'), null)
  assert.equal(normalizarLocaleTama(''), null)
  assert.equal(normalizarLocaleTama(null), null)
})

test('preferência do jogo vence o locale detectado; senão usa o locale suportado', () => {
  assert.equal(resolverLocaleTama('zh-CN', 'ja'), 'ja')
  assert.equal(resolverLocaleTama('zh-Hant', null), 'zh-Hant')
  assert.equal(resolverLocaleTama('fr-FR', null), 'en')
})
