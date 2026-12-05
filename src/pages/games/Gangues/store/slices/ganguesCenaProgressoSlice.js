import { CENAS_POR_ID } from '../../data/cenas/cenaHelpers.js'
import { estadoInicialAleatorio, ALEATORIO_INTERVALO_S } from '../../engine/ganguesEncontroAleatorio.js'
// Slice: progresso de POI/farm/posição dentro da cena navegável. Extraído de
// store/useGanguesStore.js (PLANO_REFATORACAO_ARQUIVOS_GRANDES_GANGUES_2026-09-11.md §3).
// Topo sem volta (`topoSemVolta` da cena): quem estava lá dentro e vai pra
// qualquer outro lugar antes do chefe cair perde as fases já vencidas.
function topoDesfeito(cena, atual, localNovo) {
  const regra = cena?.topoSemVolta
  if (!regra || atual.boss || atual.posicao?.local?.id !== regra.interior || localNovo?.id === regra.interior) return null
  if (!regra.reinicia.some(id => atual.resolvidos?.[id])) return null
  const resolvidos = { ...atual.resolvidos }
  regra.reinicia.forEach(id => { delete resolvidos[id] })
  return resolvidos
}

export default function createGanguesCenaProgressoSlice(set, get) {
  return {
    revelarPoi: (cenaId, ...poiIds) => {
      set(state => {
        const atual = state.cenaProgresso[cenaId] || { resolvidos: {}, revelados: {}, boss: false }
        const revelados = { ...atual.revelados }
        poiIds.flat().forEach(id => { if (id) revelados[id] = true })
        return { cenaProgresso: { ...state.cenaProgresso, [cenaId]: { ...atual, revelados } } }
      })
      get()._persistCena()
    },

    marcarPoiResolvido: (cenaId, poiId, revela = []) => {
      set(state => {
        const atual = state.cenaProgresso[cenaId] || { resolvidos: {}, revelados: {}, boss: false }
        const revelados = { ...atual.revelados }
        ;[].concat(revela).forEach(id => { if (id) revelados[id] = true })
        return {
          cenaProgresso: {
            ...state.cenaProgresso,
            [cenaId]: { ...atual, resolvidos: { ...atual.resolvidos, [poiId]: true }, revelados },
          },
        }
      })
      get()._persistCena()
      // topo sem volta: vencer uma fase dá o segundo fôlego pra próxima
      const regra = CENAS_POR_ID[cenaId]?.topoSemVolta
      if (regra?.curaEntreFases && regra.reinicia.includes(poiId)) get().curarTropaFracao(regra.curaEntreFases)
    },

    marcarBossCena: (cenaId) => {
      set(state => {
        const atual = state.cenaProgresso[cenaId] || { resolvidos: {}, revelados: {}, boss: false }
        return { cenaProgresso: { ...state.cenaProgresso, [cenaId]: { ...atual, boss: true } } }
      })
      // Chefe vencido é o marco mais importante do save: grava na hora, sem debounce.
      get()._persistStory(true)
    },

    // posicao: { x, y, local? } — `local` guarda em qual prédio/cômodo o jogador
    // estava (null = rua), pra reentrar na cena exatamente onde parou, mesmo
    // dentro do galpão. `adversario` = id do POI da luta que está começando
    // (só gravado na entrada de uma treta; qualquer outro salvamento limpa) —
    // a briga automática da cena ignora esse cara na volta até descolar
    // (hooks/useGanguesBrigaAutomatica.js), senão entraria em loop.
    // `adversario` (o último ponto em que o jogador brigou — anti-loop da
    // briga automática e alvo do farm ausente) só muda quando quem salva
    // manda o campo; andar entre rua/cômodo ou um encontro aleatório não
    // apagam quem ele estava grindando.
    salvarPosicaoCena: (cenaId, posicao) => {
      if (!cenaId || !Number.isFinite(posicao?.x) || !Number.isFinite(posicao?.y)) return
      set(state => {
        const atual = state.cenaProgresso[cenaId] || { resolvidos: {}, revelados: {}, boss: false }
        const resolvidos = topoDesfeito(CENAS_POR_ID[cenaId], atual, posicao.local) || atual.resolvidos
        return { cenaProgresso: { ...state.cenaProgresso, [cenaId]: { ...atual, resolvidos, posicao: { x: Math.round(posicao.x), y: Math.round(posicao.y), local: posicao.local || null, adversario: (posicao.adversario !== undefined ? posicao.adversario : atual.posicao?.adversario) || null } } } }
      })
      get()._persistCena()
    },

    // ── Encontro aleatório (26/09/2026, ver engine/ganguesEncontroAleatorio.js) ──
    // Estado em storyProgress.__aleatorio (vai no save da gangue, igual
    // __birosca/__album): { tempo, proxima, contador, ultimo, ativo }.
    aleatorioEstado: () => get().storyProgress.__aleatorio || estadoInicialAleatorio(),
    salvarAleatorio: (patch, persistir = true) => {
      set(state => ({ storyProgress: { ...state.storyProgress, __aleatorio: { ...(state.storyProgress.__aleatorio || estadoInicialAleatorio()), ...patch } } }))
      if (persistir) get()._persistStory()
    },
    // A luta com o perseguidor acabou (vitória OU derrota): some do mapa e o
    // próximo fica pra daqui a ALEATORIO_INTERVALO_S de jogo.
    finalizarEncontroAleatorio: () => {
      const e = get().aleatorioEstado()
      get().salvarAleatorio({ ativo: null, proxima: (e.tempo || 0) + ALEATORIO_INTERVALO_S })
    },

    // Dominar o território a partir da cena: marca todos os pontos + o chefe,
    // pra estadoTerritorio() reconhecer 'dominado' e a próxima região abrir.
    dominarTerritorioViaCena: (territorioId, pontoIds = []) => {
      set(state => {
        const atual = state.storyProgress[territorioId] || { pontos: [], chefe: false }
        const pontos = Array.from(new Set([...(atual.pontos || []), ...pontoIds]))
        return { storyProgress: { ...state.storyProgress, [territorioId]: { pontos, chefe: true } } }
      })
      get()._persistStory(true)
    },
  }
}
