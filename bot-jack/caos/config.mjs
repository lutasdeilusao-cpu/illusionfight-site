export const PESOS_ENTRADA = { toque: 38, mouse: 27, teclado: 23, controle: 12 }
export const PESOS_CAOS = {
  explorar: 26, navegacao: 12, spam: 12, recarga: 6, offline: 5, lento: 4,
  'falhas-supabase': 4, fundo: 4, reabrir: 4, 'duas-abas': 4, relogio: 4,
  ausencia: 3, tela: 5, estranho: 6, acessibilidade: 7, 'celular-lento': 4, idioma: 3,
  'jogador-novo': 25, 'apagar-com-outra-aba': 4, multitoque: 8,
  'sair-no-meio-da-luta': 6, cura: 8, cervejas: 5,
}

export function sortearJornada(sorteio, caos) {
  return sorteio.peso({ habitual: 75, 'jogador-novo': caos['jogador-novo'] })
}

function pesos(texto, padrao, nome) {
  const copia = { ...padrao }
  if (!texto) return copia
  for (const par of texto.split(',')) {
    const [chave, valor] = par.split('=')
    if (!Object.hasOwn(copia, chave) || !valor?.trim() || !Number.isFinite(+valor) || +valor < 0) {
      throw new Error(`Peso inválido em ${nome} · ${par}`)
    }
    copia[chave] = +valor
  }
  if (!Object.values(copia).some(valor => valor > 0)) throw new Error(`${nome} precisa de um peso positivo`)
  return copia
}

export function lerConfig(env = process.env) {
  const sessao = env.SESSAO || new Date().toISOString().replace(/[:.]/g, '-')
  const modo = env.MODO || 'misto'
  const duracao = +(env.DURACAO_MIN || 50)
  const base = new URL(env.BASE || 'http://localhost:5173')
  if (!['http:', 'https:'].includes(base.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
    throw new Error('BASE precisa apontar para o servidor local de desenvolvimento')
  }
  if (!/^[a-zA-Z0-9][\w.-]{0,95}$/.test(sessao)) throw new Error('SESSAO inválida')
  if (!['acelerado', 'real', 'misto'].includes(modo)) throw new Error('MODO inválido')
  if (!Number.isFinite(duracao) || duracao <= 0) throw new Error('DURACAO_MIN precisa ser positiva')
  return {
    sessao, modo, duracao, base: base.origin, semente: env.SEMENTE || sessao,
    entradas: pesos(env.PESOS_ENTRADA, PESOS_ENTRADA, 'PESOS_ENTRADA'),
    caos: pesos(env.PESOS_CAOS, PESOS_CAOS, 'PESOS_CAOS'),
  }
}
