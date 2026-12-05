import { nivelDoBando } from './progressao.js'

// IDs permanentes, agrupados por bairro. O progresso fica registrado até o resgate.
export const MISSOES = [
  { id: 101, bairro: 'pista', tipo: 'vitorias', alvo: 'onibus', total: 3, xp: 24, premio: { notas: 6 } },
  { id: 102, bairro: 'pista', tipo: 'rival', alvo: 1201, total: 1, xp: 48, item: 'chavePista' },
  { id: 103, bairro: 'pista', tipo: 'nivel', total: 5, xp: 36, premio: { material: 2 } },
  { id: 104, bairro: 'feira', tipo: 'vitorias', alvo: 'feira', total: 5, xp: 90, premio: { notas: 18 } },
  { id: 105, bairro: 'feira', tipo: 'rival', alvo: 1205, total: 1, xp: 105, premio: { material: 3 } },
  { id: 106, bairro: 'feira', tipo: 'nivel', total: 9, xp: 90, premio: { notas: 25 } },
  { id: 107, bairro: 'baixada', tipo: 'vitorias', alvo: 'porto', total: 6, xp: 150, premio: { material: 4 } },
  { id: 108, bairro: 'baixada', tipo: 'rival', alvo: 1208, total: 1, xp: 180, item: 'brocheBaixada' },
  { id: 109, bairro: 'baixada', tipo: 'material', alvo: 'material', total: 5, xp: 135, premio: { notas: 40 } },
  { id: 110, bairro: 'vila', tipo: 'vitorias', alvo: 'conjunto', total: 7, xp: 240, premio: { notas: 42 } },
  { id: 111, bairro: 'vila', tipo: 'rival', alvo: 1211, total: 1, xp: 270, item: 'medalhaVila' },
  { id: 112, bairro: 'vila', tipo: 'nivel', total: 25, xp: 240, premio: { material: 5 } },
  { id: 113, bairro: 'morro', tipo: 'vitorias', alvo: 'escadaria', total: 8, xp: 340, premio: { notas: 55 } },
  { id: 114, bairro: 'morro', tipo: 'rival', alvo: 1214, total: 1, xp: 380, premio: { material: 6 } },
  { id: 115, bairro: 'morro', tipo: 'material', alvo: 'carvao', total: 12, xp: 360, premio: { notas: 70 } },
  { id: 116, bairro: 'alto', tipo: 'vitorias', alvo: 'portaAco', total: 9, xp: 500, premio: { notas: 80 } },
  { id: 117, bairro: 'alto', tipo: 'rival', alvo: 1217, total: 1, xp: 550, premio: { material: 8 } },
  { id: 118, bairro: 'alto', tipo: 'nivel', total: 43, xp: 500, premio: { notas: 90 } },
  { id: 119, bairro: 'laje', tipo: 'vitorias', alvo: 'geleira', total: 10, xp: 640, premio: { notas: 100 } },
  { id: 120, bairro: 'laje', tipo: 'rival', alvo: 1220, total: 1, xp: 690, premio: { material: 10 } },
  { id: 121, bairro: 'laje', tipo: 'material', alvo: 'gelo', total: 15, xp: 650, premio: { notas: 120 } },
  { id: 122, bairro: 'baixada', personagem: 'kim', tipo: 'nivel', total: 17, xp: 180, premio: { trigo: 10 } },
  { id: 123, bairro: 'vila', personagem: 'nina', tipo: 'nivel', total: 25, xp: 240, premio: { trigo: 8 } },
  { id: 124, bairro: 'morro', personagem: 'jack', tipo: 'nivel', total: 33, xp: 360, premio: { trigo: 12 } },
  { id: 125, bairro: 'alto', personagem: 'nina', tipo: 'nivel', total: 43, xp: 500, premio: { trigo: 16 } },
]

const CONTADORES = {
  vitorias: (estado, alvo) => estado.concluidas[alvo] ?? 0,
  rival: (estado, alvo) => Number(Boolean(estado.album.rivais[alvo])),
  nivel: (estado, alvo, personagem) => personagem ? estado.bando.membros[personagem]?.nivel ?? 0 : nivelDoBando(estado),
  material: (estado, alvo) => Math.floor(estado.saldo[alvo] ?? estado.espolio[alvo] ?? 0),
}

export function atualizarMissoes(estado) {
  const { missoes } = estado
  let progresso = missoes.progresso
  for (const { id, tipo, alvo, total, personagem } of MISSOES) {
    if (missoes.concluidas[id]) continue
    const atual = Math.min(total, CONTADORES[tipo](estado, alvo, personagem))
    if (atual <= (progresso[id] ?? 0)) continue
    if (progresso === missoes.progresso) progresso = { ...progresso }
    progresso[id] = atual
  }
  return progresso === missoes.progresso ? estado : { ...estado, missoes: { ...missoes, progresso } }
}
