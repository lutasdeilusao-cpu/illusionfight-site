import { limiteAdiantado, limiteAtrasado } from './pistas'

// A ficha carrega o degrau da luta, inclusive nos duelos da história.
function nivelDoImpulso({ ficha }) {
  return ficha.etapa >= 6 ? 3 : ficha.etapa >= 3 ? 2 : 1
}

// Nota da chuva vale MENOS que um golpe normal: são muitas (estilo Guitar Hero) e somam;
// com 2–3x cada, 2 ou 3 notas já acabavam com o rival (Isaias, 08/12/2026).
export function multiplicadorExtra(jogo) {
  return 0.35 + 0.15 * nivelDoImpulso(jogo) // 0,5 / 0,65 / 0,8 do DANO_BASE
}

export function adicionarChuva(jogo, inicio, agora, curso) {
  if (jogo.poderAtivo !== 'impulso') return
  const { ficha, notas, poderAte, round } = jogo
  const { batida, pistas, primeira, voo } = ficha
  // Poder dedicado (Isaias, 08/12/2026: "não pode ter mais notas a não ser notas do poder"):
  // as notas comuns que cairiam na janela do poder andam, em batidas inteiras, pra depois dela.
  const comuns = notas.filter(n => !n.resolvida && !n.extraPoder && n.hora >= inicio - 1e-6)
  const dentro = comuns.filter(n => n.hora < poderAte + 0.3)
  if (dentro.length) {
    const atraso = Math.ceil((poderAte + 0.3 - Math.min(...dentro.map(n => n.hora))) / batida - 1e-6) * batida
    for (const n of comuns) n.hora += atraso
    jogo.fim += atraso
  }
  const fim = Math.min(poderAte - 1e-6, Math.max(...notas.filter(n => !n.extraPoder).map(n => n.hora)))
  const nivel = nivelDoImpulso(jogo)
  const passo = nivel === 3 ? 2 : 4
  // Mantém uma aproximação completa, inclusive nas notas criadas pelo Hyper.
  const primeiraBatida = Math.ceil((Math.max(inicio, agora + voo + 0.12) - primeira) / batida - 1e-6)
  // Na batida de qualquer uma das notas, a outra fica fora da janela de acerto.
  const intervaloPista = Math.max(limiteAdiantado(voo, curso), limiteAtrasado(curso, voo)) + 0.02
  for (let pulso = primeiraBatida; primeira + pulso * batida <= fim + 1e-7; pulso++) {
    const hora = primeira + pulso * batida
    const perto = notas.filter(n => Math.abs(n.hora - hora) < intervaloPista)
    // Coincidências exatas são acordes. Deixa espaço para eventos quase juntos.
    if (perto.some(n => Math.abs(n.hora - hora) > 1e-6 && Math.abs(n.hora - hora) < 0.18)) continue
    const livres = Array.from({ length: pistas }, (_, i) => (pulso + round + i) % pistas)
      .filter(pista => !perto.some(n => n.pista === pista))
    const quantidade = nivel > 1 && pulso % passo === 0 ? 2 : 1
    const extras = livres.slice(0, quantidade)
    const acorde = extras.length > 1 || perto.some(n => Math.abs(n.hora - hora) <= 1e-6) ? `poder-${pulso}` : undefined
    for (const pista of extras) {
      notas.push({
        id: `poder-${pulso}-${pista}`, extraPoder: true, tipo: (pulso + pista) % 3 === 0 ? 'chute' : 'soco',
        batida: pulso, pista, hora, voo, round, acorde,
      })
    }
  }
  notas.sort((a, b) => a.hora - b.hora || a.pista - b.pista)
}

export function pertoDeExtra(jogo, pista, tempo) {
  return jogo.notas.some(n => n.extraPoder && n.pista === pista && (!n.resolvida || n.passou) && Math.abs(n.hora - tempo) <= 0.45)
}
