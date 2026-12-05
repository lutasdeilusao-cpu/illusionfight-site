export const CONFRONTOS = {
  onibus: { inimigo: 'eco', vida: 18, ciclo: ['golpe', 'investida', 'respiro'], dano: 4 },
  cais: { inimigo: 'vigia', vida: 24, ciclo: ['investida', 'golpe', 'golpe', 'respiro'], dano: 5 },
  porto: { inimigo: 'sentinela', vida: 27, ciclo: ['golpe', 'golpe', 'investida', 'respiro'], dano: 5 },
  ilha: { inimigo: 'kronos', vida: 34, ciclo: ['golpe', 'investida', 'respiro', 'golpe', 'investida'], dano: 6 },
}

export function itemAtivo(estado, id) {
  return !!estado.itens[id] && !estado.desequipados?.[id]
}

export function atributosJack(estado) {
  const casaco = itemAtivo(estado, 'sobretudo')
  return { vida: casaco ? 30 : 25, ataque: 5, defesa: casaco ? 2 : 0 }
}

export function novaBatalha(estado, rota) {
  const rival = CONFRONTOS[rota]
  const jack = atributosJack(estado)
  return {
    rota, turno: 0, vida: jack.vida, vidaMax: jack.vida, vidaRival: rival.vida,
    ataque: jack.ataque, defesa: jack.defesa, abertura: false, curas: 2,
    ultimo: null, origem: estado.tela,
  }
}

export function intencaoRival(batalha) {
  const ciclo = CONFRONTOS[batalha.rota].ciclo
  return ciclo[batalha.turno % ciclo.length]
}

export function resolverTurno(batalha, acao) {
  if (!['golpear', 'guardar', 'contraAtacar', 'recuperar'].includes(acao)) return batalha
  if (acao === 'contraAtacar' && !batalha.abertura) return batalha
  if (acao === 'recuperar' && (!batalha.curas || batalha.vida === batalha.vidaMax)) return batalha

  const rival = CONFRONTOS[batalha.rota]
  const intencao = intencaoRival(batalha)
  const defendeu = acao === 'guardar'
  const contra = acao === 'contraAtacar'
  const curou = acao === 'recuperar'
  const dano = acao === 'golpear' ? batalha.ataque : contra ? batalha.ataque + 4 : 0
  const vidaRival = Math.max(0, batalha.vidaRival - dano)
  const danoBruto = intencao === 'respiro' ? 0 : rival.dano + (intencao === 'investida' ? 4 : 0)
  const recebeu = !vidaRival || contra || danoBruto === 0
    ? 0
    : Math.max(0, (defendeu ? Math.ceil(danoBruto / 4) : danoBruto) - batalha.defesa)
  const curado = curou ? Math.min(7, batalha.vidaMax - batalha.vida) : 0

  return {
    ...batalha,
    turno: batalha.turno + 1,
    vida: Math.max(0, batalha.vida + curado - recebeu),
    vidaRival,
    abertura: defendeu && danoBruto > 0,
    curas: batalha.curas - Number(curou),
    ultimo: { acao, dano, recebeu, curado },
  }
}
