export const IDS_CIDADES = ['marelia', 'auranis', 'karnazar']

export const CIDADES = {
  marelia: {
    pontos: [[79, 278], [166, 166], [300, 274], [308, 148], [432, 146]],
    locais: ['paje', 'onibus', 'boteco', 'oficina', 'estacao'],
  },
  auranis: {
    pontos: [[112, 241], [254, 162], [457, 216]],
    locais: ['cais', 'guiche', 'torre'],
  },
  karnazar: {
    pontos: [[118, 251], [194, 91], [372, 247], [429, 102]],
    locais: ['porto', 'observatorio', 'embarcadouro', 'ilha'],
  },
}

export const ITENS = {
  fermentador: { cidade: 'marelia', moeda: 'cerveja', preco: 24 },
  mochila: { cidade: 'marelia', moeda: 'cerveja', preco: 30, equipamento: true },
  engradado: { cidade: 'auranis', moeda: 'notas', preco: 8, equipamento: true },
  sobretudo: { cidade: 'karnazar', moeda: 'fragmentos', preco: 10, equipamento: true },
}

export const LOJAS = {
  paje: ['fermentador', 'mochila'],
  guiche: ['engradado'],
  porto: ['sobretudo'],
}

export const SERVICOS = {
  rotaBoteco: { moeda: 'material', preco: 1 },
  rotaOficina: { moeda: 'material', preco: 1 },
}

export const ROTAS = {
  onibus: { duracao: 36, premio: { cerveja: 16 }, custo: {} },
  boteco: { duracao: 42, premio: { cerveja: 24, notas: 3 }, custo: { cerveja: 4 }, noturna: true },
  cais: { duracao: 45, premio: { notas: 8 }, custo: { cerveja: 6 } },
  remessa: { duracao: 66, premio: { notas: 4, material: 1 }, custo: { notas: 3 } },
  porto: { duracao: 58, premio: { fragmentos: 10 }, custo: { notas: 4 } },
  caisNoite: { duracao: 55, premio: { lente: 1, notas: 5 }, custo: { cerveja: 8 }, noturna: true },
  rotaBoteco: { duracao: 48, premio: { notas: 10, cerveja: 20 }, custo: { cerveja: 6 }, noturna: true },
  rotaOficina: { duracao: 48, premio: { fragmentos: 8, cerveja: 12 }, custo: { notas: 2 } },
  ilha: { duracao: 75, premio: {}, custo: { lente: 1, fragmentos: 6 } },
}

export const LOCAIS_DAS_ROTAS = {
  onibus: ['onibus'],
  boteco: ['boteco', 'rotaBoteco'],
  oficina: ['rotaOficina'],
  cais: ['cais', 'remessa', 'caisNoite'],
  porto: ['porto'],
  ilha: ['ilha'],
}
