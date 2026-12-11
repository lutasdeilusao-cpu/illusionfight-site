// "Hotel cinco patas" (conquista t_20) e banho manual (t_19): regras = TamaJogo.ConquistasTrabalho.cs
// (RegistrarAcaoCuidado / MarcarAusencia / HotelEmDia). Módulo PURO: recebe e devolve `progressoTrabalho`.
// `ausencias` no web é objeto { [petUid]: 'aaaa-mm-dd' } (na Unity é lista de pares).

export const ontemDe = (hoje) => {
  const [a, m, d] = hoje.split('-').map(Number)
  const dt = new Date(a, m - 1, d - 1)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

export const hotelEmDia = (p, hoje) => p.hotelUltimoDia === hoje || p.hotelUltimoDia === ontemDe(hoje)

/** O pet saiu/voltou de um passeio, rolê ou férias neste dia: não conta no hotel e zera a sequência dele. */
export function marcarAusencia(p, petUid, dia) {
  if (!petUid || !dia) return p
  const aus = p.ausencias || {}
  const base = { ...p, ausencias: { ...aus, [petUid]: dia } }
  if (p.hotelPetUid !== petUid) return base
  return { ...base, hotelSequencia: 0, hotelFedHoje: false, hotelBanhoHoje: false }
}

/**
 * Cuidado feito pelo jogador (comida/banho manual no pet ativo, em casa).
 * acao: 'comida' | 'banho' (alimentar/banhar). Devolve o MESMO objeto se nada mudou.
 */
export function registrarAcaoCuidado(p, { acao, petUid, hoje }) {
  if ((acao !== 'comida' && acao !== 'banho') || !petUid) return p
  const q = { ...p, diasBanhoManual: [...(p.diasBanhoManual || [])] }
  if (acao === 'banho' && !q.diasBanhoManual.includes(hoje) && q.diasBanhoManual.length < 5) q.diasBanhoManual.push(hoje)
  if (q.hotelDiaMarcado !== hoje) {
    if (!hotelEmDia(q, hoje)) q.hotelSequencia = 0
    q.hotelDiaMarcado = hoje
    q.hotelFedHoje = q.hotelBanhoHoje = false
  }
  if (q.hotelUltimoDia !== hoje && (q.ausencias || {})[petUid] !== hoje) {
    if (q.hotelPetUid !== petUid) {
      q.hotelPetUid = petUid
      q.hotelFedHoje = q.hotelBanhoHoje = false
      q.hotelSequencia = 0
    }
    q.hotelFedHoje = q.hotelFedHoje || acao === 'comida'
    q.hotelBanhoHoje = q.hotelBanhoHoje || acao === 'banho'
    if (q.hotelFedHoje && q.hotelBanhoHoje) {
      q.hotelUltimoDia = hoje
      q.hotelSequencia += 1
    }
  }
  return q
}
