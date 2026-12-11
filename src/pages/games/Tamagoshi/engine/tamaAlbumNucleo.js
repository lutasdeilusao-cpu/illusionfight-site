// Álbum de figurinhas + Rolês + Férias: regras = TamaJogo.Album.cs / TamaJogo.Saidas.cs da Unity.
// Módulo PURO (só importa tamaSaveV5, também puro): recebe e devolve objetos, nunca muta o recebido.
// Fábrica `criarNucleo(catalogo)` para o teste rodar em `node --test` sem import de JSON; o app usa `tamaAlbum.js`.
//
// estado ("recorte") = { moedas, trabalho, album, pets, estatisticas, progressoTrabalho, retornosSaida, missaoRetorno }
import { TRABALHO_HISTORICO_MAX, creditarTrabalho, gastarTrabalho } from '../store/tamaSaveV5.js'

export const BONUS_PAGINA_MESADA = 150
export const BONUS_PAGINA_TRABALHO = 25
export const LIMITE_FIGURINHAS_PASSEIO = 12
export const QUANTIDADE_MOLDURAS = 5
export const MINUTO_MS = 60000
export const FERIAS_BARRA_MIN = 85
export const XP_ROLE = 10
export const XP_FERIAS = 30
const INT_MAX = 2147483647

export const paginaMes = (mes) => `m${String(mes).padStart(2, '0')}`
export const hojeStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const saidaLonga = (pet) =>
  Boolean(pet && Number(pet.voltaEm) > 0 && (pet.saidaTipo === 'role' || pet.saidaTipo === 'ferias'))
const fora = (pet) => Boolean(pet && Number(pet.voltaEm) > 0)
const clamp100 = (v) => Math.max(0, Math.min(100, v))

function reg(trabalho, chave, valor, ehTrabalho) {
  if (!valor) return trabalho
  return { ...trabalho, historico: [{ chave, valor, trabalho: Boolean(ehTrabalho) }, ...trabalho.historico].slice(0, TRABALHO_HISTORICO_MAX) }
}

export function criarNucleo(catalogo) {
  const CENARIOS = catalogo.cenarios
  const CALENDARIO = catalogo.calendario

  const achar = (id) => CALENDARIO.find((e) => e.id === id) || null
  const cenario = (id) => CENARIOS.find((c) => c.id === id) || null
  /** Entradas do mês: 3 rolês e depois 3 férias (ordem da Unity). */
  const doMes = (mes, tipo = null) =>
    CALENDARIO.filter((e) => e.mes === mes && (!tipo || e.tipo === tipo))
      .sort((a, b) => (a.tipo === 'ferias') - (b.tipo === 'ferias') || a.ordem - b.ordem)
  const lugaresPasseio = () => CENARIOS.filter((c) => c.tipo === 'passeio')

  const temFigurinha = (album, id) => album.figurinhas.some((f) => f.id === id)
  const achaFigurinha = (album, id) => album.figurinhas.find((f) => f.id === id) || null
  const totalFigurinhas = (album) => CALENDARIO.filter((e) => temFigurinha(album, e.id)).length
  const figurinhasDoMes = (album, mes) => CALENDARIO.filter((e) => e.mes === mes && temFigurinha(album, e.id)).length
  const figurinhasPasseio = (album) => album.figurinhas.filter((f) => f.origem === 'passeio')

  function paginaCompleta(album, paginaId) {
    if (paginaId === 'passeio') {
      const lugares = lugaresPasseio()
      return lugares.length > 0 && lugares.every((c) => album.figurinhas.some((f) => f.origem === 'passeio' && f.cenario === c.id))
    }
    const entradas = CALENDARIO.filter((e) => paginaMes(e.mes) === paginaId)
    return entradas.length === 6 && entradas.every((e) => temFigurinha(album, e.id))
  }

  /** Paga a página completa uma única vez (150 Mesada + 25 Trabalho + adesivo do mês). null se não cabe. */
  function premiarPagina(est, paginaId) {
    const { album } = est
    if (album.paginasPremiadas.includes(paginaId) || !paginaCompleta(album, paginaId)) return null
    if (est.moedas > INT_MAX - BONUS_PAGINA_MESADA || est.trabalho.saldo > INT_MAX - BONUS_PAGINA_TRABALHO) return null
    const t = creditarTrabalho(est.trabalho, BONUS_PAGINA_TRABALHO, 'paginaAlbum')
    if (!t) return null
    return {
      ...est,
      moedas: est.moedas + BONUS_PAGINA_MESADA,
      trabalho: reg(t, 'paginaAlbum', BONUS_PAGINA_MESADA, false),
      album: {
        ...album,
        paginasPremiadas: [...album.paginasPremiadas, paginaId],
        adesivosGanhos: paginaId === 'passeio' ? album.adesivosGanhos : [...album.adesivosGanhos, Number(paginaId.slice(1)) + 1],
      },
    }
  }

  function adicionarFigurinha(est, pet, id, origem, cenarioId, paginaId, agora, rng = Math.random) {
    const { album } = est
    const cen = cenario(cenarioId)
    const sorteio = Math.floor(rng() * (2 + album.adesivosGanhos.length))
    const fig = {
      id, origem, cenario: cenarioId, criaturaId: pet.criaturaId, nomePet: pet.apelido || '',
      pose: cen?.poseSugerida || 'feliz', moldura: album.molduraPadrao || 0,
      adesivo: sorteio < 2 ? sorteio : album.adesivosGanhos[sorteio - 2],
      visual: { ...(pet.acessorios || {}) }, emMs: agora, nova: true,
    }
    let figurinhas = [...album.figurinhas, fig]
    const passeios = figurinhas.filter((f) => f.origem === 'passeio')
    if (passeios.length > LIMITE_FIGURINHAS_PASSEIO) {
      const fora = new Set(passeios.slice(0, passeios.length - LIMITE_FIGURINHAS_PASSEIO))
      figurinhas = figurinhas.filter((f) => !fora.has(f))
    }
    let novo = { ...est, album: { ...album, figurinhas } }
    const premiado = premiarPagina(novo, paginaId)
    if (premiado) novo = premiado
    return { est: novo, fig, nova: true, paginaCompleta: Boolean(premiado), paginaId }
  }

  /** Figurinha de passeio guiado: 1 por lugar por dia (id p-<lugar>-<dia>), máx 12 (as mais velhas saem). */
  function concederPasseio(est, pet, lugarId, agora = Date.now(), rng = Math.random) {
    const cenarioId = `passeio-${lugarId}`
    const vazio = { est, fig: null, nova: false, paginaCompleta: false, paginaId: 'passeio' }
    if (!pet || cenario(cenarioId)?.tipo !== 'passeio') return vazio
    const id = `p-${lugarId}-${hojeStr(new Date(agora))}`
    const ja = achaFigurinha(est.album, id)
    if (ja) return { ...vazio, fig: ja }
    return adicionarFigurinha(est, pet, id, 'passeio', cenarioId, 'passeio', agora, rng)
  }

  function marcarVistas(album) {
    if (!album.figurinhas.some((f) => f.nova)) return album
    return { ...album, figurinhas: album.figurinhas.map((f) => (f.nova ? { ...f, nova: false } : f)) }
  }
  const trocarMoldura = (album) => ({ ...album, molduraPadrao: ((album.molduraPadrao || 0) + 1) % QUANTIDADE_MOLDURAS })
  const haNovidade = (album) => album.figurinhas.some((f) => f.nova)

  // ---------------- saídas ----------------
  /** 'ok' | 'foraDoMes' | 'jaTemFigurinha' | 'semPetLivre' | 'petFora' | 'petDormindo' | 'outroPetJaSaiu' | 'semSaldo' */
  function podeSair(est, petUid, entrada, mesAtual) {
    if (!entrada || entrada.mes !== mesAtual) return 'foraDoMes'
    if (temFigurinha(est.album, entrada.id)) return 'jaTemFigurinha'
    const pet = est.pets.find((p) => p.uid === petUid)
    if (!pet) return 'semPetLivre'
    if (fora(pet)) return 'petFora'
    if (pet.dormindo) return 'petDormindo'
    if (pet.retornoPasseioPendente || est.missaoRetorno?.petUid === pet.uid || (est.retornosSaida || []).some((r) => r.petUid === pet.uid)) return 'semPetLivre'
    if (est.pets.some((p) => saidaLonga(p) && p.saidaTipo === entrada.tipo)) return 'outroPetJaSaiu'
    if (est.pets.length > 1 && !est.pets.some((p) => p.uid !== pet.uid && !fora(p))) return 'semPetLivre'
    return est.trabalho.saldo >= entrada.preco ? 'ok' : 'semSaldo'
  }

  /** Paga (Trabalho) e parte numa única mudança de estado. { ok, motivo, est }. */
  function iniciarSaida(est, petUid, idCalendario, agora, mesAtual) {
    const entrada = achar(idCalendario)
    const motivo = podeSair(est, petUid, entrada, mesAtual)
    if (motivo !== 'ok') return { ok: false, motivo, est }
    const trabalho = gastarTrabalho(est.trabalho, entrada.preco, `saida:${entrada.id}`)
    if (!trabalho) return { ok: false, motivo: 'semSaldo', est }
    const pets = est.pets.map((p) => (p.uid !== petUid ? p : {
      ...p, saidaTipo: entrada.tipo, saidaId: entrada.id, saidaCustoPago: entrada.preco,
      saiuEm: agora, voltaEm: agora + entrada.duracaoMin * MINUTO_MS, ultimoTick: agora,
      dormindo: false, comodo: 'sala', falaAte: 0,
    }))
    return { ok: true, motivo: 'ok', est: { ...est, trabalho, pets } }
  }

  const tempoRestanteMs = (pet, agora) => (fora(pet) ? Math.max(0, pet.voltaEm - agora) : 0)

  /**
   * Conclui a saída vencida de UM pet (ou corrige relógio voltando). { est, mudou, retorno }.
   * opts: { evoluirVinculo(pet, xp, mult), sortearProximoPasseio(agora), rng }
   */
  function atualizarSaidaLonga(est, petUid, agora, opts = {}) {
    const pet = est.pets.find((p) => p.uid === petUid)
    if (!saidaLonga(pet)) return { est, mudou: false, retorno: null }
    const troca = (novo) => est.pets.map((p) => (p.uid === petUid ? novo : p))
    if (agora < pet.saiuEm) { // relógio voltou: nunca encurta a duração
      const dur = pet.voltaEm - pet.saiuEm
      return { est: { ...est, pets: troca({ ...pet, saiuEm: agora, voltaEm: agora + dur, ultimoTick: agora }) }, mudou: true, retorno: null }
    }
    if (agora < pet.voltaEm) return { est, mudou: false, retorno: null }

    const entrada = achar(pet.saidaId)
    const ferias = pet.saidaTipo === 'ferias'
    let copia = {
      ...pet, saiuEm: 0, voltaEm: 0, saidaTipo: '', saidaId: '', saidaCustoPago: 0, ultimoTick: agora,
      proximoPasseioEm: opts.sortearProximoPasseio ? opts.sortearProximoPasseio(agora) : agora + 120 * MINUTO_MS,
    }
    let novo = { ...est }
    let retorno = null
    if (entrada) {
      if (ferias) {
        copia.fome = Math.max(copia.fome, FERIAS_BARRA_MIN)
        copia.higiene = Math.max(copia.higiene, FERIAS_BARRA_MIN)
        copia.energia = Math.max(copia.energia, FERIAS_BARRA_MIN)
        copia.diversao = Math.max(copia.diversao, FERIAS_BARRA_MIN)
      } else {
        copia.diversao = clamp100(copia.diversao + 10)
      }
      let bonusNivel = 0
      if (opts.evoluirVinculo) {
        const v = opts.evoluirVinculo(copia, ferias ? XP_FERIAS : XP_ROLE, 1)
        copia = { ...copia, vinculoXp: v.vinculoXp, vinculoNivel: v.vinculoNivel }
        bonusNivel = Math.min(v.bonusNivelMoedas || 0, INT_MAX - novo.moedas)
      }
      if (bonusNivel > 0) {
        novo.moedas += bonusNivel
        novo.trabalho = reg(novo.trabalho, `saida:${entrada.id}`, bonusNivel, false)
      }
      let paginaCompletaAgora = false
      let bonusPagina = false
      if (!temFigurinha(novo.album, entrada.id)) {
        const r = adicionarFigurinha(novo, pet, entrada.id, entrada.tipo, entrada.cenario, paginaMes(entrada.mes), agora, opts.rng)
        novo = r.est
        paginaCompletaAgora = r.paginaCompleta
        bonusPagina = r.paginaCompleta
      }
      const chaveDest = ferias ? 'feriasDistintas' : 'rolesDistintos'
      const pt = { ...novo.progressoTrabalho }
      if (!(pt[chaveDest] || []).includes(entrada.id)) pt[chaveDest] = [...(pt[chaveDest] || []), entrada.id]
      novo.progressoTrabalho = pt
      const chaveEst = ferias ? 'ferias' : 'roles'
      novo.estatisticas = { ...(novo.estatisticas || {}), [chaveEst]: (Number(novo.estatisticas?.[chaveEst]) || 0) + 1 }
      retorno = {
        petUid, nomePet: pet.apelido || '', tipo: entrada.tipo, entradaId: entrada.id,
        paginaCompleta: paginaCompletaAgora,
        bonusMesada: bonusNivel + (bonusPagina ? BONUS_PAGINA_MESADA : 0),
        bonusTrabalho: bonusPagina ? BONUS_PAGINA_TRABALHO : 0,
      }
      novo.retornosSaida = [...(est.retornosSaida || []), retorno]
    }
    novo.pets = novo.pets.map((p) => (p.uid === petUid ? copia : p))
    return { est: novo, mudou: true, retorno }
  }

  /** Tira o retorno da fila. `convidar` = pet para a missão pós-férias (ou null). */
  function confirmarRetorno(est, petUid, entradaId) {
    const lista = est.retornosSaida || []
    const i = lista.findIndex((r) => r.petUid === petUid && r.entradaId === entradaId)
    if (i < 0) return { est, ok: false, convidar: null }
    const r = lista[i]
    const pet = est.pets.find((p) => p.uid === petUid)
    const convidar = r.tipo === 'ferias' && pet && !fora(pet) && !pet.dormindo && !est.missaoRetorno?.id ? pet : null
    return { est: { ...est, retornosSaida: lista.filter((_, k) => k !== i) }, ok: true, convidar }
  }

  return {
    CENARIOS, CALENDARIO, achar, cenario, doMes, lugaresPasseio,
    temFigurinha, achaFigurinha, totalFigurinhas, figurinhasDoMes, figurinhasPasseio, paginaCompleta, premiarPagina,
    adicionarFigurinha, concederPasseio, marcarVistas, trocarMoldura, haNovidade,
    podeSair, iniciarSaida, tempoRestanteMs, atualizarSaidaLonga, confirmarRetorno,
  }
}
