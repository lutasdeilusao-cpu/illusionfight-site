import { ROTAS } from './world.js'

const RIVAIS = {
  eco: { vida: 10, dano: 2 },
  vigia: { vida: 15, dano: 3 },
  sentinela: { vida: 20, dano: 4 },
  kronos: { vida: 30, dano: 6 },
}

export const CONFRONTOS = {
  onibus: [{ rival: 'eco', inicio: 20 }, { rival: 'eco', inicio: 69 }],
  cais: [{ rival: 'eco', inicio: 16 }, { rival: 'vigia', inicio: 63 }],
  porto: [{ rival: 'vigia', inicio: 13 }, { rival: 'sentinela', inicio: 57 }],
  ilha: [{ rival: 'eco', inicio: 10 }, { rival: 'sentinela', inicio: 36 }, { rival: 'kronos', inicio: 67 }],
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
    rota, percurso: true, etapa: 0, distancia: 0, passo: 0,
    vida: anterior?.vida ?? jack.vida, vidaMax: anterior?.vidaMax ?? jack.vida,
    ataque: anterior?.ataque ?? jack.ataque, defesa: anterior?.defesa ?? jack.defesa,
    origem: anterior?.origem ?? estado.tela, proximo: estado.segundos + 1,
    duracao: ROTAS[rota].duracao, ultimo: null,
  }
}

export function encontroAtual(batalha) {
  const encontro = CONFRONTOS[batalha.rota][batalha.etapa]
  return encontro && { ...encontro, ...RIVAIS[encontro.rival] }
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
      etapa: batalha.etapa + Number(!vidaRival), ultimo: { dano, recebeu, rival: encontro.rival },
    }
  }
  const distancia = Math.min(100, batalha.distancia + 100 / batalha.duracao)
  if (encontro && distancia >= encontro.inicio) {
    return { ...base, distancia: encontro.inicio, vidaRival: encontro.vida }
  }
  return { ...base, distancia }
}
