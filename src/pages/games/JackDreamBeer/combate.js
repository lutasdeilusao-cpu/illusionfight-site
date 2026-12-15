import { CONFRONTOS_MASMORRAS, MASMORRAS, TRECHOS_MASMORRAS } from './masmorras.js'
import { ALBUM, CONFRONTOS_ALBUM, ROTAS_ALBUM, TRECHOS_ALBUM } from './album.js'
import { NIVEL_MURO, NIVEL_PERSONAGEM_MAX, nivelDoBando, nivelMinimoDoDegrau } from './progressao.js'
import { CIDADES, ESPOLIO_DO_RIVAL, ITENS_CURA, LOCAL_DA_TAREFA, ROTAS } from './world.js'
import { atributosMembro, FAIXAS, vidaDisponivel } from './bando.js'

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
    { rival: 'carvao', inicio: 84, vida: 70, dano: 10, escala: 1 },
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

const bairroDaRota = rota => MASMORRAS[rota]?.bairro ?? ROTAS_ALBUM[rota]?.bairro ??
  Object.keys(CIDADES).find(bairro => CIDADES[bairro].locais.includes(LOCAL_DA_TAREFA[rota]))

function capangasDoAlbum(encontros, bairro) {
  return [...new Map(encontros.filter(({ rival }) => {
    if (!/^g\d+$/.test(rival)) return false
    const ficha = ALBUM[rival.slice(1)]
    return ficha?.bairro === bairro && ficha.cargo !== 'general'
  }).map(ficha => [ficha.rival, ficha])).values()]
}

const todosOsEncontros = Object.values(CONFRONTOS).flat()
const catalogoPorBairro = Object.fromEntries(Object.keys(CIDADES).map(bairro =>
  [bairro, capangasDoAlbum(todosOsEncontros, bairro)]))
const catalogoPorRota = Object.fromEntries(Object.entries(CONFRONTOS).map(([rota, encontros]) => {
  const bairro = bairroDaRota(rota)
  const locais = capangasDoAlbum(encontros, bairro)
  return [rota, [...locais, ...catalogoPorBairro[bairro].filter(ficha => !locais.some(local => local.rival === ficha.rival))]]
}))

// Capangas fazem menos pressão por golpe e atacam na cadência lenta.
const CAPANGA = { vida: .6, dano: .6, intervalo: 9 }
const VIDA_POR_TAMANHO_DO_BANDO = [1, .78, .58]
export const VERSAO_PERCURSO = 4
export const SEGUNDOS_POR_PASSO = 2
export const SEGUNDOS_POR_PASSO_ANDANDO = 1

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
// Carvão exige treino na entrada. Os perigos seguintes crescem sobre uma base já alta.
const CURVA_CARVAO = { nivelVida: .18, nivelDano: .09 }

export function encontroAtual(batalha) {
  const base = CONFRONTOS[batalha.rota]?.[batalha.etapa]
  if (!base) return base
  const k = (batalha.nivel ?? 1) - 1
  const d = DEGRAU[batalha.rota] ?? 0
  if (!k && !d) return base
  const { nivelVida, nivelDano } = base.rival === 'carvao' ? CURVA_CARVAO : CURVA
  const pressao = k * k * Math.min(1, Math.max(0, (d - 2.5) / 4))
  const vida = base.vida * (1 + CURVA.vida * d) * (1 + nivelVida * k + .055 * pressao)
  const dano = base.dano * (1 + CURVA.dano * d) * (1 + nivelDano * k + .11 * pressao)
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

export const CARGA_ESPECIAL = 4
export const LIMITE_PASSOS = 3000
const LIMIAR_CURA_AUTO = .3
const ORDEM_CURA_AUTO = ['cafe', 'caldo', 'ressaca']

// Em 36 unidades da linha do tempo, rápida age 9 vezes, média 6 e lenta 4.
const INTERVALO = { rapida: 4, media: 6, lenta: 9 }

export const atributosJack = estado => atributosMembro(estado, 'jack')

function projetarJack(batalha) {
  // Campos consumidos pela ficha antiga enquanto a interface migra para combatentes.
  const jack = batalha.combatentes.find(membro => membro.id === 'jack') ?? batalha.combatentes[0]
  if (!jack) return batalha
  const { vida, vidaMax, ataque, defesa, carga, cargaMax, frio, emboscada } = jack
  return { ...batalha, vida, vidaMax, ataque, defesa, carga, cargaMax, frio, emboscada,
    especial: batalha.comando?.tipo === 'especial' }
}

export function criarBatalhaDeBando(estado, rota, { anterior, nivel = anterior?.nivel ?? nivelDe(estado, rota) } = {}) {
  const party = estado.bando?.party ?? ['jack']
  const combatentes = party.map((id, i) => {
    const atributos = atributosMembro(estado, id)
    const salvo = anterior?.combatentes?.find(membro => membro.id === id)
      ?? (id === 'jack' ? anterior : null)
    const vida = salvo?.vida ?? vidaDisponivel(estado, id, atributos.vida)
    return {
      ...atributos, ...Object.fromEntries(Object.keys(atributos)
        .filter(campo => salvo?.[campo] != null).map(campo => [campo, salvo[campo]])),
      id, faixa: FAIXAS[i], vida, vidaInicial: salvo?.vidaInicial ?? salvo?.vidaMax ?? vida, vidaMax: salvo?.vidaMax ?? atributos.vida,
      carga: salvo?.carga ?? 0, proximoTurno: salvo?.proximoTurno ?? INTERVALO[atributos.velocidade],
      golpes: salvo?.golpes ?? 0, ko: vida <= 0, alvo: null,
    }
  })
  const distancia = anterior?.distancia ?? 0
  const etapa = anterior?.etapa ?? CONFRONTOS[rota].filter(encontro => encontro.inicio < distancia).length
  const batalha = projetarJack({
    rota, percurso: true, versaoPercurso: VERSAO_PERCURSO, nivel,
    distancia, etapa, saindoDoTrecho: anterior?.saindoDoTrecho ?? false, passo: anterior?.passo ?? 0, espolio: anterior?.espolio ?? {},
    capangasDerrotados: anterior?.capangasDerrotados ?? 0,
    nivelDoBando: anterior?.nivelDoBando ?? nivelDoBando(estado),
    inicio: anterior?.inicio ?? estado.segundos,
    custo: anterior?.custo ?? ROTAS[rota].custo,
    origem: anterior?.origem ?? estado.tela, proximo: anterior?.proximo ?? estado.segundos + SEGUNDOS_POR_PASSO,
    duracao: anterior?.duracao ?? ROTAS[rota].duracao,
    ultimo: migrarUltimo(anterior?.ultimo, rota, etapa), combatentes,
    inimigos: [], vidaRival: null, proximoRival: anterior?.proximoRival ?? INTERVALO.media,
    esperaCombo: anterior?.esperaCombo ?? 0,
    dadosViciados: anterior?.dadosViciados ?? false, rivais: anterior?.rivais ?? {},
    comando: anterior?.comando?.tipo === 'gole' ? null
      : anterior?.comando ?? (anterior?.especial ? { tipo: 'especial', id: 'jack' } : null),
  })
  const encontro = encontroAtual(batalha)
  if (!(anterior?.vidaRival > 0) || !encontro) return batalha
  // Um encontro já ativo não deve repetir a aproximação ao reconstruir os inimigos do save.
  return { ...iniciarEncontro(batalha, encontro, anterior.vidaRival), aproximando: anterior.aproximando ?? false }
}

function iniciarEncontro(batalha, encontro, vidaAnterior = encontro.vida) {
  const vivos = batalha.combatentes.filter(membro => !membro.ko)
  if (!vivos.length) return batalha
  const { rota, etapa } = batalha
  const chefe = etapa === CONFRONTOS[rota].length - 1
  const principal = chefe ? vivos.reduce((forte, membro) => membro.ataque > forte.ataque ||
    (membro.ataque === forte.ataque && membro.defesa > forte.defesa) ? membro : forte) : vivos[etapa % vivos.length]
  const catalogo = catalogoPorRota[rota].filter(ficha => ficha.rival !== encontro.rival)
  const vidaPrincipal = Math.round(encontro.vida * VIDA_POR_TAMANHO_DO_BANDO[vivos.length - 1])
  const inimigos = [principal, ...vivos.filter(membro => membro !== principal)].map((membro, i) => {
    const capanga = i > 0
    const ficha = capanga ? catalogo[(etapa + i - 1) % catalogo.length] : encontro
    const vidaMax = Math.max(1, Math.round(vidaPrincipal * (capanga ? CAPANGA.vida : 1)))
    return {
      id: `${etapa}:${i}`, rival: ficha.rival, escala: ficha.escala, alvo: membro.id, faixa: membro.faixa,
      vida: capanga ? vidaMax : Math.min(vidaMax, vidaAnterior), vidaMax,
      dano: capanga ? Math.max(1, Math.round(encontro.dano * CAPANGA.dano)) : encontro.dano,
      intervalo: capanga ? CAPANGA.intervalo : INTERVALO.media,
      proximoTurno: batalha.proximoRival + (capanga ? CAPANGA.intervalo - INTERVALO.media : 0),
    }
  })
  return aplicarAlvos({ ...batalha, inimigos, aproximando: true })
}

function aplicarAlvos(batalha) {
  const vivos = batalha.combatentes.filter(membro => !membro.ko)
  const disponiveis = new Map(vivos.map(membro => [membro.id, membro]))
  const cargaPorAlvo = Object.fromEntries(vivos.map(membro => [membro.id,
    batalha.inimigos.filter(inimigo => inimigo.vida > 0 && inimigo.alvo === membro.id).length]))
  const inimigos = batalha.inimigos.map(inimigo => {
    if (!inimigo.vida) return inimigo
    if (!vivos.length) return { ...inimigo, alvo: null }
    const alvo = disponiveis.get(inimigo.alvo)
    if (alvo) return inimigo.faixa === alvo.faixa ? inimigo : { ...inimigo, faixa: alvo.faixa }
    const substituto = vivos.reduce((melhor, membro) =>
      cargaPorAlvo[membro.id] < cargaPorAlvo[melhor.id] ? membro : melhor)
    cargaPorAlvo[substituto.id]++
    return { ...inimigo, alvo: substituto.id, faixa: substituto.faixa }
  })
  const ativos = inimigos.filter(inimigo => inimigo.vida > 0)
  const combatentes = batalha.combatentes.map(membro => {
    const alvo = membro.ko ? null : (ativos.find(inimigo => inimigo.id === membro.alvo && inimigo.alvo === membro.id)
      ?? ativos.find(inimigo => inimigo.alvo === membro.id)
      ?? ativos.find(inimigo => inimigo.id === membro.alvo) ?? ativos[0])?.id ?? null
    return alvo === membro.alvo ? membro : { ...membro, alvo }
  })
  return { ...batalha, inimigos, combatentes,
    vidaRival: ativos[0]?.vida ?? null }
}

export const novaBatalha = (estado, rota, anterior) => criarBatalhaDeBando(estado, rota, { anterior })

function evento(dados) {
  return {
    atacante: null, alvo: null, dano: 0, recebeu: 0, alvoJack: null,
    especial: false, combo: false, cura: null, derrotado: false, critico: false, golpes: [],
    ...dados,
  }
}

function migrarUltimo(ultimo, rota, etapa) {
  if (!ultimo) return null
  const { gole, ...dados } = ultimo
  if (Array.isArray(dados.golpes)) return gole ? null : dados
  if (dados.atacante || dados.alvoJack) return evento(dados)
  const rival = CONFRONTOS[rota][etapa - Number(Boolean(ultimo.derrotado))]?.rival ?? null
  return evento({
    ...dados,
    atacante: ultimo.dano ? 'jack' : null, alvo: ultimo.dano ? rival : null,
    alvoJack: ultimo.recebeu ? 'jack' : null,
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
  return aplicarAlvos({ ...batalha, combatentes })
}

const especialPronto = membro => !membro.ko && membro.carga >= membro.cargaMax

function aceitaCura(membro, item) {
  return membro.ko ? Boolean(item.reanima) : membro.vida < membro.vidaMax
}

function alvoDaCura(batalha, comando, estoque) {
  const item = ITENS_CURA[comando.item]
  if (!Object.hasOwn(ITENS_CURA, comando.item) || !(estoque[comando.item] > 0)) return null
  return batalha.combatentes.find(membro => membro.id === comando.id && aceitaCura(membro, item)) ?? null
}

function curaAutomatica(batalha, estoque) {
  const disponiveis = ORDEM_CURA_AUTO.filter(id => estoque[id] > 0)
  if (!disponiveis.length) return null
  const feridos = batalha.combatentes.filter(membro => membro.vida < membro.vidaMax * LIMIAR_CURA_AUTO)
    .sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)
  for (const membro of feridos) {
    const item = disponiveis.find(id => aceitaCura(membro, ITENS_CURA[id]))
    if (item) return { alvo: membro, item }
  }
  return null
}

function alvoDoEspecial(batalha, comando) {
  if (comando?.tipo !== 'especial' || batalha.vidaRival == null) return null
  return batalha.combatentes.find(membro => membro.id === comando.id && especialPronto(membro)) ?? null
}

export function podeComandarCombate(batalha, comando, estoque = {}) {
  if (batalha.comando || desfechoDoCombate(batalha)) return false
  if (comando.tipo === 'cura') return !!alvoDaCura(batalha, comando, estoque)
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
    espolio: batalha.espolio, distancia: batalha.distancia, passos: batalha.passo,
    rivais: batalha.rivais ?? {}, capangasDerrotados: batalha.capangasDerrotados,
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
  const inimigos = batalha.inimigos.map(inimigo => ({ ...inimigo }))
  const combatentes = batalha.combatentes.map(membro => ({ ...membro }))
  const instante = Math.min(...vivos.map(membro => membro.proximoTurno),
    ...inimigos.filter(inimigo => inimigo.vida > 0).map(inimigo => inimigo.proximoTurno))
  const atacantes = combo ? prontos : antecipado ? [antecipado] : vivos.filter(membro => membro.proximoTurno === instante)
  const golpes = []
  let dadosViciados = batalha.dadosViciados

  // Os aliados batem antes dos rivais que agem no mesmo instante. A ajuda chega no próximo turno.
  for (const atacante of atacantes) {
    const alvo = inimigos.find(inimigo => inimigo.vida && inimigo.id === atacante.alvo)
      ?? inimigos.find(inimigo => inimigo.vida)
    if (!alvo) break
    const membro = combatentes.find(aliado => aliado.id === atacante.id)
    const especial = combo || !!antecipado || (!esperando && especialPronto(membro))
    const acerto = golpe(membro, especial, dadosViciados)
    const dano = combo ? Math.round(acerto.dano * 1.5) : acerto.dano
    alvo.vida = Math.max(0, alvo.vida - dano)
    dadosViciados = acerto.dadosViciados
    Object.assign(membro, { alvo: alvo.id, carga: acerto.carga, golpes: acerto.golpes,
      proximoTurno: instante + INTERVALO[membro.velocidade] })
    golpes.push({ atacante: membro.id, alvo: alvo.id, lado: 'rival', faixa: alvo.faixa,
      dano, especial, critico: acerto.critico, queda: alvo.vida === 0 })
  }

  const atingirMembro = (membro, atacante, dano) => {
    membro.vida = Math.max(0, membro.vida - dano)
    membro.ko = membro.vida === 0
    golpes.push({ atacante, alvo: membro.id, lado: 'bando', faixa: membro.faixa, dano })
  }
  for (const inimigo of inimigos) {
    if (antecipado || combo || !inimigo.vida || inimigo.proximoTurno !== instante) continue
    const alvo = combatentes.find(membro => membro.id === inimigo.alvo)
    inimigo.proximoTurno += inimigo.intervalo
    if (!alvo.ko) atingirMembro(alvo, inimigo.id, Math.max(1, inimigo.dano + Number(alvo.emboscada) - alvo.defesa))
  }
  if (batalha.passo % 5 === 4) {
    for (const membro of combatentes) {
      if (membro.frio && !membro.ko) atingirMembro(membro, null, 1)
    }
  }

  const derrotado = inimigos.every(inimigo => !inimigo.vida)
  const ataques = golpes.filter(acerto => acerto.lado === 'rival')
  const feridas = golpes.filter(acerto => acerto.lado === 'bando')
  const chefe = batalha.etapa === CONFRONTOS[batalha.rota].length - 1 ? inimigos[0].id : null
  const baixas = ataques.filter(acerto => acerto.queda && acerto.alvo !== chefe).length
  const primeiro = ataques[0] ?? feridas[0]
  const espolio = derrotado ? soltarEspolio(batalha, encontro) : batalha.espolio
  const item = ESPOLIO_DO_RIVAL[encontro.rival]
  return projetarJack(aplicarAlvos({
    ...base,
    combatentes, inimigos, etapa: batalha.etapa + Number(derrotado),
    proximoRival: derrotado ? instante + INTERVALO.media : batalha.proximoRival,
    esperaCombo: esperando ? base.esperaCombo : 0,
    dadosViciados,
    ultimo: evento({ atacante: primeiro?.atacante ?? null, alvo: primeiro?.alvo ?? null, golpes,
      dano: ataques.reduce((total, acerto) => total + acerto.dano, 0),
      recebeu: feridas.reduce((total, acerto) => total + acerto.dano, 0),
      alvoJack: feridas[0]?.alvo ?? null, especial: ataques.some(acerto => acerto.especial),
      critico: ataques.some(acerto => acerto.critico), combo, derrotado,
      ...(espolio !== batalha.espolio ? { espolio: item } : {}),
      ...(combo ? { participantes: ataques.map(acerto => acerto.atacante) } : {}),
    }),
    espolio, capangasDerrotados: (batalha.capangasDerrotados ?? 0) + baixas,
    rivais: derrotado && ROTAS_ALBUM[batalha.rota] && /^g\d+$/.test(encontro.rival)
      ? { ...batalha.rivais, [encontro.rival.slice(1)]: true } : batalha.rivais,
  }))
}

function aplicarCura(base, alvo, id) {
  const item = ITENS_CURA[id]
  const cura = Math.min(alvo.vidaMax - alvo.vida,
    Math.max(1, Math.round(alvo.vidaMax * (alvo.ko ? item.reanima : item.cura))))
  const turno = alvo.ko ? filaDeTurnos(base)[0].turno + INTERVALO[alvo.velocidade] : alvo.proximoTurno
  const combatentes = base.combatentes.map(membro => membro === alvo
    ? { ...membro, vida: membro.vida + cura, ko: false, proximoTurno: turno } : membro)
  return projetarJack(aplicarAlvos({
    ...base, combatentes, ultimo: evento({ cura: { id: alvo.id, item: id, cura } }),
  }))
}

// A cura ocupa um passo. Quem chama o motor debita o item apenas quando recebe o evento de cura.
export function passoCombate(batalha, { estoque = {}, curaAuto = false, comando = batalha.comando } = {}) {
  if (desfechoDoCombate(batalha)) return batalha
  const confronto = encontroAtual(batalha)
  const lutando = batalha.vidaRival != null && !!confronto
  if (lutando && batalha.aproximando) {
    return { ...batalha, passo: batalha.passo + 1, proximo: batalha.proximo + SEGUNDOS_POR_PASSO, aproximando: false }
  }
  const vivos = lutando ? batalha.combatentes.filter(membro => !membro.ko) : []
  const prontos = vivos.filter(especialPronto)
  const antecipado = alvoDoEspecial(batalha, comando)
  const esperando = !antecipado && prontos.length === 2 && vivos.length === 3 && batalha.esperaCombo < 2
  const combo = !antecipado && prontos.length >= 2 && !esperando
  // A cura passa um passo da espera sem gastar carga. Fora da luta a espera fica pausada.
  const esperaCombo = batalha.esperaCombo + Number(esperando)
  const segundosPasso = lutando ? SEGUNDOS_POR_PASSO : SEGUNDOS_POR_PASSO_ANDANDO
  const base = { ...batalha, passo: batalha.passo + 1, proximo: batalha.proximo + segundosPasso,
    ultimo: null, comando: null, especial: false, esperaCombo }
  const manual = comando?.tipo === 'cura' ? alvoDaCura(batalha, comando, estoque) : null
  if (manual) return aplicarCura(base, manual, comando.item)
  const auto = curaAuto && lutando && !antecipado && !combo ? curaAutomatica(batalha, estoque) : null
  if (auto) return aplicarCura(base, auto.alvo, auto.item)
  if (lutando) return lutar(batalha, base, confronto, { vivos, prontos, antecipado, esperando, combo })
  const trecho = trechoAtual(batalha.rota, batalha.distancia)
  const distancia = Math.min(trecho.fim, confronto?.inicio ?? 100, batalha.distancia + 100 / batalha.duracao)
  const naSaida = distancia === trecho.fim
  if (naSaida && !batalha.saindoDoTrecho && !trecho.transporte) {
    return { ...base, inimigos: [], saindoDoTrecho: true }
  }
  const mudouTrecho = naSaida && distancia < 100
  const caminhada = projetarJack({ ...base, distancia, inimigos: [], saindoDoTrecho: false })
  if (!mudouTrecho && distancia === confronto?.inicio) {
    return iniciarEncontro(caminhada, confronto)
  }
  return caminhada
}

export const atravessar = batalha => passoCombate(batalha)
