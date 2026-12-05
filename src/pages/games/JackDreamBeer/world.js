import { ESPOLIO_MASMORRAS, MASMORRAS } from './masmorras.js'
import { ESPOLIO_ALBUM, ROTAS_ALBUM } from './album.js'
// Marelia, 1951: o jogo inteiro nos 7 bairros do LDI Gangues (IDS_CIDADES mantém o nome antigo da API).
// pontos = % da arte 2:3 do bairro; ato sobe quando o Jack chega no bairro.
const P = [[18, 80], [80, 80], [75, 45], [22, 47], [45, 12]]
export const IDS_CIDADES = ['pista', 'feira', 'baixada', 'vila', 'morro', 'alto', 'laje']
export const CIDADES = {
  pista: { ato: 1, cor: '#3ddc97', pontos: [...P, [49, 71]], locais: ['paje', 'onibus', 'boteco', 'ultimoGole', 'alfaiataria', 'balcaoReceitas'] },
  feira: { ato: 1, cor: '#7ee787', pontos: [...P, [49, 72], [49, 37]], locais: ['feira', 'cais', 'oficina', 'penhores', 'radio', 'cervejaria', 'barrilCarvalho'] },
  baixada: { ato: 2, cor: '#18dafb', pontos: P, locais: ['estacao', 'porto', 'barbearia', 'guiche'] },
  vila: { ato: 2, cor: '#ffae32', pontos: P, locais: ['delegacia', 'conjunto', 'torre', 'pensao'] },
  morro: { ato: 3, cor: '#ff8f3c', pontos: P, locais: ['escadaria', 'embarcadouro', 'observatorio', 'capela'] },
  alto: { ato: 3, cor: '#ff6b6b', pontos: P, locais: ['portaAco', 'escritorio'] },
  laje: { ato: 3, cor: '#a855f7', pontos: P, locais: ['clube', 'camarote', 'ilha'] },
}

// espaco: onde o item fica no corpo (um por espaço). Sem espaco = melhoria permanente.
export const ESPACOS = ['arma', 'cabeca', 'casaco', 'acessorio']

export const MEMBROS = {
  jack: { caminho: 'malandro', visual: 'noir', vida: 25, ataque: 5, defesa: 0, velocidade: 'media', cargaMax: 4, sorte: .2 },
  kim: { caminho: 'porradeiro', visual: 'diabo', vida: 34, ataque: 7, defesa: 1, velocidade: 'lenta', cargaMax: 3 },
  nina: { caminho: 'duelista', visual: 'recruta', vida: 24, ataque: 6, defesa: 0, velocidade: 'rapida', cargaMax: 6 },
}

export const ITENS = {
  fermentador: { cidade: 'marelia', moeda: 'cerveja', preco: 24, caminhos: 'livre' },
  mochila: { cidade: 'marelia', moeda: 'cerveja', preco: 30, espaco: 'acessorio', caminhos: 'livre', poder: 1 },
  patua: { cidade: 'marelia', moeda: 'cerveja', preco: 45, espaco: 'acessorio', caminhos: ['malandro', 'mandingueiro'], poder: 1 },
  socoIngles: { cidade: 'marelia', moeda: 'cerveja', preco: 60, espaco: 'arma', caminhos: ['malandro', 'porradeiro'], poder: 1 },
  engradado: { cidade: 'auranis', moeda: 'notas', preco: 8, caminhos: 'livre' },
  capa: { cidade: 'auranis', moeda: 'notas', preco: 10, espaco: 'casaco', caminhos: 'livre', poder: 1 },
  fedora: { cidade: 'auranis', moeda: 'notas', preco: 12, espaco: 'cabeca', caminhos: ['malandro', 'duelista'], poder: 1 },
  guardaChuva: { cidade: 'auranis', moeda: 'notas', preco: 16, espaco: 'arma', caminhos: ['malandro'], poder: 1 },
  sobretudo: { cidade: 'karnazar', moeda: 'escura', preco: 16, espaco: 'casaco', caminhos: ['malandro', 'porradeiro', 'paredao'], poder: 4 },
  lanterna: { cidade: 'karnazar', moeda: 'escura', preco: 18, espaco: 'acessorio', caminhos: ['malandro', 'duelista'], poder: 4 },
  isqueiro: { cidade: 'karnazar', moeda: 'escura', preco: 20, espaco: 'acessorio', caminhos: ['malandro'], poder: 4 },
  dadosViciados: { moeda: 'notas', preco: 40, espaco: 'acessorio', caminhos: ['malandro', 'duelista'], poder: 2 },
  malaFalsa: { moeda: 'notas', preco: 45, espaco: 'acessorio', caminhos: 'livre', poder: 2 },
  navalhaAlfaiate: { moeda: 'notas', preco: 60, espaco: 'arma', caminhos: ['duelista', 'malandro'], poder: 2 },
  jaquetaCouro: { moeda: 'notas', preco: 55, espaco: 'casaco', caminhos: ['porradeiro', 'duelista'], poder: 2 },
  luvasVermelhas: { moeda: 'notas', preco: 70, espaco: 'arma', caminhos: ['porradeiro'], poder: 2 },
  katana: { moeda: 'puroMalte', preco: 22, espaco: 'arma', caminhos: ['duelista'], poder: 3 },
  quepe: { moeda: 'puroMalte', preco: 18, espaco: 'cabeca', caminhos: ['duelista', 'paredao'], poder: 3 },
  distintivo: { moeda: 'puroMalte', preco: 20, espaco: 'acessorio', caminhos: ['duelista', 'paredao'], poder: 3 },
  coleteCouro: { moeda: 'escura', preco: 18, espaco: 'casaco', caminhos: ['porradeiro', 'paredao'], poder: 4 },
  portaEscudo: { moeda: 'escura', preco: 22, espaco: 'arma', caminhos: ['paredao', 'porradeiro'], poder: 4 },
  defumador: { moeda: 'escura', preco: 20, espaco: 'acessorio', caminhos: ['mandingueiro', 'malandro'], poder: 4 },
  ternoVerde: { moeda: 'barril', preco: 10, espaco: 'casaco', caminhos: ['malandro', 'duelista'], poder: 5 },
  fedoraVerde: { moeda: 'barril', preco: 8, espaco: 'cabeca', caminhos: ['malandro', 'duelista'], poder: 5 },
  radioBolso: { moeda: 'barril', preco: 9, espaco: 'acessorio', caminhos: 'livre', poder: 5 },
  chavePista: { espaco: 'acessorio', dono: 'jack', nivelMin: 3, poder: 1, icone: 'patua' },
  brocheBaixada: { espaco: 'cabeca', dono: 'kim', nivelMin: 17, poder: 3, icone: 'fedora' },
  medalhaVila: { espaco: 'acessorio', dono: 'nina', nivelMin: 23, poder: 3, icone: 'distintivo' },
  garrafaBriga: { moeda: 'puroMalte', preco: 15, espaco: 'arma', dono: 'jack', nivelMin: 12, poder: 2, caminhos: 'livre' },
  manoplaCorrente: { moeda: 'puroMalte', preco: 17, espaco: 'arma', dono: 'kim', nivelMin: 12, poder: 2, caminhos: 'livre' },
  cassetete: { moeda: 'puroMalte', preco: 15, espaco: 'arma', dono: 'nina', nivelMin: 12, poder: 2, caminhos: 'livre' },
  baralhoMarcado: { moeda: 'escura', preco: 10, espaco: 'acessorio', dono: 'jack', nivelMin: 20, poder: 3, caminhos: 'livre' },
  jaquetaDiabo: { moeda: 'escura', preco: 12, espaco: 'casaco', dono: 'kim', nivelMin: 20, poder: 3, caminhos: 'livre' },
  capaPolicia: { moeda: 'escura', preco: 10, espaco: 'casaco', dono: 'nina', nivelMin: 20, poder: 3, caminhos: 'livre' },
  fedoraChuva: { moeda: 'barril', preco: 5, espaco: 'cabeca', dono: 'jack', nivelMin: 30, poder: 4, caminhos: 'livre' },
  capuzDiabo: { moeda: 'barril', preco: 6, espaco: 'cabeca', dono: 'kim', nivelMin: 30, poder: 4, caminhos: 'livre' },
  boinaPolicia: { moeda: 'barril', preco: 5, espaco: 'cabeca', dono: 'nina', nivelMin: 30, poder: 4, caminhos: 'livre' },
  sobretudoCinza: { moeda: 'barril', preco: 12, espaco: 'casaco', dono: 'jack', nivelMin: 45, poder: 5, caminhos: 'livre' },
  ferradura: { moeda: 'barril', preco: 10, espaco: 'acessorio', dono: 'kim', nivelMin: 45, poder: 5, caminhos: 'livre' },
  apito: { moeda: 'barril', preco: 10, espaco: 'acessorio', dono: 'nina', nivelMin: 45, poder: 5, caminhos: 'livre' },
}
// poder = degrau do item (1 começo … 5 fim): soma atributo e multiplica o ganho da melhoria
for (const item of Object.values(ITENS)) item.equipamento = !!item.espaco

export const LOJA_CURA = 'ultimoGole'
export const ITENS_CURA = {
  cafe: { moeda: 'cerveja', preco: 3, nivelMin: 1, limite: 10, cura: .25 },
  caldo: { moeda: 'cerveja', preco: 9, nivelMin: 10, limite: 6, cura: .5 },
  ressaca: { moeda: 'escura', preco: 2, nivelMin: 25, limite: 3, cura: 1, reanima: .5 },
}

export const LOJAS = {
  paje: ['fermentador', 'mochila', 'patua', 'socoIngles'],
  [LOJA_CURA]: Object.keys(ITENS_CURA),
  penhores: ['engradado', 'capa', 'fedora', 'guardaChuva', 'dadosViciados', 'malaFalsa'],
  barbearia: ['navalhaAlfaiate', 'jaquetaCouro', 'luvasVermelhas', 'garrafaBriga', 'manoplaCorrente', 'cassetete'],
  delegacia: ['quepe', 'distintivo', 'katana', 'baralhoMarcado', 'jaquetaDiabo', 'capaPolicia'],
  capela: ['sobretudo', 'lanterna', 'isqueiro', 'coleteCouro', 'portaEscudo', 'defumador', 'fedoraChuva', 'capuzDiabo', 'boinaPolicia'],
  escritorio: ['ternoVerde', 'fedoraVerde', 'radioBolso', 'sobretudoCinza', 'ferradura', 'apito'],
}

export const SERVICOS = {
  rotaBoteco: { moeda: 'material', preco: 1 },
  rotaOficina: { moeda: 'material', preco: 1 },
}

export const ROTAS = {
  onibus: { duracao: 36, premio: { cerveja: 16, notas: 1 }, custo: {} },
  boteco: { duracao: 42, premio: { cerveja: 24, notas: 3 }, custo: { cerveja: 4 }, noturna: true },
  cais: { duracao: 45, premio: { notas: 8 }, custo: { cerveja: 6 } },
  remessa: { duracao: 66, premio: { notas: 4, material: 1 }, custo: { notas: 3 } },
  porto: { duracao: 58, premio: { fragmentos: 10, fragmentosChefe: 1 }, custo: { notas: 4 } },
  caisNoite: { duracao: 55, premio: { lente: 1, notas: 5 }, custo: { cerveja: 8 }, noturna: true },
  rotaBoteco: { duracao: 48, premio: { notas: 10, cerveja: 20 }, custo: { cerveja: 6 }, noturna: true },
  rotaOficina: { duracao: 48, premio: { fragmentos: 8, cerveja: 12 }, custo: { notas: 2 } },
  becos: { duracao: 40, premio: { cerveja: 20, notas: 2 }, custo: { cerveja: 5 } },
  ferrovia: { duracao: 50, premio: { notas: 10, fragmentosChefe: 1 }, custo: { cerveja: 8 } },
  telhados: { duracao: 55, premio: { notas: 8, fragmentos: 4, fragmentosChefe: 1 }, custo: { notas: 4 } },
  mina: { duracao: 60, premio: { fragmentos: 12, fragmentosChefe: 1 }, custo: { notas: 5 } },
  geleira: { duracao: 70, premio: { fragmentos: 10, notas: 10, fragmentosChefe: 1 }, custo: { fragmentos: 4 } },
  feira: { duracao: 44, premio: { cerveja: 18, notas: 5 }, custo: { cerveja: 5 } },
  conjunto: { duracao: 52, premio: { notas: 12, fragmentosChefe: 1 }, custo: { notas: 3 } },
  escadaria: { duracao: 58, premio: { notas: 8, fragmentos: 6, fragmentosChefe: 1 }, custo: { notas: 4 } },
  portaAco: { duracao: 64, premio: { notas: 14, fragmentos: 8, fragmentosChefe: 1 }, custo: { fragmentos: 3 } },
  festa: { duracao: 80, premio: { notas: 30, fragmentos: 20 }, custo: { notas: 10, sonho: 1 } },
  ilha: { duracao: 75, premio: {}, custo: { lente: 1, fragmentos: 6 } },
}

export const LOCAIS_DAS_ROTAS = {
  onibus: ['onibus'],
  boteco: ['boteco', 'rotaBoteco'],
  ultimoGole: ['becos'],
  feira: ['feira'],
  cais: ['cais', 'remessa', 'caisNoite'],
  oficina: ['rotaOficina'],
  estacao: ['ferrovia'],
  porto: ['porto'],
  conjunto: ['conjunto'],
  torre: ['telhados'],
  escadaria: ['escadaria'],
  embarcadouro: ['mina'],
  portaAco: ['portaAco'],
  camarote: ['geleira'],
  clube: ['festa'],
  ilha: ['ilha'],
}

// Espólio: o que cada rival deixa cair. Serve para melhorar o equipamento na maleta.
export const ESPOLIOS = ['rabo', 'pelo', 'penaGaivota', 'casca', 'navalha', 'dente', 'penaCorvo', 'escama',
  'asa', 'engrenagem', 'caco', 'penaCinza', 'carvao', 'cristal', 'gelo', 'prata']

export const ESPOLIO_DO_RIVAL = {
  rato: 'rabo', caoFuligem: 'pelo', gatoBeco: 'pelo', gaivota: 'penaGaivota', caranguejoFerrugem: 'casca',
  malandro: 'navalha', punguista: 'navalha', saqueadorTrapiche: 'navalha', lobo: 'dente', loboNevasca: 'dente',
  corvoEscoria: 'penaCorvo', lagartoBrasa: 'escama', morcegoVapor: 'asa', foguista: 'carvao',
  andarilhoFerro: 'engrenagem', espantalhoTrilhos: 'pelo', gargula: 'caco', ladraoTelhado: 'penaCinza',
  toupeira: 'cristal', mineiro: 'carvao', espectroNeve: 'gelo',
  guardaMargem: 'navalha', capanga: 'navalha', vigia: 'casca', contrabandista: 'engrenagem', sentinela: 'engrenagem',
  custodioTorre: 'caco', kronos: 'prata', agiota: 'navalha', guardaFreio: 'engrenagem', corujao: 'penaCinza',
  golemCarvao: 'cristal', rainhaGeada: 'gelo',
  carvao: 'carvao', cobrador: 'navalha', michael: 'casca', furaBucho: 'dente', anderson: 'engrenagem', duarte: 'prata',
  ferrugem: 'engrenagem', zefa: 'dente', jason: 'cristal', contador: 'prata', retalho: 'pelo', brock: 'dente', rei: 'prata',
  policial: 'navalha',
  }

// Melhoria do equipamento (+1 a +5): notas + espólio do espaço; o +5 pede prata.
export const MELHORIA_MAX = 10
// Receita por espaço em 3 degraus: comum (rotas do começo), médio (meio da trilha) e raro (+6 em diante, fim do jogo)
export const RECEITA = {
  arma: ['navalha', 'carvao', 'engrenagem'], casaco: ['pelo', 'dente', 'gelo'],
  cabeca: ['penaGaivota', 'penaCorvo', 'penaCinza'], acessorio: ['casca', 'dente', 'cristal'],
}
// Curva ~×1,45 por nível: cada +1 pede mais farm que o anterior; do +4 entra prata.
export function custoMelhoria(id, nivel) {
  const [comum, medio, raro] = RECEITA[ITENS[id].espaco]
  const custo = { notas: Math.round(20 * 1.45 ** nivel), [comum]: Math.round(6 * 1.4 ** nivel) }
  if (nivel >= 2) custo[medio] = Math.round(3 * 1.4 ** nivel)
  if (nivel >= 6) custo[raro] = Math.round(2 * 1.4 ** (nivel - 4))
  if (nivel >= 4) custo.prata = nivel - 2
  return custo
}

// Onde cada objetivo da trilha acontece (destaque no mapa e foto na pasta do caso)
export const LOCAL_DA_TAREFA = {
  balcaoReceitas: 'balcaoReceitas',
  bengala: 'paje', onibus: 'onibus', becos: 'ultimoGole', boteco: 'boteco', feira: 'feira', sinal: 'oficina',
  cais: 'cais', porto: 'porto', ferrovia: 'estacao', delegacia: 'delegacia', conjunto: 'conjunto', telhados: 'torre',
  escadaria: 'escadaria', mina: 'embarcadouro', livroCaixa: 'escritorio', portaAco: 'portaAco', geleira: 'camarote',
  festa: 'clube', remessa: 'cais', caisNoite: 'cais', observatorio: 'observatorio', ilha: 'ilha',
}

Object.assign(ROTAS, MASMORRAS, ROTAS_ALBUM)
for (const [id, { local }] of Object.entries({ ...MASMORRAS, ...ROTAS_ALBUM })) {
  LOCAIS_DAS_ROTAS[local] = [...(LOCAIS_DAS_ROTAS[local] ?? []), id]
}
Object.assign(ESPOLIO_DO_RIVAL, ESPOLIO_MASMORRAS, ESPOLIO_ALBUM)
