import { CONFRONTOS_MASMORRAS, MASMORRAS, TRECHOS_MASMORRAS } from './masmorras.js'
import { CONFRONTOS_ALBUM, ROTAS_ALBUM, TRECHOS_ALBUM } from './album.js'
import { NIVEL_MURO, NIVEL_PERSONAGEM_MAX, nivelDoBando, nivelMinimoDoDegrau } from './progressao.js'
import { ESPOLIO_DO_RIVAL, ROTAS } from './world.js'
import { atributosMembro, FAIXAS } from './bando.js'

export { atributosMembro, efeitosDoClima, equipados, itemAtivo, melhoria } from './bando.js'

// Cada rota mistura bichos do sonho e a bandidagem dos anos 50. O último de cada rota é o chefe.
export const CONFRONTOS = {
  onibus: [
    { rival: 'rato', inicio: 18, vida: 7, dano: 1, escala: .62 },
    { rival: 'caoFuligem', inicio: 30, vida: 8, dano: 1, escala: .57 },
    { rival: 'malandro', inicio: 50, vida: 10, dano: 2, escala: .9 },
    { rival: 'espantalhoTrilhos', inicio: 66, vida: 10, dano: 2, escala: .89 },
    { rival: 'guardaMargem', inicio: 84, vida: 15, dano: 3, escala: .93 },
  ],
  cais: [
    { rival: 'gaivota', inicio: 13, vida: 8, dano: 2, escala: .6 },
    { rival: 'caranguejoFerrugem', inicio: 28, vida: 10, dano: 2, escala: .43 },
    { rival: 'saqueadorTrapiche', inicio: 45, vida: 10, dano: 2, escala: .88 },
    { rival: 'vigia', inicio: 64, vida: 13, dano: 3, escala: .95 },
    { rival: 'michael', inicio: 83, vida: 16, dano: 3, escala: .96 },
  ],
  porto: [
    { rival: 'corvoEscoria', inicio: 13, vida: 10, dano: 2, escala: .53 },
    { rival: 'lobo', inicio: 28, vida: 12, dano: 3, escala: .7 },
    { rival: 'andarilhoFerro', inicio: 45, vida: 14, dano: 3, escala: .74 },
    { rival: 'sentinela', inicio: 64, vida: 15, dano: 3, escala: .95 },
    { rival: 'furaBucho', inicio: 83, vida: 26, dano: 5, escala: .98 },
  ],
  ilha: [
    { rival: 'lagartoBrasa', inicio: 12, vida: 10, dano: 2, escala: .51 },
    { rival: 'lobo', inicio: 24, vida: 14, dano: 3, escala: .7 },
    { rival: 'custodioTorre', inicio: 40, vida: 20, dano: 5, escala: .94 },
    { rival: 'capanga', inicio: 58, vida: 24, dano: 6, escala: .92 },
    { rival: 'kronos', inicio: 83, vida: 48, dano: 8, escala: 1 },
  ],
  becos: [
    { rival: 'gatoBeco', inicio: 15, vida: 8, dano: 1, escala: .55 },
    { rival: 'punguista', inicio: 32, vida: 10, dano: 2, escala: .86 },
    { rival: 'malandro', inicio: 50, vida: 11, dano: 2, escala: .9 },
    { rival: 'agiota', inicio: 67, vida: 12, dano: 2, escala: .95 },
    { rival: 'carvao', inicio: 84, vida: 20, dano: 3, escala: 1 },
  ],
  ferrovia: [
    { rival: 'morcegoVapor', inicio: 14, vida: 10, dano: 2, escala: .6 },
    { rival: 'foguista', inicio: 30, vida: 12, dano: 3, escala: .88 },
    { rival: 'andarilhoFerro', inicio: 47, vida: 14, dano: 3, escala: .74 },
    { rival: 'guardaFreio', inicio: 65, vida: 14, dano: 3, escala: .95 },
    { rival: 'anderson', inicio: 84, vida: 28, dano: 5, escala: 1 },
  ],
  telhados: [
    { rival: 'gargula', inicio: 14, vida: 12, dano: 3, escala: .58 },
    { rival: 'ladraoTelhado', inicio: 30, vida: 13, dano: 3, escala: .86 },
    { rival: 'corvoEscoria', inicio: 47, vida: 12, dano: 3, escala: .53 },
    { rival: 'corujao', inicio: 65, vida: 15, dano: 4, escala: .95 },
    { rival: 'ferrugem', inicio: 84, vida: 30, dano: 5, escala: 1 },
  ],
  mina: [
    { rival: 'toupeira', inicio: 14, vida: 14, dano: 3, escala: .62 },
    { rival: 'mineiro', inicio: 30, vida: 16, dano: 4, escala: .88 },
    { rival: 'lagartoBrasa', inicio: 47, vida: 14, dano: 3, escala: .51 },
    { rival: 'golemCarvao', inicio: 65, vida: 18, dano: 4, escala: .95 },
    { rival: 'jason', inicio: 84, vida: 36, dano: 6, escala: 1 },
  ],
  geleira: [
    { rival: 'loboNevasca', inicio: 14, vida: 16, dano: 4, escala: .7 },
    { rival: 'espectroNeve', inicio: 30, vida: 18, dano: 4, escala: .9 },
    { rival: 'loboNevasca', inicio: 47, vida: 18, dano: 4, escala: .7 },
    { rival: 'g1320', inicio: 65, vida: 20, dano: 5, escala: .95 },
    { rival: 'retalho', inicio: 84, vida: 44, dano: 7, escala: 1 },
  ],
  feira: [
    { rival: 'gatoBeco', inicio: 14, vida: 9, dano: 2, escala: .55 },
    { rival: 'g1404', inicio: 31, vida: 11, dano: 2, escala: .9 },
    { rival: 'punguista', inicio: 48, vida: 12, dano: 2, escala: .86 },
    { rival: 'g1106', inicio: 66, vida: 13, dano: 3, escala: .9 },
    { rival: 'cobrador', inicio: 84, vida: 24, dano: 4, escala: 1 },
  ],
  conjunto: [
    { rival: 'g1110', inicio: 14, vida: 12, dano: 3, escala: .8 },
    { rival: 'g1111', inicio: 30, vida: 14, dano: 3, escala: .92 },
    { rival: 'policial', inicio: 47, vida: 15, dano: 3, escala: .94 },
    { rival: 'policial', inicio: 65, vida: 16, dano: 4, escala: .94 },
    { rival: 'duarte', inicio: 84, vida: 32, dano: 5, escala: 1 },
  ],
  escadaria: [
    { rival: 'g1114', inicio: 14, vida: 14, dano: 3, escala: .86 },
    { rival: 'g1113', inicio: 30, vida: 14, dano: 3, escala: .8 },
    { rival: 'g1409', inicio: 47, vida: 16, dano: 4, escala: .86 },
    { rival: 'g1115', inicio: 65, vida: 17, dano: 4, escala: .9 },
    { rival: 'zefa', inicio: 84, vida: 38, dano: 6, escala: 1 },
  ],
  portaAco: [
    { rival: 'g1116', inicio: 14, vida: 17, dano: 4, escala: .95 },
    { rival: 'g1218', inicio: 30, vida: 18, dano: 4, escala: .93 },
    { rival: 'g1117', inicio: 47, vida: 19, dano: 5, escala: .95 },
    { rival: 'policial', inicio: 65, vida: 20, dano: 5, escala: .94 },
    { rival: 'contador', inicio: 84, vida: 42, dano: 7, escala: 1 },
  ],
  festa: [
    { rival: 'g1119', inicio: 12, vida: 20, dano: 5, escala: .96 },
    { rival: 'g1414', inicio: 28, vida: 20, dano: 5, escala: .93 },
    { rival: 'g1120', inicio: 44, vida: 22, dano: 6, escala: .95 },
    { rival: 'brock', inicio: 64, vida: 36, dano: 7, escala: 1 },
    { rival: 'rei', inicio: 84, vida: 56, dano: 9, escala: 1 },
  ],
}

export const TRECHOS = {
  feira: [
    { nome: 'barracasLona', inicio: 0, arte: 'via-feira-1' },
    { nome: 'corredorPeixe', inicio: 33, arte: 'via-feira-2' },
    { nome: 'docaFeira', inicio: 66, arte: 'via-feira-3' },
  ],
  conjunto: [
    { nome: 'blocoA', inicio: 0, arte: 'via-conjunto-1' },
    { nome: 'corredorConjunto', inicio: 33, arte: 'via-conjunto-2' },
    { nome: 'telhadoConjunto', inicio: 66, arte: 'via-conjunto-3' },
  ],
  escadaria: [
    { nome: 'pePorto', inicio: 0, arte: 'via-escadaria-1' },
    { nome: 'meioEscadaria', inicio: 33, arte: 'via-escadaria-2' },
    { nome: 'topoMorro', inicio: 66, arte: 'via-escadaria-3' },
  ],
  portaAco: [
    { nome: 'muroAlto', inicio: 0, arte: 'via-portaAco-1' },
    { nome: 'jardimMansao', inicio: 33, arte: 'via-portaAco-2' },
    { nome: 'cofreContador', inicio: 66, arte: 'via-portaAco-3' },
  ],
  festa: [
    { nome: 'filaClube', inicio: 0, arte: 'via-festa-1' },
    { nome: 'salaoFesta', inicio: 33, arte: 'via-festa-2' },
    { nome: 'tronoRei', inicio: 66, arte: 'via-festa-3' },
  ],
  onibus: [
    { nome: 'viagemDeOnibus', inicio: 0, arte: 'luta-onibus', transporte: true },
    { nome: 'pontoViaduto', inicio: 12, arte: 'via-onibus-1' },
    { nome: 'becoTrilhos', inicio: 38, arte: 'via-onibus-2' },
    { nome: 'patioMargem', inicio: 69, arte: 'via-onibus-3' },
  ],
  cais: [
    { nome: 'ponteArmazens', inicio: 0, arte: 'via-cais-1' },
    { nome: 'trapiche', inicio: 33, arte: 'via-cais-2' },
    { nome: 'molheFarol', inicio: 66, arte: 'via-cais-3' },
  ],
  porto: [
    { nome: 'linhaVagoes', inicio: 0, arte: 'via-porto-1' },
    { nome: 'trilhosManutencao', inicio: 33, arte: 'via-porto-2' },
    { nome: 'platoDepositos', inicio: 66, arte: 'via-porto-3' },
  ],
  ilha: [
    { nome: 'praiaBasalto', inicio: 0, arte: 'via-ilha-1' },
    { nome: 'ruinasBrasa', inicio: 31, arte: 'via-ilha-2' },
    { nome: 'torreKronos', inicio: 63, arte: 'via-ilha-3' },
  ],
  becos: [
    { nome: 'becoEscadas', inicio: 0, arte: 'via-becos-1' },
    { nome: 'patioCassino', inicio: 33, arte: 'via-becos-2' },
    { nome: 'galpaoAgiota', inicio: 66, arte: 'via-becos-3' },
  ],
  ferrovia: [
    { nome: 'patioFerroviario', inicio: 0, arte: 'via-ferrovia-1' },
    { nome: 'tunelVapor', inicio: 33, arte: 'via-ferrovia-2' },
    { nome: 'casaMaquinas', inicio: 66, arte: 'via-ferrovia-3' },
  ],
  telhados: [
    { nome: 'chamines', inicio: 0, arte: 'via-telhados-1' },
    { nome: 'claraboias', inicio: 33, arte: 'via-telhados-2' },
    { nome: 'relogio', inicio: 66, arte: 'via-telhados-3' },
  ],
  mina: [
    { nome: 'bocaMina', inicio: 0, arte: 'via-mina-1' },
    { nome: 'galeriaCristal', inicio: 33, arte: 'via-mina-2' },
    { nome: 'fornalha', inicio: 66, arte: 'via-mina-3' },
  ],
  geleira: [
    { nome: 'campoAurora', inicio: 0, arte: 'via-geleira-1' },
    { nome: 'canionGelo', inicio: 33, arte: 'via-geleira-2' },
    { nome: 'salaoCongelado', inicio: 66, arte: 'via-geleira-3' },
  ],
}

// Masmorras opcionais de farm (2 por bairro): entram nas mesmas tabelas das rotas da trilha
Object.assign(CONFRONTOS, CONFRONTOS_MASMORRAS, CONFRONTOS_ALBUM)
Object.assign(TRECHOS, TRECHOS_MASMORRAS, TRECHOS_ALBUM)

export function trechoAtual(rota, distancia) {
  const trechos = TRECHOS[rota]
  const indice = trechos.findLastIndex(trecho => trecho.inicio <= distancia)
  return { ...trechos[indice], fim: trechos[indice + 1]?.inicio ?? 100 }
}

export const NIVEL_MAX = 10
const NIVEL_DE_ENTRADA = { onibus: 1, becos: 3, ...NIVEL_MURO }
// Cada ponto de perigo acima do primeiro pede mais dois níveis do bando, até o teto.
export const nivelMinimoDaRota = (rota, perigo = 1) => Math.min(NIVEL_PERSONAGEM_MAX,
  (NIVEL_DE_ENTRADA[rota] ?? ROTAS[rota]?.requisito?.nivelMin ?? nivelMinimoDoDegrau(DEGRAU[rota] ?? 0)) + (perigo - 1) * 2)

export function nivelAberto(estado, rota) {
  const nivel = nivelDoBando(estado)
  const minimo = nivelMinimoDaRota(rota)
  if (!CONFRONTOS[rota] || nivel < minimo) return 0
  if (nivel >= NIVEL_PERSONAGEM_MAX) return NIVEL_MAX
  return Math.min(NIVEL_MAX, 1 + Math.floor((nivel - minimo) / 2))
}

export const nivelDe = (estado, rota) => Math.max(1, Math.min(estado.nivelEscolhido?.[rota] ?? 1, nivelAberto(estado, rota)))
export const fatorPremio = nivel => 1 + .35 * (nivel - 1)

// Degrau da rota na trilha de Marelia: quanto mais longe, mais duro (o bando cresce, os rivais também).
// Cada chefe novo pede farm do anterior: nível, espólio, equipamento e melhoria.
export const DEGRAU = { onibus: 0, becos: .8, feira: 1.5, cais: 2.5, porto: 3.5, ferrovia: 4.5, conjunto: 6, telhados: 7,
  escadaria: 8, mina: 9, portaAco: 10, geleira: 11, festa: 12, ilha: 12,
  ...Object.fromEntries(Object.entries({ ...MASMORRAS, ...ROTAS_ALBUM }).map(([id, m]) => [id, m.degrau])) }
export const CURVA = { vida: .5, dano: .18, nivelVida: .42, nivelDano: .26 }
export function encontroAtual(batalha) {
  const base = CONFRONTOS[batalha.rota][batalha.etapa]
  if (!base) return base
  const k = (batalha.nivel ?? 1) - 1
  const d = DEGRAU[batalha.rota] ?? 0
  if (!k && !d) return base
  const vida = base.vida * (1 + CURVA.vida * d) * (1 + CURVA.nivelVida * k)
  const dano = base.dano * (1 + CURVA.dano * d) * (1 + CURVA.nivelDano * k)
  return { ...base, vida: Math.round(vida), dano: Math.round(dano) }
}

// O rival derrotado deixa cair espólio (o chefe sempre; os outros, em um pouco mais da metade das vezes).
function soltarEspolio(batalha, encontro) {
  const id = ESPOLIO_DO_RIVAL[encontro.rival]
  if (!id) return batalha.espolio ?? {}
  const chefe = batalha.etapa === CONFRONTOS[batalha.rota].length - 1
  const sorte = (batalha.passo * 37 + batalha.etapa * 11 + (batalha.nivel ?? 1) * 7) % 100
  if (!chefe && sorte >= 55) return batalha.espolio ?? {}
  const espolio = { ...batalha.espolio }
  espolio[id] = (espolio[id] ?? 0) + (chefe ? 1 + Math.floor((batalha.nivel ?? 1) / 2) : 1)
  if (chefe && (batalha.nivel ?? 1) >= 3) espolio.prata = (espolio.prata ?? 0) + 1
  return espolio
}

export const GOLE = { custo: 3, cura: 10, maximo: 3 }
export const CARGA_ESPECIAL = 4
export const LIMITE_PASSOS = 3000

// Em 36 unidades da linha do tempo, rápida age 9 vezes, média 6 e lenta 4.
const INTERVALO = { rapida: 4, media: 6, lenta: 9 }

export const atributosJack = estado => atributosMembro(estado, 'jack')

function projetarJack(batalha) {
  // Campos consumidos pela ficha antiga enquanto a interface migra para combatentes.
  const jack = batalha.combatentes.find(membro => membro.id === 'jack') ?? batalha.combatentes[0]
  if (!jack) return batalha
  const { vida, vidaMax, ataque, defesa, carga, cargaMax, cura, frio, emboscada } = jack
  return { ...batalha, vida, vidaMax, ataque, defesa, carga, cargaMax, cura, frio, emboscada,
    especial: batalha.comando?.tipo === 'especial' }
}

export function criarBatalhaDeBando(estado, rota, { anterior, nivel = anterior?.nivel ?? nivelDe(estado, rota) } = {}) {
  const party = estado.bando?.party ?? ['jack']
  const combatentes = party.map((id, i) => {
    const atributos = atributosMembro(estado, id)
    const legado = id === 'jack' ? anterior : null
    const vida = legado?.vida ?? atributos.vida
    return {
      ...atributos, id, faixa: FAIXAS[i], vida, vidaMax: legado?.vidaMax ?? atributos.vida,
      ataque: legado?.ataque ?? atributos.ataque, defesa: legado?.defesa ?? atributos.defesa,
      cura: legado?.cura ?? atributos.cura, frio: legado?.frio ?? atributos.frio,
      emboscada: legado?.emboscada ?? atributos.emboscada,
      carga: legado?.carga ?? 0, cargaMax: legado?.cargaMax ?? atributos.cargaMax,
      proximoTurno: INTERVALO[atributos.velocidade], golpes: 0, ko: vida <= 0,
    }
  })
  const distancia = anterior?.distancia ?? 0
  const etapa = anterior?.etapa ?? CONFRONTOS[rota].filter(encontro => encontro.inicio < distancia).length
  return projetarJack({
    rota, percurso: true, versaoPercurso: 3, nivel,
    distancia, etapa, passo: anterior?.passo ?? 0, espolio: anterior?.espolio ?? {},
    origem: anterior?.origem ?? estado.tela, proximo: anterior?.proximo ?? estado.segundos + 1,
    duracao: anterior?.duracao ?? ROTAS[rota].duracao,
    ultimo: migrarUltimo(anterior?.ultimo, rota, etapa), combatentes,
    vidaRival: anterior?.vidaRival ?? null, proximoRival: INTERVALO.media,
    goles: anterior?.goles ?? 0, esperaCombo: 0, dadosViciados: false, rivais: anterior?.rivais ?? {},
    comando: anterior?.especial ? { tipo: 'especial', id: 'jack' } : null,
  })
}

export const novaBatalha = (estado, rota, anterior) => criarBatalhaDeBando(estado, rota, { anterior })

function evento(dados) {
  return {
    atacante: null, alvo: null, dano: 0, recebeu: 0, alvoJack: null,
    especial: false, combo: false, gole: null, derrotado: false, critico: false,
    ...dados,
  }
}

function migrarUltimo(ultimo, rota, etapa) {
  if (!ultimo) return null
  const rival = CONFRONTOS[rota][etapa - Number(Boolean(ultimo.derrotado))]?.rival ?? null
  return evento({
    ...ultimo,
    atacante: ultimo.dano ? 'jack' : null, alvo: ultimo.dano ? rival : null,
    alvoJack: ultimo.recebeu ? 'jack' : null,
    gole: typeof ultimo.gole === 'number' ? { id: 'jack', cura: ultimo.gole } : ultimo.gole ?? null,
  })
}

export function filaDeTurnos(batalha) {
  return batalha.combatentes.filter(membro => !membro.ko)
    .sort((a, b) => a.proximoTurno - b.proximoTurno || FAIXAS.indexOf(a.faixa) - FAIXAS.indexOf(b.faixa))
    .map(({ id, proximoTurno }) => ({ id, turno: proximoTurno }))
}

export function ordenarCombatentes(batalha, party) {
  const porId = new Map(batalha.combatentes.map(membro => [membro.id, membro]))
  const ativos = party.filter(id => porId.has(id))
  const combatentes = ativos.map((id, i) => ({ ...porId.get(id), faixa: FAIXAS[i] }))
  return { ...batalha, combatentes }
}

const especialPronto = membro => !membro.ko && membro.carga >= membro.cargaMax

function alvoDoGole(batalha, cerveja, comando) {
  if (batalha.goles >= GOLE.maximo || !(cerveja >= GOLE.custo)) return null
  const feridos = batalha.combatentes.filter(membro => !membro.ko && membro.vida < membro.vidaMax)
  if (comando?.tipo === 'gole' && comando.id) return feridos.find(membro => membro.id === comando.id) ?? null
  const pior = feridos.reduce((pior, membro) => !pior || membro.vida / membro.vidaMax < pior.vida / pior.vidaMax ? membro : pior, null)
  if (comando?.tipo === 'gole') return pior
  return batalha.vidaRival != null && pior && pior.vida <= pior.vidaMax * .35 ? pior : null
}

function alvoDoEspecial(batalha, comando) {
  if (comando?.tipo !== 'especial' || batalha.vidaRival == null) return null
  return batalha.combatentes.find(membro => (!comando.id || membro.id === comando.id) && especialPronto(membro)) ?? null
}

export function podeComandarCombate(batalha, comando, cerveja) {
  if (batalha.comando) return false
  if (comando.tipo === 'gole') return !!alvoDoGole(batalha, cerveja, comando)
  return !!alvoDoEspecial(batalha, comando)
}

function desfechoDoCombate(batalha) {
  if (batalha.combatentes.every(membro => membro.ko)) return 'derrota'
  if (batalha.distancia >= 100) return 'vitoria'
  return batalha.passo >= LIMITE_PASSOS ? 'impasse' : null
}

export function resumirCombate(batalha) {
  const desfecho = desfechoDoCombate(batalha)
  const vida = batalha.combatentes.reduce((total, membro) => total + membro.vida, 0)
  const maxima = batalha.combatentes.reduce((total, membro) => total + membro.vidaMax, 0)
  return {
    venceu: desfecho === 'vitoria', desfecho, vida: maxima ? vida / maxima : 0,
    goles: batalha.goles, espolio: batalha.espolio, distancia: batalha.distancia, passos: batalha.passo,
    rivais: batalha.rivais ?? {},
  }
}

function golpe(membro, especial, dadosViciados) {
  const golpes = membro.golpes + 1
  // A sequência determinística mantém o mesmo resultado no combate e na previsão.
  const chance = membro.id === 'nina' ? .25 + (membro.critico ?? 0) : 0
  const critico = dadosViciados || Math.floor(golpes * chance) > Math.floor((golpes - 1) * chance)
  const furia = membro.id === 'kim' && membro.vida * 5 < membro.vidaMax * 2
  const dados = especial && membro.id === 'jack'
  // Jack abre com um golpe duplo e deixa o próximo golpe do bando crítico.
  const multiplicador = dados ? 2 : especial ? 3 : 1
  const dano = Math.round(membro.ataque * multiplicador * (furia ? 1.5 : 1) * (critico ? 2 : 1))
  return { dano, critico, dadosViciados: dados, golpes,
    carga: especial ? 0 : Math.min(membro.cargaMax, membro.carga + 1) }
}

function lutar(batalha, base, encontro, { vivos, prontos, antecipado, esperando, combo }) {
  // Em caso de empate, quem está na frente age primeiro. O rival responde depois dos aliados no mesmo instante.
  const daVez = vivos.reduce((primeiro, membro) => membro.proximoTurno < primeiro.proximoTurno ? membro : primeiro)
  const instante = Math.min(daVez.proximoTurno, batalha.proximoRival)
  const atacantes = combo ? prontos : antecipado ? [antecipado] : daVez.proximoTurno === instante ? [daVez] : []
  const especial = combo || !!antecipado || (!esperando && atacantes.some(especialPronto))

  let dano = 0
  let critico = false
  let dadosViciados = batalha.dadosViciados
  const atualizados = new Map()
  for (const membro of atacantes) {
    const acerto = golpe(membro, especial, dadosViciados)
    dano += acerto.dano
    critico ||= acerto.critico
    dadosViciados = acerto.dadosViciados
    atualizados.set(membro.id, { carga: acerto.carga, golpes: acerto.golpes,
      proximoTurno: instante + INTERVALO[membro.velocidade] })
  }
  if (combo) dano = Math.round(dano * 1.5)

  const vidaRival = Math.max(0, batalha.vidaRival - dano)
  const alvoJack = vivos[0]
  const aliadoPendente = vivos.some(membro => !atualizados.has(membro.id) && membro.proximoTurno === instante)
  const contraAtaque = vidaRival > 0 && batalha.proximoRival === instante && !aliadoPendente
  const frio = alvoJack.frio && batalha.passo % 5 === 4 ? 1 : 0
  const recebeu = (contraAtaque ? Math.max(1, encontro.dano + Number(alvoJack.emboscada) - alvoJack.defesa) : 0) + frio
  if (recebeu) {
    const vida = Math.max(0, alvoJack.vida - recebeu)
    atualizados.set(alvoJack.id, { ...atualizados.get(alvoJack.id), vida, ko: vida === 0 })
  }

  return projetarJack({
    ...base,
    combatentes: batalha.combatentes.map(membro => atualizados.has(membro.id) ? { ...membro, ...atualizados.get(membro.id) } : membro),
    vidaRival: vidaRival || null, etapa: batalha.etapa + Number(!vidaRival),
    proximoRival: contraAtaque || !vidaRival ? instante + INTERVALO.media : batalha.proximoRival,
    esperaCombo: esperando ? base.esperaCombo : 0,
    dadosViciados,
    ultimo: evento({ atacante: atacantes[0]?.id ?? (contraAtaque ? encontro.rival : null),
      alvo: dano ? encontro.rival : (recebeu ? alvoJack.id : null),
      dano, recebeu, alvoJack: recebeu ? alvoJack.id : null, especial, combo,
      derrotado: !vidaRival, critico, ...(combo ? { participantes: atacantes.map(membro => membro.id) } : {}),
    }),
    espolio: vidaRival ? batalha.espolio : soltarEspolio(batalha, encontro),
    rivais: !vidaRival && ROTAS_ALBUM[batalha.rota] && /^g\d+$/.test(encontro.rival)
      ? { ...batalha.rivais, [encontro.rival.slice(1)]: true } : batalha.rivais,
  })
}

// O passo também conta quando é gasto em um gole. Comando manual é opcional;
// o saldo vem de fora e o consumidor debita apenas quando ultimo.gole está presente.
export function passoCombate(batalha, { cerveja = 0, comando = batalha.comando } = {}) {
  if (desfechoDoCombate(batalha)) return batalha
  const confronto = encontroAtual(batalha)
  const lutando = batalha.vidaRival != null && !!confronto
  const vivos = lutando ? batalha.combatentes.filter(membro => !membro.ko) : []
  const prontos = vivos.filter(especialPronto)
  const antecipado = alvoDoEspecial(batalha, comando)
  const esperando = !antecipado && prontos.length === 2 && vivos.length === 3 && batalha.esperaCombo < 2
  const combo = !antecipado && prontos.length >= 2 && !esperando
  // O gole passa um passo da espera sem gastar carga. Fora da luta a espera fica pausada.
  const esperaCombo = batalha.esperaCombo + Number(esperando)
  const base = { ...batalha, passo: batalha.passo + 1, proximo: batalha.proximo + 1,
    ultimo: null, comando: null, especial: false, esperaCombo }
  const goleManual = comando?.tipo === 'gole' ? alvoDoGole(batalha, cerveja, comando) : null
  const alvo = goleManual ?? (antecipado || combo ? null : alvoDoGole(batalha, cerveja))
  if (alvo) {
    const cura = Math.min(alvo.cura, alvo.vidaMax - alvo.vida)
    const combatentes = batalha.combatentes.map(membro => membro === alvo ? { ...membro, vida: membro.vida + cura } : membro)
    return projetarJack({ ...base, combatentes, goles: batalha.goles + 1, ultimo: evento({ gole: { id: alvo.id, cura } }) })
  }
  if (lutando) return lutar(batalha, base, confronto, { vivos, prontos, antecipado, esperando, combo })
  const distancia = Math.min(100, batalha.distancia + 100 / batalha.duracao)
  if (confronto && distancia >= confronto.inicio) {
    return { ...base, distancia: confronto.inicio, vidaRival: confronto.vida }
  }
  return { ...base, distancia }
}

export const atravessar = batalha => passoCombate(batalha)
