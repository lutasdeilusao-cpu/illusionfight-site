export const IDS_CIDADES = ['marelia', 'auranis', 'karnazar']

export const CIDADES = {
  marelia: {
    pontos: [[16, 83], [82, 83], [72, 44], [21, 47], [40, 11]],
    locais: ['paje', 'onibus', 'boteco', 'oficina', 'estacao'],
  },
  auranis: {
    pontos: [[24, 77], [53, 42], [89, 14]],
    locais: ['cais', 'guiche', 'torre'],
  },
  karnazar: {
    pontos: [[17, 75], [22, 8], [82, 73], [80, 11]],
    locais: ['porto', 'observatorio', 'embarcadouro', 'ilha'],
  },
}

// espaco: onde o item fica no corpo (um por espaço). Sem espaco = melhoria permanente.
export const ESPACOS = ['arma', 'cabeca', 'casaco', 'acessorio']

export const ITENS = {
  fermentador: { cidade: 'marelia', moeda: 'cerveja', preco: 24 },
  mochila: { cidade: 'marelia', moeda: 'cerveja', preco: 30, espaco: 'acessorio' },
  patua: { cidade: 'marelia', moeda: 'cerveja', preco: 45, espaco: 'acessorio' },
  socoIngles: { cidade: 'marelia', moeda: 'cerveja', preco: 60, espaco: 'arma' },
  engradado: { cidade: 'auranis', moeda: 'notas', preco: 8 },
  capa: { cidade: 'auranis', moeda: 'notas', preco: 10, espaco: 'casaco' },
  fedora: { cidade: 'auranis', moeda: 'notas', preco: 12, espaco: 'cabeca' },
  guardaChuva: { cidade: 'auranis', moeda: 'notas', preco: 16, espaco: 'arma' },
  sobretudo: { cidade: 'karnazar', moeda: 'fragmentos', preco: 10, espaco: 'casaco' },
  lanterna: { cidade: 'karnazar', moeda: 'fragmentos', preco: 12, espaco: 'acessorio' },
  isqueiro: { cidade: 'karnazar', moeda: 'fragmentos', preco: 14, espaco: 'acessorio' },
}
for (const item of Object.values(ITENS)) item.equipamento = !!item.espaco

export const LOJAS = {
  paje: ['fermentador', 'mochila', 'patua', 'socoIngles'],
  guiche: ['engradado', 'capa', 'fedora', 'guardaChuva'],
  porto: ['sobretudo', 'lanterna', 'isqueiro'],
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
