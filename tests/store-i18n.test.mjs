import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { IDIOMAS_LOJA, idiomaChines, prefixo } from '../src/i18n/idiomasLoja.js'

const ler = (area, id) => JSON.parse(readFileSync(new URL(`../src/i18n/${area}/${id}.json`, import.meta.url)))
function mapa(obj, prefix = '', result = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix + key
    if (value && typeof value === 'object') mapa(value, path + '.', result)
    else {
      assert.ok(typeof value === 'string', path)
      result[path] = (value.match(/\{\{?\w+\}?\}|<\/?[a-z][^>]*>/gi) || []).sort()
    }
  }
  return result
}
for (const id of IDIOMAS_LOJA) {
  test('Loja, chaves e variáveis em ' + id, () => {
    const { store, ...extras } = ler('store', id)
    assert.deepEqual(mapa(store), mapa(ler('store', 'en').store))
    const core = ler('core', 'en')
    const compartilhadas = ['en','pt','es'].includes(id)
      ? { ...ler('core', id), ...ler('creators', id) } : extras
    const referencia = { ...core, ...ler('creators', 'en') }
    for (const grupo of ['site.login','site.cadastro','site.perfil','creators','institucional','footer','runtime']) {
      const obter = dados => grupo.split('.').reduce((v, k) => v[k], dados)
      assert.deepEqual(mapa(obter(compartilhadas)), mapa(obter(referencia)))
    }
  })
}
test('Prefixos e variantes chinesas', () => {
  assert.deepEqual(IDIOMAS_LOJA.map(prefixo), ['', '/pt', '/es', '/fr', '/ja', '/ko', '/zh-hans', '/zh-hant'])
  for (const id of ['zh-TW','zh-HK','zh-MO','zh-Hant']) assert.equal(idiomaChines(id), 'zh-Hant')
  for (const id of ['zh','zh-CN','zh-SG','zh-Hans']) assert.equal(idiomaChines(id), 'zh-Hans')
})

test('Todos os jogos locais têm texto e todos os seletores usam os nomes nativos', () => {
  const fonte = readFileSync(new URL('../src/pages/store/catalogo.js', import.meta.url), 'utf8')
  const slugs = [...fonte.matchAll(/\bslug:\s*['"]([a-z0-9-]+)['"]/g)].map(m => m[1])
  const nativos = ler('store', 'en').store.nativos
  assert.deepEqual(Object.keys(nativos), IDIOMAS_LOJA)
  for (const id of IDIOMAS_LOJA) {
    const { store } = ler('store', id)
    assert.deepEqual(store.nativos, nativos)
    for (const idioma of IDIOMAS_LOJA) assert.ok(store.idiomas[idioma]?.trim())
    assert.deepEqual(Object.keys(store.catalogo).sort(), [...slugs].sort())
    for (const slug of slugs) assert.ok(store.catalogo[slug].tagline.trim(), slug)
  }
})

test('As seções do núcleo usadas na loja têm as mesmas variáveis', () => {
  const en = ler('core', 'en')
  for (const id of IDIOMAS_LOJA.slice(3)) {
    const { store, creators, ...partes } = ler('store', id)
    for (const [grupo, dados] of Object.entries(partes)) {
      for (const [key, valor] of Object.entries(dados)) {
        assert.ok(Object.hasOwn(en[grupo], key), grupo + '.' + key)
        assert.deepEqual(mapa({ valor }), mapa({ valor: en[grupo][key] }))
      }
    }
  }
})
