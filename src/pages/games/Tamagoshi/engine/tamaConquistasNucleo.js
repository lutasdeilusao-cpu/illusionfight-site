// 20 conquistas de trabalho: regras = TamaJogo.ConquistasTrabalho.cs da Unity. Módulo PURO (fábrica com os dados
// injetados para rodar em `node --test`; o app usa `tamaConquistas.js`).
// estado ("recorte") = { conquistas, avisosConquistasTrabalho, trabalho, progressoTrabalho, estatisticas, album }
import { hotelEmDia } from './tamaHotel.js'

const INT_MAX = 2147483647
const LIMITE_HISTORICO = 24

const contarBits = (mascara) => { let n = 0; for (let i = 0; i < 7; i += 1) if ((mascara & (1 << i)) !== 0) n += 1; return n }
const estat = (e, chave) => Number(e.estatisticas?.[chave]) || 0

/** Dia (dias desde 1970, calendário local) -> aaaamm. */
const mesDe = (dia) => { const d = new Date(dia * 86400000); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1 }
const mesAnterior = (mes) => (mes % 100 === 1 ? (Math.floor(mes / 100) - 1) * 100 + 12 : mes - 1)

export function criarConquistas({ conquistas: defs, feitosEmprego, calendario }) {
  const achar = (id) => calendario.find((e) => e.id === id) || null
  const doCalendario = (ids) => (ids || []).map(achar).filter(Boolean)
  const maiorPorMes = (entradas) => {
    const por = {}
    for (const e of entradas) por[e.mes] = (por[e.mes] || 0) + 1
    return Math.max(0, ...Object.values(por))
  }
  const figurinhasCalendario = (e) => doCalendario((e.album?.figurinhas || []).map((f) => f.id))

  // progresso "cru" de cada uma (a Unity chama de `Progresso`)
  const PROGRESSO = {
    t_08: (e) => contarBits(e.progressoTrabalho.empregosConcluidos),
    t_09: (e) => estat(e, 'conta_condominio_em_dia'),
    t_10: (e) => contarBits(e.progressoTrabalho.contasNoPrazo),
    t_11: (e) => e.progressoTrabalho.mesesContasSeguidos,
    t_12: (e) => e.progressoTrabalho.rolesDistintos.length,
    t_13: (e) => maiorPorMes(doCalendario(e.progressoTrabalho.rolesDistintos)),
    t_14: (e) => e.progressoTrabalho.rolesDistintos.length,
    t_15: (e) => e.progressoTrabalho.feriasDistintas.length,
    t_16: (e) => e.progressoTrabalho.feriasDistintas.length,
    t_17: (e) => maiorPorMes(figurinhasCalendario(e)),
    t_18: (e) => figurinhasCalendario(e).length,
    t_19: (e) => e.progressoTrabalho.diasBanhoManual.length,
    t_20: (e) => e.progressoTrabalho.hotelSequencia,
  }
  const bruto = (e, d) => (d.feito ? estat(e, d.feito) : (PROGRESSO[d.id]?.(e) || 0))

  const buscar = (id) => defs.find((d) => d.id === id) || null
  const desbloqueada = (e, id) => e.conquistas.includes(id)

  /** Progresso mostrado ao jogador (0..meta), com as regras de "perdeu o prazo" da Unity. ctx = { hoje, dia }. */
  function progressoDe(e, id, ctx) {
    const d = buscar(id)
    if (!d) return 0
    if (desbloqueada(e, id)) return d.meta
    const p = e.progressoTrabalho
    let v = bruto(e, d)
    if (id === 't_20') {
      if (!hotelEmDia(p, ctx.hoje)) v = 0
      else if (p.hotelUltimoDia === ctx.hoje) v = Math.min(6, v)
    } else if (id === 't_10' && e.trabalho.mesContas !== mesDe(ctx.dia)) v = 0
    else if (id === 't_11' && p.ultimoMesCompleto > 0 && p.ultimoMesCompleto < mesAnterior(mesDe(ctx.dia))) v = 0
    return Math.min(d.meta, v)
  }

  const atingiu = (e, d, hoje) => bruto(e, d) >= d.meta && (d.id !== 't_20' || (e.progressoTrabalho.hotelUltimoDia || '') < hoje)

  /**
   * Desbloqueia tudo que já atingiu a meta: credita o prêmio em Dinheiro de Trabalho, grava no histórico e enfileira
   * o aviso do popup. Idempotente; devolve o MESMO objeto se nada mudou.
   */
  function verificar(e, ctx) {
    let conquistas = e.conquistas
    let avisos = e.avisosConquistasTrabalho
    let trabalho = e.trabalho
    for (const d of defs) {
      if (conquistas.includes(d.id) || !atingiu(e, d, ctx.hoje) || trabalho.saldo > INT_MAX - d.premio) continue
      conquistas = [...conquistas, d.id]
      avisos = [...avisos, d.id]
      const historico = [{ chave: `conq:${d.id}`, valor: d.premio, trabalho: true }, ...trabalho.historico].slice(0, LIMITE_HISTORICO)
      trabalho = { ...trabalho, saldo: trabalho.saldo + d.premio, historico }
    }
    if (conquistas === e.conquistas) return e
    return { ...e, conquistas, avisosConquistasTrabalho: avisos, trabalho }
  }

  /** Tira o primeiro aviso da fila. -> { est, def } (def null se vazia). */
  function consumirAviso(e) {
    const fila = e.avisosConquistasTrabalho
    if (!fila.length) return { est: e, def: null }
    return { est: { ...e, avisosConquistasTrabalho: fila.slice(1) }, def: buscar(fila[0]) }
  }

  return { defs, feitosEmprego, buscar, desbloqueada, progressoDe, verificar, consumirAviso, bruto }
}
