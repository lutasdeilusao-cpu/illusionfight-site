// Catálogo da LDI Store (/ldi-store). Plano e regras: docs/agentes/LOJA_LDI.md.
//
// • Os jogos da LDI (Tama e Lendas) moram aqui, com a arte do próprio repositório.
// • Os jogos dos parceiros nascem no Supabase (tabela store_jogos, campo `dados`
//   com o mesmo formato de um item daqui) e entram na vitrine quando o admin publica.
// • EXEMPLOS_INDIE: 8 jogos indie de verdade, só pra ver a vitrine cheia no branch
//   de revisão. NÃO estão à venda: a tela marca cada um como exemplo, o botão de
//   compra fica travado e a mídia é só o trailer oficial embutido do YouTube (e as
//   miniaturas do próprio vídeo). Antes de publicar a loja, saem todos (ou viram
//   jogos de parceiros com permissão). Ver LOJA_LDI.md, "Exemplos de vitrine".
//
// Formato de um jogo:
//   slug, nome, estudio, pais, origem ('ldi' | 'parceiro' | 'exemplo'),
//   youtube (id do vídeo ou link inteiro, ver idDoYoutube), capa (16:9), capaAlta (3:4, opcional),
//   logo (opcional, por cima da capa), galeria [urls], generos [ids], plataformas [ids],
//   modos [ids], idiomas [pt|en|es], preco (centavos, 0 = grátis), desconto (%),
//   situacao ('disponivel' | 'em_breve' | 'acesso_antecipado'), lancamento ('AAAA-MM-DD' | 'AAAA'),
//   classificacao ('L' | '10' | '12' | '14' | '16'), jogarNoSite (rota), precoNoJogo (texto),
//   demo ({ rota } no portal, só jogos da LDI | { r2: 'pasta' } build WebGL do parceiro no domínio isolado),
//   promoAte (ISO, fim da oferta), destaque (bool), textos { pt|en|es: { tagline, sobre: [parágrafos], recursos: [itens] } }

import tamaHero from '../../assets/images/games/consoles/ldi-tama/hero.webp'
import tamaCapa from '../../assets/images/games/consoles/ldi-tama/capa.webp'
import tamaPets from '../../assets/images/games/consoles/ldi-tama/pets.webp'
import tamaEntregador from '../../assets/images/games/consoles/ldi-tama/emprego-entregador.webp'
import tamaGarcom from '../../assets/images/games/consoles/ldi-tama/emprego-garcom.webp'
import tamaLavajato from '../../assets/images/games/consoles/ldi-tama/emprego-lavajato.webp'
import lendasFundo from '../games/LDI/assets/ui/titulo-fundo.webp'
import lendasLogoPt from '../games/LDI/assets/ui/logo-pt.webp'
import lendasLogoEn from '../games/LDI/assets/ui/logo-en.webp'
import lendasLogoEs from '../games/LDI/assets/ui/logo-es.webp'
import lendasVeia from '../games/LDI/arte/1.veia-2b.webp'
import lendasMergulho from '../games/LDI/arte/1.2-2.webp'
import lendasRingue from '../games/LDI/arte/1.4t-2.webp'
import lendasLona from '../games/LDI/arte/2.lona.2c-2.webp'
import lendasInvestiga from '../games/LDI/arte/3.2_investiga-1b.webp'
import lendasBriga from '../games/LDI/arte/4.1d-briga-1b.webp'

export const GENEROS = ['aventura', 'acao', 'luta', 'tiro', 'narrativo', 'puzzle', 'estrategia', 'aconchegante', 'plataforma', 'simulacao', 'roguelite', 'exploracao', 'ritmo']
// Curadoria com poucas vagas por gênero (pedido do Isaias: "5 jogos de tiro,
// 5 de luta"). A página "Envie seu jogo" mostra as vagas que sobram.
export const VAGAS_POR_GENERO = 5
export const PLATAFORMAS = ['web', 'windows', 'mac', 'linux', 'android', 'ios', 'switch']
export const MODOS = ['solo', 'coop', 'online']

const thumbs = (id) => ({
  capa: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
  galeria: [`https://i.ytimg.com/vi/${id}/hq1.jpg`, `https://i.ytimg.com/vi/${id}/hq2.jpg`, `https://i.ytimg.com/vi/${id}/hq3.jpg`],
})

const LENDAS_LOGO = { pt: lendasLogoPt, en: lendasLogoEn, es: lendasLogoEs }

export const JOGOS_LDI = [
  {
    slug: 'ldi-tama',
    nome: 'LDI Tama',
    estudio: 'LDI',
    pais: 'BR',
    origem: 'ldi',
    youtube: 'V9zH2WJ6Tfo',
    capa: tamaHero,
    capaAlta: tamaCapa,
    capaTemLogo: true,
    galeria: [tamaHero, tamaPets, tamaEntregador, tamaGarcom, tamaLavajato],
    generos: ['simulacao', 'aconchegante'],
    plataformas: ['web', 'switch', 'windows', 'android', 'ios'],
    modos: ['solo'],
    idiomas: ['pt', 'en', 'es'],
    preco: null,
    situacao: 'em_breve',
    lancamento: '2027-02',
    classificacao: 'L',
    jogarNoSite: '/jogar/tama',
    // Demo no navegador: a da LDI roda no próprio portal; a de parceiro, no domínio isolado (ver loja.js, urlDaDemo).
    demo: { rota: '/jogar/tama' },
    destaque: true,
    textos: {
      pt: {
        tagline: 'Você rala nos bicos. Seu pet vive como rei.',
        sobre: [
          'Choque um ovo, adote um dos dez encrenqueiros do Santuário e encare a vida adulta por ele. Entrega no trânsito, bandeja no restaurante, faxina, obra, lava-rápido, caixa de mercado e até dancinha fantasiado de mascote.',
          'Cada moeda suada vira mimo: casa decorada, comida boa e férias em Paris. Cada pet tem personalidade, falas próprias e uma vida inteira pela frente, do ovo ao velhinho, até começar uma nova geração.',
        ],
        recursos: ['30 minigames com três dificuldades', '10 lugares para explorar', '5 cômodos para decorar', '121 conquistas', '26 músicas originais na Rádio Nina'],
      },
      en: {
        tagline: 'You work odd jobs. Your pet lives like royalty.',
        sobre: [
          "Hatch an egg, adopt one of the Sanctuary's ten troublemakers and face adult life on their behalf. Deliveries through traffic, trays at the restaurant, cleaning, construction, car wash, checkout and even dancing in a mascot suit.",
          'Every hard-earned coin becomes a treat: a decorated home, good food and a holiday in Paris. Every pet has a personality, its own lines and a whole life ahead, from egg to old age, until a new generation begins.',
        ],
        recursos: ['30 minigames with three difficulties', '10 places to explore', '5 rooms to decorate', '121 achievements', '26 original songs on Radio Nina'],
      },
      es: {
        tagline: 'Tú trabajas en changas. Tu mascota vive como reina.',
        sobre: [
          'Eclosiona un huevo, adopta a uno de los diez traviesos del Santuario y enfrenta la vida adulta por él. Repartos en pleno tráfico, bandejas en el restaurante, limpieza, obra, autolavado, caja del súper y hasta bailar disfrazado de mascota.',
          'Cada moneda sudada se vuelve un mimo: casa decorada, buena comida y vacaciones en París. Cada mascota tiene personalidad, frases propias y toda una vida por delante, del huevo a la vejez, hasta empezar una nueva generación.',
        ],
        recursos: ['30 minijuegos con tres dificultades', '10 lugares para explorar', '5 habitaciones para decorar', '121 logros', '26 canciones originales en Radio Nina'],
      },
    },
  },
  {
    slug: 'ldi-lendas',
    nome: 'LDI Lendas',
    nomes: { pt: 'LDI Lendas', en: 'IF Legends', es: 'LDI Leyendas' },
    estudio: 'LDI',
    pais: 'BR',
    origem: 'ldi',
    youtube: null,
    capa: lendasVeia,
    capaAlta: lendasFundo,
    logo: LENDAS_LOGO,
    galeria: [lendasVeia, lendasMergulho, lendasRingue, lendasLona, lendasInvestiga, lendasBriga],
    generos: ['narrativo', 'aventura', 'ritmo', 'puzzle'],
    plataformas: ['web', 'android'],
    modos: ['solo'],
    idiomas: ['pt', 'en', 'es'],
    preco: 0,
    precoNoJogo: 1999,
    situacao: 'disponivel',
    lancamento: '2026',
    classificacao: '12',
    jogarNoSite: '/games/ldi',
    demo: { rota: '/games/ldi' },
    destaque: true,
    textos: {
      pt: {
        tagline: 'Uma graphic novel interativa onde cada escolha vira quadro.',
        sobre: [
          'Você acorda numa cidade de neon e descobre que tem uma Veia: um jeito só seu de ler o mundo. Fio Solto invade sistemas, Lona aguenta pancada, Faro investiga, Caô convence e Estática escuta o que ninguém ouve.',
          'Cada Veia é quase um jogo inteiro, com cenas, rivais, jogos e finais próprios. A história vira página como revista, as investigações são point and click e as lutas são duelos de ritmo.',
        ],
        recursos: ['5 Veias, cada uma com seus finais', 'Duelos de ritmo contra mais de 30 rivais', 'Investigações point and click', 'Começa grátis; jogo completo dentro do jogo'],
      },
      en: {
        tagline: 'An interactive graphic novel where every choice becomes a panel.',
        sobre: [
          'You wake up in a neon city and find out you have a Vein: your own way of reading the world. Loose Wire hacks systems, Canvas takes the hits, Nose investigates, Hustle talks people around and Static hears what nobody else can.',
          'Each Vein is almost a whole game, with its own scenes, rivals, games and endings. The story turns pages like a comic, investigations are point and click and fights are rhythm duels.',
        ],
        recursos: ['5 Veins, each with its own endings', 'Rhythm duels against 30+ rivals', 'Point and click investigations', 'Free to start; full game inside the game'],
      },
      es: {
        tagline: 'Una novela gráfica interactiva donde cada elección se vuelve viñeta.',
        sobre: [
          'Despiertas en una ciudad de neón y descubres que tienes una Vena: tu forma propia de leer el mundo. Cable Suelto hackea sistemas, Lona aguanta golpes, Olfato investiga, Labia convence y Estática escucha lo que nadie oye.',
          'Cada Vena es casi un juego entero, con escenas, rivales, juegos y finales propios. La historia pasa páginas como una revista, las investigaciones son point and click y las peleas son duelos de ritmo.',
        ],
        recursos: ['5 Venas, cada una con sus finales', 'Duelos de ritmo contra más de 30 rivales', 'Investigaciones point and click', 'Empieza gratis; juego completo dentro del juego'],
      },
    },
  },
]

// Trailers oficiais (canal do estúdio, da plataforma ou da vitrine que lançou o vídeo),
// conferidos pelo oEmbed do YouTube em 20/12/2026. Preço aqui é ilustrativo.
const ex = (base) => ({ origem: 'exemplo', exemplo: true, idiomas: ['en'], modos: ['solo'], ...thumbs(base.youtube), ...base })

export const EXEMPLOS_INDIE = [
  ex({
    slug: 'exemplo-a-short-hike', nome: 'A Short Hike', estudio: 'adamgryu', pais: 'CA', youtube: 'usBVx4J4CUM',
    generos: ['aventura', 'exploracao', 'aconchegante'], plataformas: ['windows', 'mac', 'linux', 'switch'],
    preco: 2799, desconto: 40, promoAte: '2026-12-31T23:59:00-03:00', situacao: 'disponivel', lancamento: '2019', classificacao: 'L', destaque: true,
    textos: {
      pt: { tagline: 'Suba até o pico de uma ilha e aproveite cada desvio.', sobre: ['Uma caminhada curtinha por um parque nacional, com pássaros falantes, pescaria e voo planado. Feito por uma pessoa só.'] },
      en: { tagline: 'Hike to the peak of an island and enjoy every detour.', sobre: ['A little hike through a provincial park, with chatty birds, fishing and gliding. Made by one person.'] },
      es: { tagline: 'Sube a la cima de una isla y disfruta cada desvío.', sobre: ['Una caminata corta por un parque natural, con pájaros parlanchines, pesca y planeo. Hecho por una sola persona.'] },
    },
  }),
  ex({
    slug: 'exemplo-dandara', nome: 'Dandara', estudio: 'Long Hat House', pais: 'BR', youtube: 'fhM5HMwsa0g',
    generos: ['acao', 'plataforma', 'exploracao'], plataformas: ['windows', 'mac', 'linux', 'android', 'ios', 'switch'], idiomas: ['pt', 'en', 'es'],
    preco: 4499, situacao: 'disponivel', lancamento: '2018', classificacao: '10', destaque: true,
    textos: {
      pt: { tagline: 'Um metroidvania brasileiro onde você pula de parede em parede.', sobre: ['Dandara salta entre chão, teto e paredes para libertar um mundo oprimido. Feito em Belo Horizonte.'] },
      en: { tagline: 'A Brazilian metroidvania where you leap from wall to wall.', sobre: ['Dandara jumps between floors, ceilings and walls to free an oppressed world. Made in Belo Horizonte, Brazil.'] },
      es: { tagline: 'Un metroidvania brasileño donde saltas de pared en pared.', sobre: ['Dandara salta entre suelo, techo y paredes para liberar un mundo oprimido. Hecho en Belo Horizonte, Brasil.'] },
    },
  }),
  ex({
    slug: 'exemplo-unpacking', nome: 'Unpacking', estudio: 'Witch Beam', pais: 'AU', youtube: 'G__jj-_0Vlg',
    generos: ['puzzle', 'aconchegante', 'narrativo'], plataformas: ['windows', 'mac', 'linux', 'android', 'ios', 'switch'], idiomas: ['pt', 'en', 'es'],
    preco: 3699, situacao: 'disponivel', lancamento: '2021', classificacao: 'L',
    textos: {
      pt: { tagline: 'Conte uma vida inteira só tirando coisas das caixas.', sobre: ['Um quebra-cabeça zen sobre mudanças: cada caixa aberta revela um pedaço da história de alguém.'] },
      en: { tagline: "Tell a whole life story just by unpacking boxes.", sobre: ["A zen puzzle about moving house: every box you open reveals a piece of someone's story."] },
      es: { tagline: 'Cuenta una vida entera solo sacando cosas de las cajas.', sobre: ['Un rompecabezas zen sobre mudanzas: cada caja abierta revela un pedazo de la historia de alguien.'] },
    },
  }),
  ex({
    slug: 'exemplo-venba', nome: 'Venba', estudio: 'Visai Games', pais: 'CA', youtube: 'A6Lk7TJKTWs',
    generos: ['narrativo', 'puzzle', 'aconchegante'], plataformas: ['windows', 'switch'],
    preco: 3699, desconto: 25, promoAte: '2026-12-27T23:59:00-03:00', situacao: 'disponivel', lancamento: '2023', classificacao: '10',
    textos: {
      pt: { tagline: 'Cozinhe receitas de família e reconstrua as que se perderam.', sobre: ['Uma história curta sobre uma família tâmil que se muda para o Canadá, contada por pratos e memórias.'] },
      en: { tagline: 'Cook family recipes and rebuild the lost ones.', sobre: ['A short story about a Tamil family that moves to Canada, told through dishes and memories.'] },
      es: { tagline: 'Cocina recetas de familia y reconstruye las perdidas.', sobre: ['Una historia corta sobre una familia tamil que se muda a Canadá, contada con platos y recuerdos.'] },
    },
  }),
  ex({
    slug: 'exemplo-dorfromantik', nome: 'Dorfromantik', estudio: 'Toukana Interactive', pais: 'DE', youtube: 'PpbaVJEKBr8',
    generos: ['estrategia', 'puzzle', 'aconchegante'], plataformas: ['windows', 'mac', 'switch'], idiomas: ['pt', 'en', 'es'],
    preco: 4699, situacao: 'disponivel', lancamento: '2022', classificacao: 'L', destaque: true,
    textos: {
      pt: { tagline: 'Monte paisagens peça por peça, sem pressa.', sobre: ['Estratégia tranquila com peças hexagonais: vilas, rios e florestas que crescem conforme você encaixa.'] },
      en: { tagline: 'Build landscapes tile by tile, no rush.', sobre: ['Peaceful strategy with hexagonal tiles: villages, rivers and forests that grow as you place them.'] },
      es: { tagline: 'Arma paisajes pieza a pieza, sin prisa.', sobre: ['Estrategia tranquila con piezas hexagonales: pueblos, ríos y bosques que crecen al encajarlas.'] },
    },
  }),
  ex({
    slug: 'exemplo-chicory', nome: 'Chicory: A Colorful Tale', estudio: 'Greg Lobanov', pais: 'US', youtube: 'XisVOrFQH7M',
    generos: ['aventura', 'puzzle', 'exploracao'], plataformas: ['windows', 'mac', 'switch'],
    preco: 4699, situacao: 'disponivel', lancamento: '2021', classificacao: 'L',
    textos: {
      pt: { tagline: 'Pinte um mundo que perdeu todas as cores.', sobre: ['Uma aventura de cima para baixo onde o pincel é a ferramenta, a arma e o jeito de resolver tudo.'] },
      en: { tagline: 'Paint a world that lost all its colors.', sobre: ['A top-down adventure where your brush is the tool, the weapon and the way to solve everything.'] },
      es: { tagline: 'Pinta un mundo que perdió todos sus colores.', sobre: ['Una aventura vista desde arriba donde el pincel es la herramienta, el arma y la forma de resolverlo todo.'] },
    },
  }),
  ex({
    slug: 'exemplo-dome-keeper', nome: 'Dome Keeper', estudio: 'Bippinbits', pais: 'DE', youtube: 'HzIMwM8nJBw',
    generos: ['roguelite', 'acao', 'estrategia'], plataformas: ['windows', 'mac', 'linux'], modos: ['solo', 'coop'], idiomas: ['pt', 'en', 'es'],
    preco: 4699, desconto: 50, promoAte: '2026-12-23T23:59:00-03:00', situacao: 'disponivel', lancamento: '2022', classificacao: '10',
    textos: {
      pt: { tagline: 'Cave fundo, volte a tempo e defenda a cúpula.', sobre: ['Roguelite de mineração: entre ondas de monstros você escava recursos para melhorar a cúpula.'] },
      en: { tagline: 'Dig deep, get back in time and defend the dome.', sobre: ['A mining roguelite: between monster waves you dig for resources to upgrade your dome.'] },
      es: { tagline: 'Cava hondo, vuelve a tiempo y defiende la cúpula.', sobre: ['Roguelite de minería: entre oleadas de monstruos excavas recursos para mejorar la cúpula.'] },
    },
  }),
  ex({
    slug: 'exemplo-toem', nome: 'TOEM', estudio: 'Something We Made', pais: 'SE', youtube: 'Jd9LhXu4MKA',
    generos: ['aventura', 'puzzle', 'aconchegante'], plataformas: ['windows', 'mac', 'switch'], idiomas: ['pt', 'en', 'es'],
    preco: 3699, situacao: 'disponivel', lancamento: '2021', classificacao: 'L',
    textos: {
      pt: { tagline: 'Uma viagem fotográfica em preto e branco.', sobre: ['Pegue a câmera e ajude quem cruzar o caminho até ver o fenômeno TOEM no alto da montanha.'] },
      en: { tagline: 'A hand-drawn photo adventure in black and white.', sobre: ['Grab your camera and help everyone you meet on the way to see the TOEM phenomenon on the mountain.'] },
      es: { tagline: 'Un viaje fotográfico en blanco y negro.', sobre: ['Toma la cámara y ayuda a quien te cruces hasta ver el fenómeno TOEM en lo alto de la montaña.'] },
    },
  }),
]

export const CATALOGO_LOCAL = [...JOGOS_LDI, ...EXEMPLOS_INDIE]

// Banner principal da vitrine: o espaço de divulgação no topo. Cada slide aponta
// para um jogo e diz por que ele está ali (selo). A arte vem do próprio jogo.
// Ordem = ordem do carrossel. Parceiro pode comprar/ganhar um slide no futuro.
export const BANNERS = [
  { jogo: 'ldi-tama', selo: 'em_breve_casa' },
  { jogo: 'exemplo-dome-keeper', selo: 'oferta' },
  { jogo: 'ldi-lendas', selo: 'gratis_casa' },
  { jogo: 'exemplo-dandara', selo: 'brasil' },
]

// "Compre junto": pacotes com desconto extra quando os jogos vão juntos no carrinho.
// O parceiro que tem dois jogos monta o pacote dele; a LDI monta os da casa.
export const PACOTES = [
  { id: 'caminhadas', jogos: ['exemplo-a-short-hike', 'exemplo-toem'], desconto: 15 },
  { id: 'construir', jogos: ['exemplo-dorfromantik', 'exemplo-unpacking'], desconto: 10 },
  { id: 'cores', jogos: ['exemplo-chicory', 'exemplo-venba'], desconto: 10 },
]
