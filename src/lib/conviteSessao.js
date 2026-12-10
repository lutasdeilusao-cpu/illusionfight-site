/** Um convite de conta grátis por sessão (Isaias, 10/12/2026: "sem ser
 *  invasivo, uma única vez, na sessão que a pessoa tá"). Vale pros convites
 *  que aparecem por cima da página: o convite flutuante do site
 *  (ConviteSessao), o do meio do capítulo e o do jogo das Gangues. Quem viu
 *  um deles não vê os outros nesta aba. Os cartões no fim do conteúdo e nas
 *  homes fazem parte da página e continuam aparecendo. */
const CHAVE = 'ldi-convite-sessao'

export function jaConvidouNestaSessao() {
  try { return Boolean(sessionStorage.getItem(CHAVE)) } catch { return true }
}

export function marcarConviteSessao(placement) {
  try { sessionStorage.setItem(CHAVE, placement || '1') } catch { /* sem storage */ }
}
