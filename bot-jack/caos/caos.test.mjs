import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lerConfig } from './config.mjs'
import { assinatura, criarRegistro, criarSorteio } from './registro.mjs'
import { ignorarFalhaDeRede, verificarEstado, verificarSave, verificarSpam } from './oraculos.mjs'
import { novaPartida } from '../../src/pages/games/JackDreamBeer/engine.js'
import { ITENS } from '../../src/pages/games/JackDreamBeer/world.js'
import { t } from './campanha.mjs'
import { TABELA_SAVES } from '../../src/pages/games/JackDreamBeer/tempoServidor.js'

test('a semente determina a sequência e os pesos excluem peso zero', () => {
  const serie = semente => {
    const sorteio = criarSorteio(semente)
    return Array.from({ length: 100 }, () => [
      sorteio.peso({ toque: 3, teclado: 1, controle: 0 }),
      sorteio.inteiro(5, 60),
      sorteio.escolher(['A', 'B', 'Start']),
    ])
  }
  const primeira = serie('marelia')
  assert.deepEqual(primeira, serie('marelia'))
  assert.notDeepEqual(primeira, serie('1951'))
  assert.deepEqual(new Set(primeira.map(([meio]) => meio)), new Set(['toque', 'teclado']))
  assert.ok(primeira.every(([, segundos]) => segundos >= 5 && segundos <= 60))
})

test('valida modo, duração, nome de pasta e pesos configuráveis', () => {
  const padrao = lerConfig({})
  assert.equal(padrao.modo, 'misto')
  assert.equal(padrao.duracao, 50)
  const cfg = lerConfig({ SESSAO: 'qa-01', SEMENTE: '42', MODO: 'real', PESOS_ENTRADA: 'toque=0,mouse=50' })
  assert.equal(cfg.semente, '42')
  assert.equal(cfg.entradas.toque, 0)
  assert.equal(cfg.entradas.mouse, 50)
  assert.throws(() => lerConfig({ SESSAO: '../fora' }), /SESSAO/)
  assert.throws(() => lerConfig({ MODO: 'rapido' }), /MODO/)
  assert.throws(() => lerConfig({ PESOS_CAOS: 'explorar=-5' }), /Peso inválido/)
})

test('a assinatura deduplica variações de texto e preserva categoria e tela', () => {
  const a = { categoria: 'pageerror', tela: 'mapa', mensagem: 'Falhou após 15ms em http://localhost:5173/rota.js?t=10:5:6' }
  const b = { ...a, mensagem: '  FALHOU após 30ms em http://localhost:5173/rota.js?t=20:4:8  ' }
  assert.equal(assinatura(a), assinatura(b))
  assert.notEqual(assinatura(a), assinatura({ ...a, tela: 'bolsa' }))
  assert.notEqual(assinatura(a), assinatura({ ...a, categoria: 'console.error' }))
  assert.notEqual(assinatura({ ...a, mensagem: 'HTTP 500' }), assinatura({ ...a, mensagem: 'HTTP 503' }))
})

test('escreve JSONL deduplicado, histórico de 15 ações, print e resumo incremental', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'caos-jack-test-'))
  const ler = nome => readFileSync(join(pasta, nome), 'utf8')
  const config = { sessao: 'teste', modo: 'misto', semente: 'marelia' }
  try {
    const registro = criarRegistro(pasta, config, () => {})
    for (let i = 1; i <= 18; i++) registro.log(`ação ${i}|`, true)
    const caso = { tela: 'mapa', categoria: 'pageerror', gravidade: 'alta', mensagem: 'Falhou', entrada: 'toque', estado: { segundos: 14 } }
    const screenshot = async caminho => writeFileSync(caminho, 'amostra')
    await Promise.all([registro.anotar(caso, screenshot), registro.anotar({ ...caso, mensagem: ' falhou ' }, screenshot)])
    const entradas = ler('bugs.jsonl').trim().split('\n').map(linha => JSON.parse(linha))
    assert.equal(entradas.length, 1)
    const [bug] = entradas
    assert.equal(bug.id, assinatura(caso))
    assert.equal(bug.passos.length, 15)
    assert.match(bug.passos[0], /ação 4\|$/)
    assert.match(bug.passos.at(-1), /ação 18\|$/)
    assert.equal(ler(bug.print), 'amostra')
    assert.match(ler('resumo.md'), /Em execução/)
    assert.match(ler('resumo.md'), /1 bug\(s\) único\(s\)/)
    assert.match(ler('resumo.md'), /\[Print\]/)
    await registro.terminar('FIM · teste')
    assert.match(ler('resumo.md'), /FIM · teste/)
    assert.match(ler('log.txt'), /FIM · teste/)
    const retomado = criarRegistro(pasta, config, () => {})
    await retomado.anotar(caso, screenshot)
    await retomado.anotar({ ...caso, tela: 'bolsa' }, async () => { throw new Error('Aba caiu') })
    const bugs = ler('bugs.jsonl').trim().split('\n').map(linha => JSON.parse(linha))
    assert.equal(bugs.length, 2)
    assert.equal(bugs[1].print, null)
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
})

test('oráculos distinguem corrupção de estado, perda de save e duplicação de compra', () => {
  const base = novaPartida()
  const achados = []
  const falhar = categoria => achados.push(categoria)
  verificarEstado(base, falhar)
  verificarEstado({ ...base, saldo: { notas: -1 } }, falhar)
  verificarSave({ segundos: 8, concluidas: { becos: 2 } }, { segundos: 4, concluidas: { becos: 1 } }, falhar)
  const id = 'fedora'
  const { moeda, preco } = ITENS[id]
  base.saldo[moeda] = preco * 3
  const apos = { ...base, saldo: { ...base.saldo, [moeda]: preco * 2 }, itens: { [id]: true } }
  const alvo = { nome: t('comprar'), item: t(id) }
  verificarSpam(base, apos, alvo, t, falhar)
  verificarSpam(base, { ...apos, saldo: { ...apos.saldo, [moeda]: preco } }, alvo, t, falhar)
  assert.deepEqual(achados, ['saldo-invalido', 'save-regrediu', 'save-regrediu', 'spam-transacao'])
})


test('descarta GET e analytics abortados e reporta escrita de save abortada mesmo ao navegar', () => {
  const rest = 'https://teste.supabase.co/rest/v1/'
  const falha = { erro: 'net::ERR_ABORTED', tipo: 'fetch', metodo: 'GET', trocandoDocumento: false }
  for (const tabela of ['profiles', 'dix_wallet', 'perfil_eventos', 'user_achievements', TABELA_SAVES]) {
    assert.equal(ignorarFalhaDeRede({ ...falha, url: rest + tabela }), true)
  }
  assert.equal(ignorarFalhaDeRede({ ...falha, url: 'https://region1.google-analytics.com/g/collect', metodo: 'POST' }), true)
  assert.equal(ignorarFalhaDeRede({ ...falha, url: rest + 'profiles', erro: 'net::ERR_CONNECTION_RESET' }), false)
  for (const metodo of ['PATCH', 'POST']) {
    assert.equal(ignorarFalhaDeRede({ ...falha, url: rest + TABELA_SAVES, metodo, trocandoDocumento: true }), false)
  }
})
