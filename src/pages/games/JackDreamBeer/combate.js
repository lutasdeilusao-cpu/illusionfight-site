import { ROTAS } from './world.js'

export const CONFRONTOS = {
  onibus: [
    { rival: 'caoFuligem', inicio: 22, vida: 8, dano: 1, escala: .57 },
    { rival: 'espantalhoTrilhos', inicio: 28, vida: 8, dano: 2, escala: .89 },
    { rival: 'espantalhoTrilhos', inicio: 53, vida: 10, dano: 2, escala: .89 },
    { rival: 'guardaMargem', inicio: 84, vida: 15, dano: 3, escala: .93 },
  ],
  cais: [
    { rival: 'caranguejoFerrugem', inicio: 13, vida: 10, dano: 2, escala: .43 },
    { rival: 'saqueadorTrapiche', inicio: 20, vida: 8, dano: 2, escala: .88 },
    { rival: 'saqueadorTrapiche', inicio: 50, vida: 10, dano: 2, escala: .88 },
    { rival: 'vigia', inicio: 83, vida: 15, dano: 3, escala: .96 },
  ],
  porto: [
    { rival: 'corvoEscoria', inicio: 13, vida: 10, dano: 2, escala: .53 },
    { rival: 'andarilhoFerro', inicio: 20, vida: 8, dano: 2, escala: .74 },
    { rival: 'andarilhoFerro', inicio: 50, vida: 15, dano: 3, escala: .74 },
    { rival: 'sentinela', inicio: 83, vida: 20, dano: 4, escala: .98 },
  ],
  ilha: [
    { rival: 'lagartoBrasa', inicio: 12, vida: 10, dano: 2, escala: .51 },
    { rival: 'custodioTorre', inicio: 19, vida: 8, dano: 2, escala: .94 },
    { rival: 'custodioTorre', inicio: 47, vida: 20, dano: 4, escala: .94 },
    { rival: 'kronos', inicio: 83, vida: 30, dano: 6, escala: 1 },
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

export function itemAtivo(estado, id) {
  return !!estado.itens[id] && !estado.desequipados?.[id]
}

export function atributosJack(estado) {
  const casaco = itemAtivo(estado, 'sobretudo')
  return { vida: casaco ? 30 : 25, ataque: estado.flags.bengala ? 5 : 1, defesa: casaco ? 2 : 0 }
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
  }
}

export function encontroAtual(batalha) {
  return CONFRONTOS[batalha.rota][batalha.etapa]
}

export function atravessar(batalha) {
  const encontro = encontroAtual(batalha)
  const base = { ...batalha, passo: batalha.passo + 1, proximo: batalha.proximo + 1, ultimo: null }
  if (batalha.vidaRival != null) {
    const dano = batalha.ataque
    const vidaRival = Math.max(0, batalha.vidaRival - dano)
    const recebeu = vidaRival ? Math.max(1, encontro.dano - batalha.defesa) : 0
    return {
      ...base, vidaRival: vidaRival || null, vida: Math.max(0, batalha.vida - recebeu),
      etapa: batalha.etapa + Number(!vidaRival), ultimo: { dano, recebeu, derrotado: !vidaRival },
    }
  }
  const distancia = Math.min(100, batalha.distancia + 100 / batalha.duracao)
  if (encontro && distancia >= encontro.inicio) {
    return { ...base, distancia: encontro.inicio, vidaRival: encontro.vida }
  }
  return { ...base, distancia }
}
