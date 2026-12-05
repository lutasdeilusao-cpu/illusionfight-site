import { ITENS, ROTAS } from './world.js'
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

export function atributosJack(estado) {
  const fx = efeitosDoClima(estado)
  let ataque = estado.flags.bengala ? 5 : 1
  if (itemAtivo(estado, 'socoIngles')) ataque = 8
  if (itemAtivo(estado, 'guardaChuva')) ataque = 6
  if (fx.escuro) ataque += 2
  let defesa = 0
  if (itemAtivo(estado, 'sobretudo')) defesa += 2
  if (itemAtivo(estado, 'capa')) defesa += 1
  if (itemAtivo(estado, 'fedora')) defesa += 1
  if (fx.chuva && itemAtivo(estado, 'guardaChuva')) defesa += 2
  const vida = 25 + (itemAtivo(estado, 'sobretudo') ? 5 : 0) + (itemAtivo(estado, 'fedora') ? 3 : 0)
  return {
    vida, ataque, defesa,
    cargaMax: itemAtivo(estado, 'isqueiro') ? 3 : 4,
    cura: itemAtivo(estado, 'patua') ? 15 : 10,
    emboscada: fx.emboscada, frio: fx.frio,
  }
}

export function novaBatalha(estado, rota, anterior) {
  const jack = atributosJack(estado)
  return {
    rota, percurso: true, versaoPercurso: 2,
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
  return CONFRONTOS[batalha.rota][batalha.etapa]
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
    }
  }
  const distancia = Math.min(100, batalha.distancia + 100 / batalha.duracao)
  if (encontro && distancia >= encontro.inicio) {
    return { ...base, distancia: encontro.inicio, vidaRival: encontro.vida }
  }
  return { ...base, distancia }
}
