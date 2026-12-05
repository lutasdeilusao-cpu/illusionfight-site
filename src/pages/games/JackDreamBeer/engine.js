import { CONFRONTOS, NIVEL_MAX, efeitosDoClima, equipados, fatorPremio, itemAtivo, nivelAberto, nivelDe, novaBatalha, atravessar } from './combate.js'
import { CIDADES, ITENS, LOJAS, ESPOLIOS, MELHORIA_MAX, ROTAS, SERVICOS, custoMelhoria } from './world.js'

const MAX_AUSENCIA = 8 * 60 * 60
export const PRIMEIRA_CERVEJA = 2
export const VELOCIDADES = [1, 4, 12, 30, 60]

export function novaPartida() {
  return {
    segundos: 0,
    ato: 1,
    cidade: 'marelia',
    local: 'paje',
    saldo: { cerveja: 0, notas: 0, material: 0, fragmentos: 0, lente: 0 },
    itens: {},
    desequipados: {},
    batalha: null,
    resultado: null,
    flags: {},
    espolio: {},
    niveis: {},
    nivelEscolhido: {},
    melhorias: {},
    concluidas: {},
    rotas: {},
    eventos: [],
    tela: 'titulo',
    velocidade: 1,
    erro: null,
  }
}

export { eNoite, proximoHorario, clima } from './tempo.js'
import { eNoite, proximoHorario, clima } from './tempo.js'

function disponibilidadeNoturna(segundos, rota) {
  return rota.noturna && !eNoite(segundos) ? segundos + proximoHorario(segundos) : segundos
}

function produzPorMinuto(estado) {
  return estado.itens.fermentador ? 12 : 6
}

export const taxaDeProducao = produzPorMinuto

function ajustarSaldo(saldo, valores, fator = 1) {
  const atualizado = { ...saldo }
  for (const [moeda, quantidade] of Object.entries(valores)) {
    atualizado[moeda] += quantidade * fator
  }
  return atualizado
}

function podePagar(saldo, custo) {
  return Object.entries(custo).every(([moeda, quantidade]) => saldo[moeda] >= quantidade)
}

function registrar(estado, tipo, alvo) {
  const [ultimo, ...anteriores] = estado.eventos
  const repetido = tipo === 'concluida' && ultimo?.tipo === tipo && ultimo.alvo === alvo
  const evento = { tipo, alvo, segundos: estado.segundos }
  if (repetido) evento.total = (ultimo.total ?? 1) + 1
  return {
    ...estado,
    eventos: [evento, ...(repetido ? anteriores : estado.eventos)].slice(0, 24),
  }
}

export function destinoLiberado(estado, cidade) {
  return cidade === 'marelia' || (cidade === 'auranis' && estado.flags.caisAberto) ||
    (cidade === 'karnazar' && estado.ato >= 3)
}

export function localDisponivel(estado, local) {
  if (local === 'onibus') return !!estado.flags.bengala
  if (local === 'boteco') return !!estado.concluidas.onibus
  if (local === 'oficina') return !!estado.flags.visitouCais
  if (local === 'estacao') return !!estado.flags.caisAberto
  if (['guiche', 'torre'].includes(local)) return !!estado.flags.sinal
  if (local === 'ilha') return !!estado.flags.ilhaAberta
  return true
}

export function rotaLiberada(estado, id) {
  switch (id) {
    case 'onibus': return !!estado.flags.bengala
    case 'boteco': return !!estado.concluidas.onibus
    case 'cais': return !!estado.flags.sinal
    case 'remessa': return !!estado.concluidas.cais
    case 'porto': return estado.ato >= 3
    case 'caisNoite': return !!estado.flags.lenteInstalada
    case 'rotaBoteco':
    case 'rotaOficina': return !!estado.flags[id]
    case 'becos': return !!estado.concluidas.onibus
    case 'ferrovia': return !!estado.concluidas.cais
    case 'telhados': return estado.ato >= 3
    case 'mina': return !!estado.concluidas.porto
    case 'geleira': return !!estado.concluidas.caisNoite
    case 'ilha': return !!estado.flags.ilhaAberta && !estado.concluidas.ilha
    default: return false
  }
}

function premioDaRota(estado, id, nivel = CONFRONTOS[id] ? nivelDe(estado, id) : 1) {
  const premio = Object.fromEntries(Object.entries(ROTAS[id].premio).map(([m, v]) => [m, Math.round(v * fatorPremio(nivel))]))
  if (itemAtivo(estado, 'mochila') && premio.cerveja) premio.cerveja += 4
  if (itemAtivo(estado, 'engradado') && id === 'remessa') premio.material += 1
  return premio
}

function iniciarRodada(estado, id, auto) {
  const rota = ROTAS[id]
  if (!podePagar(estado.saldo, rota.custo)) {
    if (!auto) return { ...estado, erro: 'saldo' }
    return registrar({
      ...estado,
      rotas: { ...estado.rotas, [id]: { auto: false, estado: 'interrompida', proximo: null } },
    }, 'interrompida', id)
  }

  const inicio = disponibilidadeNoturna(estado.segundos, rota)
  if (inicio > estado.segundos) {
    return {
      ...estado,
      rotas: { ...estado.rotas, [id]: { auto, estado: 'aguardando', inicio: estado.segundos, proximo: inicio } },
    }
  }
  const fx = efeitosDoClima(estado)
  let fator = itemAtivo(estado, 'sobretudo') && ['porto', 'ilha'].includes(id) ? .75 : 1
  if (fx.chuva && !itemAtivo(estado, 'capa')) fator *= 1.2
  if (fx.frio) fator *= 1.3
  const duracao = Math.ceil(rota.duracao * fator)
  return {
    ...estado,
    saldo: ajustarSaldo(estado.saldo, rota.custo, -1),
    rotas: { ...estado.rotas, [id]: { auto, estado: 'andamento', inicio, proximo: inicio + duracao } },
  }
}

function concluirRodada(estado, id) {
  const atividade = estado.rotas[id]
  if (atividade.estado === 'aguardando') {
    const resultado = iniciarRodada(estado, id, atividade.auto)
    if (!resultado.erro) return resultado
    return registrar({
      ...estado,
      rotas: { ...estado.rotas, [id]: { auto: false, estado: 'interrompida', proximo: null } },
    }, 'interrompida', id)
  }
  if (CONFRONTOS[id]) return lutaAutomatica(estado, id, atividade)
  const atualizado = creditarRota(estado, id)
  return atividade.auto && id !== 'ilha' ? iniciarRodada(atualizado, id, true) : atualizado
}

function somarEspolio(estado, espolio = {}) {
  const atual = { ...(estado.espolio ?? {}) }
  for (const [id, n] of Object.entries(espolio)) atual[id] = (atual[id] ?? 0) + n
  return { ...estado, espolio: atual }
}

function abrirNivel(estado, id, nivel) {
  if (id === 'ilha' || nivel >= NIVEL_MAX || nivelAberto(estado, id) > nivel) return estado
  return { ...estado, niveis: { ...(estado.niveis ?? {}), [id]: nivel + 1 } }
}

// Simula a travessia inteira com a política do Jack (gole com vida baixa, especial quando carrega).
export function simular(estado, rota, nivel = nivelDe(estado, rota)) {
  let b = { ...novaBatalha(estado, rota), nivel }
  let cerveja = estado.saldo.cerveja
  for (let i = 0; i < 3000 && b.vida > 0 && b.distancia < 100; i++) {
    if (b.vidaRival != null && b.vida <= b.vidaMax * .35 && b.goles < GOLE.maximo && cerveja >= GOLE.custo) {
      cerveja -= GOLE.custo
      b = { ...b, vida: Math.min(b.vidaMax, b.vida + b.cura), goles: b.goles + 1 }
      continue
    }
    const especial = b.vidaRival != null && b.carga >= b.cargaMax
    b = atravessar(especial ? { ...b, especial: true } : b)
  }
  return { venceu: b.vida > 0, vida: b.vida / b.vidaMax, goles: b.goles, espolio: b.espolio, distancia: b.distancia }
}

// 0 = tranquilo … 3 = Jack não volta
export function perigo(estado, rota, nivel) {
  const r = simular(estado, rota, nivel)
  if (!r.venceu) return 3
  if (r.goles >= 2 || r.vida < .3) return 2
  if (r.goles || r.vida < .7) return 1
  return 0
}

function lutaAutomatica(estado, id, atividade) {
  const nivel = nivelDe(estado, id)
  const r = simular(estado, id, nivel)
  // a rota automática farma no nível escolhido; se perder, desce um nível e continua
  let atual = somarEspolio({ ...estado, saldo: ajustarSaldo(estado.saldo, { cerveja: r.goles * GOLE.custo }, -1) }, r.espolio)
  atual = { ...atual, nivelEscolhido: { ...(atual.nivelEscolhido ?? {}), [id]: r.venceu ? nivel : Math.max(1, nivel - 1) } }
  if (!r.venceu) {
    const caiu = registrar({
      ...atual,
      rotas: { ...atual.rotas, [id]: { auto: false, estado: 'derrota', proximo: null } },
    }, 'derrota', id)
    return atividade.auto && nivel > 1 ? iniciarRodada(caiu, id, true) : caiu
  }
  atual = creditarRota(abrirNivel(atual, id, nivel), id)
  return atividade.auto ? iniciarRodada(atual, id, true) : atual
}

function creditarRota(estado, id) {
  const conclusoes = (estado.concluidas[id] ?? 0) + 1
  return registrar({
    ...estado,
    saldo: ajustarSaldo(estado.saldo, premioDaRota(estado, id)),
    concluidas: { ...estado.concluidas, [id]: conclusoes },
    rotas: { ...estado.rotas, [id]: { auto: false, estado: 'concluida', proximo: null } },
    tela: id === 'ilha' ? 'final' : estado.tela,
  }, 'concluida', id)
}

function abrirBatalha(estado, id) {
  const { custo } = ROTAS[id]
  if (!podePagar(estado.saldo, custo)) return { ...estado, erro: 'saldo' }

  return {
    ...estado,
    saldo: ajustarSaldo(estado.saldo, custo, -1),
    batalha: novaBatalha(estado, id),
    resultado: null,
    tela: 'batalha',
    rotas: { ...estado.rotas, [id]: { auto: false, estado: 'emCombate', proximo: null } },
  }
}

function encerrarBatalha(estado, desfecho) {
  const { batalha } = estado
  const id = batalha.rota
  const venceu = desfecho === 'vitoria'
  const tela = estado.tela === 'batalha' ? 'resultado' : estado.tela
  const base = {
    ...estado,
    batalha: null,
    resultado: { rota: id, desfecho, origem: batalha.origem, distancia: batalha.distancia, nivel: batalha.nivel ?? 1,
      premio: venceu ? premioDaRota(estado, id, batalha.nivel ?? 1) : {}, espolio: batalha.espolio ?? {} },
    tela,
  }
  const comEspolio = somarEspolio(base, batalha.espolio)
  if (venceu) return { ...creditarRota(abrirNivel(comEspolio, id, batalha.nivel ?? 1), id), tela }
  return registrar({
    ...comEspolio,
    saldo: ajustarSaldo(comEspolio.saldo, ROTAS[id].custo),
    rotas: { ...comEspolio.rotas, [id]: { auto: false, estado: desfecho, proximo: null } },
  }, desfecho, id)
}

export function restaurarPercurso(estado) {
  if (!estado.batalha || estado.batalha.versaoPercurso === 2) return estado
  return { ...estado, batalha: novaBatalha(estado, estado.batalha.rota, estado.batalha) }
}

export const GOLE = { custo: 3, cura: 10, maximo: 3 }
export const CARGA_ESPECIAL = 4
export const limiteAuto = estado => Math.min(3, estado.ato)

function beber(estado) {
  const b = estado.batalha
  if (!b || b.vida >= b.vidaMax || (b.goles ?? 0) >= GOLE.maximo || estado.saldo.cerveja < GOLE.custo) return null
  return {
    ...estado,
    saldo: ajustarSaldo(estado.saldo, { cerveja: GOLE.custo }, -1),
    batalha: { ...b, vida: Math.min(b.vidaMax, b.vida + (b.cura ?? GOLE.cura)), goles: (b.goles ?? 0) + 1, ultimo: { gole: b.cura ?? GOLE.cura } },
  }
}

function seguirPercurso(estado) {
  const b = estado.batalha
  // política de recuperação: com vida baixa, Jack bebe sozinho (gasta cerveja)
  if (b.vidaRival != null && b.vida <= b.vidaMax * .35) {
    const bebeu = beber(estado)
    if (bebeu) return { ...bebeu, batalha: { ...bebeu.batalha, proximo: b.proximo + 1, passo: b.passo + 1 } }
  }
  // longe da tela, o especial sai sozinho quando carrega
  const especial = estado.tela !== 'batalha' && (b.carga ?? 0) >= (b.cargaMax ?? CARGA_ESPECIAL) && b.vidaRival != null
  const batalha = atravessar(especial ? { ...b, especial: true } : b)
  const atualizado = { ...estado, batalha }
  if (!batalha.vida) return encerrarBatalha(atualizado, 'derrota')
  if (batalha.distancia >= 100) return encerrarBatalha(atualizado, 'vitoria')
  return atualizado
}

export function avancar(estado, intervalo) {
  if (['titulo', 'intro'].includes(estado.tela) || !Number.isFinite(intervalo) || intervalo <= 0) return estado
  const fim = estado.segundos + Math.min(MAX_AUSENCIA, Math.floor(intervalo))
  let atual = restaurarPercurso(estado)
  while (atual.segundos < fim) {
    const eventos = Object.entries(atual.rotas)
      .filter(([, rota]) => rota.proximo !== null)
      .sort(([nomeA, a], [nomeB, b]) => a.proximo - b.proximo || nomeA.localeCompare(nomeB))
    const proximosSegundos = Math.min(fim, eventos[0]?.[1].proximo ?? fim, atual.batalha?.proximo ?? fim)
    const produzido = Math.floor(proximosSegundos * produzPorMinuto(atual) / 60) -
      Math.floor(atual.segundos * produzPorMinuto(atual) / 60)
    atual = {
      ...atual,
      segundos: proximosSegundos,
      saldo: ajustarSaldo(atual.saldo, { cerveja: produzido }),
    }
    for (const [id, rota] of eventos) {
      if (rota.proximo === proximosSegundos) atual = concluirRodada(atual, id)
    }
    if (atual.batalha?.proximo === proximosSegundos) atual = seguirPercurso(atual)
  }
  return atual
}

export function tarefaAtual(estado) {
  if (!estado.flags.bengala) return 'bengala'
  if (!estado.concluidas.onibus) return 'onibus'
  if (!estado.concluidas.boteco) return 'boteco'
  if (!estado.flags.caisAberto) return 'abrirCais'
  if (!estado.flags.visitouCais) return 'visitarCais'
  if (!estado.flags.sinal) return 'sinal'
  if (!estado.concluidas.cais) return 'cais'
  if (!estado.concluidas.remessa) return 'remessa'
  if (!estado.flags.rotaBoteco && !estado.flags.rotaOficina) return 'escolherProjeto'
  if (estado.ato < 3) return 'torre'
  if (!estado.concluidas.porto) return 'porto'
  if (!estado.flags.lenteInstalada) return 'observatorio'
  if (!estado.concluidas.caisNoite) return 'caisNoite'
  if (!estado.flags.ilhaAberta) return 'embarcadouro'
  return estado.concluidas.ilha ? 'final' : 'ilha'
}

export function interacaoLocal(estado) {
  const { local, flags, concluidas, ato } = estado
  if (local === 'paje' && !flags.bengala) return 'bengala'
  if (local === 'boteco' && concluidas.boteco && !flags.caisAberto) return 'abrirCais'
  if (local === 'oficina' && flags.visitouCais && !flags.sinal) return 'sinal'
  if (local === 'torre' && (flags.rotaBoteco || flags.rotaOficina) && ato < 3) return 'torre'
  if (local === 'observatorio' && concluidas.porto && !flags.lenteInstalada) return 'observatorio'
  if (local === 'embarcadouro' && concluidas.caisNoite && !flags.ilhaAberta) return 'embarcadouro'
  return null
}

function interagir(estado) {
  const id = interacaoLocal(estado)
  const flags = {
    bengala: 'bengala',
    abrirCais: 'caisAberto',
    sinal: 'sinal',
    observatorio: 'lenteInstalada',
    embarcadouro: 'ilhaAberta',
  }
  if (id === 'torre') return registrar({ ...estado, ato: 3 }, 'marco', id)
  if (!id) return estado
  return registrar({ ...estado, flags: { ...estado.flags, [flags[id]]: true } }, 'marco', id)
}

export function reduzir(estado, acao) {
  if (acao.tipo === 'avancar') return avancar(estado, acao.segundos)
  const base = { ...estado, erro: null }
  const { id } = acao

  switch (acao.tipo) {
    case 'comecar': return { ...novaPartida(), tela: 'intro' }
    case 'concluirIntro': return estado.tela === 'intro' ? { ...base, tela: 'producao' } : estado
    case 'sairParaRua':
      return estado.tela === 'producao' && estado.saldo.cerveja >= PRIMEIRA_CERVEJA
        ? { ...base, tela: 'mapa' }
        : estado
    case 'titulo': return { ...base, tela: 'titulo' }
    case 'continuar': return { ...base, tela: estado.concluidas.ilha ? 'final' : 'mapa' }
    case 'tela': return { ...base, tela: id }
    case 'acompanhar':
      return base.batalha ? { ...base, tela: 'batalha' } : estado
    case 'verResultado':
      return base.resultado ? { ...base, tela: 'resultado' } : estado
    case 'retirada':
      return base.batalha ? encerrarBatalha(base, 'retirada') : estado
    case 'resultado': {
      if (!base.resultado) return estado
      const { rota, desfecho, origem } = base.resultado
      return { ...base, resultado: null, tela: rota === 'ilha' && desfecho === 'vitoria' ? 'final' : origem }
    }
    case 'equipar':
    {
      const espaco = ITENS[id]?.espaco
      if (!espaco || !base.itens[id]) return estado
      const atual = equipados(base)
      return { ...base, equipado: { ...atual, [espaco]: atual[espaco] === id ? null : id } }
    }
    case 'gole': {
      if (!base.batalha) return estado
      return beber(base) ?? { ...base, erro: 'saldo' }
    }
    case 'especial':
      if (!base.batalha || (base.batalha.carga ?? 0) < (base.batalha.cargaMax ?? CARGA_ESPECIAL) || base.batalha.vidaRival == null) return estado
      return { ...base, batalha: { ...base.batalha, especial: true } }
    case 'nivel': {
      const nivel = acao.extra
      if (!CONFRONTOS[id] || nivel < 1 || nivel > nivelAberto(base, id)) return estado
      return { ...base, nivelEscolhido: { ...(base.nivelEscolhido ?? {}), [id]: nivel } }
    }
    case 'melhorar': {
      const atual = base.melhorias?.[id] ?? 0
      if (!ITENS[id]?.espaco || !base.itens[id] || atual >= MELHORIA_MAX) return estado
      const custo = custoMelhoria(id, atual)
      const bolso = { ...base.saldo, ...(base.espolio ?? {}) }
      if (!Object.entries(custo).every(([m, n]) => (bolso[m] ?? 0) >= n)) return { ...base, erro: 'saldo' }
      const saldo = { ...base.saldo }
      const espolio = { ...(base.espolio ?? {}) }
      for (const [m, n] of Object.entries(custo)) (m in saldo ? saldo : espolio)[m] -= n
      return registrar({ ...base, saldo, espolio, melhorias: { ...(base.melhorias ?? {}), [id]: atual + 1 } }, 'melhoria', id)
    }
    case 'qaBonus':
      return somarEspolio({ ...base, saldo: ajustarSaldo(base.saldo, { cerveja: 100, notas: 30, fragmentos: 20, material: 1, lente: 1 }) },
        Object.fromEntries(ESPOLIOS.map(id => [id, 3])))
    case 'velocidade': return VELOCIDADES.includes(id) ? { ...base, velocidade: id } : estado
    case 'horario': return avancar(base, proximoHorario(base.segundos))
    case 'interagir': return interagir(base)
    case 'local':
      if (!CIDADES[base.cidade].locais.includes(id) || !localDisponivel(base, id)) return estado
      return { ...base, local: id }
    case 'viajar':
      if (id === base.cidade || !CIDADES[id] || !destinoLiberado(base, id)) return estado
      return registrar({
        ...base,
        cidade: id,
        local: CIDADES[id].locais[0],
        ato: id === 'auranis' && base.flags.sinal ? Math.max(2, base.ato) : base.ato,
        flags: { ...base.flags, visitouCais: base.flags.visitouCais || id === 'auranis' },
      }, 'viagem', id)
    case 'comprar': {
      const item = ITENS[id] ?? SERVICOS[id]
      if (!item || !podePagar(base.saldo, { [item.moeda]: item.preco })) return { ...base, erro: 'saldo' }
      if (ITENS[id] && (!base.flags.bengala || item.cidade !== base.cidade || !LOJAS[base.local]?.includes(id) || base.itens[id])) return estado
      if (SERVICOS[id] && (base.local !== 'oficina' || base.flags.rotaBoteco || base.flags.rotaOficina)) return estado
      const novo = { ...base, saldo: ajustarSaldo(base.saldo, { [item.moeda]: item.preco }, -1) }
      const campo = ITENS[id] ? 'itens' : 'flags'
      const comprado = { ...novo, [campo]: { ...base[campo], [id]: true } }
      const espaco = ITENS[id]?.espaco
      if (espaco && !equipados(base)[espaco]) comprado.equipado = { ...equipados(base), [espaco]: id }
      return registrar(comprado, 'compra', id)
    }
    case 'rota':
      if (base.batalha || !rotaLiberada(base, id) || base.rotas[id]?.proximo != null) return estado
      return CONFRONTOS[id]
        ? base.resultado ? { ...base, tela: 'resultado' } : abrirBatalha(base, id)
        : iniciarRodada(base, id, false)
    case 'auto': {
      if (base.batalha?.rota === id || !rotaLiberada(base, id) || !base.concluidas[id]) return estado
      const rota = base.rotas[id]
      if (rota?.auto) {
        const atualizado = rota.estado === 'aguardando'
          ? { auto: false, estado: 'concluida', proximo: null }
          : { ...rota, auto: false }
        return { ...base, rotas: { ...base.rotas, [id]: atualizado } }
      }
      if (Object.values(base.rotas).filter(atividade => atividade.auto).length >= limiteAuto(base)) return { ...base, erro: 'limite' }
      if (rota?.proximo != null) return { ...base, rotas: { ...base.rotas, [id]: { ...rota, auto: true } } }
      return iniciarRodada(base, id, true)
    }
    default: return estado
  }
}
