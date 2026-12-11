// Ações do store para a economia de trabalho (Lote 2). Espalhadas em useTama2Store com uma linha.
// Cada ação é um único set(): saldo + item + pet + histórico gravados juntos.
import { atualizarDia, comprarPremium, diaEconomia, precisaAtualizar, pagarAcaoCuidado, limitarMoedasMinigame, hojeStr } from '../engine/tamaEconomiaTrabalho'

const recorte = (s) => ({
  moedas: s.moedas, trabalho: s.trabalho, progressoTrabalho: s.progressoTrabalho, estatisticas: s.estatisticas,
  decoracoesDesbloqueadas: s.decoracoesDesbloqueadas, casaEquipada: s.casaEquipada, pets: s.pets,
})

export const tamaEconomiaDefaults = { economiaUi: null } // 'carteira' | 'loja' | null (não persiste)

export function tamaEconomiaActions(set, get) {
  return {
    abrirEconomia: (qual) => set({ economiaUi: qual }),
    fecharEconomia: () => set({ economiaUi: null }),
    // Vira o dia (mesada, rotação, contas). Idempotente; chamar ao abrir o santuário e a cada minuto.
    atualizarEconomia: () => {
      const s = get()
      if (!s.pets.length) return false
      const dia = diaEconomia(s.trabalho)
      if (!precisaAtualizar(s, dia)) return false
      const n = atualizarDia(recorte(s), dia)
      set({ moedas: n.moedas, trabalho: n.trabalho, progressoTrabalho: n.progressoTrabalho, estatisticas: n.estatisticas })
      return true
    },
    comprarPremium: (id, petUid) => {
      const r = comprarPremium(recorte(get()), id, petUid)
      if (!r.ok) return r
      const e = r.estado
      set({
        moedas: e.moedas, trabalho: e.trabalho, progressoTrabalho: e.progressoTrabalho, estatisticas: e.estatisticas,
        decoracoesDesbloqueadas: e.decoracoesDesbloqueadas, casaEquipada: e.casaEquipada, pets: e.pets,
      })
      return { ok: true, comprou: r.comprou }
    },
    // Teto diário de ações pagas (5 por degrau, 10/dia). Devolve as moedas dadas e já credita a mesada.
    pagarAcaoCuidado: (moedasMult = 1) => {
      const r = pagarAcaoCuidado(get(), hojeStr(), moedasMult)
      set((s) => ({ moedas: s.moedas + r.moedas, acoesPagasHoje: r.acoesPagasHoje, acoesPagasData: r.acoesPagasData }))
      return r.moedas
    },
    // Teto diário de moedas de minigame (180/dia). Só calcula e grava o contador; quem chama credita.
    limitarMoedasMinigame: (moedas) => {
      const r = limitarMoedasMinigame(get(), hojeStr(), moedas)
      set({ minigameMoedasHoje: r.minigameMoedasHoje, minigameMoedasData: r.minigameMoedasData })
      return r.moedas
    },
  }
}
