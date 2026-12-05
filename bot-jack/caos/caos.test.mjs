import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lerConfig, sortearJornada } from './config.mjs'
import { assinatura, criarRegistro, criarSorteio } from './registro.mjs'
import {
  abortoDeSaveEmNavegacao, ignorarFalhaDeRede, verificarCervejas, verificarEstado, verificarJogadorNovo,
  verificarMultitoque, verificarSaidaDaLuta, verificarSave, verificarSlotApagado, verificarSpam, verificarTentativaCura,
} from './oraculos.mjs'
import { gestoDeToque } from './entradas.mjs'
import { alvosDeCura } from './perturbacoes.mjs'
import { apagarSlot, abrirSlot } from './slots.mjs'
import { novaPartida, reduzir } from '../../src/pages/games/JackDreamBeer/engine.js'
import { BARRIL, CERVEJAS } from '../../src/pages/games/JackDreamBeer/cervejas.js'
import { ITENS, ROTAS } from '../../src/pages/games/JackDreamBeer/world.js'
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
  verificarEstado({ ...base, saldo: { ...base.saldo, notas: -1 } }, falhar)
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


test('só escrita de save abortada ao trocar de documento espera pelo oráculo de persistência', () => {
  const rest = 'https://teste.supabase.co/rest/v1/'
  const falha = { erro: 'net::ERR_ABORTED', tipo: 'fetch', metodo: 'GET', trocandoDocumento: false }
  for (const tabela of ['profiles', 'dix_wallet', 'perfil_eventos', 'user_achievements', TABELA_SAVES]) {
    assert.equal(ignorarFalhaDeRede({ ...falha, url: rest + tabela }), true)
  }
  assert.equal(ignorarFalhaDeRede({ ...falha, url: 'https://region1.google-analytics.com/g/collect', metodo: 'POST' }), true)
  assert.equal(ignorarFalhaDeRede({ ...falha, url: rest + 'profiles', erro: 'net::ERR_CONNECTION_RESET' }), false)
  for (const metodo of ['PATCH', 'POST']) {
    const escrita = { ...falha, url: rest + TABELA_SAVES, metodo, trocandoDocumento: true }
    assert.equal(ignorarFalhaDeRede(escrita), false)
    assert.equal(abortoDeSaveEmNavegacao(escrita), true)
    assert.equal(abortoDeSaveEmNavegacao({ ...escrita, trocandoDocumento: false }), false)
    assert.equal(abortoDeSaveEmNavegacao({ ...escrita, metodo: 'GET' }), false)
    assert.equal(abortoDeSaveEmNavegacao({ ...escrita, erro: 'net::ERR_CONNECTION_RESET' }), false)
  }
})

test('jogador novo é sorteado por sessão e exige a introdução em nível 1 e 1×', () => {
  const pesos = lerConfig({}).caos
  for (const id of ['jogador-novo', 'apagar-com-outra-aba', 'multitoque', 'sair-no-meio-da-luta', 'cura', 'cervejas']) {
    assert.ok(pesos[id] > 0)
    assert.equal(lerConfig({ PESOS_CAOS: `${id}=0` }).caos[id], 0)
  }
  const sorteio = criarSorteio('frequencia de inicio')
  const jornadas = Array.from({ length: 1000 }, () => sortearJornada(sorteio, pesos))
  const novas = jornadas.filter(id => id === 'jogador-novo').length
  assert.ok(novas > 200 && novas < 300)
  assert.equal(sortearJornada(sorteio, { 'jogador-novo': 0 }), 'habitual')
  const falhas = []
  const falhar = categoria => falhas.push(categoria)
  const novo = reduzir(novaPartida(), { tipo: 'comecar' })
  assert.equal(verificarJogadorNovo(novo, falhar), true)
  assert.equal(verificarJogadorNovo({ ...novo, velocidade: 600 }, falhar), false)
  novo.bando.membros.jack.nivel = 60
  assert.equal(verificarJogadorNovo(novo, falhar), false)
  assert.deepEqual(falhas, ['jogador-novo', 'jogador-novo'])
})

test('exclusão com outra aba denuncia slot restaurado e aceita o cartão vazio após a recarga', () => {
  const falhas = []
  const falhar = (categoria, _gravidade, mensagem) => falhas.push([categoria, mensagem])
  assert.equal(verificarSlotApagado(true, 2, falhar), true)
  assert.equal(verificarSlotApagado(false, 2, falhar), false)
  assert.equal(falhas.length, 1)
  assert.equal(falhas[0][0], 'save-ressuscitado')
  assert.match(falhas[0][1], /slot 2/)
})

test('slot normal usa os dois toques de exclusão e a opção Normal ao criar', async () => {
  const passos = []
  let vazio = false
  function alvo(nome) {
    return {
      filter({ has }) { assert.equal(has.nome, 'Jogo 3'); return this },
      getByText(texto) { return { isVisible: async () => texto === t('slotVazio') && vazio } },
      getByRole(_role, opcoes) { return alvo(opcoes.name) },
      and() { return this }, or() { return this }, first() { return this },
      isVisible: async () => true,
      async tap() {
        passos.push(nome)
        if (nome === t('slotConfirmarApagar')) vazio = true
      },
      async waitFor() {},
    }
  }
  const page = { locator: alvo, getByText: nome => ({ nome }) }
  const aba = { page, movel: true }
  assert.equal(await apagarSlot(aba, 3), true)
  assert.equal(await apagarSlot(aba, 3), false)
  await abrirSlot(aba, 3)
  assert.deepEqual(passos, ['Apagar', 'Apagar mesmo', 'Novo jogo', 'Normal'])
})

test('envia dois e três contatos distintos no mesmo evento CDP e arrasta sem deixar contatos ativos', async () => {
  const eventos = []
  const aba = { cdp: { async send(metodo, evento) { eventos.push({ metodo, ...evento }) } } }
  const pontos = [{ x: 10, y: 30 }, { x: 20, y: 30 }, { x: 30, y: 30 }]
  await gestoDeToque(aba, pontos.slice(0, 2))
  await gestoDeToque(aba, pontos, { fim: { x: 60, y: 30 } })
  assert.ok(eventos.every(e => e.metodo === 'Input.dispatchTouchEvent'))
  assert.deepEqual(eventos[0].touchPoints.map(p => [p.id, p.x]), [[0, 10], [1, 20]])
  assert.deepEqual(eventos[2].touchPoints.map(p => [p.id, p.x]), [[0, 10], [1, 20], [2, 30]])
  const movimentos = eventos.filter(e => e.type === 'touchMove')
  assert.equal(movimentos.length, 10)
  assert.deepEqual(movimentos.at(-1).touchPoints.map(p => [p.id, p.x]), [[0, 60], [1, 20], [2, 30]])
  assert.ok(eventos.filter(e => e.type === 'touchEnd').every(e => !e.touchPoints.length))
})

test('multitoque detecta segunda cobrança de compra, rota e cura sem contar a produção normal', () => {
  const antes = novaPartida()
  antes.saldo.cerveja = 50
  antes.estoqueCura.cafe = 3
  const falhas = []
  const falhar = (categoria, _gravidade, mensagem) => falhas.push([categoria, mensagem])
  const alvos = [{ nome: t('comprar'), compraCura: 'cafe' }, { nome: t('iniciarBatalha'), rota: t('becos') }]
  verificarMultitoque(antes, { ...antes, segundos: 10, saldo: { ...antes.saldo, cerveja: 43 } }, alvos, t, falhar)
  assert.deepEqual(falhas, [])
  for (const [alvo, saldo] of [[alvos[0], 44], [alvos[1], 40]]) {
    verificarMultitoque(antes, { ...antes, saldo: { ...antes.saldo, cerveja: saldo } }, [alvo], t, falhar)
  }
  verificarMultitoque(antes, { ...antes, estoqueCura: { ...antes.estoqueCura, cafe: 1 } }, [{ nome: t('cafe'), cura: 'cafe' }], t, falhar)
  assert.equal(falhas.length, 3)
  assert.ok(falhas.every(([categoria]) => categoria === 'multitoque-transacao'))
})

const membro = (vida, ko = false) => ({ id: 'jack', vida, vidaMax: 20, ko })
const combate = (vida = 10) => ({ ...novaPartida(), tela: 'batalha', batalha: {
  rota: 'becos', inicio: 5, passo: 4, combatentes: [membro(vida)], custo: ROTAS.becos.custo,
} })

test('saída da luta admite avanço e um reembolso, detecta cura sem efeito e recompensa duplicada', () => {
  const antes = combate()
  antes.estoqueCura.cafe = 2
  antes.batalha.comando = { tipo: 'cura', id: 'jack', item: 'cafe' }
  const achados = []
  const falhar = (_categoria, _gravidade, mensagem) => achados.push(mensagem)
  const curado = { ...antes, estoqueCura: { ...antes.estoqueCura, cafe: 1 }, batalha: {
    ...antes.batalha, passo: 5, combatentes: [membro(15)], ultimo: { cura: { id: 'jack', item: 'cafe', cura: 5 } },
  } }
  verificarSaidaDaLuta(antes, curado, falhar, 'doca')
  const retirada = { ...antes, batalha: null, resultado: { rota: 'becos', desfecho: 'retirada' },
    saldo: { ...antes.saldo, cerveja: ROTAS.becos.custo.cerveja } }
  verificarSaidaDaLuta(antes, retirada, falhar, 'recuar')
  assert.deepEqual(achados, [])
  verificarSaidaDaLuta(antes, { ...curado, batalha: { ...curado.batalha, combatentes: [membro(10)] } }, falhar, 'doca')
  verificarSaidaDaLuta(antes, { ...retirada, saldo: { ...retirada.saldo, cerveja: 2 * retirada.saldo.cerveja } }, falhar, 'recuar')
  verificarSaidaDaLuta(antes, { ...retirada, concluidas: { becos: 2 } }, falhar, 'recuar')
  assert.deepEqual(achados, ['Cura gasta sem recuperar a vida anunciada', 'Crédito duplicado ou sem origem em cerveja',
    'Conclusão duplicada ou incompatível com o desfecho da luta'])
})

test('cura escolhe estoque zero, vida cheia e nocaute e fiscaliza débitos e limites de vida', () => {
  const zero = combate()
  const cheio = combate(20)
  cheio.estoqueCura.cafe = 1
  const ko = combate(0)
  ko.batalha.combatentes[0] = membro(0, true)
  ko.estoqueCura.cafe = 1
  const achados = []
  const falhar = categoria => achados.push(categoria)
  for (const [antes, caso] of [[zero, 'estoque-zero'], [cheio, 'vida-cheia'], [ko, 'nocauteado']]) {
    const [alvo] = alvosDeCura(antes, new Set())
    assert.equal(alvo.caso, caso)
    assert.equal(alvo.item, 'cafe')
    verificarTentativaCura(antes, antes, alvo, falhar)
    assert.deepEqual(achados, [])
    const depois = { ...antes, estoqueCura: { ...antes.estoqueCura, cafe: antes.estoqueCura.cafe - 1 },
      batalha: { ...antes.batalha, combatentes: [membro(caso === 'nocauteado' ? -1 : 21)] } }
    verificarTentativaCura(antes, depois, alvo, falhar)
    assert.ok(achados.includes('cura-cobrada-indevidamente'))
    assert.ok(achados.includes('vida-invalida'))
    assert.equal(achados.includes('estoque-cura-invalido'), caso === 'estoque-zero')
    achados.length = 0
  }
})

test('cervejas rejeitam saldos inválidos, lote acima do teto e Festa sem Sonho', () => {
  const antes = { ...novaPartida(), segundos: BARRIL.intervalo * (BARRIL.max + 1), barrilCarvalho: { inicio: 0 } }
  const achados = []
  const falhar = categoria => achados.push(categoria)
  const retirado = { ...antes, barrilCarvalho: { inicio: null }, saldo: { ...antes.saldo, barril: 20 + BARRIL.max } }
  antes.saldo.barril = 20
  verificarCervejas(retirado, falhar, antes, { rendimento: BARRIL.max })
  assert.deepEqual(achados, [])
  for (const saldo of Object.values(CERVEJAS)) {
    for (const invalido of [-1, Number.NaN]) {
      verificarCervejas({ ...antes, saldo: { ...antes.saldo, [saldo]: invalido } }, falhar)
    }
  }
  assert.deepEqual(achados.splice(0), Array(12).fill('saldo-cerveja-invalido'))
  verificarCervejas({ ...retirado, saldo: { ...retirado.saldo, barril: retirado.saldo.barril + 1 } }, falhar, antes)
  verificarCervejas(antes, falhar, undefined, { rendimento: BARRIL.max + 1, festaDisponivel: true })
  verificarCervejas({ ...antes, batalha: { rota: 'festa' } }, falhar, antes)
  const apto = { ...antes, saldo: { ...antes.saldo, sonho: ROTAS.festa.custo.sonho } }
  verificarCervejas({ ...antes, batalha: { rota: 'festa' } }, falhar, apto)
  assert.deepEqual(achados, ['rendimento-barril', 'rendimento-barril', 'festa-sem-sonho', 'festa-sem-sonho'])
})

test('resumo separa abortos compatíveis com save íntegro de abortos com perda ou sem confirmação', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'caos-triagem-test-'))
  try {
    const registro = criarRegistro(pasta, { sessao: 'qa', modo: 'misto', semente: 'teste' }, () => {})
    const antes = { segundos: 15, concluidas: { becos: 2 } }
    const falhar = () => {}
    const base = { categoria: 'requisicao-falhou', gravidade: 'média', mensagem: 'PATCH save · net::ERR_ABORTED', tela: 'mapa' }
    assert.equal(verificarSave(antes, null, falhar), false)
    const integro = verificarSave(antes, { ...antes, segundos: 16 }, falhar)
    assert.equal(integro, true)
    assert.equal(verificarSave(antes, { ...antes, concluidas: { becos: 1 } }, falhar), false)
    await registro.anotar(base)
    await registro.anotar({ ...base, triagem: integro ? 'ruido-provavel' : undefined })
    const resumo = readFileSync(join(pasta, 'resumo.md'), 'utf8')
    assert.match(resumo, /1 bug\(s\) único\(s\) · 1 caso\(s\) de ruído provável/)
    assert.match(resumo, /## Bugs do jogo[\s\S]*ERR_ABORTED[\s\S]*## Ruído provável[\s\S]*ERR_ABORTED/)
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
})
