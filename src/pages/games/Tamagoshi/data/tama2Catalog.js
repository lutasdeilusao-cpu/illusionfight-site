import sheetKroniki from '../arte/tama-kronik-6x.webp'
import sheetNinka from '../arte/tama-ninka-6x.webp'
import sheetKroum from '../arte/tama-kroum-6x.webp'
import sheetDraken from '../arte/tama-draken-6x.webp'
import sheetKaiser from '../arte/tama-kaiser-6x.webp'
import sheetLenna from '../arte/tama-lenna-6x.webp'
import sheetYawaru from '../arte/tama-yawaru-6x.webp'
import sheetAlion from '../arte/tama-alion-6x.webp'
import sheetIndye from '../arte/tama-indye-6x.webp'
import sheetPopystar from '../arte/tama-popystar-6x.webp'

import animKroniki from '../arte/tama-kronik-anim.webp'
import animNinka from '../arte/tama-ninka-anim.webp'
import animKroum from '../arte/tama-kroum-anim.webp'
import animDraken from '../arte/tama-draken-anim.webp'
import animKaiser from '../arte/tama-kaiser-anim.webp'
import animLenna from '../arte/tama-lenna-anim.webp'
import animYawaru from '../arte/tama-yawaru-anim.webp'
import animAlion from '../arte/tama-alion-anim.webp'
import animIndye from '../arte/tama-indye-anim.webp'
import animPopystar from '../arte/tama-popystar-anim.webp'

import { PERSONALIDADES } from './personalidades'
import { FALAS_CRIATURA as FALAS_PT } from './falas-criatura-pt'

// Grade 3x2 dos spritesheets 6x (background-size: 300% 200%)
export const REACOES_GRID = {
  feliz:     { col: 0, row: 0, label: 'Feliz',     emoji: '😊', pos: '0% 0%' },
  comendo:   { col: 1, row: 0, label: 'Comendo',   emoji: '🍖', pos: '50% 0%' },
  brincando: { col: 2, row: 0, label: 'Brincando', emoji: '🎮', pos: '100% 0%' },
  banho:     { col: 0, row: 1, label: 'Banho',     emoji: '🛁', pos: '0% 100%' },
  sono:      { col: 1, row: 1, label: 'Sono',      emoji: '💤', pos: '50% 100%' },
  fome:      { col: 2, row: 1, label: 'Carente',   emoji: '🥺', pos: '100% 100%' },
}

export const TAMA2_CRIATURAS = [
  {
    id: 1,
    slug: 'kroniki',
    nome: 'Kroniki',
    tipo: 'AGRESSIVO',
    raridade: 'Raro',
    emoji: '⏰',
    cor: '#EF4444',
    sheet: sheetKroniki,
    animSheet: animKroniki,
    tagline: 'Impaciente, briguento e viciado em pontualidade.',
    carinhoFalas: [
      'Ei! Tira a mão... tá, mais um pouquinho vai.',
      'Não conta pra ninguém que eu gostei disso.',
      'Hmph. Até que você não faz carinho tão mal.',
    ],
    cutucarFalas: [
      'EI! Tá querendo arrumar confusão, humano?!',
      'Me cutuca de novo e eu atraso teu despertador!',
    ],
  },
  {
    id: 2,
    slug: 'ninka',
    nome: 'Ninka',
    tipo: 'INDEPENDENTE',
    raridade: 'Raro',
    emoji: '🐉',
    cor: '#8B5CF6',
    sheet: sheetNinka,
    animSheet: animNinka,
    tagline: 'Estrategista silenciosa com charme misterioso.',
    carinhoFalas: [
      'Interessante. Seu nível de afeto é aceitável.',
      'Continue. Isso reduz meu estresse tático.',
      'Você tem mãos quentes. Aprovado.',
    ],
    cutucarFalas: [
      'Reflexos testados. Você quase perdeu o dedo.',
      'Precisava cutucar? Eu já estava te observando.',
    ],
  },
  {
    id: 3,
    slug: 'kroum',
    nome: 'Kroum',
    tipo: 'AGRESSIVO',
    raridade: 'Raro',
    emoji: '👹',
    cor: '#DC2626',
    sheet: sheetKroum,
    animSheet: animKroum,
    tagline: 'Casca grossa por fora, manteiga derretida por dentro.',
    carinhoFalas: [
      'EU SOU TEMÍVEL! ...ai, atrás da orelha não, que eu derreto.',
      'Beleza, você ganhou pontos comigo hoje.',
      'Tá bom, tá bom, eu gosto de você também.',
    ],
    cutucarFalas: [
      'ROAR! ...viu? Tomei susto não, só tô treinando!',
      'Cutuca mais uma vez pra ver minha cara de bravo!',
    ],
  },
  {
    id: 4,
    slug: 'draken',
    nome: 'Draken',
    tipo: 'CARENTE',
    raridade: 'Comum',
    emoji: '👻',
    cor: '#EC4899',
    sheet: sheetDraken,
    animSheet: animDraken,
    tagline: 'Dramático, apegado e apaixonado por atenção.',
    carinhoFalas: [
      'Aaaah, eu sabia que você me amava!!',
      'Não para nunca mais, por favorzinho!',
      'Meu coraçãozinho até brilhou agora!',
    ],
    cutucarFalas: [
      'Ai! Isso foi carinho ou você tá me provocando?',
      'Hehe, faz cócegas! Faz de novo!',
    ],
  },
  {
    id: 5,
    slug: 'kaiser',
    nome: 'Kaiser',
    tipo: 'CARENTE',
    raridade: 'Incomum',
    emoji: '💧',
    cor: '#0EA5E9',
    sheet: sheetKaiser,
    animSheet: animKaiser,
    tagline: 'Sensível, leal e sempre de olho no seu humor.',
    carinhoFalas: [
      'Tava precisando tanto desse cafuné...',
      'Quando você tá aqui o dia fica mais leve.',
      'Obrigado por lembrar de mim hoje!',
    ],
    cutucarFalas: [
      'Ui! Que susto! Achei que era uma gota fria!',
      'Haha, tá querendo brincar comigo, né?',
    ],
  },
  {
    id: 6,
    slug: 'lenna',
    nome: 'Lenna',
    tipo: 'CARENTE',
    raridade: 'Raro',
    emoji: '📡',
    cor: '#F43F5E',
    sheet: sheetLenna,
    animSheet: animLenna,
    tagline: 'Conectada em tudo, tagarela e cheia de carinho.',
    carinhoFalas: [
      'Sinal de amor recebido em 100%! ❤️',
      'Você é meu humano favorito do universo!',
      'Tô salvando esse carinho na minha memória!',
    ],
    cutucarFalas: [
      'Bip-bop! Detectei dedo curioso!',
      'Ei! Minha antena faz cócegas!',
    ],
  },
  {
    id: 7,
    slug: 'yawaru',
    nome: 'Yawaru',
    tipo: 'FILOSOFO',
    raridade: 'Épico',
    emoji: '🎨',
    cor: '#10B981',
    sheet: sheetYawaru,
    animSheet: animYawaru,
    tagline: 'Artista sonhador que vê poesia em cada biscoito.',
    carinhoFalas: [
      'O afeto é a tinta mais rara da existência.',
      'Sinto que hoje vou pintar uma obra-prima.',
      'Que gesto gentil. O universo agradece.',
    ],
    cutucarFalas: [
      'Uma interrupção súbita... mas cheia de ritmo!',
      'Você está testando a física das cócegas?',
    ],
  },
  {
    id: 8,
    slug: 'alion',
    nome: 'Alion',
    tipo: 'FOFO',
    raridade: 'Lendário',
    emoji: '🦁',
    cor: '#F59E0B',
    sheet: sheetAlion,
    animSheet: animAlion,
    tagline: 'Energia pura, corajoso e transforma tudo em festa.',
    carinhoFalas: [
      'EBA!! CARINHO DE CAMPEÃO!!',
      'Tô me sentindo invencível com esse cafuné!',
      'Você é o melhor parceiro do mundo!!',
    ],
    cutucarFalas: [
      'HAHAHA! Pega-pega! Agora é minha vez!',
      'Cócegas não valem, eu tô rindo muito!',
    ],
  },
  {
    id: 9,
    slug: 'indye',
    nome: 'Indye',
    tipo: 'COMICO',
    raridade: 'Comum',
    emoji: '🔥',
    cor: '#F97316',
    sheet: sheetIndye,
    animSheet: animIndye,
    tagline: 'Espoleta, engraçado e sempre com uma ideia maluca.',
    carinhoFalas: [
      'Ôpa! Cafuné grátis? Aceito dois!',
      'Assim eu fico mal acostumado, hein!',
      'Boa! Agora só falta um lanchinho pra fechar o combo.',
    ],
    cutucarFalas: [
      'Ei! Não aperta o botão do turbo não!',
      'Hahaha, se eu explodir de rir a culpa é sua!',
    ],
  },
  {
    id: 10,
    slug: 'popystar',
    nome: 'Popystar',
    tipo: 'FOFO',
    raridade: 'Incomum',
    emoji: '⭐',
    cor: '#D946EF',
    sheet: sheetPopystar,
    animSheet: animPopystar,
    tagline: 'Estrela pop do santuário, brilhante e super falante.',
    carinhoFalas: [
      'Fãs amam, eu amo, todo mundo brilha! ✨',
      'Awn, você sabe exatamente como tratar uma estrela!',
      'Selfie mental desse momento perfeito!',
    ],
    cutucarFalas: [
      'Ei! Cuidado com o penteado da celebridade!',
      'Hehe, quer um autógrafo? Faz mais carinho primeiro!',
    ],
  },
]

export function getCriaturaById(id) {
  return TAMA2_CRIATURAS.find((c) => c.id === id) || TAMA2_CRIATURAS[0]
}

const BANTER_TEMPLATES = [
  (a, b) => `${b}, você viu onde o humano escondeu os biscoitos?`,
  (a, b) => `Ei ${b}, aposta quanto que eu ganho carinho primeiro?`,
  (a, b) => `${b}, hoje o santuário tá mó aconchegante, né?`,
  (a, b) => `Psst, ${b}... faz cara de fofo quando o humano olhar!`,
  (a, b) => `${b}, se a gente dormir junto, o sono passa mais rápido!`,
  (a, b) => `Ô ${b}, você também acha que a gente manda aqui?`,
  (a, b) => `${b}! Vamos brincar depois do lanche!`,
]

export function gerarFalaContextual(criaturaId, evento = 'conversa') {
  const c = getCriaturaById(criaturaId)
  if (evento === 'carinho') {
    return c.carinhoFalas[Math.floor(Math.random() * c.carinhoFalas.length)]
  }
  if (evento === 'cutucar') {
    return c.cutucarFalas[Math.floor(Math.random() * c.cutucarFalas.length)]
  }

  const falasLegacy = FALAS_PT[criaturaId]
  const mapChave = {
    alimentar: 'alimentar',
    brincar: 'brincar',
    banho: 'banho',
    sono: 'dormir',
    fome: 'fome',
    critico: 'critico',
    conversa: 'boasVindas',
  }
  const chave = mapChave[evento] || 'boasVindas'
  if (falasLegacy?.[chave]?.length) {
    const arr = falasLegacy[chave]
    return arr[Math.floor(Math.random() * arr.length)]
  }

  const pers = PERSONALIDADES[c.tipo]
  if (pers?.notificacoes?.[chave]) {
    return pers.notificacoes[chave].replace(/^"|"$/g, '')
  }

  const extras = {
    alimentar: 'Nham nham! Tava uma delícia!',
    brincar: 'Isso foi demais! Vamos de novo!',
    banho: 'Cheirosinho e brilhando! ✨',
    sono: 'Zzz... bons sonhos no santuário...',
    fome: 'Minha barriga tá fazendo barulho... 🥺',
    conversa: `Oi! Que bom passar esse tempo com você!`,
  }
  return extras[evento] || extras.conversa
}

export function gerarBanterEntrePets(petA, petB) {
  const cA = getCriaturaById(petA.criaturaId)
  const cB = getCriaturaById(petB.criaturaId)
  const tpl = BANTER_TEMPLATES[Math.floor(Math.random() * BANTER_TEMPLATES.length)]
  return tpl(cA.nome, cB.nome)
}
