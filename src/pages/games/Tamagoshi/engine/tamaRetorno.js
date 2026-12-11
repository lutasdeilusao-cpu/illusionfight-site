// Missão de retorno "Esconde-Esconde" (regras = TamaJogo.cs + ModoEsconde.cs da Unity).
// Dados/regras vêm de conteudo/compartilhado/esconderijos.json (gerado pelo tama-sync.py).
import dados from '../conteudo/compartilhado/esconderijos.json'
import { dataLocalHoje } from '../data/tama2Economy'
import { petEstaFora } from '../store/tamaProgress'

export const ESCONDE_COMODOS = dados.comodos
export const ESCONDE_REGRAS = dados.regras
const MIN = 60 * 1000
const SALA = dados.pontos.sala

/** Pontos de esconderijo do cômodo (cópia ordenada por x, como a Unity faz ao entrar no cômodo). */
export function pontosEsconderijo(comodo) {
  return [...(dados.pontos[comodo] || [])].sort((a, b) => a.px - b.px)
}

const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)]

/** Missão criada no convite (etapa 0): esconderijo da sala; o sorteio entre os 5 cômodos é no 1º "Procurar". */
export function criarMissaoRetorno(pet, agora = Date.now()) {
  return { id: 'esconde_esconde', petUid: pet.uid, comodo: 'sala', esconderijo: sortear(SALA).id, etapa: 0, inicioMs: agora }
}

/** Distância entre cômodos no anel (usada na dica quente/frio por cômodo). */
export function distanciaComodos(a, b) {
  const n = ESCONDE_COMODOS.length
  const d = Math.abs(ESCONDE_COMODOS.indexOf(a) - ESCONDE_COMODOS.indexOf(b))
  return Math.min(d, n - d)
}

/**
 * Dica por cômodo/objeto (idêntica à Unity). Retorna { chave, params?, pulsarComodo?, quente? }.
 * `errados` = quantas dicas de cômodo errado já foram pedidas nesta busca.
 */
export function calcularDica({ comodoAtual, comodoEscondido, esconderijo, foco, errados }) {
  if (comodoAtual !== comodoEscondido) {
    if (errados + 1 >= ESCONDE_REGRAS.dicasParaRevelarComodo) {
      return { chave: 'dicaComodoRevela', comodo: comodoEscondido, pulsarComodo: comodoEscondido, erradosNovo: errados + 1 }
    }
    const chave = distanciaComodos(comodoAtual, comodoEscondido) <= 1 ? 'dicaComodoMorno' : 'dicaComodoFrio'
    return { chave, erradosNovo: errados + 1 }
  }
  const alvo = pontosEsconderijo(comodoAtual).find((p) => p.id === esconderijo)
  const quente = Boolean(alvo && foco && Math.hypot(foco.px - alvo.px, foco.py - alvo.py) <= ESCONDE_REGRAS.quenteDistancia)
  return { chave: quente ? 'dicaQuente' : 'dicaComodoQuente', quente, erradosNovo: errados }
}

// Ausência medida ao abrir o app (antes do 1º tick): Unity usa `_ausenciaEntradaMs`.
let ausenciaEntradaMs = 0
let sessaoIniciada = false

export function iniciarSessaoRetorno(pets) {
  if (sessaoIniciada) return
  sessaoIniciada = true
  const ref = Math.max(0, ...(pets || []).map((p) => Number(p.ultimoTick) || 0))
  ausenciaEntradaMs = ref > 0 ? Math.max(0, Date.now() - ref) : 0
}

/** Ações do store (injetadas com os helpers do próprio store, sem import circular). */
export function tamaRetornoActions(set, get, { evoluirVinculo, atualizarMissoes, calcularMultiplicadores, clamp }) {
  const ativa = (s) => Boolean(s.missaoRetorno && s.missaoRetorno.id)

  return {
    registrarSaida: () => set({ ultimaSaidaMs: Date.now() }),

    /** Cria o convite se: ≥30 min fora, 1/dia, pet livre. Mantém a missão ativa (12 h de validade). */
    verificarMissaoRetorno: (forcar = false, somenteExistente = false) => {
      const s = get()
      const agora = Date.now()
      if (ativa(s)) {
        const pet = s.pets.find((p) => p.uid === s.missaoRetorno.petUid)
        const expirou = agora - s.missaoRetorno.inicioMs > ESCONDE_REGRAS.expiracaoHoras * 60 * MIN
        if (pet && !petEstaFora(pet) && !pet.dormindo && !expirou) return true
        set({ missaoRetorno: null })
      }
      if (somenteExistente) return false
      if (!forcar) {
        if (s.missoesRetornoData === dataLocalHoje() && s.missoesRetornoHoje >= ESCONDE_REGRAS.porDia) return false
        const desdeSaida = s.ultimaSaidaMs > 0 ? Math.max(0, agora - s.ultimaSaidaMs) : 0
        if (Math.max(ausenciaEntradaMs, desdeSaida) < ESCONDE_REGRAS.tempoForaMin * MIN) return false
      }
      const livre = (p) => !petEstaFora(p) && !p.dormindo && !p.retornoPasseioPendente
      const ativoPet = s.pets[s.activeIndex]
      const escolhido = ativoPet && livre(ativoPet) ? ativoPet : s.pets.find(livre)
      if (!escolhido) return false
      ausenciaEntradaMs = 0
      set({
        pets: s.pets.map((p) => (p.uid === escolhido.uid ? { ...p, comodo: 'sala' } : p)),
        missaoRetorno: criarMissaoRetorno(escolhido, agora),
      })
      return true
    },

    /** "Procurar": etapa 0 sorteia cômodo+esconderijo entre os 5 cômodos; etapa vira 1. Retorna a missão. */
    iniciarBuscaRetorno: () => {
      const m = get().missaoRetorno
      if (!m) return null
      if (m.etapa === 0) {
        const comodo = sortear(ESCONDE_COMODOS)
        const pts = dados.pontos[comodo] || []
        const novo = pts.length
          ? { ...m, comodo, esconderijo: sortear(pts).id, etapa: 1 }
          : { ...m, etapa: 1 }
        set({ missaoRetorno: novo })
        return novo
      }
      return m
    },

    /** Achou o pet: +25 moedas, +35 XP de vínculo, +18 diversão, missão diária "conversa", 1/dia. */
    concluirMissaoRetorno: () => {
      const s = get()
      if (!ativa(s)) return { ok: false }
      const pet = s.pets.find((p) => p.uid === s.missaoRetorno.petUid)
      if (!pet) return { ok: false }
      const { moedasMult, xpMult } = calcularMultiplicadores(s.upgrades)
      const moedas = Math.round(ESCONDE_REGRAS.moedas * moedasMult)
      const vinc = evoluirVinculo(pet, ESCONDE_REGRAS.xp, xpMult)
      const total = moedas + vinc.bonusNivelMoedas
      const agora = Date.now()
      const { missoes, moedas: moedasFinal, missaoConcluida } = atualizarMissoes(s.missoes, s.moedas + total, 'conversa', moedasMult)
      set({
        pets: s.pets.map((p) => (p.uid === pet.uid
          ? {
              ...p,
              vinculoXp: vinc.vinculoXp,
              vinculoNivel: vinc.vinculoNivel,
              diversao: clamp(p.diversao + ESCONDE_REGRAS.diversao),
              reacao: 'feliz',
              reacaoAte: agora + 4000,
            }
          : p)),
        missoes,
        moedas: moedasFinal,
        missaoRetorno: null,
        missoesRetornoData: dataLocalHoje(),
        missoesRetornoHoje: 1,
        ultimaMissaoRetornoMs: agora,
        estatisticas: { ...(s.estatisticas || {}), missoesRetorno: ((s.estatisticas || {}).missoesRetorno || 0) + 1 },
      })
      return {
        ok: true,
        moedas: total,
        xp: Math.round(ESCONDE_REGRAS.xp * xpMult),
        subiuNivel: vinc.subiu,
        nivelNovo: vinc.vinculoNivel,
        missaoDiariaConcluida: missaoConcluida,
      }
    },

    /** QA: zera o limite diário e abre o convite agora. */
    forcarMissaoRetornoQA: () => {
      set({ missaoRetorno: null, missoesRetornoData: '', missoesRetornoHoje: 0 })
      return get().verificarMissaoRetorno(true)
    },
  }
}
