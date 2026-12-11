// Passeio guiado (Lote 4): ações do store, plugadas em useTama2Store com UMA linha
// (`...passeioGuiadoActions(set, get, { evoluirVinculo })`). Regras = TamaJogo.cs da Unity
// (PodePassearGuiado / IniciarPasseioGuiado / AplicarDeltaPasseioGuiado / FinalizarPasseioGuiado).
import { calcularMultiplicadores, dataLocalHoje, getItemMercado } from '../data/tama2Economy'
import { sortearPresentePasseio } from './tamaProgress'
import { marcarAusencia } from '../engine/tamaHotel'
import { trackTama } from '../engine/tamaAnalytics'
import { ENERGIA_MIN_INICIAR, FOME_MIN_INICIAR, INTERACOES_MIN_VALIDAR } from '../engine/mapaPasseio'

const clamp100 = (v) => Math.max(0, Math.min(100, v))
const petFora = (p) => Boolean(p && Number(p.voltaEm) > 0)

export const EVENTO_FOTO_PASSEIO = 'tama:foto-passeio'
export const MOEDAS_PRESENTE_PASSEIO = 15

export function limitePasseios(upgrades = []) {
  return upgrades.includes('altar_santuario') ? 4 : 3
}

/** Passeios premiados hoje (zera sozinho no dia seguinte). */
export function passeiosPremiadosHoje(s) {
  return s.passeiosPremiadosData === dataLocalHoje() ? Number(s.passeiosPremiadosHoje) || 0 : 0
}

export function podePassearGuiado(pet) {
  return Boolean(
    pet && !petFora(pet) && !pet.dormindo && !pet.retornoPasseioPendente &&
    pet.energia >= ENERGIA_MIN_INICIAR && pet.fome >= FOME_MIN_INICIAR,
  )
}

// ---- Gancho do Lote 5 (figurinha de passeio) ----
/** Total de fotos tiradas em passeios guiados (acumulado, persistido em estatisticas). */
export function contarFotosPasseio(s) {
  return Number(s?.estatisticas?.fotosPasseio) || 0
}
/** Resumo do ÚLTIMO passeio: { lugarId, fotos, ms } (fotos = da sessão). null se nunca houve. */
export function ultimoPasseioGuiado(s) {
  return s?.estatisticas?.ultimoPasseioGuiado || null
}
/** Assina cada foto tirada: cb({ lugarId, sessao, total }). Retorna função de cancelar. */
export function assinarFotosPasseio(cb) {
  if (typeof window === 'undefined') return () => {}
  const h = (e) => cb(e.detail)
  window.addEventListener(EVENTO_FOTO_PASSEIO, h)
  return () => window.removeEventListener(EVENTO_FOTO_PASSEIO, h)
}

export function passeioGuiadoActions(set, get, { evoluirVinculo }) {
  const patchPet = (s, fn) => ({ pets: s.pets.map((p, i) => (i === s.activeIndex ? fn(p) : p)) })

  return {
    /** Valida e marca o início. Retorna false (sem efeitos) se o pet não pode. */
    iniciarPasseioGuiado: (itemId = 'passeio_livre') => {
      const s = get()
      const pet = s.pets[s.activeIndex]
      const item = getItemMercado(itemId)
      if (!podePassearGuiado(pet) || item?.categoria !== 'passeio') return false
      const inventario = { ...s.inventario }
      if (item.preco > 0) {
        if (!(inventario[itemId] > 0)) return false
        if (inventario[itemId] === 1) delete inventario[itemId]
        else inventario[itemId] -= 1
      }
      const hoje = dataLocalHoje()
      set({
        ultimoPasseioGuiadoData: hoje,
        inventario,
        ...patchPet(s, (p) => ({ ...p, itemPasseioAtivo: itemId })),
        progressoTrabalho: marcarAusencia(s.progressoTrabalho, pet.uid, hoje),
      })
      trackTama('passeio_guiado_inicio', { pet: pet.criaturaId })
      return true
    },

    /**
     * Aplica uma interação (ou o gasto contínuo) ao pet ativo.
     * Retorna { moedasGanhas, xpGanho, bonusVinculo, subiuNivel, nivel }.
     */
    aplicarDeltaPasseioGuiado: ({ dEnergia = 0, dFome = 0, dHigiene = 0, dDiversao = 0, moedas = 0, xp = 0 } = {}) => {
      const s = get()
      const pet = s.pets[s.activeIndex]
      const vazio = { moedasGanhas: 0, xpGanho: 0, bonusVinculo: 0, subiuNivel: false, nivel: pet?.vinculoNivel || 1 }
      if (!pet || petFora(pet)) return vazio
      let moedasTotal = s.moedas
      let moedasGanhas = 0
      if (moedas > 0) { moedasTotal += moedas; moedasGanhas = moedas }
      let vinc = null
      if (xp > 0) vinc = evoluirVinculo(pet, xp, calcularMultiplicadores(s.upgrades).xpMult)
      const bonusVinculo = vinc ? vinc.bonusNivelMoedas : 0
      moedasTotal += bonusVinculo
      set({
        moedas: moedasTotal,
        ...patchPet(s, (p) => ({
          ...p,
          energia: clamp100(p.energia + dEnergia),
          fome: clamp100(p.fome + dFome),
          higiene: clamp100(p.higiene + dHigiene),
          diversao: clamp100(p.diversao + dDiversao),
          ...(vinc ? { vinculoXp: vinc.vinculoXp, vinculoNivel: vinc.vinculoNivel } : {}),
        })),
      })
      return {
        moedasGanhas, xpGanho: vinc ? vinc.xpEfetivo : 0, bonusVinculo,
        subiuNivel: Boolean(vinc?.subiu), nivel: vinc ? vinc.vinculoNivel : pet.vinculoNivel,
      }
    },

    /** Foto tirada: soma no acumulado (estatisticas.fotosPasseio) e avisa o Lote 5. */
    registrarFotoPasseio: (lugarId = 'pracinha', sessao = 1) => {
      const s = get()
      const total = contarFotosPasseio(s) + 1
      set({ estatisticas: { ...(s.estatisticas || {}), fotosPasseio: total } })
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(EVENTO_FOTO_PASSEIO, { detail: { lugarId, sessao, total } }))
      }
      return total
    },

    /** Fecha o passeio: valida (>=2 interações), sorteia presente (teto diário) e grava o resumo. */
    finalizarPasseioGuiado: ({ interacoes = 0, fotos = 0, lugarId = 'pracinha' } = {}) => {
      const s = get()
      const pet = s.pets[s.activeIndex]
      const res = { validado: false, consumiuCota: false, moedasPresente: 0, itemPresenteId: '', cotaCheia: false }
      set({
        estatisticas: {
          ...(s.estatisticas || {}),
          ultimoPasseioGuiado: { lugarId, fotos, interacoes, ms: Date.now() },
        },
      })
      if (!pet || interacoes < INTERACOES_MIN_VALIDAR) return res
      res.validado = true
      const premiados = passeiosPremiadosHoje(s)
      if (premiados >= limitePasseios(s.upgrades)) {
        res.cotaCheia = true
      } else {
        const pr = sortearPresentePasseio(getItemMercado(pet.itemPasseioAtivo)?.tier || 0)
        res.consumiuCota = true
        res.moedasPresente = pr.moedas
        res.itemPresenteId = pr.itemId
        set({
          passeiosPremiadosHoje: premiados + 1,
          passeiosPremiadosData: dataLocalHoje(),
          moedas: get().moedas + pr.moedas,
          inventario: pr.itemId
            ? { ...get().inventario, [pr.itemId]: (get().inventario?.[pr.itemId] || 0) + 1 }
            : get().inventario,
        })
      }
      trackTama('passeio_guiado_fim', { interacoes, fotos, premiado: res.consumiuCota })
      return res
    },
  }
}
