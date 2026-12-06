import { VERSAO_PERCURSO } from '../combate.js'
import { recrutarMembro } from '../bando.js'
import { xpParaSubir } from '../progressao.js'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { migrarEstadoJack, novaPartida, reduzir, VERSAO_SAVE } from '../engine.js'

// Isola as dependências de navegador. A restauração e o avanço de tempo usam o motor real.
const stubs = {
  react: 'export const useCallback = fn => fn, useEffect = () => {}, useRef = current => ({ current }), useState = valor => [valor, novo => globalThis.estadoDoTeste?.(valor, novo)]',
  '../../../lib/supabase': 'export const SUPABASE_URL = "https://teste.supabase.co"; export const SUPABASE_ANON_KEY = "chave"; export const supabase = new Proxy({}, { get: (_, chave) => globalThis.supabaseDoTeste[chave] })',
  './Vigia': 'export const comparar = (antes, depois) => ({ antes: antes.segundos, depois: depois.segundos })',
}
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/useJornada.js') && Object.hasOwn(stubs, specifier)) {
      return { url: 'data:text/javascript,' + encodeURIComponent(stubs[specifier]), shortCircuit: true }
    }
    return nextResolve(specifier, context)
  },
})
const { default: useJornada, restaurar, SLOT_ACELERADO } = await import('../useJornada.js')
hooks.deregister()

const agora = Date.UTC(2026, 11, 5)
const registro = (state, version = 1, ausencia = 0) => ({
  state, schema_version: version, revision: 4, slot: SLOT_ACELERADO,
  clock_at: new Date(agora - ausencia * 1000).toISOString(),
})

function legado() {
  const { bando, ordem, ...estado } = novaPartida()
  return { ...estado, tela: 'mapa', segundos: 60, velocidade: 12,
    itens: { socoIngles: true, guardaChuva: true, patua: true, fedora: true },
    melhorias: { socoIngles: 2, patua: 1 },
    flags: { bengala: true },
  }
}

test('restaura equipamento explícito, inclusive espaço manualmente vazio', async () => {
  const salvo = legado()
  salvo.equipado = { arma: null, cabeca: 'fedora', acessorio: 'patua' }
  const sessao = await restaurar(registro(salvo), agora)
  const { estado } = sessao
  assert.equal(sessao.revision, 4)
  assert.equal(estado.velocidade, 12)
  assert.equal(estado.ordem, 60)
  assert.deepEqual(estado.bando.party, ['jack'])
  assert.deepEqual(estado.bando.membros.jack.equipado, { arma: null, cabeca: 'fedora', casaco: null, acessorio: 'patua' })
  assert.deepEqual(estado.bando.membros.jack.melhorias, { socoIngles: 2, patua: 1 })
  assert.ok(!Object.hasOwn(estado, 'equipado'))
  assert.equal(migrarEstadoJack(estado, VERSAO_SAVE), estado)
})

test('resolve legados sem equipado, com e sem mapa de desequipados', async () => {
  const salvo = legado()
  const { estado: primeiro } = await restaurar(registro(salvo), agora)
  const { estado: segundo } = await restaurar(registro({ ...salvo, desequipados: { socoIngles: true, patua: true } }), agora)
  assert.equal(primeiro.bando.membros.jack.equipado.arma, 'guardaChuva')
  assert.equal(segundo.bando.membros.jack.equipado.arma, 'guardaChuva')
  assert.equal(segundo.bando.membros.jack.equipado.acessorio, null)
  assert.equal(segundo.bando.membros.jack.melhorias.socoIngles, 2)
  assert.deepEqual(segundo.itens, salvo.itens)
  assert.ok(!Object.hasOwn(segundo, 'desequipados'))
})

test('recruta em save adiantado e preserva travessia ativa antes da ausência', async () => {
  const salvo = {
    ...legado(), concluidas: { onibus: 5, becos: 2, cais: 1 }, espolio: { dente: 3 },
    batalha: { rota: 'becos', versaoPercurso: 2, nivel: 2, etapa: 2, distancia: 50, passo: 42,
      vida: 13, vidaMax: 30, vidaRival: 9, carga: 4, cargaMax: 4, goles: 2, proximo: 61,
      especial: true, ataque: 11, defesa: 3, origem: 'mapa', espolio: { pelo: 2 },
      ultimo: { dano: 4, recebeu: 2, especial: false, derrotado: false },
    },
  }
  const { estado: antes } = await restaurar(registro(salvo), agora)
  // Nina não vem do Cais: ela entra na Delegacia da Vila
  assert.deepEqual(antes.bando.party, ['kim', 'jack'])
  assert.equal(antes.bando.membros.kim.visual, 'diabo')
  assert.deepEqual(antes.eventos.filter(e => e.tipo === 'recruta').map(e => e.alvo), ['kim'])
  const { batalha } = antes
  const jack = batalha.combatentes.find(m => m.id === 'jack')
  for (const campo of ['vida', 'vidaMax', 'carga', 'ataque', 'defesa']) assert.equal(jack[campo], salvo.batalha[campo])
  for (const campo of ['vidaRival', 'etapa', 'distancia', 'passo', 'proximo', 'origem', 'nivel']) {
    assert.equal(batalha[campo], salvo.batalha[campo])
  }
  assert.ok(!Object.hasOwn(batalha, 'goles'))
  assert.deepEqual(batalha.espolio, { pelo: 2 })
  assert.equal(batalha.ultimo.alvoJack, 'jack')
  assert.deepEqual(batalha.comando, { tipo: 'especial', id: 'jack' })

  const { estado: depois } = await restaurar(registro(salvo, 1, 1), agora)
  assert.deepEqual(depois.ausencia, { antes: 60, depois: 61 })
  assert.equal(depois.batalha.passo, 43)
  assert.equal(depois.batalha.proximo, 63)
  assert.equal(depois.batalha.ultimo.especial, true)
  assert.equal(depois.batalha.ultimo.atacante, 'jack')
  assert.deepEqual(depois.espolio, { dente: 3 })
})

test('migra uma luta do schema 3 com um membro nocauteado e preserva o pareamento após salvar', async () => {
  const salvo = novaPartida()
  salvo.bando = ['kim', 'nina'].reduce(recrutarMembro, salvo.bando)
  const partida = reduzir({ ...salvo, tela: 'mapa', flags: { bengala: true } }, { tipo: 'rota', id: 'onibus' })
  const { inimigos, ...anterior } = partida.batalha
  assert.deepEqual(inimigos, [])
  partida.batalha = {
    ...anterior, versaoPercurso: 3, vidaRival: 4, distancia: 18, passo: 14,
    espolio: { pelo: 2 },
    combatentes: anterior.combatentes.map(membro => membro.id === 'kim'
      ? { ...membro, vida: 0, ko: true, golpes: 2 } : membro),
  }
  const { estado } = await restaurar(registro(partida, 3), agora)
  assert.equal(estado.batalha.versaoPercurso, VERSAO_PERCURSO)
  assert.equal(estado.batalha.inimigos.length, 2)
  assert.equal(estado.batalha.inimigos[0].vida, 4)
  assert.equal(estado.batalha.combatentes[0].ko, true)
  assert.equal(estado.batalha.combatentes[0].golpes, 2)
  assert.deepEqual(estado.batalha.espolio, { pelo: 2 })
  const recarregada = await restaurar(registro(JSON.parse(JSON.stringify(estado)), VERSAO_SAVE), agora)
  assert.deepEqual(recarregada.estado.batalha, estado.batalha)
})

test('saves antigos ganham três cafés uma vez e descartam o gole pendente', () => {
  const { estoqueCura, curaAuto, ...antigo } = novaPartida()
  const emLuta = reduzir({ ...antigo, tela: 'mapa', flags: { bengala: true } }, { tipo: 'rota', id: 'onibus' })
  emLuta.batalha = { ...emLuta.batalha, comando: { tipo: 'gole', id: 'jack' }, goles: 1 }
  for (const versao of [1, 2, 3]) {
    const migrado = migrarEstadoJack(emLuta, versao)
    assert.deepEqual(migrado.estoqueCura, { cafe: 3, caldo: 0, ressaca: 0 })
    assert.equal(migrado.curaAuto, false)
    assert.equal(migrado.batalha.comando, null)
    assert.ok(!Object.hasOwn(migrado.batalha, 'goles'))
    const gasto = reduzir({ ...migrado, estoqueCura: { ...migrado.estoqueCura, cafe: 2 } }, { tipo: 'curaAuto', id: true })
    const restaurado = migrarEstadoJack(JSON.parse(JSON.stringify(gasto)), VERSAO_SAVE)
    assert.equal(restaurado.estoqueCura.cafe, 2)
    assert.equal(restaurado.curaAuto, true)
  }
  assert.equal(estoqueCura.cafe, 0)
  assert.equal(curaAuto, false)
})

test('save futuro é rejeitado até na reinicialização do slot, sem gravação', async () => {
  const futuro = registro(legado(), VERSAO_SAVE + 1)
  await assert.rejects(restaurar(futuro, agora), /Versão de save incompatível/)
  let leituras = 0
  let gravacoes = 0
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => { leituras++; return { data: futuro } },
    update: () => { gravacoes++ },
    insert: () => { gravacoes++ },
  }
  globalThis.supabaseDoTeste = { from: () => query }
  try {
    const { abrir } = useJornada('teste')
    await abrir(SLOT_ACELERADO)
    await abrir(SLOT_ACELERADO, true)
    assert.equal(leituras, 2)
    assert.equal(gravacoes, 0)
  } finally {
    delete globalThis.supabaseDoTeste
  }
})

test('restauração do slot recalcula XP e avisa sobre a subida de nível na ausência', async () => {
  const estado = { ...novaPartida(), tela: 'mapa', flags: { bengala: true }, concluidas: { onibus: 1 } }
  estado.bando.membros.jack.xp = xpParaSubir(1) - 16
  const emCurso = reduzir(estado, { tipo: 'auto', id: 'onibus' })
  const { estado: restaurado } = await restaurar(registro(emCurso, VERSAO_SAVE, emCurso.rotas.onibus.proximo), agora)
  assert.equal(restaurado.concluidas.onibus, 2)
  assert.equal(restaurado.bando.membros.jack.nivel, 2)
  assert.equal(restaurado.bando.membros.jack.xp, 0)
  assert.deepEqual(restaurado.avisosNivel, { jack: 2 })
})

test('grava schema 3 com revisão do slot e respeita a disputa com outra aba', async () => {
  for (const conflito of [false, true]) {
    let salvo = registro(legado())
    let escritas = 0
    let leitura = true
    const condicoes = []
    const query = {
      update: dados => {
        leitura = false
        query.dados = dados
        return query
      },
      eq: (campo, valor) => {
        if (!leitura) condicoes.push(['eq', campo, valor])
        return query
      },
      lte: (campo, valor) => {
        condicoes.push(['lte', campo, valor])
        return query
      },
      select: () => query,
      abortSignal: () => query,
      maybeSingle: async () => {
        if (leitura) {
          const original = salvo
          if (conflito) salvo = { ...salvo, revision: 5, schema_version: VERSAO_SAVE + 1 }
          return { data: original }
        }
        if (condicoes.some(([tipo, campo, valor]) =>
          (tipo === 'eq' && campo === 'revision' && salvo[campo] !== valor) ||
          (tipo === 'lte' && salvo[campo] > valor))) return { data: null }
        escritas++
        salvo = { ...salvo, ...query.dados }
        return { data: salvo }
      },
    }
    globalThis.supabaseDoTeste = {
      from: () => query,
      supabaseUrl: 'https://supabase.example',
      fetch: async () => new Response(null, { headers: { Date: new Date(agora).toUTCString() } }),
    }
    try {
      const { abrir, salvar } = useJornada('teste')
      await abrir(SLOT_ACELERADO)
      // Deixa a gravação enfileirada pelo hook terminar antes de checar a persistência.
      await new Promise(resolve => setImmediate(resolve))
      assert.deepEqual(condicoes.slice(-2), [['eq', 'revision', 4], ['lte', 'schema_version', VERSAO_SAVE]])
      assert.equal(salvo.revision, 5)
      assert.equal(salvo.schema_version, conflito ? VERSAO_SAVE + 1 : VERSAO_SAVE)
      assert.equal(escritas, conflito ? 0 : 1)
      if (conflito) assert.equal(await salvar(), false)
      else assert.deepEqual(salvo.state.bando.party, ['jack'])
    } finally {
      delete globalThis.supabaseDoTeste
    }
  }
})

test('retoma o save após PATCH abortado, com ou sem gravação antes da queda', async () => {
  for (const gravouAntesDaQueda of [false, true]) {
    const avisos = []
    let salvo = registro(novaPartida(), VERSAO_SAVE)
    let abortar = false
    const tentativas = []
    globalThis.estadoDoTeste = (inicial, valor) => {
      if (inicial === 'carregando') avisos.push(valor)
    }
    globalThis.supabaseDoTeste = {
      supabaseUrl: 'https://supabase.example',
      fetch: async () => new Response(null, { headers: { Date: new Date(agora).toUTCString() } }),
      from() {
        let dados
        let revisao
        const consulta = {
          select: () => consulta,
          abortSignal: () => consulta,
          update: valor => { dados = valor; return consulta },
          eq: (campo, valor) => { if (campo === 'revision') revisao = valor; return consulta },
          lte: () => consulta,
          async maybeSingle() {
            if (!dados) return { data: salvo }
            tentativas.push(dados)
            if (revisao !== salvo.revision) return { data: null }
            if (!abortar || gravouAntesDaQueda) salvo = { ...salvo, ...dados }
            return abortar ? { error: { message: 'AbortError' } } : { data: salvo }
          },
        }
        return consulta
      },
    }
    try {
      const { abrir, agir, salvar } = useJornada('teste')
      await abrir(SLOT_ACELERADO)
      await new Promise(resolve => setImmediate(resolve))
      abortar = true
      await agir('qaBonus')
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(avisos.at(-1), 'savePendente')
      await agir('qaBonus')
      await new Promise(resolve => setImmediate(resolve))
      abortar = false
      assert.equal(await salvar(), true)
      assert.equal(tentativas[1].state.idGravacao, tentativas[2].state.idGravacao)
      assert.equal(salvo.state.saldo.notas, 60)
      assert.equal(salvo.revision, 7)
      assert.equal(avisos.at(-1), null)
    } finally {
      delete globalThis.supabaseDoTeste
      delete globalThis.estadoDoTeste
    }
  }
})
