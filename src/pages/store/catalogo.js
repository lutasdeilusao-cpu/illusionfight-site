import machickCapa from "../../assets/images/store/machick-2.webp"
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
//   promoAte (ISO, fim da oferta), destaque (bool), textos em src/i18n/store/<idioma>.json por slug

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
    estudio: 'LDI Company',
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
    // Lançamento apenas na simulação. US$ 9,99 e 4,99 convertidos separadamente em 18/12/2026.
    preco: 5670,
    desconto: 50,
    precosRegionais: { BRL: 5670, USD: 999, EUR: 933 },
    ofertasRegionais: { BRL: 2832, USD: 499, EUR: 466 },
    simularLancamento: true,
    situacao: 'em_breve',
    lancamento: '2027-02',
    classificacao: 'L',
    duracao: '100+ h',
    controle: 'total',
    requisitos: { so: 'Windows 10 64-bit / WebGL 2', cpu: 'Dual-Core 2,2 GHz', ram: '4 GB', video: 'DirectX 11 / WebGL 2.0', espaco: '1,2 GB' },
    jogarNoSite: null,
    // Demo no navegador: a da LDI roda no próprio portal; a de parceiro, no domínio isolado (ver loja.js, urlDaDemo).
    demo: null,
    destaque: true,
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
    requisitos: { so: 'WebGL 2 / Android 10+', cpu: 'Dual-Core 2,0 GHz', ram: '2 GB', video: 'WebGL 2.0', espaco: '350 MB' },
    jogarNoSite: '/games/ldi',
    demo: { rota: '/games/ldi' },
    destaque: true,
  },
]

// ── Parceiros em destaque ───────────────────────────────────────
// Machick 2 (DeadPixel, estúdio brasileiro): o Isaias liberou mostrar na rota
// pública (20/12/2026) e o estúdio autorizou trazer a página da Steam inteira:
// capturas, trailers, descrição e ficha técnica (app 3449040). Tudo servido
// direto da Steam, nada pesado no repositório. Textos reescritos com as nossas palavras a partir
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
    capa: machickCapa,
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
      { titulo: 'store.trailers.0', capa: `${STEAM_TRAILER_CAPA}/257290883/2213d2f532f801115037f20c31d9523ac53823ec/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/130033301/c10b41ec278f608be3ec03808c7eb3d992af69ad/1771572068/hls_264_master.m3u8` },
      { titulo: 'store.trailers.1', capa: `${STEAM_TRAILER_CAPA}/257195593/bf16ce8bc7c1083f4fc61bb148eee91e249a04d2/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/1824640056/5f4bf6e5911877ebe6e06fe92b45654c7a814e11/1757503375/hls_264_master.m3u8` },
      { titulo: 'store.trailers.2', capa: `${STEAM_TRAILER_CAPA}/257167980/62c3aa45761a7c9fdad372550e693e31783b5c59/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/790558410/06c28f00a184266d5a334aa1b4877b552f134073/1752273460/hls_264_master.m3u8` },
      { titulo: 'store.trailers.3', capa: `${STEAM_TRAILER_CAPA}/257193889/07e2c54ed2a7bf69f9395d24ee3b57149c1805fb/movie_600x337.jpg`, hls: `${STEAM_VIDEO}/835243975/2d5ca846b1f3cacc70135ae15fe0fa1e4f79fcc7/1757136078/hls_264_master.m3u8` },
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
    // Preços da LDI em centavos. O desconto termina em 04/01/2027 às 15h de Brasília.
    preco: 1999,
    precosRegionais: { BRL: 1999, USD: 699, EUR: 699 },
    desconto: 30,
    promoAte: '2027-01-04T18:00:00Z',
    situacao: 'disponivel',
    lancamento: '2025-09-10',
    classificacao: '6',
    requisitos: { so: 'Windows 10 64-bit', cpu: '2,5 GHz', ram: '4 GB', video: 'DX11 / DX12 · DirectX 11', espaco: '1 GB' },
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

export const EXEMPLOS_INDIE = [
  ex({
    slug: 'exemplo-mare-baixa', nome: 'Maré Baixa', estudio: 'Estúdio Exemplo', pais: 'BR', destaque: true, duracao: '4–6 h', ram: '4 GB', espaco: '1,4 GB',
    fotos: ['1505159940484-eb2b9f2588e2', '1534447677768-be436bb09401', '1465056836041-7f43ac27dcb5', '1439066615861-d1af74d74000', '1476514525535-07fb3b4ae5f1', '1501785888041-af3ef285b470'],
    generos: ['aventura', 'narrativo', 'exploracao'], preco: 2999, desconto: 40, promoAte: '2026-12-31T23:59:00-03:00', lancamento: '2026', classificacao: 'L',
  }),
  ex({
    slug: 'exemplo-vira-lata-neon', nome: 'Vira-Lata Neon', estudio: 'Estúdio Exemplo', pais: 'BR', destaque: true, duracao: '8–12 h', ram: '4 GB', espaco: '1,8 GB',
    fotos: ['1561344640-2453889cde5b', '1519608487953-e999c86e7455', '1601042879364-f3947d3f9c16', '1555680202-c86f0e12f086', '1542751371-adc38448a05e', '1550745165-9bc0b252726f'],
    video: PIXABAY('2024/06/14/216761'),
    generos: ['acao', 'plataforma'], preco: 2499, desconto: 25, promoAte: '2026-12-27T23:59:00-03:00', lancamento: '2026', classificacao: '10',
  }),
  ex({
    slug: 'exemplo-punho-de-aco', nome: 'Punho de Aço', estudio: 'Estúdio Exemplo', pais: 'BR', destaque: true, duracao: '10–25 h', ram: '8 GB', espaco: '3,2 GB',
    fotos: ['1509563268479-0f004cf3f58b', '1549719386-74dfcbf7dbed', '1546711076-85a7923432ab', '1517438322307-e67111335449', '1552072092-7f9b8d63efcb', '1599058945522-28d584b6f0ff'],
    generos: ['luta', 'acao'], modos: ['solo', 'online'], preco: 3499, lancamento: '2026', classificacao: '12',
  }),
  ex({
    slug: 'exemplo-floresta-de-vidro', nome: 'Floresta de Vidro', estudio: 'Estúdio Exemplo', pais: 'PT', duracao: '5–7 h', ram: '2 GB', espaco: '900 MB',
    fotos: ['1523712999610-f77fbcfc3843', '1432958576632-8a39f6b97dc7', '1506260408121-e353d10b87c7', '1441974231531-c6227db76b6e', '1448375240586-882707db888b', '1511497584788-876760111969'],
    generos: ['puzzle', 'aconchegante', 'exploracao'], preco: 1999, lancamento: '2025', classificacao: 'L',
  }),
  ex({
    slug: 'exemplo-castelo-na-nevoa', nome: 'Castelo na Névoa', estudio: 'Estúdio Exemplo', pais: 'BR', duracao: '15–30 h', ram: '4 GB', espaco: '1,6 GB',
    fotos: ['1514539079130-25950c84af65', '1465056836041-7f43ac27dcb5', '1505159940484-eb2b9f2588e2', '1533154683836-84ea7a0bc310', '1577495508048-b635879837f1', '1599946347371-68eb71b16afc'],
    generos: ['estrategia', 'roguelite'], preco: 2799, desconto: 50, promoAte: '2026-12-23T23:59:00-03:00', lancamento: '2025', classificacao: '10', modos: ['solo', 'coop'],
  }),
  ex({
    slug: 'exemplo-corredor-zero', nome: 'Corredor Zero', estudio: 'Estúdio Exemplo', pais: 'MX', duracao: '12–20 h', ram: '8 GB', espaco: '2,8 GB',
    fotos: ['1500462918059-b1a0cb512f1d', '1519608487953-e999c86e7455', '1561344640-2453889cde5b', '1518709268805-4e9042af9f23', '1550745165-9bc0b252726f', '1542751371-adc38448a05e'],
    video: PIXABAY('2019/09/02/26475-360248610'),
    generos: ['tiro', 'roguelite', 'acao'], preco: 2299, lancamento: '2026', classificacao: '14',
  }),
  ex({
    slug: 'exemplo-lanterna', nome: 'Lanterna', estudio: 'Estúdio Exemplo', pais: 'AR', duracao: '4–8 h', ram: '2 GB', espaco: '800 MB',
    fotos: ['1534214526114-0ea4d47b04f2', '1528360983277-13d401cdc186', '1601042879364-f3947d3f9c16', '1513682121497-80211f36a7d3', '1508804185872-d7badad00f7d', '1555680202-c86f0e12f086'],
    video: PIXABAY('2023/05/06/161917-824623504'),
    generos: ['ritmo', 'aconchegante'], preco: 1499, lancamento: '2026', classificacao: 'L',
  }),
  ex({
    slug: 'exemplo-trilha-verde', nome: 'Trilha Verde', estudio: 'Estúdio Exemplo', pais: 'BR', duracao: '10+ h', ram: '2 GB', espaco: '650 MB',
    fotos: ['1506260408121-e353d10b87c7', '1432958576632-8a39f6b97dc7', '1523712999610-f77fbcfc3843', '1466692476868-aef1dfb1e735', '1585320806297-9794b3e4eeae', '1416879595882-3373a0480b5b'],
    generos: ['simulacao', 'aconchegante'], preco: 0, lancamento: '2026', classificacao: 'L', plataformas: ['web', 'android', 'ios'],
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
