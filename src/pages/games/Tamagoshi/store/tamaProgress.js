import { dataLocalHoje } from '../data/tama2Economy'
import { trackTama } from '../engine/tamaAnalytics'

export const SOCIAL_WINDOW_MS = 60 * 60 * 1000
export const SOCIAL_FULL_USES = 3
export const SOCIAL_REDUCED_USES = 1
export const SOCIAL_REDUCED_MULTIPLIER = 0.25
export const STREAK_FREEZES_PER_WEEK = 1

const SOCIAL_ACTIONS = ['carinho', 'conversar']

export function socialReward(history, action, now = Date.now()) {
  if (!SOCIAL_ACTIONS.includes(action)) return { multiplier: 1, remainingMs: 0 }

  const recent = (history[action] || []).filter((at) => at > now - SOCIAL_WINDOW_MS)
  const fullRewardAt = recent[recent.length - SOCIAL_FULL_USES] + SOCIAL_WINDOW_MS
  const limit = SOCIAL_FULL_USES + SOCIAL_REDUCED_USES
  const remainingMs = recent.length >= limit ? Math.max(0, recent[0] + SOCIAL_WINDOW_MS - now) : 0
  const multiplier = recent.length < SOCIAL_FULL_USES ? 1 : SOCIAL_REDUCED_MULTIPLIER
  return {
    multiplier,
    remainingMs,
    fullRewardMs: fullRewardAt > now ? fullRewardAt - now : 0,
    history: remainingMs ? history : { ...history, [action]: [...recent, now] },
  }
}

export const tamaProgressDefaults = {
  socialHistory: {},
  tutorialsSeen: {},
  tutorialsSkipped: false,
  streakFreeze: null,
  streakFreezeNotice: false,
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
  if (pet.reacaoAte && now < pet.reacaoAte) return pet.reacao
  if (pet.dormindo || pet.energia < 22) return 'sono'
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
