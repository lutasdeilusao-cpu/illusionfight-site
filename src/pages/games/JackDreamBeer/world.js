export const IDS_CIDADES = ['marelia', 'auranis', 'karnazar']

export const CIDADES = {
  marelia: {
    pontos: [[78, 255], [191, 187], [303, 256], [309, 119], [430, 186]],
    locais: ['paje', 'onibus', 'boteco', 'oficina', 'estacao'],
  },
  auranis: {
    pontos: [[100, 241], [246, 158], [403, 222]],
    locais: ['cais', 'guiche', 'torre'],
  },
  karnazar: {
    pontos: [[85, 245], [207, 149], [335, 248], [439, 142]],
    locais: ['porto', 'observatorio', 'embarcadouro', 'ilha'],
  },
}

export const ITENS = {
  fermentador: { cidade: 'marelia', moeda: 'cerveja', preco: 24 },
  mochila: { cidade: 'marelia', moeda: 'cerveja', preco: 30 },
  engradado: { cidade: 'auranis', moeda: 'notas', preco: 8 },
  sobretudo: { cidade: 'karnazar', moeda: 'fragmentos', preco: 10 },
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
