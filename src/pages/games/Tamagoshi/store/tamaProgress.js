import { MERCADO_ITENS } from '../data/tama2Economy'
import { dataLocalHoje } from '../data/tama2Economy'
import { trackTama } from '../engine/tamaAnalytics'
import { creditarTrabalho, criarSlicesV5, gastarTrabalho, migrarV4ParaV5 } from './tamaSaveV5'

export const SOCIAL_WINDOW_MS = 60 * 60 * 1000
export const SOCIAL_FULL_USES = 3
export const SOCIAL_REDUCED_USES = 1
export const SOCIAL_REDUCED_MULTIPLIER = 0.25
export const STREAK_FREEZES_PER_WEEK = 1

export const TAMA_SAVE_VERSION = 5 // v5 = esquema 7 da Unity (ver tamaSaveV5.js)
export const TAMA_COMODOS = Object.freeze(['sala', 'cozinha', 'banheiro', 'quarto', 'quintal'])
export const MOEDAS_PASSEIO = 15

const MINUTO_MS = 60_000
export const MAX_PASSEIO_MS = 30 * MINUTO_MS
export const MAX_SAIDA_LONGA_MS = 25 * 60 * MINUTO_MS
export const MAX_PROX_PASSEIO_MS = 240 * MINUTO_MS
const MAX_REACAO_MS = 10_000
const MAX_FALA_MS = 10_000

const SOCIAL_ACTIONS = ['carinho', 'conversar']

export function petEstaFora(pet) {
  return Boolean(pet && Number(pet.voltaEm) > 0)
}

export function podePassear(pet) {
  return Boolean(pet && !petEstaFora(pet) && !pet.dormindo && !pet.retornoPasseioPendente)
}

export function querPassear(pet, now = Date.now()) {
  return (
    podePassear(pet) &&
    Number(pet.proximoPasseioEm) > 0 &&
    now >= pet.proximoPasseioEm &&
    pet.fome >= 45 &&
    pet.diversao >= 45 &&
    pet.higiene >= 45 &&
    pet.energia >= 45
  )
}

export function sortearProximoPasseio(agora = Date.now()) {
  const minutos = 120 + Math.floor(Math.random() * 121) // 120..240 min
  return agora + minutos * MINUTO_MS
}

export function sortearDuracaoPasseioMs() {
  const minutos = 10 + Math.floor(Math.random() * 21) // 10..30 min
  return minutos * MINUTO_MS
}

export function sortearPresentePasseio(tier = 0, rng = Math.random) {
  const sorte = Math.floor(rng() * 100)
  const totalMoedas = [15, 20, 30, 42, 30][tier]
  if (sorte < [15, 30, 45, 50, 0][tier]) return { itemId: '', moedas: totalMoedas }
  if (sorte >= [30, 60, 85, 100, 100][tier]) return { itemId: '', moedas: 0 }
  const tierAlvo = [1, 1, 2, 2 + Math.floor(rng() * 2), sorte < 85 ? 3 : 4][tier]
  const itens = MERCADO_ITENS.filter((i) => !i.permanente && i.tier === tierAlvo && i.categoria !== 'passeio')
  return { itemId: itens[Math.floor(rng() * itens.length)].id, moedas: tier === 4 ? totalMoedas : 0 }
}

/**
 * Protege todos os timers do pet contra relógio voltando no tempo (limite superior).
 */
export function protegerTimersPet(pet, now = Date.now()) {
  if (!pet) return pet
  const ultimoTick = !pet.ultimoTick || pet.ultimoTick > now ? now : pet.ultimoTick
  const saiuEm = pet.saiuEm > now ? now : Math.max(0, Number(pet.saiuEm) || 0)
  const longa = pet.saidaTipo === 'role' || pet.saidaTipo === 'ferias' // rolê/férias: duração própria (até 24 h)
  let voltaEmRaw = Math.max(0, Number(pet.voltaEm) || 0)
  if (longa && voltaEmRaw > 0 && Number(pet.saiuEm) > now) voltaEmRaw = now + (voltaEmRaw - pet.saiuEm) // relógio voltou: não encurta
  const voltaEm = voltaEmRaw > 0 ? Math.min(voltaEmRaw, now + (longa ? MAX_SAIDA_LONGA_MS : MAX_PASSEIO_MS)) : 0
  const proxRaw = Math.max(0, Number(pet.proximoPasseioEm) || 0)
  const proximoPasseioEm = proxRaw > now + MAX_PROX_PASSEIO_MS ? now + MAX_PROX_PASSEIO_MS : proxRaw
  const reacaoAteRaw = Math.max(0, Number(pet.reacaoAte) || 0)
  const reacaoAte = reacaoAteRaw > now + MAX_REACAO_MS ? now + MAX_REACAO_MS : reacaoAteRaw
  const falaAteRaw = Math.max(0, Number(pet.falaAte) || 0)
  const falaAte = falaAteRaw > now + MAX_FALA_MS ? now + MAX_FALA_MS : falaAteRaw

  let comodo = TAMA_COMODOS.includes(pet.comodo) ? pet.comodo : 'sala'
  if (pet.dormindo) comodo = 'quarto'
  else if (voltaEm > 0) comodo = 'sala'

  return {
    ...pet,
    comodo,
    ultimoTick,
    saiuEm,
    voltaEm,
    proximoPasseioEm,
    presentePasseio: typeof pet.presentePasseio === 'string' ? pet.presentePasseio : '',
    retornoPasseioPendente: Boolean(pet.retornoPasseioPendente),
    reacaoAte,
    falaAte,
  }
}

export function migrarSaveTama(persisted, fromVersion = 0, now = Date.now()) {
  if (!persisted || typeof persisted !== 'object') return persisted
  let state = { ...persisted }

  // v0/v1 -> v2: volumes de música e efeitos
  if (fromVersion < 2) {
    if (typeof state.volumeMusica !== 'number') state.volumeMusica = 10
    if (typeof state.volumeEfeitos !== 'number') state.volumeEfeitos = 10
  }

  // v2 -> v3: som de fundo único ('ambiente' padrão vs 'radio' desligada)
  if (fromVersion < 3) {
    if (state.somFundo !== 'ambiente' && state.somFundo !== 'radio') {
      state.somFundo = 'ambiente'
    }
  }

  // v3 -> v4: casa com cômodos + passeios + proteção de timers
  if (fromVersion < 4) {
    if (Array.isArray(state.pets)) {
      state.pets = state.pets.map((p) =>
        protegerTimersPet(
          {
            ...p,
            comodo: p.dormindo ? 'quarto' : TAMA_COMODOS.includes(p.comodo) ? p.comodo : 'sala',
            saiuEm: Number(p.saiuEm) || 0,
            voltaEm: Number(p.voltaEm) || 0,
            proximoPasseioEm: Number(p.proximoPasseioEm) || sortearProximoPasseio(now),
            presentePasseio: typeof p.presentePasseio === 'string' ? p.presentePasseio : '',
            retornoPasseioPendente: Boolean(p.retornoPasseioPendente),
          },
          now
        )
      )
    }
  }

  // v4 -> v5: esquema 7 (economia de trabalho, álbum, conquistas, saídas). Aditivo e idempotente:
  // roda sempre, só preenche o que falta.
  state = migrarV4ParaV5(state)

  // Sanitiza timers mesmo na versão corrente (proteção contra relógio voltando entre sessões)
  if (Array.isArray(state.pets)) {
    state.pets = state.pets.map((p) => protegerTimersPet(p, now))
  }

  // Limpa timestamps futuros no socialHistory se o relógio voltou
  if (state.socialHistory && typeof state.socialHistory === 'object') {
    const clean = {}
    for (const [k, list] of Object.entries(state.socialHistory)) {
      if (Array.isArray(list)) {
        clean[k] = list.filter((at) => typeof at === 'number' && at > now - SOCIAL_WINDOW_MS && at <= now)
      }
    }
    state.socialHistory = clean
  }

  return state
}

export function socialReward(history, action, now = Date.now()) {
  if (!SOCIAL_ACTIONS.includes(action)) return { multiplier: 1, remainingMs: 0 }

  // Filtra timestamps futuros (at <= now) para proteger contra relógio voltando
  const recent = ((history && history[action]) || []).filter(
    (at) => typeof at === 'number' && at > now - SOCIAL_WINDOW_MS && at <= now
  )
  const fullRewardAt = recent[recent.length - SOCIAL_FULL_USES] + SOCIAL_WINDOW_MS
  const limit = SOCIAL_FULL_USES + SOCIAL_REDUCED_USES
  const remainingMs = recent.length >= limit ? Math.max(0, Math.min(SOCIAL_WINDOW_MS, recent[0] + SOCIAL_WINDOW_MS - now)) : 0
  const multiplier = recent.length < SOCIAL_FULL_USES ? 1 : SOCIAL_REDUCED_MULTIPLIER
  return {
    multiplier,
    remainingMs,
    fullRewardMs: fullRewardAt > now ? Math.min(SOCIAL_WINDOW_MS, fullRewardAt - now) : 0,
    history: remainingMs ? history : { ...(history || {}), [action]: [...recent, now] },
  }
}

export const tamaProgressDefaults = {
  socialHistory: {},
  tutorialsSeen: {},
  tutorialsSkipped: false,
  streakFreeze: null,
  streakFreezeNotice: false,
  ...criarSlicesV5(),
}

export function tamaProgressActions(set) {
  return {
    dismissTutorial: (lesson, skipAll) => {
      trackTama('tutorial_complete', { licao: lesson, pulou_tudo: Boolean(skipAll) })
      set((s) => ({
        tutorialsSeen: { ...s.tutorialsSeen, [lesson]: true },
        tutorialsSkipped: s.tutorialsSkipped || skipAll,
      }))
    },
    dismissStreakFreezeNotice: () => set({ streakFreezeNotice: false }),
    // Único caminho para mexer no Dinheiro de Trabalho (um set atômico). origem 'compra' = gancho de IAP.
    creditarTrabalho: (valor, origem = 'emprego', sku = '') => {
      let ok = false
      set((s) => {
        const t = creditarTrabalho(s.trabalho, valor, origem, sku)
        ok = Boolean(t)
        return t ? { trabalho: t } : {}
      })
      return ok
    },
    gastarTrabalho: (valor, motivo = 'compra') => {
      let ok = false
      set((s) => {
        const t = gastarTrabalho(s.trabalho, valor, motivo)
        ok = Boolean(t)
        return t ? { trabalho: t } : {}
      })
      return ok
    },
  }
}

export function streakStatus(state, now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const missedDate = dataLocalHoje(monday)
  const lastEligibleCheckin = dataLocalHoje(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2))
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7)
  const week = dataLocalHoje(monday)
  const freeze = state.streakFreeze
  const canFreeze = state.streakDias > 0 && state.ultimoCheckin === lastEligibleCheckin
    && freeze?.date !== missedDate
    && (freeze?.week !== week || freeze.used < STREAK_FREEZES_PER_WEEK)
  const usedFreeze = canFreeze ? {
    streakFreeze: { date: missedDate, week, used: freeze?.week === week ? freeze.used + 1 : 1 },
    streakFreezeNotice: true,
  } : null
  const continues = state.ultimoCheckin === missedDate
    || (state.ultimoCheckin === lastEligibleCheckin && (canFreeze || freeze?.date === missedDate))
  return { usedFreeze, nextDay: continues ? (state.streakDias % 7) + 1 : 1 }
}

export function resolverReacaoNatural(pet, now = Date.now()) {
  if (!pet) return 'feliz'
  if (pet.dormindo) return 'sono'
  if (pet.reacaoAte && now < pet.reacaoAte && pet.reacaoAte <= now + MAX_REACAO_MS) return pet.reacao
  if (pet.energia < 22) return 'sono'
  if (pet.fome < 30 || pet.diversao < 25 || pet.higiene < 25) return 'fome'
  return 'feliz'
}

export function calcularPeriodoDia(forcedTimeOfDay) {
  if (forcedTimeOfDay && forcedTimeOfDay !== 'auto') return forcedTimeOfDay
  const h = new Date().getHours()
  if (h >= 6 && h < 16) return 'dia'
  if (h >= 16 && h < 19) return 'tarde'
  return 'noite'
}

export function podeResgatarCheckin(ultimoCheckin) {
  return ultimoCheckin !== dataLocalHoje()
}
