// Campanha "Marelia, 1951" — o jogo inteiro em Marelia, nos 7 bairros do LDI Gangues.
// Decisões do Isaias (05/12/2026): Rei = Alan adulto; chefe do ato 1 = Carvão; tudo em Marelia;
// conflito Ordem×Jack ligado; Kim é só o Diabo Vermelho; bando recrutado ao longo do jogo.
// Coração do jogo: farmar → personalizar item → abrir farm mais difícil → cumprir objetivo → novos pontos → coleção.

// Posições fixas dos 5 lugares em cada arte de bairro (% da cena 2:3)
const P = { a: [18, 80], b: [80, 80], c: [75, 45], d: [22, 47], e: [45, 12] }

export const IDS_BAIRROS = ['pista', 'feira', 'baixada', 'vila', 'morro', 'alto', 'laje']

// cor = cor da facção dona no GDD do Gangues (§4)
export const BAIRROS = {
  pista: { cor: '#3ddc97', ato: 1, locais: { paje: P.a, onibus: P.b, boteco: P.c, ultimoGole: P.d, alfaiataria: P.e } },
  feira: { cor: '#7ee787', ato: 1, locais: { feira: P.a, cais: P.b, radio: P.c, penhores: P.d, armazem: P.e } },
  baixada: { cor: '#18dafb', ato: 2, locais: { estacao: P.a, oficina: P.b, barbearia: P.c, valao: P.d, patio: P.e } },
  vila: { cor: '#ffae32', ato: 2, locais: { delegacia: P.a, conjunto: P.b, pensao: P.c, caixaDagua: P.d, praca: P.e } },
  morro: { cor: '#ff8f3c', ato: 3, locais: { escadaria: P.a, birosca: P.b, mirante: P.c, capela: P.d, casaZefa: P.e } },
  alto: { cor: '#ff6b6b', ato: 3, locais: { portaAco: P.a, escritorio: P.b, cassino: P.c, casaPai: P.d, hotel: P.e } },
  laje: { cor: '#a855f7', ato: 3, locais: { clube: P.a, caisPrivado: P.b, camarote: P.c, adega: P.d, topo: P.e } },
}

// Rotas de cada lugar (luta = farm com níveis 1–5; entrega = timer). Ids de rota existentes mantidos.
export const ROTAS_DO_LUGAR = {
  onibus: ['onibus'],
  boteco: ['boteco', 'rotaBoteco'],
  ultimoGole: ['becos'],
  feira: ['feira'],
  cais: ['cais', 'remessa', 'caisNoite'],
  armazem: ['rotaOficina'],
  estacao: ['ferrovia'],
  patio: ['porto'],
  conjunto: ['conjunto'],
  caixaDagua: ['telhados'],
  escadaria: ['escadaria'],
  mirante: ['mina'],
  portaAco: ['portaAco'],
  adega: ['geleira'],
  clube: ['festa'],
}

// Lojas por bairro (itens por caminho entram aqui)
export const LOJAS_BAIRRO = {
  paje: ['fermentador', 'mochila', 'patua', 'socoIngles'],
  penhores: ['engradado', 'capa', 'fedora', 'guardaChuva', 'dadosViciados', 'malaFalsa'],
  barbearia: ['navalhaAlfaiate', 'jaquetaCouro', 'boneFeira'],
  delegacia: ['cassetete', 'quepe', 'distintivo'],
  birosca: ['sobretudo', 'lanterna', 'isqueiro', 'coleteCouro'],
  cassino: ['ternoVerde', 'fedoraVerde', 'radioBolso'],
}

// Objetivos (quests). Cada um abre algo: bairro, rota, nível, recruta ou item. Ordem = trilha principal.
// tipo: visitar (lugar), vencer (rota), comprar (item), entregar (rota de entrega), nivel (rota+nivel), ordem (barra)
export const OBJETIVOS = [
  { id: 'bengala', tipo: 'visitar', alvo: 'paje', abre: { rota: 'onibus' } },
  { id: 'onibus', tipo: 'vencer', alvo: 'onibus', abre: { lugar: 'ultimoGole' } },
  { id: 'boloRoubado', tipo: 'visitar', alvo: 'ultimoGole', abre: { rota: 'becos' } },
  { id: 'carvao', tipo: 'vencer', alvo: 'becos', chefe: 'carvao', abre: { recruta: 'kim', lugar: 'boteco' } },
  { id: 'boteco', tipo: 'entregar', alvo: 'boteco', abre: { bairro: 'feira' } },
  { id: 'cobrador', tipo: 'vencer', alvo: 'feira', chefe: 'cobrador', abre: { lugar: 'radio', rota: 'cais' } },
  { id: 'luvaMichael', tipo: 'vencer', alvo: 'cais', abre: { luva: 'michael', bairro: 'baixada' } },
  { id: 'furaBucho', tipo: 'vencer', alvo: 'porto', chefe: 'furaBucho', abre: { rota: 'ferrovia' } },
  { id: 'luvaAnderson', tipo: 'vencer', alvo: 'ferrovia', abre: { luva: 'anderson', bairro: 'vila' } },
  { id: 'delegacia', tipo: 'visitar', alvo: 'delegacia', abre: { recruta: 'nina', rota: 'conjunto' } },
  { id: 'duarte', tipo: 'vencer', alvo: 'conjunto', chefe: 'duarte', abre: { ordem: 15, rota: 'telhados' } },
  { id: 'ferrugem', tipo: 'vencer', alvo: 'telhados', chefe: 'ferrugem', abre: { bairro: 'morro' } },
  { id: 'zefa', tipo: 'vencer', alvo: 'escadaria', chefe: 'zefa', abre: { rota: 'mina', bairro: 'alto' } },
  { id: 'luvaJason', tipo: 'vencer', alvo: 'mina', abre: { luva: 'jason' } },
  { id: 'livroCaixa', tipo: 'visitar', alvo: 'casaPai', abre: { item: 'livroCaixa', rota: 'portaAco' } },
  { id: 'contador', tipo: 'vencer', alvo: 'portaAco', chefe: 'contador', abre: { bairro: 'laje' } },
  { id: 'luvaAndre', tipo: 'vencer', alvo: 'geleira', chefe: 'retalho', abre: { luva: 'andre', item: 'convite' } },
  { id: 'festa', tipo: 'vencer', alvo: 'festa', chefe: 'rei', final: true },
]

// Recrutas do Gangues: liberados por chefe derrubado (ordem w2 do GDD) e provas opcionais do Pajé (w1).
export const RECRUTAS = {
  trinca: { caminho: 'porradeiro', prova: { rota: 'becos', nivel: 2 }, preco: 40 },
  muro: { caminho: 'paredao', prova: { rota: 'feira', nivel: 2 }, preco: 50 },
  faisca: { caminho: 'mandingueiro', prova: { rota: 'cais', nivel: 2 }, preco: 60 },
  fenda: { caminho: 'duelista', prova: { rota: 'porto', nivel: 2 }, preco: 70 },
  catraca: { caminho: 'paredao', prova: { rota: 'ferrovia', nivel: 3 }, preco: 80 },
  cicatriz: { caminho: 'porradeiro', chefe: 'carvao', preco: 50 },
  marreta: { caminho: 'porradeiro', chefe: 'cobrador', preco: 60 },
  mira: { caminho: 'duelista', chefe: 'furaBucho', preco: 70 },
  navalha: { caminho: 'duelista', chefe: 'ferrugem', preco: 80 },
  ponto: { caminho: 'duelista', chefe: 'zefa', preco: 90 },
  sangue: { caminho: 'porradeiro', chefe: 'contador', preco: 100 },
  troco: { caminho: 'porradeiro', chefe: 'retalho', preco: 110 },
}

// Coleção: álbum com marcos que dão recompensa
export const MARCOS_COLECAO = [
  { id: 'rivais10', tipo: 'rivais', total: 10, premio: { cerveja: 100 } },
  { id: 'rivais25', tipo: 'rivais', total: 25, premio: { notas: 40 } },
  { id: 'rivaisTodos', tipo: 'rivais', total: 'todos', premio: { prata: 5 } },
  { id: 'espolio8', tipo: 'espolio', total: 8, premio: { notas: 20 } },
  { id: 'espolioTodos', tipo: 'espolio', total: 'todos', premio: { prata: 3 } },
  { id: 'recrutas4', tipo: 'recrutas', total: 4, premio: { cerveja: 200 } },
  { id: 'chefesTodos', tipo: 'chefes', total: 'todos', premio: { prata: 5 } },
]
