export const DIA = 180
export const CICLO = 300

export const eNoite = segundos => segundos % CICLO >= DIA
// Clima: muda a cada período (dia/noite), diferente por cidade. Determinístico pelo relógio.
const CLIMAS = {
  marelia: ['chuva', 'chuva', 'garoa', 'limpo', 'chuva', 'limpo', 'garoa', 'chuva', 'limpo', 'limpo'],
  auranis: ['chuva', 'nevoa', 'chuva', 'limpo', 'nevoa', 'chuva', 'limpo', 'chuva', 'nevoa', 'limpo'],
  karnazar: ['neve', 'neve', 'limpo', 'neve', 'nevasca', 'limpo', 'neve', 'limpo', 'neve', 'nevasca'],
}
export function clima(cidade, segundos) {
  const periodo = Math.floor(segundos / CICLO) * 2 + (eNoite(segundos) ? 1 : 0)
  const lista = CLIMAS[cidade] ?? CLIMAS.marelia
  return lista[(periodo * 7 + cidade.length * 3) % lista.length]
}

export const proximoHorario = segundos => eNoite(segundos) ? CICLO - segundos % CICLO : DIA - segundos % CICLO

