// Progressão de upagem: XP e nível por personagem, item por nível mínimo e por dono,
// muro/masmorra/chefe por nível mínimo do bando. Repetir rota é livre (farm).

export const NIVEL_PERSONAGEM_MAX = 60

// XP pedido para sair do nível n para o n+1 (early-game 1–5 mais ágil pra dar recompensa rápida).
export const xpParaSubir = n => (n <= 5 ? Math.round(140 * n ** 2) : Math.round(308 * n ** 2))

// Especificação de cada personagem: quanto cada nível soma
export const CRESCIMENTO = {
  jack: { vida: 3, ataque: .9, defesa: .3, sorte: .004 },   // malandro: equilibrado, sorte
  kim: { vida: 4.6, ataque: 1.15, defesa: .5 },             // Diabo Vermelho: tanque que bate forte
  nina: { vida: 2.5, ataque: 1.05, defesa: .25, critico: .004 }, // policial: rápida, crítico
}

export function bonusDeNivel(id, nivel) {
  const c = CRESCIMENTO[id] ?? CRESCIMENTO.jack
  const n = Math.max(0, (nivel ?? 1) - 1)
  return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, k === 'vida' || k === 'ataque' || k === 'defesa' ? Math.floor(v * n) : v * n]))
}

// Dono do item (exclusivo) e nível mínimo. Sem dono = qualquer um usa.
export const DONO_DO_ITEM = {
  guardaChuva: 'jack', fedora: 'jack', isqueiro: 'jack', ternoVerde: 'jack', fedoraVerde: 'jack', dadosViciados: 'jack',
  socoIngles: 'kim', luvasVermelhas: 'kim', jaquetaCouro: 'kim', coleteCouro: 'kim', portaEscudo: 'kim',
  navalhaAlfaiate: 'nina', katana: 'nina', quepe: 'nina', distintivo: 'nina', lanterna: 'nina',
}
export const donoExclusivo = (id, item) => item?.dono ?? DONO_DO_ITEM[id]
const NIVEL_POR_PODER = { 1: 1, 2: 8, 3: 16, 4: 26, 5: 38 }
export const nivelMinimoDoItem = item => item?.nivelMin ?? NIVEL_POR_PODER[item?.poder] ?? 1

// Nível mínimo do bando (maior nível da party) para entrar em cada bairro/rota de muro
export const NIVEL_MURO = {
  feira: 5, cais: 9, porto: 13, ferrovia: 17, conjunto: 21, telhados: 25,
  escadaria: 29, mina: 33, portaAco: 38, geleira: 43, festa: 50,
}

export const nivelDoBando = estado =>
  Math.max(1, ...(estado.bando?.party ?? []).map(id => estado.bando.membros[id]?.nivel ?? 1))

export const nivelMinimoDoDegrau = degrau => Math.round(1 + 4 * degrau)

export function cumpriuRequisitoDeRota(estado, { rota, nivelMin, chefe }) {
  return nivelDoBando(estado) >= nivelMin && Boolean(estado.concluidas?.[rota]) &&
    (!chefe || Boolean(estado.concluidas?.[chefe]))
}

// XP de uma vitória: cresce com o degrau da rota e o nível de perigo escolhido.
// Rota muito abaixo do bando rende menos (farmar onde está o desafio vale mais).
export function xpDaVitoria(degrau, nivelRota, nivelBando) {
  const base = 16 * (1 + degrau) * (1 + .3 * (nivelRota - 1))
  const alvo = nivelMinimoDoDegrau(degrau) + (nivelRota - 1) * 2
  const folga = nivelBando - alvo
  const corte = folga > 6 ? Math.max(.2, 1 - (folga - 6) * .08) : 1
  return Math.max(1, Math.round(base * corte))
}

// Soma XP num membro e sobe quantos níveis couberem
export function ganharXp(membro, xp) {
  let { nivel = 1, xp: atual = 0 } = membro
  atual += xp
  let subiu = 0
  while (nivel < NIVEL_PERSONAGEM_MAX && atual >= xpParaSubir(nivel)) {
    atual -= xpParaSubir(nivel)
    nivel++
    subiu++
  }
  if (nivel >= NIVEL_PERSONAGEM_MAX) atual = 0
  return { membro: { ...membro, nivel, xp: atual }, subiu }
}

// Distribui o XP para a party inteira; devolve o estado e quem subiu
export function darXpAoBando(estado, xp) {
  const membros = { ...estado.bando.membros }
  const subiram = []
  for (const id of estado.bando.party) {
    if (!membros[id]) continue
    const r = ganharXp(membros[id], xp)
    membros[id] = r.membro
    if (r.subiu) subiram.push({ id, nivel: r.membro.nivel })
  }
  return { estado: { ...estado, bando: { ...estado.bando, membros } }, subiram }
}
