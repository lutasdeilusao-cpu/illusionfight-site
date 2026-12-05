import { ESPOLIO_DO_RIVAL, ITENS, ROTAS } from './world.js'
import { clima, eNoite } from './tempo.js'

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
    { rival: 'capanga', inicio: 64, vida: 13, dano: 3, escala: .92 },
    { rival: 'vigia', inicio: 83, vida: 16, dano: 3, escala: .96 },
  ],
  porto: [
    { rival: 'corvoEscoria', inicio: 13, vida: 10, dano: 2, escala: .53 },
    { rival: 'lobo', inicio: 28, vida: 12, dano: 3, escala: .7 },
    { rival: 'andarilhoFerro', inicio: 45, vida: 14, dano: 3, escala: .74 },
    { rival: 'contrabandista', inicio: 64, vida: 15, dano: 3, escala: .9 },
    { rival: 'sentinela', inicio: 83, vida: 26, dano: 5, escala: .98 },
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
    { rival: 'gatoBeco', inicio: 67, vida: 12, dano: 2, escala: .55 },
    { rival: 'agiota', inicio: 84, vida: 20, dano: 3, escala: 1 },
  ],
  ferrovia: [
    { rival: 'morcegoVapor', inicio: 14, vida: 10, dano: 2, escala: .6 },
    { rival: 'foguista', inicio: 30, vida: 12, dano: 3, escala: .88 },
    { rival: 'andarilhoFerro', inicio: 47, vida: 14, dano: 3, escala: .74 },
    { rival: 'morcegoVapor', inicio: 65, vida: 14, dano: 3, escala: .6 },
    { rival: 'guardaFreio', inicio: 84, vida: 28, dano: 5, escala: 1 },
  ],
  telhados: [
    { rival: 'gargula', inicio: 14, vida: 12, dano: 3, escala: .58 },
    { rival: 'ladraoTelhado', inicio: 30, vida: 13, dano: 3, escala: .86 },
    { rival: 'corvoEscoria', inicio: 47, vida: 12, dano: 3, escala: .53 },
    { rival: 'gargula', inicio: 65, vida: 15, dano: 4, escala: .58 },
    { rival: 'corujao', inicio: 84, vida: 30, dano: 5, escala: 1 },
  ],
  mina: [
    { rival: 'toupeira', inicio: 14, vida: 14, dano: 3, escala: .62 },
    { rival: 'mineiro', inicio: 30, vida: 16, dano: 4, escala: .88 },
    { rival: 'lagartoBrasa', inicio: 47, vida: 14, dano: 3, escala: .51 },
    { rival: 'mineiro', inicio: 65, vida: 18, dano: 4, escala: .88 },
    { rival: 'golemCarvao', inicio: 84, vida: 36, dano: 6, escala: 1 },
  ],
  geleira: [
    { rival: 'loboNevasca', inicio: 14, vida: 16, dano: 4, escala: .7 },
    { rival: 'espectroNeve', inicio: 30, vida: 18, dano: 4, escala: .9 },
    { rival: 'loboNevasca', inicio: 47, vida: 18, dano: 4, escala: .7 },
    { rival: 'espectroNeve', inicio: 65, vida: 20, dano: 5, escala: .9 },
    { rival: 'rainhaGeada', inicio: 84, vida: 44, dano: 7, escala: 1 },
  ],
}

export const TRECHOS = {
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

export function trechoAtual(rota, distancia) {
  const trechos = TRECHOS[rota]
  const indice = trechos.findLastIndex(trecho => trecho.inicio <= distancia)
  return { ...trechos[indice], fim: trechos[indice + 1]?.inicio ?? 100 }
}

export function equipados(estado) {
  if (estado.equipado) return estado.equipado
  // saves antigos: tudo que era equipamento e não estava desequipado
  const lista = {}
  for (const id of Object.keys(estado.itens)) {
    const espaco = ITENS[id]?.espaco
    if (espaco && !estado.desequipados?.[id] && !lista[espaco]) lista[espaco] = id
  }
  return lista
}

export function itemAtivo(estado, id) {
  if (!estado.itens[id]) return false
  const espaco = ITENS[id]?.espaco
  return espaco ? equipados(estado)[espaco] === id : true
}

// O que o clima faz com o Jack, e qual item protege
export function efeitosDoClima(estado) {
  const tempo = clima(estado.cidade, estado.segundos)
  const noite = eNoite(estado.segundos)
  return {
    tempo,
    chuva: ['chuva', 'garoa'].includes(tempo),
    emboscada: tempo === 'nevoa' && !itemAtivo(estado, 'lanterna'),
    frio: ['neve', 'nevasca'].includes(tempo) && !itemAtivo(estado, 'sobretudo'),
    escuro: noite && itemAtivo(estado, 'lanterna'),
  }
}

export const NIVEL_MAX = 5
export const nivelAberto = (estado, rota) => rota === 'ilha' ? 1 : Math.min(NIVEL_MAX, estado.niveis?.[rota] ?? 1)
export const nivelDe = (estado, rota) => Math.min(estado.nivelEscolhido?.[rota] ?? nivelAberto(estado, rota), nivelAberto(estado, rota))
export const fatorPremio = nivel => 1 + .6 * (nivel - 1)

export function melhoria(estado, id) {
  return itemAtivo(estado, id) ? estado.melhorias?.[id] ?? 0 : 0
}

export function atributosJack(estado) {
  const fx = efeitosDoClima(estado)
  const corpo = equipados(estado)
  const m = espaco => (corpo[espaco] && estado.itens[corpo[espaco]] ? estado.melhorias?.[corpo[espaco]] ?? 0 : 0)
  let ataque = estado.flags.bengala ? 5 : 1
  if (itemAtivo(estado, 'socoIngles')) ataque = 8
  if (itemAtivo(estado, 'guardaChuva')) ataque = 6
  ataque += m('arma') + Math.floor(m('arma') / 3)
  if (fx.escuro) ataque += 2
  let defesa = Math.floor(m('casaco') / 2) + Math.floor(m('cabeca') / 3)
  if (itemAtivo(estado, 'sobretudo')) defesa += 2
  if (itemAtivo(estado, 'capa')) defesa += 1
  if (itemAtivo(estado, 'fedora')) defesa += 1
  if (fx.chuva && itemAtivo(estado, 'guardaChuva')) defesa += 2
  const vida = 25 + (itemAtivo(estado, 'sobretudo') ? 5 : 0) + (itemAtivo(estado, 'fedora') ? 3 : 0) +
    3 * m('casaco') + 3 * m('cabeca') + 2 * m('acessorio')
  return {
    vida, ataque, defesa,
    cargaMax: itemAtivo(estado, 'isqueiro') ? 3 : 4,
    cura: (itemAtivo(estado, 'patua') ? 15 : 10) + 2 * m('acessorio'),
    emboscada: fx.emboscada, frio: fx.frio,
  }
}

export function novaBatalha(estado, rota, anterior) {
  const jack = atributosJack(estado)
  return {
    rota, percurso: true, versaoPercurso: 2,
    nivel: anterior?.nivel ?? nivelDe(estado, rota), espolio: anterior?.espolio ?? {},
    distancia: anterior?.distancia ?? 0, passo: anterior?.passo ?? 0,
    etapa: CONFRONTOS[rota].filter(encontro => encontro.inicio < (anterior?.distancia ?? 0)).length,
    vida: anterior?.vida ?? jack.vida, vidaMax: anterior?.vidaMax ?? jack.vida,
    ataque: anterior?.ataque ?? jack.ataque, defesa: anterior?.defesa ?? jack.defesa,
    origem: anterior?.origem ?? estado.tela, proximo: estado.segundos + 1,
    duracao: ROTAS[rota].duracao, ultimo: null,
    carga: anterior?.carga ?? 0, goles: anterior?.goles ?? 0,
    cargaMax: jack.cargaMax, cura: jack.cura, emboscada: jack.emboscada, frio: jack.frio,
  }
}

export function encontroAtual(batalha) {
  const base = CONFRONTOS[batalha.rota][batalha.etapa]
  const k = (batalha.nivel ?? 1) - 1
  if (!base || !k) return base
  return { ...base, vida: Math.round(base.vida * (1 + .7 * k)), dano: base.dano + Math.round(base.dano * .5 * k) }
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

export function atravessar(batalha) {
  const encontro = encontroAtual(batalha)
  const base = { ...batalha, passo: batalha.passo + 1, proximo: batalha.proximo + 1, ultimo: null }
  if (batalha.vidaRival != null) {
    const especial = !!batalha.especial
    const dano = batalha.ataque * (especial ? 3 : 1)
    const vidaRival = Math.max(0, batalha.vidaRival - dano)
    // a cada 3 trocas o rival se prepara e o golpe dele pode ser aparado pela guarda
    const frio = batalha.frio && batalha.passo % 5 === 4 ? 1 : 0
    const recebeu = (vidaRival ? Math.max(1, encontro.dano + (batalha.emboscada ? 1 : 0) - batalha.defesa) : 0) + frio
    return {
      ...base, vidaRival: vidaRival || null, vida: Math.max(0, batalha.vida - recebeu),
      especial: false, carga: especial ? 0 : Math.min(batalha.cargaMax ?? 4, (batalha.carga ?? 0) + 1),
      etapa: batalha.etapa + Number(!vidaRival), ultimo: { dano, recebeu, derrotado: !vidaRival, especial },
      espolio: vidaRival ? batalha.espolio : soltarEspolio(batalha, encontro),
    }
  }
  const distancia = Math.min(100, batalha.distancia + 100 / batalha.duracao)
  if (encontro && distancia >= encontro.inicio) {
    return { ...base, distancia: encontro.inicio, vidaRival: encontro.vida }
  }
  return { ...base, distancia }
}
