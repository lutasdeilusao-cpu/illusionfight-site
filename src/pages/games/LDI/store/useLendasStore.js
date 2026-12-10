import { create } from 'zustand'
import { supabase } from '../../../../lib/supabase'
import { LDI_VERSION } from '../../../../config/version'
import { carregarCenas, avaliarEscolhas, aplicarEscolha, entrarNaCena, fimDe } from '../engine/historia'

console.log(`[LDI] versão carregada: ${LDI_VERSION}`)

// Save do Lendas: uma linha em lendas_saves. Sem conta, vive só na memória
// (o progresso some ao recarregar, de propósito — ver regra "sem save local").
const SAVE_VAZIO = {
  id: null, nome: '', veia: null, habilidades: [], cena: '1.1', ato: 1,
  flags: {}, pistas: [], diario: [], status: 'ativo',
}
const FLAG_RETORNO = '__retorno_escolha'
const COLUNAS = 'id,nome,veia,habilidades,cena,ato,flags,pistas,diario,status,atualizado_em'

// Deslizes (Isaias, 04/12/2026): todo desafio tem consequência; o jogador é
// avisado a cada derrota e, com 3, a escolha marcada `final_bom` vai direto pro
// caminho de derrota dela (o final ruim da Veia).
export const DESLIZES_LIMITE = 3
export const deslizesDe = save => save?.flags?.deslizes || 0

export const useLendasStore = create((set, get) => ({
  save: SAVE_VAZIO,
  userId: null,
  cenas: null,
  cena: null,
  escolhas: [],
  aprendeu: null,
  ultimaEscolha: null,
  escolhaPendente: null,
  jornada: null,

  async iniciar(locale) {
    const cenas = await carregarCenas(locale)
    set({ cenas })
    // atalho de teste (só no dev): ?cena=<id>&veia=<faro|fio|lona|cao|est> abre direto naquela cena
    if (import.meta.env.DEV && typeof location !== 'undefined') {
      const q = new URLSearchParams(location.search), alvo = q.get('cena')
      if (alvo && cenas.get(alvo)) {
        set({ save: { ...get().save, veia: q.get('veia') || get().save.veia, nome: get().save.nome || 'QA' } })
        window.__ldIrPara = id => get().irPara(id)
        return get().irPara(alvo)
      }
      window.__ldIrPara = id => get().irPara(id)
    }
    get().irPara(get().save.cena)
  },

  novoJogo(nome, userId) {
    set({ save: { ...SAVE_VAZIO, nome: nome.trim() }, userId, cena: null, aprendeu: null, ultimaEscolha: null, escolhaPendente: null, jornada: {} })
  },

  carregar(linha, userId) {
    const { [FLAG_RETORNO]: ultimaEscolha, ...flags } = linha.flags || {}
    set({
      save: { ...SAVE_VAZIO, ...linha, flags }, userId, cena: null, aprendeu: null,
      ultimaEscolha: ultimaEscolha?.estado?.cena ? ultimaEscolha : null,
      escolhaPendente: null, jornada: {},
    })
  },

  irPara(id) {
    const { cenas, save } = get()
    const cena = cenas?.get(id) || cenas?.get('1.1')
    if (!cena) return
    const { save: novo, aprendeu } = entrarNaCena(save, cena)
    set({ save: novo, cena, escolhas: avaliarEscolhas(cena, novo), aprendeu })
  },

  prepararEscolha(contexto) {
    const { save, escolhas, escolhaPendente } = get()
    if (escolhaPendente) return false
    const temAlternativa = escolhas.filter(ch => ch.disponivel).length > 1
    set({
      escolhaPendente: {
        retorno: temAlternativa ? { estado: save, contexto } : null,
      },
    })
    return true
  },

  cancelarEscolha: () => set({ escolhaPendente: null }),

  voltarEscolha() {
    const { save, cenas, ultimaEscolha, escolhaPendente } = get()
    const cena = cenas?.get(ultimaEscolha?.estado.cena)
    if (!cena || escolhaPendente) return null
    const restaurado = { ...ultimaEscolha.estado, id: save.id }
    set({
      save: restaurado, cena, escolhas: avaliarEscolhas(cena, restaurado),
      aprendeu: null, ultimaEscolha: null,
    })
    get().salvar()
    return ultimaEscolha.contexto || {}
  },

  // Escolha feita (ou jogo terminado, com `falhou`).
  escolher(escolha, falhou = false) {
    const { save, cena, escolhaPendente, ultimaEscolha } = get()
    const destino = falhou && escolha.next_falha ? escolha.next_falha : escolha.next_scene
    const novo = aplicarEscolha(save, cena, escolha)
    // perdeu um desafio e seguiu assim = 1 deslize; com DESLIZES_LIMITE o final bom da Veia fecha
    if (falhou && escolha.jogo && escolha.next_falha) novo.flags = { ...novo.flags, deslizes: (novo.flags.deslizes || 0) + 1 }
    const fim = fimDe(destino)
    const retorno = escolhaPendente?.retorno || ultimaEscolha
    const decisao = { ultimaEscolha: retorno, escolhaPendente: null }
    if (fim) {
      set({ ...decisao, save: { ...novo, status: fim }, escolhas: [] })
    } else {
      set({ ...decisao, save: novo })
      get().irPara(destino)
    }
    get().salvar()
  },

  addPista(texto) {
    set(s => ({ save: { ...s.save, pistas: [...s.save.pistas, texto] } }))
  },

  limparAprendeu: () => set({ aprendeu: null }),

  // Resultado de um jogo (jogos/): flags, itens pro bolso e pistas pro diário.
  ganhar({ flags = [], itens = [], pistas = [] }) {
    set(s => {
      const f = { ...s.save.flags }
      for (const x of flags) f[x] = true
      const lista = [...(f.itens || [])]
      for (const i of itens) if (!lista.includes(i)) lista.push(i)
      f.itens = lista
      return { save: { ...s.save, flags: f, pistas: [...s.save.pistas, ...pistas] } }
    })
  },

  // Bolso (PV, grana, poções) vive em flags.bolso.
  mudarBolso(bolso) {
    set(s => ({ save: { ...s.save, flags: { ...s.save.flags, bolso } } }))
    get().salvar()
  },

  // Os saves entram em fila: o 1º insert precisa devolver o id antes do
  // próximo virar update, senão a mesma jornada vira duas linhas.
  salvar() {
    const { jornada } = get()
    fila = fila.then(() => get().jornada === jornada ? gravar(get, set) : undefined)
    return fila
  },
}))

let fila = Promise.resolve()
async function gravar(get, set) {
  const { save, userId, ultimaEscolha, jornada } = get()
  if (!userId) return
  const { id, ...dados } = save
  const flags = ultimaEscolha ? { ...dados.flags, [FLAG_RETORNO]: ultimaEscolha } : dados.flags
  const linha = { ...dados, flags, user_id: userId, atualizado_em: new Date().toISOString() }
  const q = id
    ? supabase.from('lendas_saves').update(linha).eq('id', id).select('id').maybeSingle()
    : supabase.from('lendas_saves').insert(linha).select('id').maybeSingle()
  const { data, error } = await q
  if (error) { console.error('[LDI] save falhou:', error); return }
  if (!id && data?.id && get().jornada === jornada) set(s => ({ save: { ...s.save, id: data.id } }))
}

export async function listarSaves(userId) {
  const { data, error } = await supabase.from('lendas_saves').select(COLUNAS)
    .eq('user_id', userId).order('atualizado_em', { ascending: false })
  if (error) console.error('[LDI] listar saves falhou:', error)
  return data || []
}

export async function apagarSave(id) {
  const { error } = await supabase.from('lendas_saves').delete().eq('id', id)
  if (error) console.error('[LDI] apagar save falhou:', error)
  return !error
}

// Jornada nova pedida no Lobby (só o nome, nunca progresso). Se a página
// recarregar entre o Lobby e o jogo — chunk velho depois de um deploy recarrega
// a aba (lib/lazyWithReload) e o save em memória some —, o jogo retoma o
// pedido em vez de mandar a pessoa de volta pra capa (relato de jogador,
// 10/12/2026: "deixei o nome em branco, cliquei em Entrar e voltei pra capa").
const CHAVE_INICIO = 'ldi-lendas-inicio'
const INICIO_VALE_MS = 2 * 60 * 1000

export function marcarInicio(nome) {
  try { sessionStorage.setItem(CHAVE_INICIO, JSON.stringify({ nome, em: Date.now() })) } catch { /* sem storage: segue sem a rede */ }
}

export function limparInicio() {
  try { sessionStorage.removeItem(CHAVE_INICIO) } catch { /* sem storage */ }
}

export function retomarInicio(userId) {
  let pedido = null
  try { pedido = JSON.parse(sessionStorage.getItem(CHAVE_INICIO) || 'null') } catch { /* valor estranho = sem pedido */ }
  limparInicio()
  if (!pedido || typeof pedido.nome !== 'string' || !pedido.nome.trim() || !(Date.now() - pedido.em < INICIO_VALE_MS)) return false
  console.log('[LDI] jornada nova retomada depois de recarregar a página')
  useLendasStore.getState().novoJogo(pedido.nome, userId)
  return true
}
