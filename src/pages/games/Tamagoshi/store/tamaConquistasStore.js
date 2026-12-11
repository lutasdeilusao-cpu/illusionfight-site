// Ações do store: Conquistas de trabalho, Assistente e hotel/banho manual (Lote 7). Plugadas em useTama2Store com UMA linha.
// Cada ação é um único set(). `conquistasUi` não persiste.
import { C, marcarAusencia, registrarAcaoCuidado } from '../engine/tamaConquistas'
import { ASSISTENTE } from '../engine/tamaAssistente'
import { diaEconomia, hojeStr } from '../engine/tamaEconomiaTrabalho'
import { petEstaFora } from './tamaProgress'
import { mesAlbum } from './tamaAlbumStore'

export const tamaConquistasDefaults = { conquistasUi: null } // { tela: 'conquistas'|'assistente'|'seletor', id?, grupo? }

const recorte = (s) => ({
  conquistas: s.conquistas, avisosConquistasTrabalho: s.avisosConquistasTrabalho, trabalho: s.trabalho,
  progressoTrabalho: s.progressoTrabalho, estatisticas: s.estatisticas, album: s.album,
})
const aplicar = (e) => ({
  conquistas: e.conquistas, avisosConquistasTrabalho: e.avisosConquistasTrabalho, trabalho: e.trabalho,
})

/** Contexto de data/hora para as regras (relógio local; o dia da economia nunca anda para trás). */
export function ctxTama(s, agora = Date.now()) {
  return { agora, hoje: hojeStr(new Date(agora)), dia: diaEconomia(s.trabalho, new Date(agora)), mes: mesAlbum() }
}

export function tamaConquistasActions(set, get) {
  return {
    abrirConquistasUi: (tela, extra = {}) => set({ conquistasUi: { tela, ...extra } }),
    fecharConquistasUi: () => set({ conquistasUi: null }),

    /** Desbloqueia o que atingiu a meta (prêmio em Trabalho + aviso do popup). Idempotente. -> true se desbloqueou. */
    verificarConquistas: () => {
      const s = get()
      if (!s.pets?.length) return false
      const e = recorte(s)
      const n = C.verificar(e, ctxTama(s))
      if (n === e) return false
      set(aplicar(n))
      return true
    },

    /** Tira a próxima conquista da fila do popup. -> def | null */
    consumirAvisoConquista: () => {
      const s = get()
      const r = C.consumirAviso(recorte(s))
      if (!r.def && r.est.avisosConquistasTrabalho === s.avisosConquistasTrabalho) return null
      set({ avisosConquistasTrabalho: r.est.avisosConquistasTrabalho })
      return r.def
    },

    /** Comida/banho feitos pelo jogador no pet ativo, em casa (banho manual t_19, hotel t_20). */
    registrarCuidadoManual: (categoria) => {
      const s = get()
      const pet = s.pets[s.activeIndex]
      if (!pet || petEstaFora(pet)) return
      const p = registrarAcaoCuidado(s.progressoTrabalho, { acao: categoria, petUid: pet.uid, hoje: hojeStr() })
      if (p !== s.progressoTrabalho) set({ progressoTrabalho: p })
    },

    /** Pet passeou/voltou/saiu neste dia: não conta no hotel. Idempotente por pet e dia. */
    marcarAusenciaPet: (petUid, dia = hojeStr()) => {
      const s = get()
      if ((s.progressoTrabalho.ausencias || {})[petUid] === dia) return
      set({ progressoTrabalho: marcarAusencia(s.progressoTrabalho, petUid, dia) })
    },

    /** Lista do Assistente (até 5). `excluir` = id da sugestão que o jogador dispensou. */
    tarefasAssistente: (excluir = null, max = 5) => {
      const s = get()
      return ASSISTENTE.oQueFazerAgora(s, ctxTama(s), max, excluir)
    },
    totalUrgenciasAssistente: () => {
      const s = get()
      return s.pets.length ? ASSISTENTE.urgencias(s, ctxTama(s)).length : 0
    },
    registrarSugestaoVista: (tarefa) => {
      const s = get()
      const p = ASSISTENTE.registrarSugestaoVista(s.progressoTrabalho, tarefa, Date.now())
      if (p !== s.progressoTrabalho) set({ progressoTrabalho: p })
    },
  }
}
