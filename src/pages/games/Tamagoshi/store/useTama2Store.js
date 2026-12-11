import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { definirTamaAnalyticsAtivo, trackTama } from '../engine/tamaAnalytics'
import {
  MOEDAS_PASSEIO,
  TAMA_COMODOS,
  TAMA_SAVE_VERSION,
  migrarSaveTama,
  petEstaFora,
  podePassear,
  protegerTimersPet,
  resolverReacaoNatural,
  socialReward,
  sortearPresentePasseio,
  sortearProximoPasseio,
  streakStatus,
  tamaProgressActions,
  tamaProgressDefaults,
} from './tamaProgress'
import { criarSlicesV5 } from './tamaSaveV5'
import { limitePasseios, passeiosPremiadosHoje, passeioGuiadoActions } from './passeioGuiado'
import { tamaEconomiaActions, tamaEconomiaDefaults } from './tamaEconomiaStore'
import { tamaEmpregosActions } from './tamaEmpregosStore'
import { pagarAcaoCuidado } from '../engine/tamaEconomiaTrabalho'
import { aplicarDecoracaoNormal } from '../engine/tamaDecoracao'
import { marcarAusencia, registrarAcaoCuidado } from '../engine/tamaHotel'
import { tamaConquistasActions, tamaConquistasDefaults } from './tamaConquistasStore'
import { tamaAlbumActions, tamaAlbumDefaults } from './tamaAlbumStore'
import { tamaRetornoActions } from '../engine/tamaRetorno'

// Slices do esquema 7 (economia/álbum/conquistas/empregos/saídas) persistidos junto do save.
const partializeV5 = (state) =>
  Object.fromEntries(Object.keys(criarSlicesV5()).map((k) => [k, state[k]]))
import {
  TAMA2_CRIATURAS,
  criarFalaBanter,
  criarFalaDesc,
  criarFalaSistema,
  getCriaturaById,
} from '../data/tama2Catalog'
import {
  BAU_DIARIO_RECOMPENSA,
  DECAY_RATES,
  MINIGAME_BONUS_PRIMEIRA_DIA,
  MINIGAME_DERROTA_CONSOLO,
  MINIGAME_DIFICULDADES,
  STREAK_RECOMPENSAS,
  TAMA_MINIGAMES,
  aplicarBuffsMercado,
  calcularMultiplicadores,
  custoEnergiaMinigame,
  dataLocalHoje,
  getItemMercado,
  LIMITE_ESTOQUE_MERCADO,
  MERCADO_ACOES,
  nivelMercado,
  podeUsarItemMercado,
  precoItemMercado,
  valorBuff,
} from '../data/tama2Economy'

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v))

function consumirMercado(inventario, item) {
  if (item.preco === 0) return inventario
  const novo = { ...inventario }
  if (novo[item.id] <= 1) delete novo[item.id]
  else novo[item.id] -= 1
  return novo
}

function criarPet(criaturaId) {
  const c = getCriaturaById(criaturaId)
  const now = Date.now()
  return {
    uid: `pet_${criaturaId}_${now}_${Math.random().toString(36).slice(2, 6)}`,
    criaturaId: c.id,
    apelido: c.nome,
    fome: 84,
    diversao: 82,
    higiene: 88,
    energia: 86,
    vinculoXp: 15,
    vinculoNivel: 1,
    reacao: 'feliz',
    reacaoAte: 0,
    falaDesc: criarFalaDesc('conversa'),
    falaAte: now + 6500,
    dormindo: false,
    comodo: 'sala',
    saiuEm: 0,
    voltaEm: 0,
    proximoPasseioEm: sortearProximoPasseio(now),
    presentePasseio: '',
    retornoPasseioPendente: false,
    ultimoTick: now,
  }
}

function criarMissoesDiarias() {
  return [
    { id: 'carinho',  meta: 3, atual: 0, recompensa: 30, concluida: false },
    { id: 'cuidado',  meta: 2, atual: 0, recompensa: 40, concluida: false },
    { id: 'conversa', meta: 2, atual: 0, recompensa: 35, concluida: false },
    { id: 'minigame', meta: 1, atual: 0, recompensa: 50, concluida: false },
  ]
}

function evoluirVinculo(pet, ganhoXp, xpMult = 1) {
  const xpEfetivo = Math.round(ganhoXp * xpMult)
  let xp = pet.vinculoXp + xpEfetivo
  let nivel = pet.vinculoNivel
  let subiu = false
  let bonusNivelMoedas = 0
  while (xp >= nivel * 100 && nivel < 20) {
    xp -= nivel * 100
    nivel += 1
    subiu = true
    bonusNivelMoedas += nivel * 25
  }
  return {
    vinculoXp: Math.min(xp, nivel * 100),
    vinculoNivel: nivel,
    subiu,
    bonusNivelMoedas,
    xpEfetivo,
  }
}

function atualizarMissoes(missoes, moedas, tipo, moedasMult = 1) {
  let novasMoedas = moedas
  let missaoConcluida = false
  const atualizadas = (missoes || criarMissoesDiarias()).map((m) => {
    if (m.id !== tipo || m.concluida) return m
    const prox = Math.min(m.meta, m.atual + 1)
    const concluiu = prox >= m.meta
    if (concluiu) {
      novasMoedas += Math.round(m.recompensa * moedasMult)
      missaoConcluida = true
    }
    return { ...m, atual: prox, concluida: concluiu }
  })
  return { missoes: atualizadas, moedas: novasMoedas, missaoConcluida }
}

export {
  MOEDAS_PASSEIO,
  TAMA_COMODOS,
  calcularPeriodoDia,
  petEstaFora,
  podePassear,
  podeResgatarCheckin,
  querPassear,
  resolverReacaoNatural,
} from './tamaProgress'

export const useTama2Store = create(
  persist(
    (set, get) => ({
      ...tamaProgressDefaults,
      ...tamaProgressActions(set),
      ...passeioGuiadoActions(set, get, { evoluirVinculo }),
      ...tamaEconomiaDefaults,
      ...tamaEconomiaActions(set, get),
      ...tamaEmpregosActions(set, get),
      ...tamaAlbumDefaults,
      ...tamaConquistasDefaults,
      ...tamaConquistasActions(set, get),
      ...tamaAlbumActions(set, get, { evoluirVinculo }),
      ...tamaRetornoActions(set, get, { evoluirVinculo, atualizarMissoes, calcularMultiplicadores, clamp }),
      pets: [],
      activeIndex: 0,
      screen: 'titulo', // 'titulo' | 'selecao' | 'santuario'
      soundEnabled: true,
      volumeMusica: 10,
      volumeEfeitos: 10,
      somFundo: 'ambiente', // 'ambiente' | 'radio'
      notificationsEnabled: true,
      notificationsPrompted: false,
      estatisticasAtivas: true,
      timeScale: 1,
      forcedTimeOfDay: 'auto',
      qaOpen: false,
      creditosOpen: false,
      moedas: 100,
      inventario: { fruta_doce: 1 },
      upgrades: [],
      missoes: criarMissoesDiarias(),
      missoesData: dataLocalHoje(),
      bauDiarioResgatado: false,
      streakDias: 0,
      ultimoCheckin: null,
      minigameRecordes: {},
      minigamePrimeiraVitoriaData: null,
      ultimoToast: null, // { key, params, ts }

      setScreen: (screen) => set({ screen }),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      setSoundEnabled: (v) => set({ soundEnabled: Boolean(v) }),
      setVolumeMusica: (v) => set({ volumeMusica: clamp(Math.round(Number(v) || 0), 0, 10) }),
      setVolumeEfeitos: (v) => set({ volumeEfeitos: clamp(Math.round(Number(v) || 0), 0, 10) }),
      setSomFundo: (somFundo) => set({ somFundo: somFundo === 'radio' ? 'radio' : 'ambiente' }),
      setNotificationsEnabled: (v) => set({ notificationsEnabled: Boolean(v) }),
      setNotificationsPrompted: (v) => set({ notificationsPrompted: Boolean(v) }),
      setEstatisticasAtivas: (v) => {
        definirTamaAnalyticsAtivo(Boolean(v))
        set({ estatisticasAtivas: Boolean(v) })
      },
      setQaOpen: (qaOpen) => set({ qaOpen }),
      toggleQa: () => set((s) => ({ qaOpen: !s.qaOpen })),
      setCreditosOpen: (creditosOpen) => set({ creditosOpen: Boolean(creditosOpen) }),
      setTimeScale: (timeScale) => set({ timeScale }),
      setForcedTimeOfDay: (forcedTimeOfDay) => set({ forcedTimeOfDay }),
      mostrarToast: (key, params = {}) => set({ ultimoToast: { key, params, ts: Date.now() } }),
      limparToast: () => set({ ultimoToast: null }),

      mudarComodo: (uid, comodo) => {
        const s = get()
        if (!TAMA_COMODOS.includes(comodo)) return false
        const pet = s.pets.find((p) => p.uid === uid)
        if (!pet || petEstaFora(pet)) return false
        if (pet.dormindo && comodo !== 'quarto') return false
        if (pet.comodo === comodo) return true
        set({
          pets: s.pets.map((p) => (p.uid === uid ? { ...p, comodo } : p)),
        })
        return true
      },

      iniciarPasseio: (uid, itemId = 'passeio_livre') => {
        const s = get()
        const pet = s.pets.find((p) => p.uid === uid)
        const item = getItemMercado(itemId)
        if (!podePassear(pet) || item?.categoria !== 'passeio' || (item.preco > 0 && !(s.inventario?.[itemId] > 0))) return false
        const now = Date.now()
        const minutos = item.passeioMin + Math.floor(Math.random() * (item.passeioMax - item.passeioMin + 1))
        const voltaEm = now + minutos * 60000
        const premiados = passeiosPremiadosHoje(s)
        const consumiuCota = premiados < limitePasseios(s.upgrades)
        const presente = consumiuCota ? sortearPresentePasseio(item.tier) : { itemId: '', moedas: 0 }
        const proximoPasseioEm = sortearProximoPasseio(voltaEm)
        set({
          inventario: consumirMercado(s.inventario, item),
          progressoTrabalho: marcarAusencia(s.progressoTrabalho, uid, dataLocalHoje()),
          ...(consumiuCota && { passeiosPremiadosHoje: premiados + 1, passeiosPremiadosData: dataLocalHoje() }),
          pets: s.pets.map((p) =>
            p.uid === uid
              ? {
                  ...p,
                  saiuEm: now,
                  voltaEm,
                  proximoPasseioEm,
                  presentePasseio: presente.itemId || (presente.moedas ? 'moedas' : ''),
                  moedasPresentePasseio: presente.moedas,
                  itemPasseioAtivo: item.id,
                  comodo: 'sala',
                  falaAte: 0,
                }
              : p
          ),
        })
        return true
      },

      confirmarRetornoPasseio: (uid) =>
        set((s) => ({
          pets: s.pets.map((p) =>
            p.uid === uid
              ? { ...p, retornoPasseioPendente: false, presentePasseio: '' }
              : p
          ),
        })),

      verificarNovoDia: () =>
        set((s) => {
          const hoje = dataLocalHoje()
          const { usedFreeze } = streakStatus(s)
          if (s.missoesData === hoje && s.missoes?.length === 4) return usedFreeze || s
          return {
            ...usedFreeze,
            missoes: criarMissoesDiarias(),
            missoesData: hoje,
            bauDiarioResgatado: false,
          }
        }),

      setActiveIndex: (idx) =>
        set((s) => ({
          activeIndex: clamp(idx, 0, Math.max(0, s.pets.length - 1)),
        })),

      focarPetPorUid: (uid) =>
        set((s) => {
          const idx = s.pets.findIndex((p) => p.uid === uid)
          if (idx === -1) return s
          return { activeIndex: idx, screen: 'santuario' }
        }),

      ciclarPet: (delta) =>
        set((s) => {
          if (s.pets.length <= 1) return s
          const next = (s.activeIndex + delta + s.pets.length) % s.pets.length
          return { activeIndex: next }
        }),

      adotarPet: (criaturaId) =>
        set((s) => {
          if (s.pets.length >= 3) return s
          const idxExist = s.pets.findIndex((p) => p.criaturaId === criaturaId)
          if (idxExist !== -1) return { activeIndex: idxExist }
          const pets = [...s.pets, criarPet(criaturaId)]
          trackTama('pet_adopt', { pet: criaturaId, total_pets: pets.length })
          return { pets, activeIndex: pets.length - 1 }
        }),

      removerPet: (uid) =>
        set((s) => {
          const pets = s.pets.filter((p) => p.uid !== uid)
          return {
            pets,
            activeIndex: clamp(s.activeIndex, 0, Math.max(0, pets.length - 1)),
            screen: pets.length === 0 ? 'selecao' : s.screen,
          }
        }),

      renomearPet: (uid, apelido) =>
        set((s) => {
          const limpo = String(apelido || '').trim().slice(0, 18)
          if (!limpo) return s
          return {
            pets: s.pets.map((p) => (p.uid === uid ? { ...p, apelido: limpo } : p)),
          }
        }),

      sortearTresPets: () =>
        set(() => {
          const pool = [...TAMA2_CRIATURAS].sort(() => Math.random() - 0.5).slice(0, 3)
          return {
            pets: pool.map((c) => criarPet(c.id)),
            activeIndex: 0,
            screen: 'santuario',
          }
        }),

      resgatarCheckinDiario: () => {
        const s = get()
        const hoje = dataLocalHoje()
        if (s.ultimoCheckin === hoje) return null
        const { usedFreeze, nextDay: proxStreak } = streakStatus(s)
        const premio = STREAK_RECOMPENSAS[proxStreak - 1] || STREAK_RECOMPENSAS[0]
        trackTama('daily_checkin', { dia_streak: proxStreak, freeze_usado: Boolean(usedFreeze) })
        const { moedasMult } = calcularMultiplicadores(s.upgrades)
        const moedasGanhas = Math.round(premio.moedas * moedasMult)
        const novoInv = { ...(s.inventario || {}) }
        if (premio.itemBonus) {
          novoInv[premio.itemBonus] = (novoInv[premio.itemBonus] || 0) + 1
        }
        set({
          ...usedFreeze,
          streakDias: proxStreak,
          ultimoCheckin: hoje,
          moedas: s.moedas + moedasGanhas,
          inventario: novoInv,
          ultimoToast: {
            key: 'tama.bonus.checkinResgatado',
            params: { dia: proxStreak, moedas: moedasGanhas },
            ts: Date.now(),
          },
        })
        return { dia: proxStreak, moedas: moedasGanhas, itemBonus: premio.itemBonus || null }
      },

      resgatarBauDiario: () => {
        const s = get()
        if (s.bauDiarioResgatado) return false
        const todasFeitas = (s.missoes || []).length > 0 && s.missoes.every((m) => m.concluida)
        if (!todasFeitas) return false
        const { moedasMult, xpMult } = calcularMultiplicadores(s.upgrades)
        const moedasGanhas = Math.round(BAU_DIARIO_RECOMPENSA.moedas * moedasMult)
        let extraNivel = 0
        const pets = s.pets.map((p) => {
          const vinc = evoluirVinculo(p, BAU_DIARIO_RECOMPENSA.xpTodos, xpMult)
          extraNivel += vinc.bonusNivelMoedas
          return { ...p, vinculoXp: vinc.vinculoXp, vinculoNivel: vinc.vinculoNivel }
        })
        set({
          pets,
          moedas: s.moedas + moedasGanhas + extraNivel,
          bauDiarioResgatado: true,
        })
        return true
      },

      aplicarDecoracao: (slot, id) => {
        const resultado = aplicarDecoracaoNormal(get(), slot, id)
        if (resultado.ok) set(resultado.estado)
        return resultado
      },

      comprarItemMercado: (itemId) => {
        const s = get()
        const item = getItemMercado(itemId)
        if (!item || item.preco === 0) return { ok: false, motivo: 'invalido' }
        if (item.nivel > nivelMercado(s.pets)) return { ok: false, motivo: 'bloqueado' }
        const preco = precoItemMercado(item, s.upgrades)
        if (item.permanente && (s.upgrades || []).includes(itemId)) {
          return { ok: false, motivo: 'ja_possui' }
        }
        if (s.moedas < preco) {
          return { ok: false, motivo: 'sem_moedas' }
        }
        if (item.permanente) {
          set({
            moedas: s.moedas - preco,
            upgrades: [...(s.upgrades || []), itemId],
          })
        } else {
          const inv = { ...(s.inventario || {}) }
          const quantidade = (inv[itemId] || 0) + item.pacote
          if (quantidade > LIMITE_ESTOQUE_MERCADO) return { ok: false, motivo: 'estoque_cheio' }
          inv[itemId] = quantidade
          set({
            moedas: s.moedas - preco,
            inventario: inv,
          })
        }
        trackTama('spend_virtual_currency', { item: itemId, valor: preco, moeda: 'moedas' })
        return { ok: true }
      },

      usarItemMercado: (itemId, historico) => {
        const s = get()
        const pet = s.pets[s.activeIndex]
        const item = getItemMercado(itemId)
        if (!podeUsarItemMercado(item, pet)) return false
        if (item.preco > 0 && !(s.inventario?.[itemId] > 0)) return false
        if (item.categoria === 'passeio') return get().iniciarPasseio(pet.uid, itemId)

        const now = Date.now()
        const ef = item.efeitos || {}
        const { moedasMult, xpMult } = calcularMultiplicadores(s.upgrades)
        const reacao = { comida: 'comendo', banho: 'banho', brincar: 'brincando', dormir: 'sono' }[item.categoria]
        const evento = { comida: 'alimentar', banho: 'banho', brincar: 'brincar', dormir: 'sono' }[item.categoria]
        const dormindo = Boolean(item.sono)

        const updatedBase = {
          ...pet,
          dormindo,
          itemDormirAtivo: dormindo ? itemId : '',
          buffs: aplicarBuffsMercado(pet, itemId, s.upgrades || [], now),
          comodo: dormindo ? 'quarto' : pet.comodo,
          fome: clamp(pet.fome + (ef.fome || 0)),
          higiene: clamp(pet.higiene + (ef.higiene || 0)),
          diversao: clamp(pet.diversao + (ef.diversao || 0)),
          energia: clamp(pet.energia + (ef.energia || 0)),
          reacao,
          reacaoAte: now + 3800,
          falaDesc: criarFalaDesc(evento),
          falaAte: now + 5500,
        }
        const vinc = evoluirVinculo(updatedBase, ef.xp || 25, xpMult * (1 + valorBuff(updatedBase, 'xp_bonus', now)))
        const updated = {
          ...updatedBase,
          vinculoXp: vinc.vinculoXp,
          vinculoNivel: vinc.vinculoNivel,
        }

        const inventario = consumirMercado(s.inventario, item)
        const barra = { comida: 'fome', banho: 'higiene', brincar: 'diversao', dormir: 'energia' }[item.categoria]
        const { moedas: mesada = 0, ...contadores } = pet[barra] < 85
          ? pagarAcaoCuidado(s, dataLocalHoje(), moedasMult)
          : {}
        const { missoes, moedas } = atualizarMissoes(
          s.missoes,
          s.moedas + mesada + vinc.bonusNivelMoedas,
          'cuidado',
          moedasMult
        )
        const pets = s.pets.map((p, i) => (i === s.activeIndex ? updated : p))
        const toast = vinc.subiu
          ? {
              key: 'tama.bonus.subiuNivel',
              params: {
                nome: updated.apelido || getCriaturaById(updated.criaturaId).nome,
                nivel: vinc.vinculoNivel,
                moedas: vinc.bonusNivelMoedas,
              },
              ts: now,
            }
          : s.ultimoToast

        const progressoTrabalho = registrarAcaoCuidado(s.progressoTrabalho, {
          acao: item.categoria, petUid: pet.uid, hoje: dataLocalHoje(),
        })
        set({ ...contadores, pets, inventario, missoes, moedas, progressoTrabalho, ultimoToast: toast, socialHistory: historico ?? s.socialHistory })
        return true
      },

      consumirEnergiaMinigame: (gameId) => {
        const s = get()
        const pet = s.pets[s.activeIndex]
        const mg = TAMA_MINIGAMES.find((g) => g.id === gameId)
        if (!pet || petEstaFora(pet) || !mg) return false
        const custo = custoEnergiaMinigame(pet, mg)
        if (pet.energia < custo) return false
        const pets = s.pets.map((p, i) =>
          i === s.activeIndex
            ? {
                ...p,
                dormindo: false,
                itemDormirAtivo: '',
                energia: clamp(p.energia - custo),
                buffs: (p.buffs || []).filter(({ tipo }) => tipo !== 'desconto_minigame'),
              }
            : p
        )
        set({ pets, ultimoMinigame: gameId })
        return true
      },

      registrarResultadoMinigame: ({ gameId, difficulty = 'easy', venceu, tempoMs = 0 }) => {
        const s = get()
        const pet = s.pets[s.activeIndex]
        if (!pet || petEstaFora(pet)) return null
        const now = Date.now()
        const { moedasMult, xpMult } = calcularMultiplicadores(s.upgrades)
        const cfg = MINIGAME_DIFICULDADES[difficulty] || MINIGAME_DIFICULDADES.easy
        const hoje = dataLocalHoje()
        trackTama('minigame_end', { jogo: gameId, dificuldade: difficulty, venceu: Boolean(venceu), tempo_s: Math.round(tempoMs / 1000) })

        let moedasBase = venceu ? cfg.moedas : MINIGAME_DERROTA_CONSOLO.moedas
        const diversaoGanho = venceu ? cfg.diversao : MINIGAME_DERROTA_CONSOLO.diversao
        const xpGanho = venceu ? cfg.xp : MINIGAME_DERROTA_CONSOLO.xp

        let bonusPrimeiroDia = 0
        let novaPrimeiraData = s.minigamePrimeiraVitoriaData
        if (venceu && s.minigamePrimeiraVitoriaData !== hoje) {
          bonusPrimeiroDia = MINIGAME_BONUS_PRIMEIRA_DIA
          novaPrimeiraData = hoje
        }

        const moedasGanhas = get().limitarMoedasMinigame(Math.round((moedasBase + bonusPrimeiroDia) * moedasMult))
        const recKey = `${gameId}_${difficulty}`
        const novosRecordes = { ...(s.minigameRecordes || {}) }
        let novoRecorde = false
        if (venceu && tempoMs > 0 && (!novosRecordes[recKey] || tempoMs < novosRecordes[recKey])) {
          novosRecordes[recKey] = tempoMs
          novoRecorde = true
        }

        const updatedBase = {
          ...pet,
          dormindo: false,
          diversao: clamp(pet.diversao + diversaoGanho),
          fome: clamp(pet.fome - 4),
          reacao: venceu ? 'brincando' : 'feliz',
          reacaoAte: now + 3800,
          falaDesc: criarFalaDesc('brincar'),
          falaAte: now + 5500,
        }
        const vinc = evoluirVinculo(updatedBase, xpGanho, xpMult)
        const updated = {
          ...updatedBase,
          vinculoXp: vinc.vinculoXp,
          vinculoNivel: vinc.vinculoNivel,
        }

        const pets = s.pets.map((p, i) => (i === s.activeIndex ? updated : p))
        const afterMissao = venceu
          ? atualizarMissoes(s.missoes, s.moedas + moedasGanhas + vinc.bonusNivelMoedas, 'minigame', moedasMult)
          : { missoes: s.missoes, moedas: s.moedas + moedasGanhas + vinc.bonusNivelMoedas }

        set({
          pets,
          moedas: afterMissao.moedas,
          missoes: afterMissao.missoes,
          minigameRecordes: novosRecordes,
          minigamePrimeiraVitoriaData: novaPrimeiraData,
          ultimoToast: vinc.subiu
            ? {
                key: 'tama.bonus.subiuNivel',
                params: {
                  nome: updated.apelido || getCriaturaById(updated.criaturaId).nome,
                  nivel: vinc.vinculoNivel,
                  moedas: vinc.bonusNivelMoedas,
                },
                ts: now,
              }
            : s.ultimoToast,
        })

        return {
          moedasGanhas,
          bonusPrimeiroDia,
          diversaoGanho,
          xpGanho: vinc.xpEfetivo,
          novoRecorde,
          subiuNivel: vinc.subiu,
        }
      },

      executarAcao: (acao, opts = {}) => {
        const s = get()
        const pet = s.pets[s.activeIndex]
        if (!pet || petEstaFora(pet)) return { ok: false, subiuNivel: false, fora: Boolean(pet && petEstaFora(pet)) }
        const now = Date.now()
        const reward = socialReward(s.socialHistory, acao, now)
        if (reward.remainingMs) {
          trackTama('care_action', { acao, pet: pet.criaturaId, bloqueada_cooldown: true })
          return { ok: false, subiuNivel: false, bloqueada: true, esperaMs: reward.remainingMs }
        }
        trackTama('care_action', { acao, pet: pet.criaturaId, bloqueada_cooldown: false })
        const { moedasMult, xpMult } = calcularMultiplicadores(s.upgrades)

        if (opts.itemId) {
          const item = getItemMercado(opts.itemId)
          const ok = MERCADO_ACOES[item?.categoria] === acao && get().usarItemMercado(opts.itemId, reward.history)
          return { ok, subiuNivel: false, usouItem: ok }
        }

        let updated = { ...pet, dormindo: false }
        let tipoMissao = 'cuidado'
        let xpGanho = 18

        if (acao === 'alimentar') {
          updated.fome = clamp(pet.fome + 32)
          updated.energia = clamp(pet.energia + 6)
          updated.reacao = 'comendo'
          updated.reacaoAte = now + 3500
          updated.falaDesc = criarFalaDesc('alimentar')
        } else if (acao === 'brincar') {
          updated.diversao = clamp(pet.diversao + 34)
          updated.energia = clamp(pet.energia - 10)
          updated.fome = clamp(pet.fome - 6)
          updated.reacao = 'brincando'
          updated.reacaoAte = now + 3800
          updated.falaDesc = criarFalaDesc('brincar')
          xpGanho = 22
        } else if (acao === 'banhar') {
          updated.higiene = clamp(pet.higiene + 38)
          updated.diversao = clamp(pet.diversao + 8)
          updated.reacao = 'banho'
          updated.reacaoAte = now + 3500
          updated.falaDesc = criarFalaDesc('banho')
        } else if (acao === 'dormir') {
          const vaiDormir = !pet.dormindo
          updated.dormindo = vaiDormir
          updated.itemDormirAtivo = vaiDormir ? 'tapete_fino' : ''
          updated.comodo = vaiDormir ? 'quarto' : 'sala'
          updated.energia = vaiDormir ? clamp(pet.energia + 25) : pet.energia
          updated.reacao = vaiDormir ? 'sono' : 'feliz'
          updated.reacaoAte = vaiDormir ? now + 5000 : now + 2000
          updated.falaDesc = vaiDormir ? criarFalaDesc('sono') : criarFalaSistema('acordei')
          xpGanho = 12
        } else if (acao === 'carinho') {
          updated.diversao = clamp(pet.diversao + 12)
          updated.reacao = 'carinho'
          updated.reacaoAte = now + 2600
          updated.falaDesc = criarFalaDesc('carinho')
          tipoMissao = 'carinho'
          xpGanho = 25
        } else if (acao === 'cutucar') {
          updated.diversao = clamp(pet.diversao + 8)
          updated.reacao = 'cutucar'
          updated.reacaoAte = now + 2400
          updated.falaDesc = criarFalaDesc('cutucar')
          tipoMissao = 'carinho'
          xpGanho = 15
        } else if (acao === 'conversar') {
          updated.diversao = clamp(pet.diversao + 10)
          updated.reacao = 'feliz'
          updated.reacaoAte = now + 2800
          updated.falaDesc = criarFalaDesc('conversa')
          tipoMissao = 'conversa'
          xpGanho = 20
        }

        updated.falaAte = now + 5500
        const vinc = evoluirVinculo(updated, xpGanho, xpMult * reward.multiplier * (1 + valorBuff(updated, 'xp_bonus', now)))
        updated = { ...updated, vinculoXp: vinc.vinculoXp, vinculoNivel: vinc.vinculoNivel }

        const pets = s.pets.map((p, i) => (i === s.activeIndex ? updated : p))
        const barraCuidado = { alimentar: 'fome', banhar: 'higiene', brincar: 'diversao', dormir: 'energia' }[acao]
        const pagaAcao = barraCuidado ? pet[barraCuidado] < 85 && !(acao === 'dormir' && pet.dormindo) : true
        const { moedas: mesada = 0, ...contadores } = pagaAcao ? pagarAcaoCuidado(s, dataLocalHoje(), moedasMult) : {}
        const ganhoMoedas = mesada + vinc.bonusNivelMoedas
        const { missoes, moedas, missaoConcluida } = atualizarMissoes(s.missoes, s.moedas + ganhoMoedas, tipoMissao, moedasMult)

        const toast = vinc.subiu
          ? {
              key: 'tama.bonus.subiuNivel',
              params: {
                nome: updated.apelido || getCriaturaById(updated.criaturaId).nome,
                nivel: vinc.vinculoNivel,
                moedas: vinc.bonusNivelMoedas,
              },
              ts: now,
            }
          : s.ultimoToast

        const categoria = { alimentar: 'comida', banhar: 'banho' }[acao]
        const progressoTrabalho = registrarAcaoCuidado(s.progressoTrabalho, {
          acao: categoria, petUid: pet.uid, hoje: dataLocalHoje(),
        })
        set({ ...contadores, pets, missoes, moedas, progressoTrabalho, ultimoToast: toast, socialHistory: reward.history ?? s.socialHistory })
        return {
          ok: true,
          subiuNivel: vinc.subiu,
          missaoConcluida,
          dormindo: updated.dormindo,
        }
      },

      dispararBanter: () =>
        set((s) => {
          const now = Date.now()
          if (s.pets.length < 2) {
            const pet = s.pets[s.activeIndex]
            if (!pet || petEstaFora(pet)) return s
            const pets = s.pets.map((p, i) =>
              i === s.activeIndex
                ? { ...p, falaDesc: criarFalaSistema('adotarMaisUm'), falaAte: now + 5500 }
                : p
            )
            return { pets }
          }
          const idxA = Math.floor(Math.random() * s.pets.length)
          let idxB = Math.floor(Math.random() * s.pets.length)
          if (idxB === idxA) idxB = (idxA + 1) % s.pets.length
          const petA = s.pets[idxA]
          const petB = s.pets[idxB]
          if (petEstaFora(petA) || petEstaFora(petB) || petA.comodo !== petB.comodo) return s
          const nomeB = petB.apelido || getCriaturaById(petB.criaturaId).nome
          const pets = s.pets.map((p, i) =>
            i === idxA
              ? { ...p, falaDesc: criarFalaBanter(nomeB), falaAte: now + 6000, reacao: 'feliz', reacaoAte: now + 3000 }
              : p
          )
          return { pets }
        }),

      tick: (paused = false) =>
        set((s) => {
          if (s.pets.length === 0) return s
          const now = Date.now()
          const { decayMult } = calcularMultiplicadores(s.upgrades)
          const fatorResp = (1 + (s.pets.length - 1) * DECAY_RATES.fatorPetExtra) * decayMult
          const piso = DECAY_RATES.offlinePiso

          let moedasExtras = 0
          let inventarioNovo = null
          let progressoTrabalho = s.progressoTrabalho

          const pets = s.pets.map((rawPet) => {
            // Protege timers contra relógio voltando antes de calcular deltas
            let pet = protegerTimersPet(rawPet, now)
            if (pet.voltaEm > 0 && (pet.saidaTipo === 'role' || pet.saidaTipo === 'ferias')) return { ...pet, ultimoTick: now } // rolê/férias: barras paradas, volta pelo atualizarSaidas

            // Processa passeios (inclusive retorno offline)
            if (petEstaFora(pet)) {
              if (now >= pet.voltaEm) {
                progressoTrabalho = marcarAusencia(progressoTrabalho, pet.uid, dataLocalHoje())
                if (pet.presentePasseio === 'moedas') {
                  moedasExtras += pet.moedasPresentePasseio || MOEDAS_PASSEIO
                } else if (pet.presentePasseio) {
                  moedasExtras += pet.moedasPresentePasseio || 0
                  if (!inventarioNovo) inventarioNovo = { ...(s.inventario || {}) }
                  inventarioNovo[pet.presentePasseio] = (inventarioNovo[pet.presentePasseio] || 0) + 1
                }
                pet = {
                  ...pet,
                  saiuEm: 0,
                  voltaEm: 0,
                  comodo: 'sala',
                  retornoPasseioPendente: true,
                }
              }
            } else if (!pet.proximoPasseioEm) {
              pet = { ...pet, proximoPasseioEm: sortearProximoPasseio(now) }
            }

            if (paused) return { ...pet, ultimoTick: now }
            const dtSec = Math.min(DECAY_RATES.offlineCapSegundos, Math.max(0, (now - (pet.ultimoTick || now)) / 1000))
            if (dtSec < 0.5) return pet
            const scaledMin = (dtSec * s.timeScale * fatorResp) / 60

            const fome = (pet.alimentadoAteMs || 0) > now ? pet.fome : clamp(pet.fome - scaledMin * DECAY_RATES.fome * (1 - valorBuff(pet, 'decay_fome', now)), piso, 100)
            const higiene = (pet.limpoAteMs || 0) > now ? pet.higiene : clamp(pet.higiene - scaledMin * DECAY_RATES.higiene * (1 - valorBuff(pet, 'decay_higiene', now)), piso, 100)
            const diversao = clamp(pet.diversao - scaledMin * DECAY_RATES.diversao * (1 - valorBuff(pet, 'decay_diversao', now)), piso, 100)
            const energia = pet.dormindo
              ? clamp(pet.energia + scaledMin * (getItemMercado(pet.itemDormirAtivo)?.sono || DECAY_RATES.energiaDormindoGanho), piso, 100)
              : clamp(pet.energia - scaledMin * DECAY_RATES.energia * (1 - valorBuff(pet, 'decay_energia', now)), piso, 100)

            const acordouSozinho = pet.dormindo && energia >= 98
            const dormindo = pet.dormindo && energia < 98
            const comodo = acordouSozinho ? 'sala' : dormindo ? 'quarto' : pet.comodo
            const reacaoBase = acordouSozinho ? 'feliz' : pet.reacao
            const reacaoAteBase = acordouSozinho ? now + 2000 : pet.reacaoAte
            const reacao = resolverReacaoNatural(
              { ...pet, fome, higiene, diversao, energia, dormindo, reacao: reacaoBase, reacaoAte: reacaoAteBase },
              now
            )

            let falaDesc = pet.falaDesc
            let falaAte = pet.falaAte
            if (now > falaAte) {
              if (petEstaFora(pet)) {
                falaAte = 0
              } else if (fome < 25) {
                falaDesc = criarFalaDesc('fome')
                falaAte = now + 6000
              } else if (Math.random() < 0.06) {
                falaDesc = criarFalaDesc('conversa')
                falaAte = now + 5000
              }
            }

            return {
              ...pet,
              fome,
              higiene,
              diversao,
              energia,
              dormindo,
              comodo,
              reacao,
              reacaoAte: reacaoAteBase,
              falaDesc,
              falaAte,
              ultimoTick: now,
            }
          })

          const nextState = { pets, progressoTrabalho }
          if (moedasExtras > 0) nextState.moedas = s.moedas + moedasExtras
          if (inventarioNovo) nextState.inventario = inventarioNovo
          return nextState
        }),

      // ── Ferramentas QA (visiveis apenas em DEV / VITE_ENABLE_QA) ──
      forcarReacao: (reacao) =>
        set((s) => {
          const now = Date.now()
          const mapEvento = { feliz: 'carinho', comendo: 'alimentar', brincando: 'brincar', banho: 'banho', sono: 'sono', fome: 'fome' }
          return {
            pets: s.pets.map((p, i) =>
              i === s.activeIndex
                ? { ...p, reacao, reacaoAte: now + 8000, falaDesc: criarFalaDesc(mapEvento[reacao] || 'conversa'), falaAte: now + 6500 }
                : p
            ),
          }
        }),

      drenarBarras: () =>
        set((s) => {
          const now = Date.now()
          return {
            pets: s.pets.map((p, i) =>
              i === s.activeIndex
                ? { ...p, fome: 14, diversao: 18, higiene: 16, energia: 20, dormindo: false, reacao: 'fome', reacaoAte: now + 6000, falaDesc: criarFalaDesc('critico'), falaAte: now + 6000 }
                : p
            ),
          }
        }),

      encherTudo: () =>
        set((s) => {
          const now = Date.now()
          return {
            pets: s.pets.map((p) => ({
              ...p, fome: 100, diversao: 100, higiene: 100, energia: 100, dormindo: false,
              reacao: 'feliz', reacaoAte: now + 4000, falaDesc: criarFalaSistema('recarregado'), falaAte: now + 5000,
            })),
          }
        }),

      subirAmizade: () =>
        set((s) => {
          const pet = s.pets[s.activeIndex]
          if (!pet) return s
          const now = Date.now()
          const vinc = evoluirVinculo(pet, pet.vinculoNivel * 100, 1)
          return {
            moedas: s.moedas + vinc.bonusNivelMoedas,
            pets: s.pets.map((p, i) =>
              i === s.activeIndex
                ? { ...p, vinculoXp: vinc.vinculoXp, vinculoNivel: vinc.vinculoNivel, reacao: 'feliz', reacaoAte: now + 4000, falaDesc: criarFalaSistema('nivelAmizade', { nivel: vinc.vinculoNivel }), falaAte: now + 5500 }
                : p
            ),
          }
        }),

      resetarMissoes: () =>
        set({ missoes: criarMissoesDiarias(), missoesData: dataLocalHoje(), bauDiarioResgatado: false }),
    }),
    {
      name: 'ldi_tama_v2',
      version: TAMA_SAVE_VERSION,
      migrate: (persisted, fromVersion) => migrarSaveTama(persisted, fromVersion),
      partialize: (state) => ({
        pets: state.pets,
        activeIndex: state.activeIndex,
        screen: state.screen,
        soundEnabled: state.soundEnabled,
        volumeMusica: state.volumeMusica,
        volumeEfeitos: state.volumeEfeitos,
        somFundo: state.somFundo,
        notificationsEnabled: state.notificationsEnabled,
        notificationsPrompted: state.notificationsPrompted,
        estatisticasAtivas: state.estatisticasAtivas,
        forcedTimeOfDay: state.forcedTimeOfDay,
        moedas: state.moedas,
        inventario: state.inventario,
        upgrades: state.upgrades,
        missoes: state.missoes,
        missoesData: state.missoesData,
        bauDiarioResgatado: state.bauDiarioResgatado,
        streakDias: state.streakDias,
        ultimoCheckin: state.ultimoCheckin,
        minigameRecordes: state.minigameRecordes,
        minigamePrimeiraVitoriaData: state.minigamePrimeiraVitoriaData,
        socialHistory: state.socialHistory,
        tutorialsSeen: state.tutorialsSeen,
        tutorialsSkipped: state.tutorialsSkipped,
        streakFreeze: state.streakFreeze,
        ...partializeV5(state),
      }),
      merge: (persisted, current) => {
        const sanitized = migrarSaveTama(persisted, TAMA_SAVE_VERSION)
        const merged = { ...current, ...(sanitized || {}) }
        if (!Array.isArray(merged.missoes) || merged.missoes.length < 4) {
          merged.missoes = criarMissoesDiarias()
        }
        if (!merged.inventario || typeof merged.inventario !== 'object') {
          merged.inventario = { fruta_doce: 1 }
        }
        if (!Array.isArray(merged.upgrades)) merged.upgrades = []
        if (!merged.minigameRecordes || typeof merged.minigameRecordes !== 'object') {
          merged.minigameRecordes = {}
        }
        if (merged.somFundo !== 'ambiente' && merged.somFundo !== 'radio') {
          merged.somFundo = 'ambiente'
        }
        if (typeof merged.volumeMusica !== 'number') merged.volumeMusica = 10
        if (typeof merged.volumeEfeitos !== 'number') merged.volumeEfeitos = 10
        return merged
      },
    }
  )
)
