import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  TAMA2_CRIATURAS,
  gerarFalaContextual,
  gerarBanterEntrePets,
  getCriaturaById,
} from '../data/tama2Catalog'

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v))

function criarPet(criaturaId) {
  const c = getCriaturaById(criaturaId)
  return {
    uid: `pet_${criaturaId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
    fala: gerarFalaContextual(c.id, 'conversa'),
    falaAte: Date.now() + 6500,
    dormindo: false,
    ultimoTick: Date.now(),
  }
}

function criarMissoesIniciais() {
  return [
    { id: 'carinho', titulo: 'Faça 3 carinhos', meta: 3, atual: 0, recompensa: 30, concluida: false },
    { id: 'cuidado', titulo: 'Cuide 2 vezes (comida/banho/brincar)', meta: 2, atual: 0, recompensa: 40, concluida: false },
    { id: 'conversa', titulo: 'Converse com seu grupo 2 vezes', meta: 2, atual: 0, recompensa: 35, concluida: false },
  ]
}

function evoluirVinculo(pet, ganhoXp) {
  let xp = pet.vinculoXp + ganhoXp
  let nivel = pet.vinculoNivel
  while (xp >= nivel * 100 && nivel < 10) {
    xp -= nivel * 100
    nivel += 1
  }
  return { vinculoXp: Math.min(xp, nivel * 100), vinculoNivel: nivel }
}

function atualizarMissoes(missoes, moedas, tipo) {
  let novasMoedas = moedas
  const atualizadas = missoes.map((m) => {
    if (m.id !== tipo || m.concluida) return m
    const prox = Math.min(m.meta, m.atual + 1)
    const concluiu = prox >= m.meta
    if (concluiu) novasMoedas += m.recompensa
    return { ...m, atual: prox, concluida: concluiu }
  })
  return { missoes: atualizadas, moedas: novasMoedas }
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

export const useTama2Store = create(
  persist(
    (set, get) => ({
      pets: [],
      activeIndex: 0,
      screen: 'titulo', // 'titulo' | 'selecao' | 'santuario'
      soundEnabled: true,
      timeScale: 1, // 1 | 10 | 60 | 300
      forcedTimeOfDay: 'auto', // 'auto' | 'dia' | 'tarde' | 'noite'
      qaOpen: false,
      moedas: 100,
      missoes: criarMissoesIniciais(),
      banter: null, // { speakerUid, text, expiresAt }

      setScreen: (screen) => set({ screen }),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      setQaOpen: (qaOpen) => set({ qaOpen }),
      toggleQa: () => set((s) => ({ qaOpen: !s.qaOpen })),
      setTimeScale: (timeScale) => set({ timeScale }),
      setForcedTimeOfDay: (forcedTimeOfDay) => set({ forcedTimeOfDay }),

      setActiveIndex: (idx) =>
        set((s) => ({
          activeIndex: clamp(idx, 0, Math.max(0, s.pets.length - 1)),
        })),

      ciclarPet: (delta) =>
        set((s) => {
          if (s.pets.length <= 1) return s
          const next = (s.activeIndex + delta + s.pets.length) % s.pets.length
          return { activeIndex: next }
        }),

      adotarPet: (criaturaId) =>
        set((s) => {
          if (s.pets.length >= 3) return s
          if (s.pets.some((p) => p.criaturaId === criaturaId)) {
            const idx = s.pets.findIndex((p) => p.criaturaId === criaturaId)
            return { activeIndex: idx, screen: 'santuario' }
          }
          const novo = criarPet(criaturaId)
          const pets = [...s.pets, novo]
          return {
            pets,
            activeIndex: pets.length - 1,
            screen: 'santuario',
          }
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

      sortearTresPets: () =>
        set(() => {
          const pool = [...TAMA2_CRIATURAS].sort(() => Math.random() - 0.5).slice(0, 3)
          return {
            pets: pool.map((c) => criarPet(c.id)),
            activeIndex: 0,
            screen: 'santuario',
          }
        }),

      executarAcao: (acao) =>
        set((s) => {
          const pet = s.pets[s.activeIndex]
          if (!pet) return s
          const now = Date.now()
          let updated = { ...pet, dormindo: false }
          let tipoMissao = 'cuidado'
          let xpGanho = 18

          if (acao === 'alimentar') {
            updated.fome = clamp(pet.fome + 32)
            updated.energia = clamp(pet.energia + 6)
            updated.reacao = 'comendo'
            updated.reacaoAte = now + 3500
            updated.fala = gerarFalaContextual(pet.criaturaId, 'alimentar')
          } else if (acao === 'brincar') {
            updated.diversao = clamp(pet.diversao + 34)
            updated.energia = clamp(pet.energia - 10)
            updated.fome = clamp(pet.fome - 6)
            updated.reacao = 'brincando'
            updated.reacaoAte = now + 3800
            updated.fala = gerarFalaContextual(pet.criaturaId, 'brincar')
            xpGanho = 22
          } else if (acao === 'banhar') {
            updated.higiene = clamp(pet.higiene + 38)
            updated.diversao = clamp(pet.diversao + 8)
            updated.reacao = 'banho'
            updated.reacaoAte = now + 3500
            updated.fala = gerarFalaContextual(pet.criaturaId, 'banho')
          } else if (acao === 'dormir') {
            const vaiDormir = !pet.dormindo
            updated.dormindo = vaiDormir
            updated.energia = vaiDormir ? clamp(pet.energia + 25) : pet.energia
            updated.reacao = vaiDormir ? 'sono' : 'feliz'
            updated.reacaoAte = vaiDormir ? now + 5000 : now + 2000
            updated.fala = vaiDormir
              ? gerarFalaContextual(pet.criaturaId, 'sono')
              : 'Acordei renovado! Vamos aprontar?'
            xpGanho = 12
          } else if (acao === 'carinho') {
            updated.diversao = clamp(pet.diversao + 12)
            updated.reacao = 'feliz'
            updated.reacaoAte = now + 2600
            updated.fala = gerarFalaContextual(pet.criaturaId, 'carinho')
            tipoMissao = 'carinho'
            xpGanho = 25
          } else if (acao === 'cutucar') {
            updated.diversao = clamp(pet.diversao + 8)
            updated.reacao = 'brincando'
            updated.reacaoAte = now + 2400
            updated.fala = gerarFalaContextual(pet.criaturaId, 'cutucar')
            tipoMissao = 'carinho'
            xpGanho = 15
          } else if (acao === 'conversar') {
            updated.diversao = clamp(pet.diversao + 10)
            updated.reacao = 'feliz'
            updated.reacaoAte = now + 2800
            updated.fala = gerarFalaContextual(pet.criaturaId, 'conversa')
            tipoMissao = 'conversa'
            xpGanho = 20
          }

          updated.falaAte = now + 5500
          const vinc = evoluirVinculo(updated, xpGanho)
          updated = { ...updated, ...vinc }

          const pets = s.pets.map((p, i) => (i === s.activeIndex ? updated : p))
          const { missoes, moedas } = atualizarMissoes(s.missoes, s.moedas + 5, tipoMissao)

          return { pets, missoes, moedas }
        }),

      dispararBanter: () =>
        set((s) => {
          if (s.pets.length < 2) {
            const pet = s.pets[s.activeIndex]
            if (!pet) return s
            const now = Date.now()
            const pets = s.pets.map((p, i) =>
              i === s.activeIndex
                ? { ...p, fala: 'Se você adotar mais um amigo, a gente faz a festa aqui!', falaAte: now + 5500 }
                : p
            )
            return { pets }
          }
          const idxA = Math.floor(Math.random() * s.pets.length)
          let idxB = Math.floor(Math.random() * s.pets.length)
          if (idxB === idxA) idxB = (idxA + 1) % s.pets.length
          const petA = s.pets[idxA]
          const petB = s.pets[idxB]
          const now = Date.now()
          const texto = gerarBanterEntrePets(petA, petB)
          const pets = s.pets.map((p, i) =>
            i === idxA ? { ...p, fala: texto, falaAte: now + 6000, reacao: 'feliz', reacaoAte: now + 3000 } : p
          )
          return {
            pets,
            banter: { speakerUid: petA.uid, text: texto, expiresAt: now + 6000 },
          }
        }),

      tick: () =>
        set((s) => {
          if (s.pets.length === 0) return s
          const now = Date.now()
          // Taxa base bem suave (1x) para não punir; acelera no Modo Acelerado (10x / 60x / 300x)
          // Mais pets aumentam levemente a responsabilidade!
          const fatorResponsabilidade = 1 + (s.pets.length - 1) * 0.18
          const pets = s.pets.map((pet) => {
            const dtSec = Math.min(3600, Math.max(0, (now - (pet.ultimoTick || now)) / 1000))
            if (dtSec < 0.5) return pet
            const scaledMin = (dtSec * s.timeScale * fatorResponsabilidade) / 60

            const fome = clamp(pet.fome - scaledMin * 0.65)
            const higiene = clamp(pet.higiene - scaledMin * 0.45)
            const diversao = clamp(pet.diversao - scaledMin * 0.55)
            const energia = pet.dormindo
              ? clamp(pet.energia + scaledMin * 2.4)
              : clamp(pet.energia - scaledMin * 0.4)

            const dormindo = pet.dormindo && energia < 98
            const reacao = resolverReacaoNatural(
              { ...pet, fome, higiene, diversao, energia, dormindo },
              now
            )

            let fala = pet.fala
            let falaAte = pet.falaAte
            if (now > falaAte) {
              if (fome < 25) {
                fala = gerarFalaContextual(pet.criaturaId, 'fome')
                falaAte = now + 6000
              } else if (Math.random() < 0.06) {
                fala = gerarFalaContextual(pet.criaturaId, 'conversa')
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
              reacao,
              fala,
              falaAte,
              ultimoTick: now,
            }
          })
          return { pets }
        }),

      // ── Ferramentas da HUD de Teste / Modo Acelerado ──
      forcarReacao: (reacao) =>
        set((s) => {
          const pet = s.pets[s.activeIndex]
          if (!pet) return s
          const now = Date.now()
          const mapEvento = {
            feliz: 'carinho',
            comendo: 'alimentar',
            brincando: 'brincar',
            banho: 'banho',
            sono: 'sono',
            fome: 'fome',
          }
          const pets = s.pets.map((p, i) =>
            i === s.activeIndex
              ? {
                  ...p,
                  reacao,
                  reacaoAte: now + 8000,
                  fala: gerarFalaContextual(p.criaturaId, mapEvento[reacao] || 'conversa'),
                  falaAte: now + 6500,
                }
              : p
          )
          return { pets }
        }),

      drenarBarras: () =>
        set((s) => {
          const now = Date.now()
          const pets = s.pets.map((p, i) =>
            i === s.activeIndex
              ? {
                  ...p,
                  fome: 14,
                  diversao: 18,
                  higiene: 16,
                  energia: 20,
                  dormindo: false,
                  reacao: 'fome',
                  reacaoAte: now + 6000,
                  fala: gerarFalaContextual(p.criaturaId, 'critico'),
                  falaAte: now + 6000,
                }
              : p
          )
          return { pets }
        }),

      encherTudo: () =>
        set((s) => {
          const now = Date.now()
          const pets = s.pets.map((p) => ({
            ...p,
            fome: 100,
            diversao: 100,
            higiene: 100,
            energia: 100,
            dormindo: false,
            reacao: 'feliz',
            reacaoAte: now + 4000,
            fala: 'Tô 100% recarregado e feliz da vida! ✨',
            falaAte: now + 5000,
          }))
          return { pets }
        }),

      subirAmizade: () =>
        set((s) => {
          const pet = s.pets[s.activeIndex]
          if (!pet) return s
          const vinc = evoluirVinculo(pet, pet.vinculoNivel * 100)
          const pets = s.pets.map((p, i) =>
            i === s.activeIndex
              ? {
                  ...p,
                  ...vinc,
                  reacao: 'feliz',
                  reacaoAte: Date.now() + 4000,
                  fala: `Nível de Amizade ${vinc.vinculoNivel}!! Somos inseparáveis! ❤️`,
                  falaAte: Date.now() + 5500,
                }
              : p
          )
          return { pets }
        }),

      resetarMissoes: () => set({ missoes: criarMissoesIniciais() }),
    }),
    {
      name: 'ldi_tama_v2',
    }
  )
)
