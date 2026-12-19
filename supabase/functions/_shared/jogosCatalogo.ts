// Catálogo de compras da versão web grátis dos jogos LDI (servidor).
// É ESTE que vale para cobrar: o navegador manda só {jogo, produto}.
// Preço em centavos de BRL, do plano de negócio de cada jogo. Os IDs são os
// mesmos que o jogo usa na Play (Unity IAP). A cópia de exibição do front fica
// em src/data/jogosWebCatalogo.js: mudou aqui, muda lá (mesmo ID e preço).
//
//   unico: 'save'       → uma vez por save (o jogo confirma sem creditar se já tiver)
//   unico: 'permanente' → uma vez por conta (o servidor não deixa comprar de novo)
//   ate: 'AAAA-MM-DD'   → último dia à venda (fim do dia em Brasília)

export type ProdutoJogo = {
  produto: string
  nome: string
  centavos: number
  quantidade: number
  unico?: 'save' | 'permanente'
  ate?: string
}

export const JOGOS_WEB = ['tama', 'lendas'] as const
export type JogoWeb = typeof JOGOS_WEB[number]

export const NOME_JOGO: Record<JogoWeb, string> = {
  tama: 'LDI Tama',
  lendas: 'LDI Lendas',
}

export const CATALOGO_JOGOS: Record<JogoWeb, ProdutoJogo[]> = {
  tama: [
    { produto: 'lditama.inicial', nome: 'Pacote inicial', centavos: 990, quantidade: 1, unico: 'save' },
    { produto: 'lditama.passe30', nome: 'Passe de 30 dias', centavos: 1490, quantidade: 1 },
    { produto: 'lditama.moedas.p', nome: 'Moedas P', centavos: 490, quantidade: 1 },
    { produto: 'lditama.moedas.m', nome: 'Moedas M', centavos: 990, quantidade: 1 },
    { produto: 'lditama.moedas.g', nome: 'Moedas G', centavos: 2490, quantidade: 1 },
    { produto: 'lditama.moedas.gg', nome: 'Moedas GG', centavos: 4990, quantidade: 1 },
    { produto: 'lditama.trabalho.p', nome: 'Trabalho P', centavos: 490, quantidade: 1 },
    { produto: 'lditama.trabalho.g', nome: 'Trabalho G', centavos: 1490, quantidade: 1 },
    { produto: 'lditama.fichas3', nome: '3 fichas', centavos: 490, quantidade: 1 },
  ],
  lendas: [
    { produto: 'primordial_20', nome: '20 Primordiais', centavos: 99, quantidade: 1 },
    { produto: 'primordial_100', nome: '100 Primordiais', centavos: 499, quantidade: 1 },
    { produto: 'primordial_220', nome: '220 Primordiais', centavos: 999, quantidade: 1 },
    { produto: 'primordial_600', nome: '600 Primordiais', centavos: 2499, quantidade: 1 },
    { produto: 'primordial_1300', nome: '1300 Primordiais', centavos: 4999, quantidade: 1 },
    { produto: 'jogo_completo', nome: 'Jogo completo', centavos: 1999, quantidade: 1, unico: 'permanente' },
    { produto: 'pacote_fundador', nome: 'Pacote fundador', centavos: 2999, quantidade: 1, unico: 'permanente', ate: '2027-06-30' },
  ],
}

export function ehJogoWeb(jogo: unknown): jogo is JogoWeb {
  return typeof jogo === 'string' && (JOGOS_WEB as readonly string[]).includes(jogo)
}

export function produtoDoCatalogo(jogo: JogoWeb, produto: unknown): ProdutoJogo | null {
  if (typeof produto !== 'string') return null
  return CATALOGO_JOGOS[jogo].find(p => p.produto === produto) || null
}

// Fim do dia `ate` em Brasília (UTC-3, sem horário de verão desde 2019).
export function aVenda(p: ProdutoJogo, agora = new Date()): boolean {
  if (!p.ate) return true
  return agora.getTime() < Date.parse(`${p.ate}T23:59:59.999-03:00`)
}

// CORS igual ao das outras funções do projeto (create-checkout-session).
export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey',
}

export function json(dados: unknown, status = 200): Response {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

export function tokenDaRequisicao(req: Request): string | null {
  const h = req.headers.get('Authorization') || ''
  const m = /^Bearer\s+(.+)$/i.exec(h)
  return m ? m[1] : null
}
