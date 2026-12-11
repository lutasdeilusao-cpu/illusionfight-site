// Save web v5 (esquema 7 = mesmo contrato do Unity v7). Módulo PURO (sem imports) para
// poder rodar em `node --test`. Migração aditiva: só preenche o que falta, nunca remove nem
// sobrescreve progresso. Idempotente (rodar 2x dá o mesmo resultado).
export const TAMA_ESQUEMA = 7
export const TAMA_SLOTS = 3 // decisão: 3 slots por conta, iguais à Unity (armazenamento: lote próprio)
export const TRABALHO_HISTORICO_MAX = 24

export function criarTrabalho() {
  return {
    saldo: 0, dia: 0, mesContas: 0, contasPagas: 0, empregosUsados: 0,
    emprego: '', primeiraSessaoPaga: false, historico: [], acessoriosComprados: [],
  }
}

export function criarAlbum() {
  return { figurinhas: [], paginasPremiadas: [], adesivosGanhos: [], molduraPadrao: 0 }
}

export function criarProgressoTrabalho() {
  return {
    diasBanhoManual: [], hotelSequencia: 0, mesesContasSeguidos: 0, empregosConcluidos: 0,
    contasNoPrazo: 0, ultimoMesCompleto: 0, hotelPetUid: '', ausencias: {}, hotelUltimoDia: '',
    hotelDiaMarcado: '', ultimaSugestaoId: '', hotelFedHoje: false, hotelBanhoHoje: false,
    feriasDistintas: [], rolesDistintos: [], ultimaSugestaoMs: 0,
  }
}

/** Slices novos do esquema 7 (valores iniciais). */
export function criarSlicesV5() {
  return {
    esquema: TAMA_ESQUEMA,
    trabalho: criarTrabalho(),
    album: criarAlbum(),
    conquistas: [],
    estatisticas: {},
    avisosConquistasTrabalho: [],
    progressoTrabalho: criarProgressoTrabalho(),
    retornosSaida: [],
    decoracoesDesbloqueadas: [],
    casaEquipada: {},
    missaoRetorno: null,
    ultimaMissaoRetornoMs: 0,
    missoesRetornoHoje: 0,
    missoesRetornoData: '',
    ultimaSaidaMs: 0,
    minigameMoedasHoje: 0, minigameMoedasData: '',
    acoesPagasHoje: 0, acoesPagasData: '',
    passeiosPremiadosHoje: 0, passeiosPremiadosData: '',
    ultimoMinigame: '', ultimoPasseioGuiadoData: '', ultimoItemAtividade: {},
    musica: 'aleatoria',
  }
}

/** Campos novos de cada pet (esquema 7). */
export function completarPetV5(pet) {
  return {
    saidaTipo: '', saidaId: '', saidaCustoPago: 0, moedasPresentePasseio: 0,
    itemDormirAtivo: '', itemPasseioAtivo: '', buffs: [], alimentadoAteMs: 0, limpoAteMs: 0,
    ...pet,
    acessorios: pet && pet.acessorios && typeof pet.acessorios === 'object' && !Array.isArray(pet.acessorios) ? pet.acessorios : {},
  }
}

const eObj = (x) => x && typeof x === 'object' && !Array.isArray(x)

function mesclarObj(padrao, atual) {
  if (!eObj(atual)) return padrao
  const out = { ...padrao, ...atual }
  for (const k of Object.keys(padrao)) {
    if (Array.isArray(padrao[k]) && !Array.isArray(out[k])) out[k] = padrao[k]
    else if (eObj(padrao[k]) && !eObj(out[k])) out[k] = padrao[k]
    else if (typeof padrao[k] === 'number' && !Number.isFinite(out[k])) out[k] = padrao[k]
  }
  return out
}

/** Migração aditiva v4 -> v5. Chamada sempre (idempotente), não depende de fromVersion. */
export function migrarV4ParaV5(state) {
  if (!eObj(state)) return state
  const base = criarSlicesV5()
  const out = { ...state }
  for (const k of Object.keys(base)) {
    if (out[k] === undefined || out[k] === null) {
      if (k !== 'missaoRetorno') out[k] = base[k]
    }
  }
  out.esquema = TAMA_ESQUEMA
  out.trabalho = mesclarObj(base.trabalho, out.trabalho)
  out.album = mesclarObj(base.album, out.album)
  out.progressoTrabalho = mesclarObj(base.progressoTrabalho, out.progressoTrabalho)
  for (const k of ['conquistas', 'avisosConquistasTrabalho', 'retornosSaida', 'decoracoesDesbloqueadas']) {
    if (!Array.isArray(out[k])) out[k] = []
  }
  for (const k of ['estatisticas', 'casaEquipada', 'ultimoItemAtividade']) {
    if (!eObj(out[k])) out[k] = {}
  }
  if (Array.isArray(out.pets)) out.pets = out.pets.map(completarPetV5)
  return out
}

// ---- Gancho de compra: único caminho para mexer em trabalho.saldo (um set atômico) ----
function registrar(trabalho, chave, valor, ehTrabalho) {
  if (!valor) return trabalho.historico
  return [{ chave, valor, trabalho: ehTrabalho }, ...trabalho.historico].slice(0, TRABALHO_HISTORICO_MAX)
}

/** Retorna o novo `trabalho` (ou null se inválido). origem 'compra' vira chave `iap:<sku>`. */
export function creditarTrabalho(trabalho, valor, origem = 'emprego', sku = '') {
  const v = Math.floor(Number(valor))
  if (!Number.isFinite(v) || v <= 0 || trabalho.saldo > Number.MAX_SAFE_INTEGER - v) return null
  const chave = origem === 'compra' ? `iap:${sku}` : String(origem)
  return { ...trabalho, saldo: trabalho.saldo + v, historico: registrar(trabalho, chave, v, true) }
}

export function gastarTrabalho(trabalho, valor, motivo = 'compra') {
  const v = Math.floor(Number(valor))
  if (!Number.isFinite(v) || v <= 0 || trabalho.saldo < v) return null
  return { ...trabalho, saldo: trabalho.saldo - v, historico: registrar(trabalho, String(motivo), -v, true) }
}
