import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { createClient } from '@supabase/supabase-js'
import { novaPartida, VERSAO_SAVE } from '../engine.js'
import { agoraDoServidor, criarRelogioServidor } from '../tempoServidor.js'

const dependencias = {
  react: `export const useCallback = fn => fn, useRef = current => ({ current })
    export const useEffect = efeito => { globalThis.efeitosDaJornada?.push(efeito) }
    export const useState = valor => [valor ?? globalThis.slotDaJornada ?? null, () => {}]`,
  '../../../lib/supabase': `export const SUPABASE_URL = "https://teste.supabase.co"; export const SUPABASE_ANON_KEY = "chave"; export const supabase = new Proxy({}, {
    get: (_, chave) => {
      const cliente = globalThis.clienteSupabaseDoTeste
      const valor = cliente[chave]
      return typeof valor === 'function' ? valor.bind(cliente) : valor
    },
  })`,
  './Vigia': 'export const comparar = () => null',
}
const moduloJornada = new URL('../useJornada.js?teste=servidor', import.meta.url)
const hooks = registerHooks({
  resolve(especificador, contexto, resolver) {
    if (contexto.parentURL === moduloJornada.href && Object.hasOwn(dependencias, especificador)) {
      return { url: 'data:text/javascript,' + encodeURIComponent(dependencias[especificador]), shortCircuit: true }
    }
    return resolver(especificador, contexto)
  },
})
const { default: useJornada } = await import(moduloJornada.href)
hooks.deregister()

const HORA = 60 * 60 * 1000
const INICIO = Date.UTC(2026, 11, 5)
const CONTA = 'jogador'

function simularSupabase(teste, horasAusente, milissegundosDoSave = 0) {
  let horaServidor = INICIO + horasAusente * HORA + milissegundosDoSave
  let registro = {
    slot: 1, revision: 1, schema_version: VERSAO_SAVE,
    clock_at: new Date(INICIO + milissegundosDoSave).toISOString(), state: { ...novaPartida(), tela: 'mapa' },
  }
  const cliente = createClient('https://supabase.example', 'chave-de-teste', {
    accessToken: async () => 'token-de-teste',
    global: {
      fetch: async (entrada, opcoes) => {
        const url = new URL(entrada)
        assert.equal(url.pathname, '/rest/v1/jack_dream_beer_saves')
        assert.equal(new Headers(opcoes.headers).get('Authorization'), 'Bearer token-de-teste')
        const cabecalhos = { Date: new Date(horaServidor).toUTCString() }
        if (opcoes.method === 'HEAD') {
          assert.equal(url.searchParams.get('limit'), '0')
          assert.equal(opcoes.cache, 'no-store')
          return new Response(null, { headers: cabecalhos })
        }
        if (opcoes.method === 'PATCH') {
          assert.equal(url.searchParams.get('revision'), `eq.${registro.revision}`)
          const dados = JSON.parse(opcoes.body)
          assert.equal(dados.clock_at, 'now')
          registro = { ...registro, ...dados, clock_at: new Date(horaServidor).toISOString() }
        }
        return Response.json([registro], { headers: cabecalhos })
      },
    },
  })
  globalThis.clienteSupabaseDoTeste = cliente
  teste.after(() => { delete globalThis.clienteSupabaseDoTeste })
  return {
    ler: () => registro,
    passarHoras: horas => { horaServidor += horas * HORA },
  }
}

async function abrirESalvar() {
  const jornada = useJornada(CONTA)
  await jornada.abrir(1)
  assert.equal(await jornada.salvar(), true)
}

test('retoma após 3 horas com o avanço e a produção de 3 horas', async teste => {
  const servidor = simularSupabase(teste, 3, 350)
  await abrirESalvar()
  assert.equal(servidor.ler().state.segundos, 3 * 3600)
  assert.equal(servidor.ler().state.saldo.cerveja, 3 * 60 * 6)
})

test('limita uma ausência de 30 horas a 12 horas de jogo', async teste => {
  const servidor = simularSupabase(teste, 30)
  await abrirESalvar()
  assert.equal(servidor.ler().state.segundos, 12 * 3600)
  assert.equal(servidor.ler().clock_at, new Date(INICIO + 30 * HORA).toISOString())
  await abrirESalvar()
  assert.equal(servidor.ler().state.segundos, 12 * 3600)
})

test('relógio local adiantado 5 horas não rende progresso extra', async teste => {
  const servidor = simularSupabase(teste, 3)
  teste.mock.method(Date, 'now', () => INICIO + (3 + 5) * HORA)
  await abrirESalvar()
  assert.equal(servidor.ler().state.segundos, 3 * 3600)
})

test('outro aparelho, com relógio atrasado, retoma pelo carimbo do primeiro save', async teste => {
  const servidor = simularSupabase(teste, 0)
  let horaLocal = INICIO + 5 * HORA
  teste.mock.method(Date, 'now', () => horaLocal)
  await abrirESalvar()
  assert.equal(servidor.ler().clock_at, new Date(INICIO).toISOString())
  servidor.passarHoras(3)
  horaLocal = INICIO - 2 * HORA
  await abrirESalvar()
  assert.equal(servidor.ler().state.segundos, 3 * 3600)
  assert.equal(servidor.ler().clock_at, new Date(INICIO + 3 * HORA).toISOString())
})

test('sem rede, a consulta tem a hora local como alternativa', async teste => {
  teste.mock.method(Date, 'now', () => INICIO)
  const supabase = {
    supabaseUrl: 'https://supabase.example',
    fetch: async () => { throw new TypeError('Sem conexão') },
  }
  assert.equal(await agoraDoServidor(supabase), INICIO)
})

test('em jogo, acertar a hora do aparelho não muda o tempo já sincronizado', teste => {
  let horaLocal = INICIO + 5 * HORA
  let tempoMonotono = 1000
  teste.mock.method(Date, 'now', () => horaLocal)
  teste.mock.method(performance, 'now', () => tempoMonotono)
  const agora = criarRelogioServidor(INICIO)
  assert.equal(agora(), INICIO)
  horaLocal = INICIO - 5 * HORA
  tempoMonotono += 2000
  assert.equal(agora(), INICIO + 2000)
})

test('ao voltar à aba suspensa, recupera o intervalo medido pelo Supabase uma vez', async teste => {
  const servidor = simularSupabase(teste, 0)
  const documento = new EventTarget()
  const janela = new EventTarget()
  const efeitos = []
  globalThis.document = documento
  globalThis.window = janela
  globalThis.efeitosDaJornada = efeitos
  globalThis.slotDaJornada = 1
  teste.after(() => {
    delete globalThis.document
    delete globalThis.window
    delete globalThis.efeitosDaJornada
    delete globalThis.slotDaJornada
  })
  teste.mock.method(performance, 'now', () => 1000)

  const jornada = useJornada(CONTA)
  await jornada.abrir(1)
  assert.equal(await jornada.salvar(), true)
  const removerEfeitoDaAba = efeitos.at(-1)()
  try {
    servidor.passarHoras(3)
    documento.visibilityState = 'visible'
    documento.dispatchEvent(new Event('visibilitychange'))
    documento.dispatchEvent(new Event('visibilitychange'))
    assert.equal(await jornada.salvar(), true)
    assert.equal(servidor.ler().state.segundos, 3 * 3600)
    await jornada.sair()
  } finally {
    removerEfeitoDaAba()
  }
})
