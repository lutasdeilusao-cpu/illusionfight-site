import { platform } from '../../../../platform'
import { ALERT_THRESHOLDS, DECAY_RATES, calcularMultiplicadores } from '../data/tama2Economy'
import { getCriaturaById } from '../data/tama2Catalog'

const QUIET_START_HOUR = 22
const QUIET_END_HOUR = 8
const MIN_GAP_MS = 3 * 60 * 60 * 1000 // minimo 3h entre avisos (anti-spam)
const SAUDADE_MS = 24 * 60 * 60 * 1000

function ajustarHorarioSilencioso(ts) {
  const d = new Date(ts)
  const h = d.getHours()
  if (h >= QUIET_START_HOUR) {
    d.setDate(d.getDate() + 1)
    d.setHours(QUIET_END_HOUR, 30, 0, 0)
    return d.getTime()
  }
  if (h < QUIET_END_HOUR) {
    d.setHours(QUIET_END_HOUR, 30, 0, 0)
    return d.getTime()
  }
  return ts
}

/**
 * Calcula os proximos alertas locais com base na mesma fisica do tick().
 * Retorna itens prontos para platform.notifications.schedule().
 */
export function calcularNotificacoesTama(pets, upgrades, t, now = Date.now()) {
  if (!pets?.length) return []

  const { decayMult } = calcularMultiplicadores(upgrades)
  const fatorResp = (1 + (pets.length - 1) * DECAY_RATES.fatorPetExtra) * decayMult
  const candidatos = []

  pets.forEach((pet, idx) => {
    const criatura = getCriaturaById(pet.criaturaId)
    const nome = pet.apelido || criatura.nome

    // 1. Fome
    if (pet.fome > ALERT_THRESHOLDS.fome) {
      const mins = (pet.fome - ALERT_THRESHOLDS.fome) / (DECAY_RATES.fome * fatorResp)
      candidatos.push({
        id: 100 + idx * 10 + 1,
        at: now + Math.max(15, mins) * 60000,
        petUid: pet.uid,
        kind: 'fome',
        title: t('tama.notificacoes.fomeTitulo', { nome }),
        body: t('tama.notificacoes.fomeCorpo', { nome }),
      })
    }

    // 2. Higiene
    if (pet.higiene > ALERT_THRESHOLDS.higiene) {
      const mins = (pet.higiene - ALERT_THRESHOLDS.higiene) / (DECAY_RATES.higiene * fatorResp)
      candidatos.push({
        id: 100 + idx * 10 + 2,
        at: now + Math.max(20, mins) * 60000,
        petUid: pet.uid,
        kind: 'higiene',
        title: t('tama.notificacoes.higieneTitulo', { nome }),
        body: t('tama.notificacoes.higieneCorpo', { nome }),
      })
    }

    // 3. Diversao
    if (pet.diversao > ALERT_THRESHOLDS.diversao) {
      const mins = (pet.diversao - ALERT_THRESHOLDS.diversao) / (DECAY_RATES.diversao * fatorResp)
      candidatos.push({
        id: 100 + idx * 10 + 3,
        at: now + Math.max(25, mins) * 60000,
        petUid: pet.uid,
        kind: 'diversao',
        title: t('tama.notificacoes.diversaoTitulo', { nome }),
        body: t('tama.notificacoes.diversaoCorpo', { nome }),
      })
    }

    // 4. Acordou descansado
    if (pet.dormindo && pet.energia < ALERT_THRESHOLDS.energiaAcordar) {
      const mins = (ALERT_THRESHOLDS.energiaAcordar - pet.energia) / DECAY_RATES.energiaDormindoGanho
      candidatos.push({
        id: 100 + idx * 10 + 4,
        at: now + Math.max(10, mins) * 60000,
        petUid: pet.uid,
        kind: 'acordou',
        title: t('tama.notificacoes.acordouTitulo', { nome }),
        body: t('tama.notificacoes.acordouCorpo', { nome }),
      })
    }
  })

  // 5. Saudade (24h sem voltar ao santuario)
  const petPrincipal = pets[0]
  const nomePrincipal = petPrincipal.apelido || getCriaturaById(petPrincipal.criaturaId).nome
  candidatos.push({
    id: 901,
    at: now + SAUDADE_MS,
    petUid: petPrincipal.uid,
    kind: 'saudade',
    title: t('tama.notificacoes.saudadeTitulo', { nome: nomePrincipal }),
    body: t('tama.notificacoes.saudadeCorpo', { nome: nomePrincipal }),
  })

  // Ordena, aplica Quiet Hours e garante espacamento minimo (max 4 avisos agendados)
  candidatos.sort((a, b) => a.at - b.at)
  const agendadas = []
  let ultimoAt = now

  for (const item of candidatos) {
    if (agendadas.length >= 4) break
    let at = ajustarHorarioSilencioso(item.at)
    if (at - ultimoAt < MIN_GAP_MS) {
      at = ajustarHorarioSilencioso(ultimoAt + MIN_GAP_MS)
    }
    ultimoAt = at
    agendadas.push({
      id: item.id,
      title: item.title,
      body: item.body,
      scheduleAt: at,
      extra: { petUid: item.petUid, kind: item.kind },
    })
  }

  return agendadas
}

export async function sincronizarNotificacoesTama(state, t) {
  if (!platform.features.supportsLocalNotifications) return
  try {
    await platform.notifications.cancelAll()
    if (!state.notificationsEnabled || !state.pets?.length) return
    const perm = await platform.notifications.checkPermission()
    if (perm !== 'granted') return
    const items = calcularNotificacoesTama(state.pets, state.upgrades, t)
    if (items.length) {
      await platform.notifications.schedule(items)
    }
  } catch { /* nunca quebrar fluxo do jogo por falha de notificacao */ }
}
