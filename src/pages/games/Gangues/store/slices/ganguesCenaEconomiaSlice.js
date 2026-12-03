// Slice: economia da cena (grana/rep/inventário) + o debounce de persistência
// no Supabase que quase todo outro slice do modo história usa (_persistStory/
// _persistCena). Extraído de store/useGanguesStore.js
// (PLANO_REFATORACAO_ARQUIVOS_GRANDES_GANGUES_2026-09-11.md §3).
import { salvarProgressoHistoria } from '../ganguesStoryProgress.js'
import { repMarcosCruzados } from '../../data/ganguesLoadout.js'

// Debounce dos writes de progresso do modo história: várias ações batem em
// sequência (marcar POI + grana + rep) e não faz sentido um upsert por campo.
let storySaveTimer = null
let storySavePendente = null
let pendenteDesde = 0
// Gravações saem EM FILA (uma só por vez, lendo o estado na hora de enviar): duas
// em paralelo podiam chegar fora de ordem e a mais velha sobrescrevia a nova
// (vencer o chefe grava o chefe e o domínio do bairro; o domínio sumia).
let filaSave = Promise.resolve()
let imediataMarcada = false
// Com ações seguidas (farm, luta) o debounce sozinho nunca grava: no máximo
// ESPERA_MAX_MS entre a 1ª ação pendente e a gravação.
const ESPERA_MAX_MS = 2000
/** Grava agora o que estiver esperando o debounce (sair do jogo pela navegação do site). */
export function descarregarSavePendente() { if (storySavePendente) { clearTimeout(storySaveTimer); const f = storySavePendente; storySavePendente = null; f() } }
// Página sumindo (fechar aba, trocar de app, bloquear o celular): grava na hora
// o que estava esperando o debounce, senão a última ação se perde.
let saidaLigada = false
const ligarSaida = () => {
  if (saidaLigada || typeof document === 'undefined') return
  saidaLigada = true
  const descarregar = () => { if (storySavePendente) { clearTimeout(storySaveTimer); const f = storySavePendente; storySavePendente = null; f(true) } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') descarregar() })
  window.addEventListener('pagehide', descarregar)
}

export default function createGanguesCenaEconomiaSlice(set, get) {
  return {
    // ── Modo história: a CENA (bairro navegável) ──
    // Economia leve + progresso por cena.
    // cenaProgresso: { [cenaId]: { resolvidos, revelados, boss, posicao:{x,y} } }
    grana: 0,
    rep: 0,
    cenaProgresso: {},
    // Inventário de item — { [itemId]: quantidade }, compartilhado pela gangue
    // inteira (comprado com a grana de todos), não por personagem. Ver
    // data/ganguesItens.js pro catálogo.
    inventario: {},

    // Inventário de EQUIPAMENTO — lista de instâncias { uid, itemId, cards },
    // compartilhada pela gangue (comprado/dropado com a grana de todos). Uma
    // instância sai daqui quando é equipada num personagem
    // (sheet.attributes.equipment[slot]) e volta pra cá ao ser desequipada,
    // com as cartas que tiver. Ver data/ganguesEquip.js.
    equipamentos: [],

    // Escreve no Supabase com debounce — várias ações do modo história disparam
    // essa persistência em sequência (marcar POI + grana + rep) e não
    // faz sentido um upsert por campo. Guest e quem ainda não abriu um save
    // (sem `_saveId`) não salva nada, igual à ficha: o banner já avisa que o
    // progresso não fica.
    // `agora` = grava SEM o debounce (app indo pro fundo — o celular pode
    // congelar/descartar a aba a qualquer instante; ver farm ausente).
    _persistStory: (agora = false) => {
      const saveId = get()._saveId
      if (!saveId) return
      ligarSaida()
      clearTimeout(storySaveTimer)
      const ler = () => {
        const { gangName, storyProgress, cenaProgresso, grana, rep, campaignClears, eventCharacterIds, inventario, equipamentos } = get()
        return { gangName, storyProgress, cenaProgresso, grana, rep, campaignClears, eventCharacterIds, inventario, equipamentos }
      }
      const gravar = (saindo = false) => {
        storySavePendente = null
        pendenteDesde = 0
        if (saindo) return salvarProgressoHistoria(saveId, ler(), true)
        filaSave = filaSave.then(() => salvarProgressoHistoria(saveId, ler())).catch(() => {})
        return filaSave
      }
      if (agora) {
        // Pedidos imediatos no mesmo instante (ex.: chefe + domínio) viram uma gravação só, com o estado final.
        storySavePendente = gravar
        if (!imediataMarcada) { imediataMarcada = true; queueMicrotask(() => { imediataMarcada = false; if (storySavePendente) storySavePendente() }) }
      } else {
        if (!pendenteDesde) pendenteDesde = Date.now()
        storySavePendente = gravar
        if (Date.now() - pendenteDesde >= ESPERA_MAX_MS) gravar()
        else storySaveTimer = setTimeout(() => gravar(), Math.min(800, ESPERA_MAX_MS - (Date.now() - pendenteDesde)))
      }
    },

    _persistCena: () => get()._persistStory(),

    _cena: (cenaId) => get().cenaProgresso[cenaId] || { resolvidos: {}, revelados: {}, boss: false },

    ganharGrana: (n) => { set(state => ({ grana: Math.max(0, state.grana + (n || 0)) })); get()._persistCena() },
    // Devolve os MARCOS cruzados nesse ganho (array, normalmente 0 ou 1 item;
    // ex: [{ valor: 50, itemId: 20, nivel: 1 }]) — concede o item de CADA
    // marco cruzado de verdade no inventário, e quem chama usa o retorno pra
    // mostrar o modal de recompensa na hora (nunca silencioso, ver
    // repMarcosCruzados em ganguesLoadout.js).
    ganharRep: (n) => {
      const antes = get().rep
      const depois = Math.max(0, antes + (n || 0))
      set({ rep: depois })
      get()._persistCena()
      const marcos = repMarcosCruzados(antes, depois)
      marcos.forEach(marco => get().darItem(marco.itemId, 1))
      return marcos
    },
    gastarGrana: (n) => {
      if (get().grana < n) return false
      set(state => ({ grana: state.grana - n }))
      get()._persistCena()
      return true
    },

    // Compra 1 unidade de um item da loja (ver data/ganguesItens.js) — cobra a
    // grana e só adiciona ao inventário se o pagamento passar.
    comprarItem: (itemId, custo) => {
      if (!get().gastarGrana(custo)) return false
      set(state => ({ inventario: { ...state.inventario, [itemId]: (state.inventario[itemId] || 0) + 1 } }))
      get().registrarItemVisto([itemId])
      get()._persistCena()
      return true
    },

    // Consome 1 unidade do item do inventário (usado em combate) — devolve
    // false se não tinha nenhum sobrando, pra quem chamar não aplicar o
    // efeito à toa.
    usarItem: (itemId) => {
      const atual = get().inventario[itemId] || 0
      if (atual <= 0) return false
      set(state => ({ inventario: { ...state.inventario, [itemId]: atual - 1 } }))
      get()._persistCena()
      return true
    },

    // Vende `qtd` unidades do consumível a `preco` cada.
    venderItem: (itemId, preco, qtd = 1) => {
      const atual = get().inventario[itemId] || 0
      const n = Math.min(atual, Math.max(1, qtd))
      if (n <= 0 || !(preco > 0)) return 0
      set(state => ({ inventario: { ...state.inventario, [itemId]: atual - n } }))
      get().ganharGrana(preco * n)
      get().contarStat({ vendas: n })
      return n
    },

    resetCena: () => {
      set({ grana: 0, rep: 0, cenaProgresso: {}, inventario: {}, equipamentos: [] })
      get()._persistStory()
    },
  }
}
