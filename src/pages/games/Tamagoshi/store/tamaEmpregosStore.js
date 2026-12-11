// Ações do store para os empregos (Lote 3). Espalhadas em useTama2Store com uma linha.
import { diaEconomia } from '../engine/tamaEconomiaTrabalho'
import { concluirSessaoEmprego, empregoDoDia, empregosDisponiveis, escolherEmprego, primeiroTurnoPendente } from '../engine/tamaEmpregos'

const recorte = (s) => ({ moedas: s.moedas, trabalho: s.trabalho, progressoTrabalho: s.progressoTrabalho, estatisticas: s.estatisticas })
const aplicar = (e) => ({ moedas: e.moedas, trabalho: e.trabalho, progressoTrabalho: e.progressoTrabalho, estatisticas: e.estatisticas })

export function tamaEmpregosActions(set, get) {
  return {
    // Contrato da Unity (TamaJogo): EmpregosDisponiveisHoje / EmpregoDoDia / PrimeiroTurnoPendente / EscolherEmprego / ConcluirSessaoEmprego.
    empregosDisponiveisHoje: () => { const s = get(); return empregosDisponiveis(s.trabalho, diaEconomia(s.trabalho)) },
    empregoDoDia: () => { const s = get(); return empregoDoDia(s.trabalho, diaEconomia(s.trabalho)) },
    primeiroTurnoPendente: () => { const s = get(); return primeiroTurnoPendente(s.trabalho, diaEconomia(s.trabalho)) },
    escolherEmprego: (id) => {
      const s = get()
      const e = escolherEmprego(recorte(s), id, diaEconomia(s.trabalho))
      if (!e) return false
      set(aplicar(e))
      return true
    },
    // -> { ok, moedasTrabalho, bonus, primeiraDoDia }. Um único set(): saldo + histórico + progresso + feito.
    concluirSessaoEmprego: (id, desempenho, feito = null) => {
      const s = get()
      const r = concluirSessaoEmprego(recorte(s), id, desempenho, feito, diaEconomia(s.trabalho))
      if (!r.ok) return { ok: false, moedasTrabalho: 0, bonus: 0, primeiraDoDia: false }
      set(aplicar(r.estado))
      return r.resultado
    },
  }
}
