// Dados de mentira para revisar os painéis no `npm run dev` com `?demo`
// (ver emModoDemo em loja.js). Nunca entram no build publicado como dado real:
// os painéis só leem daqui quando emModoDemo() é verdadeiro.

const dias = (n) => Array.from({ length: n }, (_, i) => {
  const d = new Date(Date.now() - (n - 1 - i) * 86400000)
  const onda = Math.round(60 + 45 * Math.sin(i / 3) + i * 4)
  return { dia: d.toISOString().slice(0, 10), visitas: onda, cliques: Math.round(onda * 0.18) }
})

export const DEMO_PARCEIRO = {
  user_id: 'demo-parceiro', estudio: 'Estúdio Pixel Pequeno', slug: 'pixel-pequeno', contato: 'contato@exemplo.com',
  pais: 'BR', creem_store_id: '', comissao_ldi: 10, status: 'ativo',
}

export const DEMO_JOGOS_PARCEIRO = [
  {
    id: 'demo-1', slug: 'rio-de-vapor', status: 'publicado', destaque: false, preco_centavos: 2490, desconto_pct: 0, moeda: 'BRL',
    nota_curadoria: null, atualizado_em: new Date().toISOString(),
    dados: {
      nome: 'Rio de Vapor', estudio: 'Estúdio Pixel Pequeno', pais: 'BR', youtube: '', generos: ['aventura', 'puzzle'],
      plataformas: ['windows', 'linux'], modos: ['solo'], idiomas: ['pt', 'en'], classificacao: '10', situacao: 'disponivel', lancamento: '2027',
      textos: { pt: { tagline: 'Um barco a vapor, um rio sem fim e cartas para entregar.', sobre: ['Exemplo do painel.'], recursos: [] } },
    },
  },
  {
    id: 'demo-2', slug: 'cidade-de-papel', status: 'em_revisao', destaque: false, preco_centavos: 1990, desconto_pct: 0, moeda: 'BRL',
    nota_curadoria: null, atualizado_em: new Date().toISOString(),
    dados: {
      nome: 'Cidade de Papel', estudio: 'Estúdio Pixel Pequeno', pais: 'BR', youtube: '', generos: ['estrategia', 'aconchegante'],
      plataformas: ['windows', 'mac'], modos: ['solo'], idiomas: ['pt'], classificacao: 'L', situacao: 'em_breve', lancamento: '2027',
      textos: { pt: { tagline: 'Dobre, recorte e monte uma cidade inteira de papel.', sobre: ['Exemplo do painel.'], recursos: [] } },
    },
  },
]

export function demoResumo(parceiro = true) {
  const porDia = dias(30)
  const visitas = porDia.reduce((s, d) => s + d.visitas, 0)
  const jogosParceiro = [
    { jogo_slug: 'rio-de-vapor', visitas: Math.round(visitas * 0.62), visitantes: Math.round(visitas * 0.48), trailer: 410, desejos: 132, comprar: 96, jogar: 0 },
    { jogo_slug: 'cidade-de-papel', visitas: Math.round(visitas * 0.38), visitantes: Math.round(visitas * 0.3), trailer: 205, desejos: 88, comprar: 0, jogar: 0 },
  ]
  const todos = [
    { jogo_slug: 'ldi-tama', visitas: 4210, visitantes: 3120, trailer: 1630, desejos: 540, comprar: 0, jogar: 880 },
    { jogo_slug: 'ldi-lendas', visitas: 2980, visitantes: 2210, trailer: 0, desejos: 210, comprar: 0, jogar: 1340 },
    ...jogosParceiro,
    { jogo_slug: 'ponte-quebrada', visitas: 860, visitantes: 700, trailer: 240, desejos: 61, comprar: 44, jogar: 0 },
  ]
  return {
    por_jogo: parceiro ? jogosParceiro : todos,
    por_dia: parceiro ? porDia : porDia.map(d => ({ ...d, visitas: d.visitas * 4, cliques: d.cliques * 4 })),
    vendas: parceiro
      ? { pedidos: 61, reembolsos: 2, bruto: 151890, ldi: 12910, parceiro: 116190 }
      : { pedidos: 88, reembolsos: 3, bruto: 214700, ldi: 18350, parceiro: 164220 },
  }
}

export const DEMO_PARCEIROS = [
  DEMO_PARCEIRO,
  { user_id: 'demo-parceiro-2', estudio: 'Caju Games', slug: 'caju-games', contato: 'oi@exemplo.com', pais: 'BR', creem_store_id: 'sto_exemplo', comissao_ldi: 10, status: 'ativo' },
]

export const DEMO_JOGOS_TODOS = [
  ...DEMO_JOGOS_PARCEIRO.map(j => ({ ...j, parceiro_id: 'demo-parceiro' })),
  {
    id: 'demo-3', slug: 'ponte-quebrada', parceiro_id: 'demo-parceiro-2', status: 'publicado', destaque: true, preco_centavos: 2990, desconto_pct: 20, moeda: 'BRL',
    nota_curadoria: null, atualizado_em: new Date().toISOString(),
    dados: { nome: 'Ponte Quebrada', estudio: 'Caju Games', generos: ['puzzle'], textos: { pt: { tagline: 'Conserte pontes antes do trem chegar.' } } },
  },
]

export const DEMO_PEDIDOS = Array.from({ length: 8 }, (_, i) => ({
  id: `demo-p${i}`,
  criado_em: new Date(Date.now() - i * 5400000).toISOString(),
  jogo_slug: i % 3 === 0 ? 'ponte-quebrada' : 'rio-de-vapor',
  moeda: 'BRL',
  bruto_centavos: i % 3 === 0 ? 2392 : 2490,
  ldi_centavos: i % 3 === 0 ? 205 : 213,
  parceiro_centavos: i % 3 === 0 ? 1846 : 1919,
  status: i === 4 ? 'reembolsado' : 'pago',
  pais: ['BR', 'BR', 'PT', 'US', 'BR', 'MX', 'BR', 'AR'][i],
}))

export const DEMO_EVENTOS = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  criado_em: new Date(Date.now() - i * 240000).toISOString(),
  jogo_slug: ['ldi-tama', 'rio-de-vapor', 'ldi-lendas', 'ponte-quebrada'][i % 4],
  evento: ['visita', 'trailer', 'jogar', 'desejo_add', 'comprar', 'visita'][i % 6],
  origem: ['google.com', null, 'instagram.com', null][i % 4],
  dispositivo: ['celular', 'celular', 'desktop', 'tablet'][i % 4],
}))

export const DEMO_SUBMISSOES = [
  { id: 'demo-s1', criado_em: new Date(Date.now() - 3600000).toISOString(), estudio: 'Mangue Bit Games', contato_nome: 'Ana', email: 'ana@exemplo.com', jogo: 'Maré Baixa', video: 'https://youtu.be/exemplo', build: 'https://exemplo.itch.io/mare-baixa', generos: ['aventura', 'narrativo'], plataformas: ['windows'], estagio: 'demo', quer_porte: true, porte_plataformas: ['switch', 'switch2'], mensagem: 'Jogo de pescador no Recife. A demo tem 40 minutos.', status: 'nova' },
  { id: 'demo-s2', criado_em: new Date(Date.now() - 86400000).toISOString(), estudio: 'Dois Pixels', contato_nome: 'Rui', email: 'rui@exemplo.com', jogo: 'Feira Noturna', video: 'https://youtu.be/exemplo2', build: 'https://exemplo.itch.io/feira-noturna', generos: ['simulacao', 'aconchegante'], plataformas: ['windows', 'switch'], estagio: 'producao', mensagem: null, status: 'em_analise' },
  { id: 'demo-s3', criado_em: new Date(Date.now() - 3 * 86400000).toISOString(), estudio: 'Caju Games', contato_nome: 'Lia', email: 'oi@exemplo.com', jogo: 'Ponte Quebrada', video: 'https://youtu.be/exemplo3', build: 'https://exemplo.com/build', generos: ['puzzle'], plataformas: ['windows', 'mac'], estagio: 'lancado', mensagem: null, status: 'aceita' },
  { id: 'demo-s4', criado_em: new Date(Date.now() - 5 * 86400000).toISOString(), estudio: 'Pixel Sertão', contato_nome: 'Davi', email: 'davi@exemplo.com', jogo: 'Cangaço Run', video: 'https://youtu.be/exemplo4', build: 'https://exemplo.itch.io/cangaco', generos: ['plataforma', 'acao'], plataformas: ['windows'], estagio: 'producao', mensagem: null, status: 'recusada', retorno: 'A demo ainda trava na troca de fase e o primeiro minuto não mostra o diferencial do jogo. Ajustando isso, adoraríamos ver de novo.' },
]
