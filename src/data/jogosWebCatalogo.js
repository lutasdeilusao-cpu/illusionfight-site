// Versão web (Unity WebGL) dos jogos LDI, jogados em /jogar/:jogo.
// Contrato: docs/agentes/JOGOS_WEB.md.
//
// CATALOGO_JOGOS_WEB é só a cópia de EXIBIÇÃO da loja da versão grátis
// (o que window.LDIPortal.catalogo() devolve ao jogo). Quem cobra é o
// servidor, pelo catálogo de supabase/functions/_shared/jogosCatalogo.ts:
// mesmos IDs e mesmos preços (centavos de BRL). Mudou lá, muda aqui.
//   unico: 'save'       → uma vez por save   ·   unico: 'permanente' → uma vez por conta
//   ate: 'AAAA-MM-DD'   → último dia à venda (fim do dia em Brasília)

export const JOGOS_WEB = {
  tama: { slug: 'tama', nome: 'LDI Tama', pagina: '/games/consoles/ldi-tama' },
  lendas: { slug: 'lendas', nome: 'LDI Lendas', pagina: '/games' },
}

export const MOEDA_JOGOS_WEB = 'BRL'

export const CATALOGO_JOGOS_WEB = {
  tama: [
    { produto: 'lditama.inicial', centavos: 990, unico: 'save', nome: { pt: 'Pacote inicial', en: 'Starter pack', es: 'Paquete inicial' } },
    { produto: 'lditama.passe30', centavos: 1490, nome: { pt: 'Passe de 30 dias', en: '30-day pass', es: 'Pase de 30 días' } },
    { produto: 'lditama.moedas.p', centavos: 490, nome: { pt: 'Moedas P', en: 'Coins S', es: 'Monedas P' } },
    { produto: 'lditama.moedas.m', centavos: 990, nome: { pt: 'Moedas M', en: 'Coins M', es: 'Monedas M' } },
    { produto: 'lditama.moedas.g', centavos: 2490, nome: { pt: 'Moedas G', en: 'Coins L', es: 'Monedas G' } },
    { produto: 'lditama.moedas.gg', centavos: 4990, nome: { pt: 'Moedas GG', en: 'Coins XL', es: 'Monedas GG' } },
    { produto: 'lditama.trabalho.p', centavos: 490, nome: { pt: 'Trabalho P', en: 'Work S', es: 'Trabajo P' } },
    { produto: 'lditama.trabalho.g', centavos: 1490, nome: { pt: 'Trabalho G', en: 'Work L', es: 'Trabajo G' } },
    { produto: 'lditama.fichas3', centavos: 490, nome: { pt: '3 fichas', en: '3 tokens', es: '3 fichas' } },
  ],
  lendas: [
    { produto: 'primordial_20', centavos: 99, nome: { pt: '20 Primordiais', en: '20 Primordials', es: '20 Primordiales' } },
    { produto: 'primordial_100', centavos: 499, nome: { pt: '100 Primordiais', en: '100 Primordials', es: '100 Primordiales' } },
    { produto: 'primordial_220', centavos: 999, nome: { pt: '220 Primordiais', en: '220 Primordials', es: '220 Primordiales' } },
    { produto: 'primordial_600', centavos: 2499, nome: { pt: '600 Primordiais', en: '600 Primordials', es: '600 Primordiales' } },
    { produto: 'primordial_1300', centavos: 4999, nome: { pt: '1300 Primordiais', en: '1300 Primordials', es: '1300 Primordiales' } },
    { produto: 'jogo_completo', centavos: 1999, unico: 'permanente', nome: { pt: 'Jogo completo', en: 'Full game', es: 'Juego completo' } },
    { produto: 'pacote_fundador', centavos: 2999, unico: 'permanente', ate: '2027-06-30', nome: { pt: 'Pacote fundador', en: 'Founder pack', es: 'Paquete fundador' } },
  ],
}

export function jogoWeb(slug) {
  return Object.prototype.hasOwnProperty.call(JOGOS_WEB, slug) ? JOGOS_WEB[slug] : null
}

export function produtoAVenda(item, agora = new Date()) {
  return !item.ate || agora.getTime() < Date.parse(`${item.ate}T23:59:59.999-03:00`)
}
