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
import tamaLogo from '../../assets/images/games/consoles/ldi-tama/logo-loja.webp'
import tamaCenario from '../games/Tamagoshi/arte/titulo-tama.webp'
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

const LENDAS_LOGO = { pt: lendasLogoPt, en: lendasLogoEn, es: lendasLogoEs }

export const JOGOS_LDI = [
  {
    slug: 'ldi-tama',
    nome: 'LDI Tama',
    estudio: 'LDI',
    pais: 'BR',
    origem: 'ldi',
    youtube: 'V9zH2WJ6Tfo',
    clipe: { youtube: 'V9zH2WJ6Tfo', inicio: 8 },
    // Logo oficial recortada da capa (fundo transparente) por cima do cenário limpo:
    // fica centralizada em card, banner e página (pedido do Isaias, 20/12).
    capa: tamaCenario,
    capaAlta: tamaCapa,
    logo: { pt: tamaLogo },
    galeria: [tamaHero, tamaPets, tamaCapa, tamaCenario],
    generos: ['simulacao', 'aconchegante'],
    plataformas: ['web', 'switch', 'windows', 'android', 'ios'],
    modos: ['solo'],
    idiomas: ['pt', 'en', 'es'],
    preco: null, // sem venda antecipada
    // Conversão independente de US$ 9,99 e US$ 4,99 (Frankfurter, 18/12/2026).
    referencia: {
      tipo: 'lancamento', desconto: 50,
      precos: {
        BRL: { cheio: 5670, oferta: 2832 },
        USD: { cheio: 999, oferta: 499 },
        EUR: { cheio: 933, oferta: 466 },
      },
    },
    situacao: 'em_breve',
    lancamento: '2027-02',
    classificacao: 'L',
    duracao: '100+ h',
    controle: 'total',
    requisitos: { so: 'Windows 10 64-bit / WebGL 2', cpu: 'Dual-Core 2,2 GHz', ram: '4 GB', video: 'DirectX 11 / WebGL 2.0', espaco: '1,2 GB' },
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
        curadoria: 'Um bichinho virtual com coração brasileiro: cada bico é um minigame de verdade e cada moeda tem história.',
        recursos: ['30 minigames com três dificuldades', '10 lugares para explorar', '5 cômodos para decorar', '121 conquistas', '26 músicas originais na Rádio Nina'],
      },
      en: {
        tagline: 'You work odd jobs. Your pet lives like royalty.',
        sobre: [
          "Hatch an egg, adopt one of the Sanctuary's ten troublemakers and face adult life on their behalf. Deliveries through traffic, trays at the restaurant, cleaning, construction, car wash, checkout and even dancing in a mascot suit.",
          'Every hard-earned coin becomes a treat: a decorated home, good food and a holiday in Paris. Every pet has a personality, its own lines and a whole life ahead, from egg to old age, until a new generation begins.',
        ],
        curadoria: 'A virtual pet with a Brazilian heart: every odd job is a real minigame and every coin has a story.',
        recursos: ['30 minigames with three difficulties', '10 places to explore', '5 rooms to decorate', '121 achievements', '26 original songs on Radio Nina'],
      },
      es: {
        tagline: 'Tú trabajas en changas. Tu mascota vive como reina.',
        sobre: [
          'Eclosiona un huevo, adopta a uno de los diez traviesos del Santuario y enfrenta la vida adulta por él. Repartos en pleno tráfico, bandejas en el restaurante, limpieza, obra, autolavado, caja del súper y hasta bailar disfrazado de mascota.',
          'Cada moneda sudada se vuelve un mimo: casa decorada, buena comida y vacaciones en París. Cada mascota tiene personalidad, frases propias y toda una vida por delante, del huevo a la vejez, hasta empezar una nueva generación.',
        ],
        curadoria: 'Una mascota virtual con corazón brasileño: cada changa es un minijuego de verdad y cada moneda tiene historia.',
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
    duracao: '15–25 h',
    controle: 'total',
    requisitos: { so: 'Navegador WebGL 2 / Android 10+', cpu: 'Dual-Core 2,0 GHz', ram: '2 GB', video: 'WebGL 2.0', espaco: '350 MB' },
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
        curadoria: 'Quadrinho, investigação e luta de ritmo no mesmo livro: cinco jogos que viram um só.',
        recursos: ['5 Veias, cada uma com seus finais', 'Duelos de ritmo contra mais de 30 rivais', 'Investigações point and click', 'Começa grátis; jogo completo dentro do jogo'],
      },
      en: {
        tagline: 'An interactive graphic novel where every choice becomes a panel.',
        sobre: [
          'You wake up in a neon city and find out you have a Vein: your own way of reading the world. Loose Wire hacks systems, Canvas takes the hits, Nose investigates, Hustle talks people around and Static hears what nobody else can.',
          'Each Vein is almost a whole game, with its own scenes, rivals, games and endings. The story turns pages like a comic, investigations are point and click and fights are rhythm duels.',
        ],
        curadoria: 'Comic, investigation and rhythm fights in one book: five games that become one.',
        recursos: ['5 Veins, each with its own endings', 'Rhythm duels against 30+ rivals', 'Point and click investigations', 'Free to start; full game inside the game'],
      },
      es: {
        tagline: 'Una novela gráfica interactiva donde cada elección se vuelve viñeta.',
        sobre: [
          'Despiertas en una ciudad de neón y descubres que tienes una Vena: tu forma propia de leer el mundo. Cable Suelto hackea sistemas, Lona aguanta golpes, Olfato investiga, Labia convence y Estática escucha lo que nadie oye.',
          'Cada Vena es casi un juego entero, con escenas, rivales, juegos y finales propios. La historia pasa páginas como una revista, las investigaciones son point and click y las peleas son duelos de ritmo.',
        ],
        curadoria: 'Cómic, investigación y peleas de ritmo en un mismo libro: cinco juegos que se vuelven uno.',
        recursos: ['5 Venas, cada una con sus finales', 'Duelos de ritmo contra más de 30 rivales', 'Investigaciones point and click', 'Empieza gratis; juego completo dentro del juego'],
      },
    },
  },
]

// ── Parceiros em destaque ───────────────────────────────────────
// Machick 2 (DeadPixel, estúdio brasileiro): o Isaias liberou mostrar na rota
// pública (20/12/2026) e o estúdio autorizou trazer a página da Steam inteira:
// capturas, trailers, descrição e ficha técnica (app 3449040). Tudo servido
// direto da Steam, nada pesado no repositório. Ainda não está à venda aqui:
// aparece como "em breve". Textos reescritos com as nossas palavras a partir
// da página oficial e do material de imprensa do estúdio.
const STEAM_MACHICK = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3449040'
const STEAM_VIDEO = 'https://video.fastly.steamstatic.com/store_trailers/3449040'
const STEAM_TRAILER_CAPA = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps'
const capturaMachick = (h) => `${STEAM_MACHICK}/${h}/ss_${h}.1920x1080.jpg`
export const JOGOS_PARCEIROS = [
  {
    slug: 'machick-2',
    nome: 'Machick 2',
    estudio: 'DeadPixel',
    publicadoras: ['DeadPixel', 'Vsoo Games'],
    pais: 'BR',
    origem: 'parceiro',
    destaque: true,
    fixoNoBanner: true,
    autorizado: true,
    paginaOficial: 'https://store.steampowered.com/app/3449040/',
    capa: `${STEAM_MACHICK}/db9fb740f0c8fe4eb7e5e6932d4782615131eca6/capsule_616x353.jpg`,
    capaTemLogo: true,
    galeria: [
      `${STEAM_MACHICK}/de75d85cf78264b345e82c196a5075fb48983213/page_bg_raw.jpg`,
      ...[
        'f4d4ea3017ac4420c94472d1a2c87527debebab6',
        '2a1284726453cb9491bbf2a8ec5a89a92595b1d7',
        '270455526ad0e4f4274372eaed2a4d2ba26cb1e1',
        'c839bacfc26de435ae60a966df1d66853e2858a2',
        '547d604b9d1411592e36bf8d7b347f4a9a02ed8d',
        'b86930b11be87d69d824b889110df4065b4e7d18',
        'cbfc249ed7e8223de747ed12c25c2dc875f591e7',
        'c4b84711dd90e4c2501f47c80c6a4918e4a6e376',
        'd065832e8ab72d021ec21633821594fd08bc05c5',
        '85c47d3b3b483afb6173e894ae70ae6123480cce',
      ].map(capturaMachick),
    ],
    // Cabeçalhos ilustrados da descrição oficial, na ordem dos capítulos.
    faixas: {
      "pt": [
        "6a90bb6d8d8ec5a05f8f594e966f5f56",
        "803133cd7812e4d0c154015dcae89ac0",
        "e31a7f71391051140d6d61599ecaf21b",
        "73a18ad91cfe75c583cf6280f68c6c33"
      ],
      "en": [
        "78690d416fa9bd5fe4d0766714eeaa6a",
        "b88e8c37e1af4706e6266f276045b219",
        "701b1a21477b10d8c6be8906c90791f1",
        "c9f922e0fc7c2b8ddc5a2b972fc7ca13"
      ],
      "es": [
        "2955ec8b3f7dd5cce1da1b8f094af16e",
        "b88e8c37e1af4706e6266f276045b219",
        "701b1a21477b10d8c6be8906c90791f1",
        "1e6f99cffc6d5fcf8115cd0fe8cf8045"
      ]
    },
    trailers: [
      { nome: 'Melhor Que Nunca', capa: `${STEAM_TRAILER_CAPA}/257290883/2213d2f532f801115037f20c31d9523ac53823ec/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/130033301/c10b41ec278f608be3ec03808c7eb3d992af69ad/1771572068/hls_264_master.m3u8` },
      { nome: 'Launch Trailer', capa: `${STEAM_TRAILER_CAPA}/257195593/bf16ce8bc7c1083f4fc61bb148eee91e249a04d2/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/1824640056/5f4bf6e5911877ebe6e06fe92b45654c7a814e11/1757503375/hls_264_master.m3u8` },
      { nome: 'Trailer de Lançamento', capa: `${STEAM_TRAILER_CAPA}/257167980/62c3aa45761a7c9fdad372550e693e31783b5c59/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/790558410/06c28f00a184266d5a334aa1b4877b552f134073/1752273460/hls_264_master.m3u8` },
      { nome: 'Trailer de Gameplay', capa: `${STEAM_TRAILER_CAPA}/257193889/07e2c54ed2a7bf69f9395d24ee3b57149c1805fb/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/835243975/2d5ca846b1f3cacc70135ae15fe0fa1e4f79fcc7/1757136078/hls_264_master.m3u8` },
    ],
    videos: [
      `${STEAM_MACHICK}/extras/07d209d62c543ebfed5009f8dffd3f6d.webm`,
      `${STEAM_MACHICK}/extras/60bfe8eb8d0c9c784fca4c8cd88ad1ec.webm`,
      `${STEAM_MACHICK}/extras/66354159546fb1705249236c77b2ccf8.webm`,
      `${STEAM_MACHICK}/extras/d710c1e76f8db664864788b464511caa.webm`,
      `${STEAM_MACHICK}/extras/480d620ffa6f82abaedb2f68c0e4bf73.webm`,
    ],
    clipe: { src: `${STEAM_MACHICK}/extras/07d209d62c543ebfed5009f8dffd3f6d.webm` },
    generos: ['roguelite', 'acao'],
    plataformas: ['windows'],
    modos: ['solo'],
    idiomas: ['pt', 'en', 'es'],
    idiomasTotal: 30,
    controle: 'total',
    preco: null, // preço da Steam, sem venda na LDI
    // Steam appdetails 3449040 (BR/US/ES), pacote 1218865, 20/12/2026.
    referencia: {
      tipo: 'steam', desconto: 30, promoAte: '2027-01-04T18:00:00Z',
      precos: {
        BRL: { cheio: 1999, oferta: 1399 },
        USD: { cheio: 699, oferta: 489 },
        EUR: { cheio: 699, oferta: 489 },
      },
    },
    situacao: 'em_breve',
    lancamento: '2025-09-10',
    lancadoEm: '2025-09-10', // já lançado no PC; aqui na loja ainda "em breve"
    classificacao: '6',
    requisitos: { so: 'Windows 10 64-bit', cpu: '2,5 GHz', ram: '4 GB', video: 'DX11 / DX12 · DirectX 11', espaco: '1 GB' },
    textos: {
      pt: {
        tagline: 'Galinhas magas, sapos furiosos e uma varinha que você monta do seu jeito.',
        sobre: [
          'A continuação do caótico Machick, feita pelo estúdio brasileiro DeadPixel. Um roguelike de sobrevivência em que você monta a própria varinha e a própria build para virar a galinha mais caótica do campo de batalha.',
          'Junte combinações para varrer hordas de sapos famintos, evolua cada habilidade até a versão mais destrutiva e funda feitiços em misturas que ninguém esperava.',
          'Abra os baús espalhados pelo mapa e encontre acessórios bizarros vindos de universos paralelos: cada um muda o jeito de jogar e soma bônus à partida.',
          'Reúna os fragmentos das relíquias sagradas do panteão das galinhas e solte esse poder na hora certa.',
          'No fim, encare chefes e monstros gigantes e derrube os pilares que sustentam a realidade corrompida dos sapos. Cada partida é diferente da anterior.',
        ],
        recursos: [
          'Monte a sua varinha: mais de 1 bilhão de combinações',
          '24 habilidades com 3 evoluções cada e 12 fusões',
          'Acessórios de universos paralelos que mudam a partida',
          'Relíquias do panteão das galinhas com poderes únicos',
          '20 pintinhos jogáveis e 12 skins',
          '11 fases, mais de 60 inimigos e chefes gigantes',
        ],
        curadoria: 'Um dos indies brasileiros mais queridos dos últimos anos: caos na medida, build que vicia e muito humor.',
      },
      en: {
        tagline: 'Wizard chickens, furious frogs and a wand you build your own way.',
        sobre: [
          'The sequel to the chaotic Machick, made by Brazilian studio DeadPixel. A roguelike survivor where you craft your own wand and your own build to become the most chaotic chicken on the battlefield.',
          'Stack combinations to sweep away hordes of hungry frogs, evolve every skill into its most destructive form and fuse spells into mixes nobody saw coming.',
          'Open the chests scattered across the map to find bizarre gear from parallel universes: each piece changes how you play and adds bonuses to the run.',
          'Gather the fragments of the sacred relics of the chicken pantheon and unleash their power at the right moment.',
          'Then face giant bosses and monsters and bring down the pillars holding up the frogs\' corrupted reality. No two runs are alike.',
        ],
        recursos: [
          'Build your wand: over 1 billion combinations',
          '24 skills with 3 evolutions each and 12 fusions',
          'Gear from parallel universes that changes the run',
          'Relics of the chicken pantheon with unique powers',
          '20 playable chicks and 12 skins',
          '11 stages, 60+ enemies and giant bosses',
        ],
        curadoria: 'One of the most beloved Brazilian indies of recent years: just the right chaos, addictive builds and plenty of humor.',
      },
      es: {
        tagline: 'Gallinas magas, sapos furiosos y una varita que armas a tu manera.',
        sobre: [
          'La secuela del caótico Machick, hecha por el estudio brasileño DeadPixel. Un roguelike de supervivencia donde armas tu propia varita y tu propia build para ser la gallina más caótica del campo de batalla.',
          'Junta combinaciones para barrer hordas de sapos hambrientos, evoluciona cada habilidad hasta su versión más destructiva y fusiona hechizos en mezclas que nadie esperaba.',
          'Abre los cofres repartidos por el mapa y encuentra accesorios extraños de universos paralelos: cada uno cambia tu forma de jugar y suma bonos a la partida.',
          'Reúne los fragmentos de las reliquias sagradas del panteón de las gallinas y libera su poder en el momento justo.',
          'Al final, enfrenta jefes y monstruos gigantes y derriba los pilares que sostienen la realidad corrompida de los sapos. Ninguna partida es igual a otra.',
        ],
        recursos: [
          'Arma tu varita: más de mil millones de combinaciones',
          '24 habilidades con 3 evoluciones cada una y 12 fusiones',
          'Accesorios de universos paralelos que cambian la partida',
          'Reliquias del panteón de las gallinas con poderes únicos',
          '20 pollitos jugables y 12 skins',
          '11 fases, más de 60 enemigos y jefes gigantes',
        ],
        curadoria: 'Uno de los indies brasileños más queridos de los últimos años: caos a la medida, builds adictivas y mucho humor.',
      },
    },
  },
]

// Jogos FICTÍCIOS de exemplo, só para a vitrine do beta não ficar vazia.
// Nome, estúdio e texto são inventados. Fotos do Unsplash (licença Unsplash) e
// vídeos do Pixabay (Pixabay Content License): as duas permitem uso comercial
// sem atribuição obrigatória; o crédito fica no aviso da vitrine mesmo assim.
// Servidos direto da fonte (nada pesado no repositório). Saem quando entrarem
// jogos de parceiros de verdade.
const foto = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`
const ex = ({ fotos, video, ram = '4 GB', espaco = '2 GB', ...base }) => ({
  origem: 'exemplo', exemplo: true, idiomas: ['pt', 'en', 'es'], modos: ['solo'], plataformas: ['web', 'windows', 'mac'],
  controle: 'total',
  requisitos: { so: 'Windows 10 / macOS 12 / WebGL 2', cpu: 'Dual-Core 2,0 GHz', ram, video: 'WebGL 2.0 / DirectX 11', espaco },
  capa: foto(fotos[0]), galeria: fotos.map(f => foto(f, 1280)),
  ...(video ? { clipe: { src: video }, videos: [video] } : {}),
  situacao: 'disponivel', ...base,
})
const PIXABAY = (caminho) => `https://cdn.pixabay.com/video/${caminho}_large.mp4`
const tx3 = (pt, en, es) => ({ pt, en, es })

export const EXEMPLOS_INDIE = [
  ex({
    slug: 'exemplo-mare-baixa', nome: 'Maré Baixa', estudio: 'Estúdio Exemplo', pais: 'BR', destaque: true, duracao: '4–6 h', ram: '4 GB', espaco: '1,4 GB',
    fotos: ['1505159940484-eb2b9f2588e2', '1534447677768-be436bb09401', '1465056836041-7f43ac27dcb5', '1439066615861-d1af74d74000', '1476514525535-07fb3b4ae5f1', '1501785888041-af3ef285b470'],
    generos: ['aventura', 'narrativo', 'exploracao'], preco: 2999, desconto: 40, promoAte: '2026-12-31T23:59:00-03:00', lancamento: '2026', classificacao: 'L',
    textos: tx3(
      { tagline: 'Um barco, um lago sem fim e uma carta que nunca chegou.', sobre: ['Você rema por um lago coberto de névoa atrás do pai que sumiu na pescaria. Cada ilha guarda uma lembrança, e cada lembrança muda o caminho de volta.'], recursos: ['Mapa aberto em barco a remo', 'Trilha sonora ao vivo', 'Cerca de 4 horas de história'] },
      { tagline: 'A boat, an endless lake and a letter that never arrived.', sobre: ['You row across a misty lake after a father who vanished on a fishing trip. Every island keeps a memory, and every memory changes the way back.'], recursos: ['Open map by rowboat', 'Live-recorded soundtrack', 'About 4 hours of story'] },
      { tagline: 'Un bote, un lago sin fin y una carta que nunca llegó.', sobre: ['Remas por un lago cubierto de niebla tras un padre que desapareció pescando. Cada isla guarda un recuerdo, y cada recuerdo cambia el camino de vuelta.'], recursos: ['Mapa abierto en bote a remo', 'Banda sonora grabada en vivo', 'Unas 4 horas de historia'] },
    ),
  }),
  ex({
    slug: 'exemplo-vira-lata-neon', nome: 'Vira-Lata Neon', estudio: 'Estúdio Exemplo', pais: 'BR', destaque: true, duracao: '8–12 h', ram: '4 GB', espaco: '1,8 GB',
    fotos: ['1561344640-2453889cde5b', '1519608487953-e999c86e7455', '1601042879364-f3947d3f9c16', '1555680202-c86f0e12f086', '1542751371-adc38448a05e', '1550745165-9bc0b252726f'],
    video: PIXABAY('2024/06/14/216761'),
    generos: ['acao', 'plataforma'], preco: 2499, desconto: 25, promoAte: '2026-12-27T23:59:00-03:00', lancamento: '2026', classificacao: '10',
    textos: tx3(
      { tagline: 'Pule de telhado em telhado numa cidade que nunca apaga a luz.', sobre: ['Um cão de rua com um jetpack improvisado corre pela metrópole de neon para salvar o bairro de um despejo. Movimento rápido, combos no ar e nenhum segundo parado.'], recursos: ['40 fases de plataforma veloz', 'Modo contra o relógio', 'Controle e teclado'] },
      { tagline: 'Leap from rooftop to rooftop in a city that never turns off the lights.', sobre: ['A street dog with a homemade jetpack races through the neon metropolis to save the block from eviction. Fast movement, air combos and not a second standing still.'], recursos: ['40 high-speed platform levels', 'Time attack mode', 'Controller and keyboard'] },
      { tagline: 'Salta de techo en techo en una ciudad que nunca apaga la luz.', sobre: ['Un perro callejero con un jetpack casero corre por la metrópolis de neón para salvar el barrio de un desalojo. Movimiento rápido, combos en el aire y ni un segundo quieto.'], recursos: ['40 niveles de plataforma veloz', 'Modo contrarreloj', 'Control y teclado'] },
    ),
  }),
  ex({
    slug: 'exemplo-punho-de-aco', nome: 'Punho de Aço', estudio: 'Estúdio Exemplo', pais: 'BR', destaque: true, duracao: '10–25 h', ram: '8 GB', espaco: '3,2 GB',
    fotos: ['1509563268479-0f004cf3f58b', '1549719386-74dfcbf7dbed', '1546711076-85a7923432ab', '1517438322307-e67111335449', '1552072092-7f9b8d63efcb', '1599058945522-28d584b6f0ff'],
    generos: ['luta', 'acao'], modos: ['solo', 'online'], preco: 3499, lancamento: '2026', classificacao: '12',
    textos: tx3(
      { tagline: 'Do ringue de bairro ao cinturão. Cada soco tem peso.', sobre: ['Luta de boxe com leitura de movimento: esquive, encaixe e vire a luta no último round. Carreira solo de 12 lutadores e partidas online.'], recursos: ['12 lutadores com estilos próprios', 'Carreira e online', 'Netcode com rollback'] },
      { tagline: 'From the neighborhood ring to the title belt. Every punch has weight.', sobre: ['Boxing built on reading your opponent: slip, counter and turn the fight in the last round. Solo career with 12 fighters and online matches.'], recursos: ['12 fighters with their own styles', 'Career and online', 'Rollback netcode'] },
      { tagline: 'Del ring de barrio al cinturón. Cada golpe pesa.', sobre: ['Boxeo con lectura de movimiento: esquiva, contragolpea y da vuelta la pelea en el último round. Carrera de 12 luchadores y partidas en línea.'], recursos: ['12 luchadores con estilo propio', 'Carrera y en línea', 'Netcode con rollback'] },
    ),
  }),
  ex({
    slug: 'exemplo-floresta-de-vidro', nome: 'Floresta de Vidro', estudio: 'Estúdio Exemplo', pais: 'PT', duracao: '5–7 h', ram: '2 GB', espaco: '900 MB',
    fotos: ['1523712999610-f77fbcfc3843', '1432958576632-8a39f6b97dc7', '1506260408121-e353d10b87c7', '1441974231531-c6227db76b6e', '1448375240586-882707db888b', '1511497584788-876760111969'],
    generos: ['puzzle', 'aconchegante', 'exploracao'], preco: 1999, lancamento: '2025', classificacao: 'L',
    textos: tx3(
      { tagline: 'Gire a luz do sol e a floresta inteira muda de forma.', sobre: ['Um quebra-cabeça calmo de luz e sombra: cada raio de sol que você desvia faz uma ponte crescer, uma flor abrir ou um caminho aparecer.'], recursos: ['60 enigmas feitos à mão', 'Sem pressa e sem game over', 'Joga com uma mão só'] },
      { tagline: 'Turn the sunlight and the whole forest changes shape.', sobre: ['A calm puzzle game of light and shadow: every sunbeam you redirect grows a bridge, opens a flower or reveals a path.'], recursos: ['60 handcrafted puzzles', 'No rush and no game over', 'Playable one-handed'] },
      { tagline: 'Gira la luz del sol y todo el bosque cambia de forma.', sobre: ['Un rompecabezas tranquilo de luz y sombra: cada rayo de sol que desvías hace crecer un puente, abrir una flor o aparecer un camino.'], recursos: ['60 acertijos hechos a mano', 'Sin prisa y sin game over', 'Se juega con una mano'] },
    ),
  }),
  ex({
    slug: 'exemplo-castelo-na-nevoa', nome: 'Castelo na Névoa', estudio: 'Estúdio Exemplo', pais: 'BR', duracao: '15–30 h', ram: '4 GB', espaco: '1,6 GB',
    fotos: ['1514539079130-25950c84af65', '1465056836041-7f43ac27dcb5', '1505159940484-eb2b9f2588e2', '1533154683836-84ea7a0bc310', '1577495508048-b635879837f1', '1599946347371-68eb71b16afc'],
    generos: ['estrategia', 'roguelite'], preco: 2799, desconto: 50, promoAte: '2026-12-23T23:59:00-03:00', lancamento: '2025', classificacao: '10', modos: ['solo', 'coop'],
    textos: tx3(
      { tagline: 'Defenda o castelo por mais uma noite. A névoa sempre volta.', sobre: ['Estratégia por turnos com cartas: monte a defesa de dia, sobreviva à névoa de noite e recomece mais forte a cada derrota.'], recursos: ['Mais de 200 cartas', 'Cooperativo para dois', 'Cada partida é diferente'] },
      { tagline: 'Defend the castle for one more night. The fog always comes back.', sobre: ['Turn-based card strategy: build your defense by day, survive the fog by night and start again stronger after every defeat.'], recursos: ['Over 200 cards', 'Two-player co-op', 'Every run is different'] },
      { tagline: 'Defiende el castillo una noche más. La niebla siempre vuelve.', sobre: ['Estrategia por turnos con cartas: arma la defensa de día, sobrevive a la niebla de noche y vuelve a empezar más fuerte tras cada derrota.'], recursos: ['Más de 200 cartas', 'Cooperativo para dos', 'Cada partida es distinta'] },
    ),
  }),
  ex({
    slug: 'exemplo-corredor-zero', nome: 'Corredor Zero', estudio: 'Estúdio Exemplo', pais: 'MX', duracao: '12–20 h', ram: '8 GB', espaco: '2,8 GB',
    fotos: ['1500462918059-b1a0cb512f1d', '1519608487953-e999c86e7455', '1561344640-2453889cde5b', '1518709268805-4e9042af9f23', '1550745165-9bc0b252726f', '1542751371-adc38448a05e'],
    video: PIXABAY('2019/09/02/26475-360248610'),
    generos: ['tiro', 'roguelite', 'acao'], preco: 2299, lancamento: '2026', classificacao: '14',
    textos: tx3(
      { tagline: 'Um corredor, mil saídas. Atire primeiro, pergunte no próximo loop.', sobre: ['Tiro em primeira pessoa num complexo que se refaz a cada morte. Armas que se combinam, inimigos que aprendem e um chefe que muda de fase.'], recursos: ['Armas que se fundem', 'Fases geradas a cada partida', 'Trilha synthwave'] },
      { tagline: 'One corridor, a thousand exits. Shoot first, ask next loop.', sobre: ['First-person shooting in a complex that rebuilds itself every death. Weapons that combine, enemies that learn and a boss that changes phases.'], recursos: ['Weapons that fuse', 'Levels generated every run', 'Synthwave soundtrack'] },
      { tagline: 'Un pasillo, mil salidas. Dispara primero, pregunta en el próximo loop.', sobre: ['Disparos en primera persona en un complejo que se rehace en cada muerte. Armas que se combinan, enemigos que aprenden y un jefe que cambia de fase.'], recursos: ['Armas que se fusionan', 'Niveles generados en cada partida', 'Banda sonora synthwave'] },
    ),
  }),
  ex({
    slug: 'exemplo-lanterna', nome: 'Lanterna', estudio: 'Estúdio Exemplo', pais: 'AR', duracao: '4–8 h', ram: '2 GB', espaco: '800 MB',
    fotos: ['1534214526114-0ea4d47b04f2', '1528360983277-13d401cdc186', '1601042879364-f3947d3f9c16', '1513682121497-80211f36a7d3', '1508804185872-d7badad00f7d', '1555680202-c86f0e12f086'],
    video: PIXABAY('2023/05/06/161917-824623504'),
    generos: ['ritmo', 'aconchegante'], preco: 1499, lancamento: '2026', classificacao: 'L',
    textos: tx3(
      { tagline: 'Acenda a cidade no ritmo da música, uma lanterna por batida.', sobre: ['Um jogo de ritmo para a noite do festival: cada nota certa acende uma lanterna e a rua ganha cor. Tem modo relaxado para quem só quer curtir.'], recursos: ['30 músicas originais', 'Modo relaxado sem erro', 'Toque, controle ou teclado'] },
      { tagline: 'Light up the city to the beat, one lantern per note.', sobre: ['A rhythm game for festival night: every right note lights a lantern and the street comes alive with color. There is a relaxed mode for anyone who just wants to vibe.'], recursos: ['30 original songs', 'Relaxed mode with no fail', 'Touch, controller or keyboard'] },
      { tagline: 'Enciende la ciudad al ritmo de la música, una linterna por golpe.', sobre: ['Un juego de ritmo para la noche del festival: cada nota acertada enciende una linterna y la calle se llena de color. Tiene modo relajado para quien solo quiere disfrutar.'], recursos: ['30 canciones originales', 'Modo relajado sin errores', 'Táctil, control o teclado'] },
    ),
  }),
  ex({
    slug: 'exemplo-trilha-verde', nome: 'Trilha Verde', estudio: 'Estúdio Exemplo', pais: 'BR', duracao: '10+ h', ram: '2 GB', espaco: '650 MB',
    fotos: ['1506260408121-e353d10b87c7', '1432958576632-8a39f6b97dc7', '1523712999610-f77fbcfc3843', '1466692476868-aef1dfb1e735', '1585320806297-9794b3e4eeae', '1416879595882-3373a0480b5b'],
    generos: ['simulacao', 'aconchegante'], preco: 0, lancamento: '2026', classificacao: 'L', plataformas: ['web', 'android', 'ios'],
    textos: tx3(
      { tagline: 'Cuide de um parque esquecido até ele voltar a florescer.', sobre: ['Um simulador tranquilo de jardinagem: limpe trilhas, plante mudas nativas e receba visitantes que contam histórias do lugar. Grátis para jogar.'], recursos: ['Estações do ano de verdade', 'Mais de 80 plantas nativas', 'Grátis, sem anúncio'] },
      { tagline: 'Tend a forgotten park until it blooms again.', sobre: ['A peaceful gardening sim: clear trails, plant native seedlings and welcome visitors who tell stories about the place. Free to play.'], recursos: ['Real seasons', 'Over 80 native plants', 'Free, no ads'] },
      { tagline: 'Cuida un parque olvidado hasta que vuelva a florecer.', sobre: ['Un simulador tranquilo de jardinería: limpia senderos, planta especies nativas y recibe visitantes que cuentan historias del lugar. Gratis para jugar.'], recursos: ['Estaciones del año reales', 'Más de 80 plantas nativas', 'Gratis, sin anuncios'] },
    ),
  }),
]

export const CATALOGO_LOCAL = [...JOGOS_LDI, ...JOGOS_PARCEIROS, ...EXEMPLOS_INDIE]

// Banner principal da vitrine: o espaço de divulgação no topo. Cada slide aponta
// para um jogo e diz por que ele está ali (selo). A arte vem do próprio jogo.
// Ordem = ordem do carrossel. Parceiro pode comprar/ganhar um slide no futuro.
export const BANNERS = [
  { jogo: 'machick-2', selo: 'brasil' },
  { jogo: 'ldi-tama', selo: 'em_breve_casa' },
  { jogo: 'exemplo-castelo-na-nevoa', selo: 'oferta' },
  { jogo: 'ldi-lendas', selo: 'gratis_casa' },
  { jogo: 'exemplo-mare-baixa', selo: 'brasil' },
]

// "Compre junto": pacotes com desconto extra quando os jogos vão juntos no carrinho.
// O parceiro que tem dois jogos monta o pacote dele; a LDI monta os da casa.
export const PACOTES = [
  { id: 'neon', jogos: ['exemplo-vira-lata-neon', 'exemplo-corredor-zero'], desconto: 15 },
  { id: 'calmos', jogos: ['exemplo-floresta-de-vidro', 'exemplo-lanterna'], desconto: 10 },
  { id: 'aventura', jogos: ['exemplo-mare-baixa', 'exemplo-castelo-na-nevoa'], desconto: 10 },
]
