import catalogo from '../conteudo/dados/Personalizacao/catalogo.json'
import layout from '../conteudo/dados/layout-sala.json'

export const SLOTS_DECORACAO = catalogo.slots
export const LAYOUT_SALA = layout.slots

export function maiorVinculo(pets = []) {
  return Math.max(0, ...pets.map((pet) => Number(pet.vinculoNivel) || 0))
}

export function arquivoMovel(slot, id) {
  const grupo = SLOTS_DECORACAO.find((s) => s.id === slot)
  return grupo?.itens.find((item) => item.id === id)?.arquivo || `movel-${slot}`
}

export function aplicarDecoracaoNormal(estado, slot, id) {
  const grupo = SLOTS_DECORACAO.find((s) => s.id === slot)
  const item = grupo?.itens.find((i) => i.id === id)
  if (!item) return { ok: false, motivo: 'invalido' }

  const moedas = Number(estado.moedas) || 0
  const desbloqueadas = estado.decoracoesDesbloqueadas || []
  const comprou = item.preco > 0 && !desbloqueadas.includes(id)
  if (comprou) {
    if (item.premium || maiorVinculo(estado.pets) < item.nivel) return { ok: false, motivo: 'bloqueado' }
    if (moedas < item.preco) return { ok: false, motivo: 'sem_moedas' }
  }

  const casaEquipada = { ...estado.casaEquipada }
  if (item.preco > 0) casaEquipada[slot] = id
  else delete casaEquipada[slot]

  return {
    ok: true,
    comprou,
    estado: {
      moedas: comprou ? moedas - item.preco : moedas,
      decoracoesDesbloqueadas: comprou ? [...desbloqueadas, id] : desbloqueadas,
      casaEquipada,
    },
  }
}
