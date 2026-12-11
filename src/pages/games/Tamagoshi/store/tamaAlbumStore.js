// Ações do store: Álbum, Rolês e Férias (Lote 5). Plugadas em useTama2Store com UMA linha.
// Cada ação é um único set(): saldo + pet + figurinha + prêmio gravados juntos.
import { A, hojeStr, saidaLonga } from '../engine/tamaAlbum'
import { marcarAusencia } from '../engine/tamaHotel'
import { criarMissaoRetorno } from '../engine/tamaRetorno'
import { sortearProximoPasseio } from './tamaProgress'

const recorte = (s) => ({
  moedas: s.moedas, trabalho: s.trabalho, album: s.album, pets: s.pets, estatisticas: s.estatisticas,
  progressoTrabalho: s.progressoTrabalho, retornosSaida: s.retornosSaida, missaoRetorno: s.missaoRetorno,
})
const aplicar = (e) => ({
  moedas: e.moedas, trabalho: e.trabalho, album: e.album, pets: e.pets, estatisticas: e.estatisticas,
  progressoTrabalho: e.progressoTrabalho, retornosSaida: e.retornosSaida,
})

export const tamaAlbumDefaults = { albumUi: null } // { tela: 'album'|'roles'|'ferias', figurinhaId? } (não persiste)

/** Mês corrente do álbum (relógio local). `window.__TAMA_MES_DEBUG__` só para QA. */
export function mesAlbum() {
  const dbg = typeof window !== 'undefined' ? Number(window.__TAMA_MES_DEBUG__) : 0
  return dbg >= 1 && dbg <= 12 ? dbg : new Date().getMonth() + 1
}

export function tamaAlbumActions(set, get, { evoluirVinculo }) {
  return {
    abrirAlbumUi: (tela, extra = {}) => set({ albumUi: { tela, ...extra } }),
    fecharAlbumUi: () => set({ albumUi: null }),

    /** Figurinha do passeio guiado (gancho do Lote 4). -> { fig, nova, paginaCompleta } | null */
    concederFigurinhaPasseio: (lugarId = 'pracinha') => {
      const s = get()
      const pet = s.pets[s.activeIndex]
      const r = A.concederPasseio(recorte(s), pet, lugarId, Date.now())
      if (!r.fig) return null
      if (r.nova) set(aplicar(r.est))
      return { fig: r.fig, nova: r.nova, paginaCompleta: r.paginaCompleta }
    },

    marcarFigurinhasVistas: () => {
      const s = get()
      if (!A.haNovidade(s.album)) return
      set({ album: A.marcarVistas(s.album) })
    },
    trocarMolduraAlbum: () => {
      const album = A.trocarMoldura(get().album)
      set({ album })
      return album.molduraPadrao
    },
    resgatarPaginaCompleta: (paginaId) => {
      const r = A.premiarPagina(recorte(get()), paginaId)
      if (!r) return false
      set(aplicar(r))
      return true
    },

    podeSairAgora: (petUid, entradaId) => A.podeSair(recorte(get()), petUid, A.achar(entradaId), mesAlbum()),
    /** -> { ok, motivo }. Gasta Trabalho e parte numa única gravação. */
    iniciarSaida: (petUid, entradaId) => {
      const r = A.iniciarSaida(recorte(get()), petUid, entradaId, Date.now(), mesAlbum())
      if (r.ok) {
        set({ ...aplicar(r.est), progressoTrabalho: marcarAusencia(r.est.progressoTrabalho, petUid, hojeStr()) })
      }
      return { ok: r.ok, motivo: r.motivo }
    },

    /** Conclui as saídas vencidas (inclusive offline) e enfileira os retornos. Idempotente. */
    atualizarSaidas: () => {
      const s = get()
      if (!s.pets.some(saidaLonga)) return 0
      const agora = Date.now()
      let est = recorte(s)
      let n = 0
      for (const p of s.pets) {
        const r = A.atualizarSaidaLonga(est, p.uid, agora, { evoluirVinculo, sortearProximoPasseio })
        if (r.mudou) est = r.est
        if (r.retorno) {
          est = { ...est, progressoTrabalho: marcarAusencia(est.progressoTrabalho, p.uid, hojeStr(new Date(agora))) }
          n += 1
        }
      }
      if (est !== undefined && (n > 0 || est.pets !== s.pets)) set(aplicar(est))
      return n
    },

    /** Fecha o retorno da fila; férias convidam para o Esconde-Esconde. */
    confirmarRetornoSaida: (petUid, entradaId) => {
      const s = get()
      const r = A.confirmarRetorno(recorte(s), petUid, entradaId)
      if (!r.ok) return false
      const extra = r.convidar
        ? { missaoRetorno: criarMissaoRetorno(r.convidar, Date.now()), pets: s.pets.map((p) => (p.uid === r.convidar.uid ? { ...p, comodo: 'sala' } : p)) }
        : {}
      set({ retornosSaida: r.est.retornosSaida, ...extra })
      return true
    },
  }
}
export { hojeStr }
