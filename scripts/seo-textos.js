import { readFileSync } from 'node:fs'
import { IDIOMAS_LOJA, langHtml } from '../src/i18n/idiomasLoja.js'

const dadosLoja = IDIOMAS_LOJA.map(id => [id, JSON.parse(readFileSync(new URL(`../src/i18n/store/${id}.json`, import.meta.url))).store])
const seoLoja = chave => Object.fromEntries(dadosLoja.map(([id, dados]) => [id, dados.seo[chave]]))
export const NOMES_LOJA = dadosLoja[0][1].nativos
// Textos de SEO das páginas fixas, nos 3 idiomas (Isaias, 01/10/2026:
// "fazer a sugestão 1 e a 3"). Cada idioma tem a sua versão no Google:
// inglês na raiz, português em /pt/..., espanhol em /es/... (hreflang no
// prerender-routes.js). Os textos foram escritos pro que as pessoas DIGITAM
// na busca, em cada língua — "webtoon de luta", "ler grátis online",
// "jogo de navegador grátis", "web novel" — e não traduzidos palavra por
// palavra. Título até ~60 caracteres, descrição até ~155.
//
// Formato: caminho → { en, pt, es: [título, descrição, h1, parágrafo] } +
// meta: [prioridade, frequência, indexável].

export const IDIOMAS = ['en', 'pt', 'es']
export const HTML_LANG = Object.fromEntries(IDIOMAS_LOJA.map(id => [id, langHtml(id)]))
export const OG_LOCALE = { en: 'en_US', pt: 'pt_BR', es: 'es_LA', fr: 'fr_FR', ja: 'ja_JP', ko: 'ko_KR', 'zh-Hans': 'zh_CN', 'zh-Hant': 'zh_TW' }
export const MARCA = { en: 'Illusion Fight', pt: 'Lutas de Ilusão', es: 'Luchas de Ilusión' }

// Imagens de compartilhamento da loja (scripts/gerar-og-loja.py): uma por
// idioma latino; japonês, coreano e chinês usam a de inglês.
const OG_LOJA = 'https://store.illusionfight.com/og/loja/'
const ogLoja = nome => L => OG_LOJA + nome + '-' + (['pt', 'es', 'fr'].includes(L) ? L : 'en') + '.jpg'

export const FIXAS = {
  '/ldi-store': {
    meta: ['0.9', 'daily'],
    og: ogLoja('home'),
    loja: { tipo: 'home' },
    ...seoLoja('home'),
  },
  '/ldi-store/ldi-tama': {
    meta: ['0.8', 'weekly'],
    og: ogLoja('ldi-tama'),
    loja: { tipo: 'jogo', autor: 'LDI', generos: ['Virtual pet', 'Simulation', 'Casual'], plataformas: ['Web Browser', 'Windows', 'Android', 'Nintendo Switch'] },
    ...seoLoja('tama'),
  },
  '/ldi-store/ldi-lendas': {
    meta: ['0.8', 'weekly'],
    og: ogLoja('ldi-lendas'),
    loja: { tipo: 'jogo', autor: 'LDI', generos: ['Visual novel', 'Fighting', 'Adventure'], plataformas: ['Web Browser', 'Android'], gratis: true },
    ...seoLoja('lendas'),
  },
  '/ldi-store/machick-2': {
    meta: ['0.8', 'weekly'],
    og: 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3449040/db9fb740f0c8fe4eb7e5e6932d4782615131eca6/capsule_616x353.jpg',
    ogSize: [616, 353],
    loja: { tipo: 'jogo', autor: 'DeadPixel', generos: ['Roguelite', 'Action'], plataformas: ['Windows'] },
    ...seoLoja('machick'),
  },
  '/ldi-store/buscar': { meta: ['0.6', 'daily'], og: ogLoja('home'), ...seoLoja('buscar') },
  '/ldi-store/envie-seu-jogo': { meta: ['0.6', 'monthly'], og: ogLoja('home'), ...seoLoja('envie') },
  '/ldi-store/creator': { meta: ['0.6', 'monthly'], og: ogLoja('home'), ...seoLoja('creator') },
  '/ldi-store/como-voce-recebe': { meta: ['0.5', 'monthly'], og: ogLoja('home'), ...seoLoja('como_recebe') },
  '/login': {
    meta: ['0.0', 'yearly', false],
    en: ['Log in — Illusion Fight', 'Log in to your Illusion Fight account to pick up your stories, games and progress.', 'Log in to Illusion Fight', 'Access your account to continue your progress.'],
    pt: ['Entrar — Lutas de Ilusão | Illusion Fight', 'Entre na sua conta do Illusion Fight e continue suas histórias, jogos e progresso.', 'Entrar no Illusion Fight', 'Acesse sua conta pra continuar de onde parou.'],
    es: ['Iniciar sesión — Illusion Fight', 'Entra a tu cuenta de Illusion Fight y sigue tus historias, juegos y progreso.', 'Iniciar sesión en Illusion Fight', 'Accede a tu cuenta para seguir donde te quedaste.'],
  },
  '/creators': {
    meta: ['0.0', 'yearly', false],
    og: '/og/creators.jpg',
    en: ['Creators — Illusion Fight', 'The creators and press area of Illusion Fight: art, press kit, topics and the stories behind Lutas de Ilusão.', 'Illusion Fight Creators', 'Art, press kit and the stories behind the universe, for creators and press.'],
    pt: ['Creators — Lutas de Ilusão | Illusion Fight', 'A área de creators e imprensa do Illusion Fight: artes, kit de imprensa, pautas e as histórias por trás de Lutas de Ilusão.', 'Área Creator do Illusion Fight', 'Artes, kit de imprensa e as histórias por trás do universo, pra creators e imprensa.'],
    es: ['Creators — Illusion Fight', 'El área de creators y prensa de Illusion Fight: arte, kit de prensa, temas y las historias detrás de Lutas de Ilusão.', 'Área Creator de Illusion Fight', 'Arte, kit de prensa y las historias detrás del universo, para creators y prensa.'],
  },
  '/creators/destaques': {
    meta: ['0.5', 'weekly', true],
    og: '/og/creators.jpg',
    en: ['Creators — Illusion Fight', 'Videos, posts and reviews by creators about Lutas de Ilusão: novel, webtoon, music and games.', 'Made by creators', 'Content by creators about the Lutas de Ilusão universe.'],
    pt: ['Creators — Lutas de Ilusão | Illusion Fight', 'Vídeos, posts e análises de creators sobre Lutas de Ilusão: livro, webtoon, músicas e jogos.', 'Feito pelos creators', 'Conteúdo de creators sobre o universo de Lutas de Ilusão.'],
    es: ['Creators — Illusion Fight', 'Videos, posts y reseñas de creators sobre Lutas de Ilusão: libro, webtoon, música y juegos.', 'Hecho por los creators', 'Contenido de creators sobre el universo de Lutas de Ilusão.'],
  },
  '/cadastro': {
    meta: ['0.0', 'yearly', false],
    en: ['Create a free account — Illusion Fight', 'Create your free account to read every chapter in full and save your games and achievements on any device.', 'Create a free account', 'Read every chapter in full and save your progress on any device.'],
    pt: ['Criar conta grátis — Lutas de Ilusão | Illusion Fight', 'Crie sua conta grátis pra ler os capítulos inteiros e salvar jogos e conquistas em qualquer aparelho.', 'Crie sua conta grátis', 'Leia os capítulos inteiros e salve seu progresso em qualquer aparelho.'],
    es: ['Crear cuenta gratis — Illusion Fight', 'Crea tu cuenta gratis para leer los capítulos completos y guardar tus juegos y logros en cualquier dispositivo.', 'Crea tu cuenta gratis', 'Lee los capítulos completos y guarda tu progreso en cualquier dispositivo.'],
  },
  '/personagens': {
    meta: ['0.9', 'monthly'],
    en: ['Characters — Kim, Jack, Nina and the LDI Arena | Illusion Fight', 'Meet the fighters of Illusion Fight: Kim, Jack, Nina, Helena, Shuntaro and the whole cast of the street-fight and arena action webcomic.', 'Illusion Fight characters', 'Kim, the school\'s King of Brawls who sells candy on buses to pay the bills; Jack and his cane Vitória; Nina and the katana Angel. The fighters, their stories, fighting styles and place in the Illusion Fight universe.'],
    pt: ['Personagens de Lutas de Ilusão — Kim, Jack, Nina e a arena LDI', 'Conheça os lutadores de Lutas de Ilusão: Kim, Jack, Nina, Helena, Shuntaro e todo o elenco do webtoon de briga de rua e arena.', 'Personagens de Lutas de Ilusão', 'Kim, o Rei das Brigas da escola, que vende bala em ônibus pra pagar as contas; Jack e a bengala Vitória; Nina e a katana Angel. Os lutadores, suas histórias, estilos de luta e o lugar de cada um no universo de Lutas de Ilusão.'],
    es: ['Personajes de Luchas de Ilusión — Kim, Jack, Nina y la arena LDI', 'Conoce a los luchadores de Luchas de Ilusión: Kim, Jack, Nina, Helena, Shuntaro y todo el elenco del webtoon de peleas callejeras y arena.', 'Personajes de Luchas de Ilusión', 'Kim, el Rey de las Peleas de la escuela, que vende dulces en los autobuses para pagar las cuentas; Jack y su bastón Vitória; Nina y la katana Angel. Los luchadores, sus historias, estilos de pelea y su lugar en el universo de Luchas de Ilusión.'],
  },
  '/historias': {
    meta: ['0.9', 'weekly'],
    og: '/og/historias.jpg',
    en: ['Read Free Stories Online (Ad-Free) — Web Novel & Tales | Illusion Fight', 'Read free stories online with zero ads: the Illusion Fight web novel, Illusion Tales short stories and dark fantasy worlds by Isaias Leal.', 'Illusion Fight stories', 'The whole Illusion Fight reading universe in one place: the main storyline, the tales and other stories.'],
    pt: ['Ler Histórias Online Grátis e Sem Anúncios — Livro e Contos | LDI', 'Leia histórias online grátis e sem anúncios: o livro de Lutas de Ilusão, Contos de Ilusão e mundos de fantasia sombria de Isaias Leal.', 'Histórias de Lutas de Ilusão', 'Todo o universo de leitura de Lutas de Ilusão num lugar só: a história principal, os contos e outras obras.'],
    es: ['Leer Historias Online Gratis y Sin Anuncios — Novela y Cuentos | LDI', 'Lee historias online gratis y sin anuncios: la novela Luchas de Ilusión, Cuentos de Ilusión y fantasía oscura de Isaias Leal. Directo en tu móvil.', 'Historias de Luchas de Ilusión', 'Todo el universo de lectura de Luchas de Ilusión en un solo lugar: la historia principal, los cuentos y otras obras.'],
  },
  '/historias/lutas-de-ilusao': {
    meta: ['0.9', 'weekly'],
    og: '/og/historias.jpg',
    en: ['Illusion Fight — Free Web Novel, Read Online by Chapter', 'Read the Illusion Fight web novel online for free, chapter by chapter: Kim, 17, in a virtual arena where the pain is 100% real.', 'The Illusion Fight novel', 'Follow the published chapters of the novel that expands the LDI universe.'],
    pt: ['Lutas de Ilusão — livro online grátis, capítulo por capítulo', 'Leia o livro Lutas de Ilusão online e grátis, capítulo por capítulo: Kim, 17 anos, numa arena virtual onde a dor é 100% real.', 'O livro Lutas de Ilusão', 'Acompanhe os capítulos publicados do livro que expande o universo LDI.'],
    es: ['Luchas de Ilusión — novela online gratis, capítulo a capítulo', 'Lee la novela Luchas de Ilusión online y gratis, capítulo a capítulo: Kim, 17 años, en una arena virtual donde el dolor es 100% real.', 'La novela Luchas de Ilusión', 'Sigue los capítulos publicados de la novela que expande el universo LDI.'],
  },
  '/historias/contos': {
    meta: ['0.7', 'weekly'],
    og: '/og/historias.jpg',
    en: ['Illusion Tales — Free Short Stories Online | Illusion Fight', 'Free short stories from the Illusion Fight universe: Alan, Nina, Jack and the band — other characters, the same world. Read online.', 'Illusion Tales', 'Side stories from the Illusion Fight universe — characters and experiences that expand the LDI arena beyond the main storyline.'],
    pt: ['Contos de Ilusão — contos para ler online grátis | Lutas de Ilusão', 'Contos grátis do universo de Lutas de Ilusão: Alan, Nina, Jack e a banda — outros personagens, o mesmo mundo. Leia online.', 'Contos de Ilusão', 'Histórias paralelas do universo de Lutas de Ilusão — personagens e vivências que expandem a arena LDI além da linha principal.'],
    es: ['Cuentos de Ilusión — cuentos para leer online gratis | Luchas de Ilusión', 'Cuentos gratis del universo de Luchas de Ilusión: Alan, Nina, Jack y la banda — otros personajes, el mismo mundo. Lee online.', 'Cuentos de Ilusión', 'Historias paralelas del universo de Luchas de Ilusión — personajes y vivencias que expanden la arena LDI más allá de la línea principal.'],
  },
  '/historias/mundo-das-sombras': {
    meta: ['0.6', 'monthly'],
    en: ['The Shadow World — Dark Fantasy Novel | Illusion Fight', 'The Shadow World, a dark fantasy novel by Isaias Leal. Book 1 of the Discovery Saga. Coming soon, for free, on Illusion Fight.', 'The Shadow World', 'Minus is nine years old and has already lost everything three times. The mark on his shoulder draws the shadows. Dark fantasy from the creator of Illusion Fight.'],
    pt: ['Mundo das Sombras — livro de fantasia sombria | Lutas de Ilusão', 'Mundo das Sombras, fantasia sombria de Isaias Leal. Livro 1 da Saga do Descobrimento. Em breve, grátis, no portal de Lutas de Ilusão.', 'Mundo das Sombras', 'Minus tem nove anos e já perdeu tudo três vezes. A marca no ombro atrai as sombras. Fantasia sombria do criador de Lutas de Ilusão.'],
    es: ['Mundo de las Sombras — novela de fantasía oscura | Luchas de Ilusión', 'Mundo de las Sombras, fantasía oscura de Isaias Leal. Libro 1 de la Saga del Descubrimiento. Muy pronto, gratis, en Luchas de Ilusión.', 'Mundo de las Sombras', 'Minus tiene nueve años y ya lo perdió todo tres veces. La marca en su hombro atrae a las sombras. Fantasía oscura del creador de Luchas de Ilusión.'],
  },
  '/historias/mar-de-cinzas': {
    meta: ['0.6', 'monthly'],
    en: ['Sea of Ashes — Cosmic Horror Dark Fantasy | Illusion Fight', 'Sea of Ashes, a dark fantasy of cosmic horror and oppression by Isaias Leal. Arc I. Coming soon, for free, on Illusion Fight.', 'Sea of Ashes', 'Seventeen years old, a white dress, a groom with three dead wives — and something at the bottom of the ocean that has been waiting for thirty thousand years.'],
    pt: ['Mar de Cinzas — fantasia sombria e horror cósmico | Lutas de Ilusão', 'Mar de Cinzas, fantasia sombria de horror cósmico e opressão de Isaias Leal. Arco I. Em breve, grátis, no portal de Lutas de Ilusão.', 'Mar de Cinzas', 'Dezessete anos, um vestido branco, um noivo com três esposas mortas — e algo no fundo do oceano que espera há trinta mil anos.'],
    es: ['Mar de Cenizas — fantasía oscura y horror cósmico | Luchas de Ilusión', 'Mar de Cenizas, fantasía oscura de horror cósmico y opresión de Isaias Leal. Arco I. Muy pronto, gratis, en Luchas de Ilusión.', 'Mar de Cenizas', 'Diecisiete años, un vestido blanco, un novio con tres esposas muertas — y algo en el fondo del océano que espera hace treinta mil años.'],
  },
  '/watch': {
    meta: ['0.8', 'weekly'],
    og: '/og/webshard.jpg',
    pt: ['Watch — Vídeos de Lutas de Ilusão', 'Assista a cenas do quadrinho Lutas de Ilusão.', 'Watch', 'Assista a cenas do quadrinho Lutas de Ilusão.'],
    en: ['Watch — Illusion Fight Videos', 'Watch scenes from the Illusion Fight comic.', 'Watch', 'Watch scenes from the Illusion Fight comic.'],
    es: ['Watch — Videos de Luchas de Ilusión', 'Mira escenas del cómic Luchas de Ilusión.', 'Watch', 'Mira escenas del cómic Luchas de Ilusión.'],
  },
  '/webtoon': {
    meta: ['0.9', 'weekly'],
    og: '/og/webshard.jpg',
    en: ['Free Action Webtoon Online (No Ads) — Read Now | Illusion Fight', 'Read Illusion Fight free online with zero ads: vertical action webtoon like manhwa and manga. Kim and the fighters of Bravara, right in your browser.', 'WEB SHARD — Illusion Fight', 'Illusion Fight is the first WEB SHARD series: a vertical fighting comic published in free chapters right here on the site. If you like manga, manhwa, Street Fighter, Mortal Kombat or Dragon Ball Z, you will recognize the rhythm: street fights, blood and an arena where the pain is real.'],
    pt: ['Webtoon de Luta Grátis Online e Sem Anúncios | Lutas de Ilusão', 'Leia Lutas de Ilusão grátis online e sem anúncios: webtoon vertical de ação no ritmo de mangá e manhwa. Kim e os lutadores de Bravara.', 'WEB SHARD — Lutas de Ilusão', 'Lutas de Ilusão é a primeira série WEB SHARD: um quadrinho vertical de luta, publicado em capítulos grátis aqui no site. Se você curte mangá, manhwa, Street Fighter, Mortal Kombat ou Dragon Ball Z, vai reconhecer o ritmo: briga de rua, sangue e uma arena onde a dor é real.'],
    es: ['Webtoon Gratis Online y Sin Anuncios — Cómic de Acción | Luchas de Ilusión', 'Lee webtoon gratis online y sin anuncios: Luchas de Ilusión en capítulos verticales al ritmo del manga y el manhwa. Acción 100% gratis en tu navegador.', 'WEB SHARD — Luchas de Ilusión', 'Luchas de Ilusión es la primera serie WEB SHARD: un cómic vertical de peleas, publicado en capítulos gratis aquí en el sitio. Si te gusta el manga, el manhwa, Street Fighter, Mortal Kombat o Dragon Ball Z, vas a reconocer el ritmo: peleas callejeras, sangre y una arena donde el dolor es real.'],
  },
  '/webtoon/lutas-de-ilusao': {
    meta: ['0.8', 'weekly'],
    og: '/og/webshard.jpg',
    en: ['Illusion Fight Webtoon — All Chapters Free | WEB SHARD', 'Read Illusion Fight, the vertical action webtoon: Kim, 17, in a virtual arena where the pain is 100% real. Free, in English, Portuguese and Spanish.', 'Illusion Fight — WEB SHARD', 'Bravara, 2XXX. In the LDI, the pain is real and winning is everything. Kim, 17, sells candy on the bus and never cared about some rich-kid game. Until he lost a bet.'],
    pt: ['Lutas de Ilusão webtoon — todos os capítulos grátis | WEB SHARD', 'Leia Lutas de Ilusão, o webtoon vertical de ação: Kim, 17 anos, numa arena virtual onde a dor é 100% real. Grátis, em português, inglês e espanhol.', 'Lutas de Ilusão — WEB SHARD', 'Bravara, 2XXX. No LDI, a dor é real e vencer é tudo. Kim, 17 anos, vende bala no ônibus e nunca ligou pra jogo de playboy. Até perder uma aposta.'],
    es: ['Luchas de Ilusión webtoon — todos los capítulos gratis | WEB SHARD', 'Lee Luchas de Ilusión, el webtoon vertical de acción: Kim, 17 años, en una arena virtual donde el dolor es 100% real. Gratis, en español, portugués e inglés.', 'Luchas de Ilusión — WEB SHARD', 'Bravara, 2XXX. En el LDI, el dolor es real y ganar lo es todo. Kim, 17 años, vende dulces en el autobús y nunca le importó un juego de niños ricos. Hasta que perdió una apuesta.'],
  },
  '/musicas': {
    meta: ['0.8', 'monthly'],
    og: '/og/musicas.jpg',
    en: ['Illusion Fight Soundtrack — Listen Free on Nina Radio', 'Listen to the original Illusion Fight soundtrack for free: the anime openings, the songs of Kim and Jack\'s band and Nina Radio exclusives.', 'Illusion Fight music', 'Discover and listen to the original songs of the LDI universe.'],
    pt: ['Trilha sonora de Lutas de Ilusão — ouça grátis na Rádio Nina', 'Ouça grátis a trilha original de Lutas de Ilusão: as aberturas do anime, as músicas da banda do Kim e do Jack e as exclusivas da Rádio Nina.', 'Músicas de Lutas de Ilusão', 'Descubra e ouça as músicas originais do universo LDI.'],
    es: ['Banda sonora de Luchas de Ilusión — escucha gratis en Radio Nina', 'Escucha gratis la banda sonora original de Luchas de Ilusión: las aperturas del anime, las canciones de la banda de Kim y Jack y las exclusivas de Radio Nina.', 'Música de Luchas de Ilusión', 'Descubre y escucha las canciones originales del universo LDI.'],
  },
  '/universos': {
    meta: ['0.8', 'monthly'],
    en: ['Dark Fantasy & Action Universes — Lore, Maps & Races | Illusion Fight', 'Explore three original universes by Isaias Leal for free: Illusion Fight, The Shadow World and Sea of Ashes. Lore, races, maps and glossaries.', 'The Illusion Fight universes', "Explore the worldbuilding of the creator's three universes: Illusion Fight, The Shadow World and Sea of Ashes."],
    pt: ['Universos de Fantasia Sombria e Ação — Lore e Mapas | Lutas de Ilusão', 'Explore grátis os três universos de Isaias Leal: Lutas de Ilusão, Mundo das Sombras e Mar de Cinzas. Lore, raças, mapas e glossários.', 'Os universos de Lutas de Ilusão', 'Explore a construção de mundo dos três universos do autor: Lutas de Ilusão, Mundo das Sombras e Mar de Cinzas.'],
    es: ['Universos de Fantasía Oscura y Acción — Lore y Mapas | Luchas de Ilusión', 'Explora gratis los tres universos de Isaias Leal: Luchas de Ilusión, Mundo de las Sombras y Mar de Cenizas. Lore, razas, mapas y glosarios.', 'Los universos de Luchas de Ilusión', 'Explora la construcción de mundo de los tres universos del autor: Luchas de Ilusión, Mundo de las Sombras y Mar de Cenizas.'],
  },
  '/universos/lutas-de-ilusao': {
    meta: ['0.8', 'monthly'],
    en: ['The World of Illusion Fight — Bravara, the LDI Arena and Lore', 'Explore Bravara, the LDI arena, the characters, factions and history of the Illusion Fight universe.', 'The world of Illusion Fight', 'Discover the lore, places, organizations and events of the LDI universe.'],
    pt: ['O mundo de Lutas de Ilusão — Bravara, a arena LDI e a lore', 'Explore Bravara, a arena LDI, os personagens, as facções e a história do universo de Lutas de Ilusão.', 'O mundo de Lutas de Ilusão', 'Descubra a lore, os lugares, as organizações e os eventos do universo LDI.'],
    es: ['El mundo de Luchas de Ilusión — Bravara, la arena LDI y el lore', 'Explora Bravara, la arena LDI, los personajes, las facciones y la historia del universo de Luchas de Ilusión.', 'El mundo de Luchas de Ilusión', 'Descubre el lore, los lugares, las organizaciones y los eventos del universo LDI.'],
  },
  '/universos/mundo-das-sombras': {
    meta: ['0.5', 'monthly'],
    en: ['The Shadow World — universe and glossary | Illusion Fight', 'The worldbuilding of The Shadow World: the Shadows and the Illuminated, the Marked, the Shield and the Arc 1 glossary.', 'The Shadow World universe', 'The Shadows and the Illuminated, the Marked, the Shield — what the characters know by the end of Arc 1.'],
    pt: ['Mundo das Sombras — universo e glossário | Lutas de Ilusão', 'A construção de mundo de Mundo das Sombras: as Sombras e os Iluminados, os Marcados, o Escudo e o glossário do Arco 1.', 'O universo de Mundo das Sombras', 'As Sombras e os Iluminados, os Marcados, o Escudo — o que os personagens sabem até o fim do Arco 1.'],
    es: ['Mundo de las Sombras — universo y glosario | Luchas de Ilusión', 'La construcción de mundo de Mundo de las Sombras: las Sombras y los Iluminados, los Marcados, el Escudo y el glosario del Arco 1.', 'El universo de Mundo de las Sombras', 'Las Sombras y los Iluminados, los Marcados, el Escudo — lo que los personajes saben al final del Arco 1.'],
  },
  '/universos/mar-de-cinzas': {
    meta: ['0.5', 'monthly'],
    en: ['Sea of Ashes — the Thalvorn universe | Illusion Fight', 'The worldbuilding of Sea of Ashes: Thalvorn, its races, the six human crowns, the creatures of the ocean and the cosmic horror.', 'The Sea of Ashes universe', 'Thalvorn: an ocean of islands run on the memory of dead gods. Races, human crowns and what lives at the bottom.'],
    pt: ['Mar de Cinzas — o universo de Thalvorn | Lutas de Ilusão', 'A construção de mundo de Mar de Cinzas: Thalvorn, suas raças, as seis coroas humanas, as criaturas do oceano e o horror cósmico.', 'O universo de Mar de Cinzas', 'Thalvorn: um oceano de ilhas movido pela memória de deuses mortos. Raças, coroas humanas e o que vive no fundo.'],
    es: ['Mar de Cenizas — el universo de Thalvorn | Luchas de Ilusión', 'La construcción de mundo de Mar de Cenizas: Thalvorn, sus razas, las seis coronas humanas, las criaturas del océano y el horror cósmico.', 'El universo de Mar de Cenizas', 'Thalvorn: un océano de islas movido por la memoria de dioses muertos. Razas, coronas humanas y lo que vive en el fondo.'],
  },
  '/autor': {
    meta: ['0.7', 'monthly'],
    og: '/og/autor.jpg',
    en: ['Isaias Leal — Creator of Illusion Fight', 'Isaias Leal: writer, game producer and sound engineer with 50+ shipped games. Creator of Illusion Fight: webtoon, novel, games and soundtrack.', 'The author of Illusion Fight', 'Writer, game producer and sound engineer. Isaias Leal shipped more than 50 games for Nintendo, PlayStation and Xbox and has been building Illusion Fight since he was 17: novel, webtoon, games and original soundtrack, all made independently.'],
    pt: ['Isaias Leal — criador de Lutas de Ilusão', 'Isaias Leal: escritor, produtor de games e engenheiro de som, com mais de 50 jogos lançados. Criador de Lutas de Ilusão: webtoon, livro, jogos e trilha.', 'O autor de Lutas de Ilusão', 'Escritor, produtor de games e engenheiro de som. Isaias Leal lançou mais de 50 jogos para Nintendo, PlayStation e Xbox e constrói Lutas de Ilusão desde os 17 anos: livro, webtoon, jogos e trilha original, tudo feito de forma independente.'],
    es: ['Isaias Leal — creador de Luchas de Ilusión', 'Isaias Leal: escritor, productor de videojuegos e ingeniero de sonido, con más de 50 juegos publicados. Creador de Luchas de Ilusión.', 'El autor de Luchas de Ilusión', 'Escritor, productor de videojuegos e ingeniero de sonido. Isaias Leal publicó más de 50 juegos para Nintendo, PlayStation y Xbox y construye Luchas de Ilusión desde los 17 años: novela, webtoon, juegos y banda sonora original, todo de forma independiente.'],
  },
  '/assinar': {
    meta: ['0.6', 'monthly'],
    en: ['100% Free — Illusion Fight', 'Everything on Illusion Fight is free: comics, stories, browser games and music. No card, no ads. Subscription coming soon.', 'Illusion Fight is 100% free', 'Comics, stories, games and music: everything live on Illusion Fight is free. An optional subscription is coming soon.'],
    pt: ['100% grátis — Lutas de Ilusão', 'Tudo em Lutas de Ilusão é grátis: quadrinhos, histórias, jogos no navegador e músicas. Sem cartão e sem anúncio. Assinatura em breve.', 'Lutas de Ilusão é 100% grátis', 'Quadrinhos, histórias, jogos e músicas: tudo o que está no ar em Lutas de Ilusão é grátis. Uma assinatura opcional chega em breve.'],
    es: ['100% gratis — Luchas de Ilusión', 'Todo en Luchas de Ilusión es gratis: cómics, historias, juegos en el navegador y música. Sin tarjeta y sin anuncios. Suscripción próximamente.', 'Luchas de Ilusión es 100% gratis', 'Cómics, historias, juegos y música: todo lo que está en línea en Luchas de Ilusión es gratis. Una suscripción opcional llega pronto.'],
  },
  '/termos': {
    meta: ['0.2', 'yearly'],
    en: ['Terms of use — Illusion Fight', 'Terms of use for illusionfight.com: free content, optional account, community rules and rights over the works.', 'Terms of use', 'Rules for using illusionfight.com: the site is in beta until the 2027 launch, the content is free, the account is optional and the works belong to their author.'],
    pt: ['Termos de uso — Lutas de Ilusão', 'Termos de uso do illusionfight.com: conteúdo grátis, conta opcional, regras de convivência e direitos sobre as obras.', 'Termos de uso', 'Regras de uso do illusionfight.com: o site está em beta até o lançamento em 2027, o conteúdo é grátis, a conta é opcional e as obras pertencem ao autor.'],
    es: ['Términos de uso — Luchas de Ilusión', 'Términos de uso de illusionfight.com: contenido gratis, cuenta opcional, reglas de convivencia y derechos sobre las obras.', 'Términos de uso', 'Reglas de uso de illusionfight.com: el sitio está en beta hasta el lanzamiento en 2027, el contenido es gratis, la cuenta es opcional y las obras pertenecen al autor.'],
  },
  '/privacidade': {
    meta: ['0.3', 'yearly'],
    en: ['Privacy Policy — Illusion Fight', 'How illusionfight.com handles your data: optional account, no ads, no data sales, Google Analytics only with consent.', 'Privacy Policy', 'illusionfight.com shows no ads and sells no data. The account is optional. Google Analytics runs only if you accept cookies. To delete your data, write to lutasdeilusao@gmail.com.'],
    pt: ['Política de Privacidade — Lutas de Ilusão', 'Como o illusionfight.com trata seus dados: conta opcional, sem anúncios, sem venda de dados, Google Analytics só com aceite.', 'Política de Privacidade', 'O illusionfight.com não exibe anúncios e não vende dados. A conta é opcional. O Google Analytics só roda se você aceitar os cookies. Pra apagar seus dados, escreva pra lutasdeilusao@gmail.com.'],
    es: ['Política de Privacidad — Luchas de Ilusión', 'Cómo illusionfight.com trata tus datos: cuenta opcional, sin anuncios, sin venta de datos, Google Analytics solo con consentimiento.', 'Política de Privacidad', 'illusionfight.com no muestra anuncios y no vende datos. La cuenta es opcional. Google Analytics solo funciona si aceptas las cookies. Para borrar tus datos, escribe a lutasdeilusao@gmail.com.'],
  },
  '/faq': {
    meta: ['0.4', 'monthly'],
    en: ['FAQ — Illusion Fight', 'Is Illusion Fight free? Do I need an account? When is the launch? Quick answers about the site and the universe.', 'Frequently asked questions', 'Illusion Fight is 100% free, the account is optional, the official launch is in 2027 and the games run in your browser in Portuguese, English and Spanish.'],
    pt: ['Perguntas frequentes — Lutas de Ilusão', 'Lutas de Ilusão é grátis? Precisa de conta? Quando é o lançamento? Respostas rápidas sobre o site e o universo.', 'Perguntas frequentes', 'Lutas de Ilusão é 100% grátis, a conta é opcional, o lançamento oficial é em 2027 e os jogos rodam no navegador em português, inglês e espanhol.'],
    es: ['Preguntas frecuentes — Luchas de Ilusión', '¿Luchas de Ilusión es gratis? ¿Necesito cuenta? ¿Cuándo es el lanzamiento? Respuestas rápidas sobre el sitio y el universo.', 'Preguntas frecuentes', 'Luchas de Ilusión es 100% gratis, la cuenta es opcional, el lanzamiento oficial es en 2027 y los juegos funcionan en el navegador en portugués, inglés y español.'],
  },
  '/contato': {
    meta: ['0.3', 'yearly'],
    en: ['Contact — Illusion Fight', 'Talk to Illusion Fight: questions, bugs, partnerships, press and data requests.', 'Contact', 'Write to lutasdeilusao@gmail.com for questions, bugs in the site or games, partnerships, press and requests about your data.'],
    pt: ['Contato — Lutas de Ilusão', 'Fale com Lutas de Ilusão: dúvidas, erros, parcerias, imprensa e pedidos sobre seus dados.', 'Contato', 'Escreva pra lutasdeilusao@gmail.com: dúvidas, erros no site ou nos jogos, parcerias, imprensa e pedidos sobre seus dados.'],
    es: ['Contacto — Luchas de Ilusión', 'Habla con Luchas de Ilusión: dudas, errores, alianzas, prensa y pedidos sobre tus datos.', 'Contacto', 'Escribe a lutasdeilusao@gmail.com para dudas, errores en el sitio o en los juegos, alianzas, prensa y pedidos sobre tus datos.'],
  },
  '/games': {
    meta: ['0.8', 'weekly'],
    og: '/og/games.jpg',
    en: ['Free Browser Games (No Download, No Ads) — RPG & Fighting | LDI Games', 'Play free browser games with zero ads and nothing to download: interactive graphic novel, gang RPG, card game and minigames on mobile or PC.', 'Illusion Fight games', 'Play for free right now in the Illusion Fight universe, right in your browser with nothing to download, or meet the console games coming in 2027 to Switch, PS5, Xbox, Steam, Android and iOS.'],
    pt: ['Jogos Grátis no Navegador (Sem Baixar e Sem Anúncios) | LDI Games', 'Jogue grátis direto no navegador, sem baixar e sem anúncios: graphic novel interativa, RPG de gangue, Super Trunfo e minigames no celular ou PC.', 'Jogos de Lutas de Ilusão', 'Jogue grátis agora no universo de Lutas de Ilusão, direto no navegador e sem baixar nada, ou conheça os jogos de console que chegam em 2027 ao Switch, PS5, Xbox, Steam, Android e iOS.'],
    es: ['Juegos Gratis en el Navegador (Sin Descargar y Sin Anuncios) | LDI Games', 'Juega gratis en tu navegador, sin descargar y sin anuncios: novela gráfica interactiva, RPG de pandillas, cartas Top Trumps y minijuegos en móvil o PC.', 'Juegos de Luchas de Ilusión', 'Juega gratis ahora en el universo de Luchas de Ilusión, directo en el navegador y sin descargar nada, o conoce los juegos de consola que llegan en 2027 a Switch, PS5, Xbox, Steam, Android e iOS.'],
  },
  '/loja': {
    meta: ['0.7', 'monthly'],
    en: ['Shop — Illusion Fight', 'Find DIX and digital items from the Illusion Fight universe.', 'Illusion Fight shop', 'Explore digital items and ways to support the Illusion Fight universe.'],
    pt: ['Loja — Lutas de Ilusão', 'Encontre DIX e itens digitais do universo de Lutas de Ilusão.', 'Loja de Lutas de Ilusão', 'Itens digitais e formas de apoiar o universo de Lutas de Ilusão.'],
    es: ['Tienda — Luchas de Ilusión', 'Encuentra DIX y objetos digitales del universo de Luchas de Ilusión.', 'Tienda de Luchas de Ilusión', 'Objetos digitales y formas de apoyar el universo de Luchas de Ilusión.'],
  },
  '/quiz': {
    meta: ['0.5', 'monthly', false],
    en: ['Illusion Fight Quiz — How Well Do You Know the LDI?', 'Test your knowledge of Illusion Fight and the LDI universe.', 'Illusion Fight quiz', 'Answer questions and find out how well you know the LDI arena.'],
    pt: ['Quiz de Lutas de Ilusão — quanto você sabe do LDI?', 'Teste seus conhecimentos sobre Lutas de Ilusão e o universo LDI.', 'Quiz de Lutas de Ilusão', 'Responda as perguntas e descubra quanto você conhece da arena LDI.'],
    es: ['Quiz de Luchas de Ilusión — ¿cuánto sabes del LDI?', 'Pon a prueba lo que sabes de Luchas de Ilusión y el universo LDI.', 'Quiz de Luchas de Ilusión', 'Responde las preguntas y descubre cuánto conoces la arena LDI.'],
  },
  '/custos': {
    meta: ['0.4', 'monthly'],
    en: ['Platform costs — Illusion Fight', 'See the costs and the structure that keep the Illusion Fight platform running.', 'Platform costs', 'Transparency about the structure and costs behind the Illusion Fight project.'],
    pt: ['Custos da plataforma — Lutas de Ilusão', 'Veja os custos e a estrutura que mantêm a plataforma de Lutas de Ilusão no ar.', 'Custos da plataforma', 'Transparência sobre a estrutura e os custos por trás do projeto Lutas de Ilusão.'],
    es: ['Costos de la plataforma — Luchas de Ilusión', 'Mira los costos y la estructura que mantienen la plataforma de Luchas de Ilusión en línea.', 'Costos de la plataforma', 'Transparencia sobre la estructura y los costos detrás del proyecto Luchas de Ilusión.'],
  },
  '/tama/privacidade': {
    meta: ['0.3', 'yearly'],
    en: ['LDI Tama Privacy Policy — Illusion Fight', 'Privacy Policy of the LDI Tama app (Android): no ads, no account required, progress stays on your device.', 'Privacy Policy — LDI Tama', 'LDI Tama has no ads and asks for no account; your progress stays only on your device. It sends anonymous usage statistics (random install ID, no name, email, location or advertising ID) to our own server to improve the game, kept up to 12 months; you can turn them off in Options. Reminders are local notifications. To delete data, uninstall the app or clear its data in Android settings; for any request write to lutasdeilusao@gmail.com. Effective December 8, 2026.'],
    pt: ['Política de Privacidade do LDI Tama — Lutas de Ilusão', 'Política de Privacidade do app LDI Tama (Android): sem anúncios, sem conta obrigatória, progresso só no seu aparelho.', 'Política de Privacidade — LDI Tama', 'O LDI Tama não tem anúncios e não pede conta; seu progresso fica só no seu aparelho. Envia estatísticas de uso anônimas (ID de instalação aleatório, sem nome, e-mail, localização nem ID de publicidade) pro nosso próprio servidor pra melhorar o jogo, guardadas por até 12 meses; dá pra desligar em Opções. Os avisos são notificações locais. Pra apagar dados, desinstale o app ou limpe os dados dele nas configurações do Android; pra qualquer pedido escreva pra lutasdeilusao@gmail.com. Em vigor desde 08/12/2026.'],
    es: ['Política de Privacidad de LDI Tama — Luchas de Ilusión', 'Política de Privacidad de la app LDI Tama (Android): sin anuncios, sin cuenta obligatoria, progreso solo en tu dispositivo.', 'Política de Privacidad — LDI Tama', 'LDI Tama no tiene anuncios y no pide cuenta; tu progreso se queda solo en tu dispositivo. Envía estadísticas de uso anónimas (ID de instalación aleatorio, sin nombre, correo, ubicación ni ID de publicidad) a nuestro propio servidor para mejorar el juego, guardadas hasta 12 meses; puedes desactivarlas en Opciones. Los avisos son notificaciones locales. Para borrar datos, desinstala la app o borra sus datos en los ajustes de Android; para cualquier solicitud escribe a lutasdeilusao@gmail.com. En vigor desde el 08/12/2026.'],
  },
  '/web-shard': {
    meta: ['0.6', 'monthly'],
    og: '/og/webshard.jpg',
    en: ['WEB SHARD: Vertical Webcomic and Manga in Composed Pages — Illusion Fight', "WEB SHARD is Illusion Fight's own format: composed vertical pages built for scrolling on your phone. Learn what it is and read the debut series.", "WEB SHARD — Illusion Fight's own format", 'A reading format created by Illusion Fight: composed vertical pages designed for scrolling on your phone.'],
    pt: ['WEB SHARD: webtoon e mangá vertical em páginas compostas | Lutas de Ilusão', 'WEB SHARD é o formato próprio de Lutas de Ilusão: páginas verticais compostas pra rolar no celular. Entenda o que é e leia a série de estreia.', 'WEB SHARD — o formato de Lutas de Ilusão', 'Um formato de leitura criado por Lutas de Ilusão: páginas verticais compostas, pensadas pra rolar no celular.'],
    es: ['WEB SHARD: webtoon y manga vertical en páginas compuestas | Luchas de Ilusión', 'WEB SHARD es el formato propio de Luchas de Ilusión: páginas verticales compuestas para deslizar en el celular. Descubre qué es y lee la serie de estreno.', 'WEB SHARD — el formato de Luchas de Ilusión', 'Un formato de lectura creado por Luchas de Ilusión: páginas verticales compuestas, pensadas para deslizar en el celular.'],
  },
  '/calendario': {
    meta: ['0.8', 'weekly'],
    en: ['Release Calendar — Season 1 | Illusion Fight', 'Follow the releases of chapters, WEB SHARD, games, music and partners of Illusion Fight.', 'Release calendar', 'See the public Season 1 calendar and follow every release channel of the Illusion Fight universe.'],
    pt: ['Calendário de lançamentos — Temporada 1 | Lutas de Ilusão', 'Acompanhe os lançamentos de capítulos, WEB SHARD, jogos, músicas e parceiros de Lutas de Ilusão.', 'Calendário de lançamentos', 'Veja o calendário público da Temporada 1 e acompanhe cada lançamento do universo de Lutas de Ilusão.'],
    es: ['Calendario de lanzamientos — Temporada 1 | Luchas de Ilusión', 'Sigue los lanzamientos de capítulos, WEB SHARD, juegos, música y socios de Luchas de Ilusión.', 'Calendario de lanzamientos', 'Mira el calendario público de la Temporada 1 y sigue cada lanzamiento del universo de Luchas de Ilusión.'],
  },
  '/leaderboard': {
    meta: ['0.5', 'weekly', false],
    en: ['Leaderboard — Illusion Fight', 'Follow the player rankings of the Illusion Fight universe.', 'Illusion Fight leaderboard', 'See the arena player standings.'],
    pt: ['Ranking — Lutas de Ilusão', 'Acompanhe o ranking dos jogadores do universo de Lutas de Ilusão.', 'Ranking de Lutas de Ilusão', 'Veja a classificação dos jogadores da arena.'],
    es: ['Ranking — Luchas de Ilusión', 'Sigue el ranking de jugadores del universo de Luchas de Ilusión.', 'Ranking de Luchas de Ilusión', 'Mira la clasificación de los jugadores de la arena.'],
  },
  '/games/web': {
    meta: ['0.8', 'weekly'],
    og: '/og/games.jpg',
    en: ['Free Web Games — Play Now in Your Browser | Illusion Fight', 'Play the Illusion Fight web games for free right now: LDI Gangs, LDI Legends and LDI Trumps, in your browser on mobile or PC, with nothing to download and no ads.', 'Free web games', 'Free games you play right now in your browser: a gang RPG, a narrative RPG with rhythm fights and an online card game, all from the Illusion Fight universe.'],
    pt: ['Jogos Web Grátis — Jogue Agora no Navegador | Lutas de Ilusão', 'Jogue agora, de graça, os jogos web de Lutas de Ilusão: LDI Gangues, LDI Lendas e LDI Super Trunfo, no navegador do celular ou do PC, sem baixar e sem anúncios.', 'Jogos web grátis', 'Jogos grátis para jogar agora mesmo no navegador: RPG de gangue, RPG narrativo com luta no ritmo e Super Trunfo online, tudo no universo de Lutas de Ilusão.'],
    es: ['Juegos Web Gratis — Juega Ya en el Navegador | Luchas de Ilusión', 'Juega gratis ahora los juegos web de Luchas de Ilusión: LDI Gangues, Leyendas LDI y LDI Trumps, en el navegador del móvil o del PC, sin descargar y sin anuncios.', 'Juegos web gratis', 'Juegos gratis para jugar ya en el navegador: RPG de pandillas, RPG narrativo con peleas al ritmo y cartas online, todo en el universo de Luchas de Ilusión.'],
  },
  '/games/consoles': {
    meta: ['0.7', 'weekly'],
    en: ['Console Games — Switch, PS5, Xbox, Steam & Mobile | Illusion Fight', 'Illusion Fight games are coming to Nintendo Switch, PlayStation 5, Xbox, Steam, Android and iOS in 2027. Meet LDI Tama, first in line.', 'Console games', 'In 2027 the Illusion Fight universe leaves the browser and lands on every platform: Nintendo Switch, PlayStation 5, Xbox, Steam, Android and iOS.'],
    pt: ['Jogos de Console — Switch, PS5, Xbox, Steam e Celular | Lutas de Ilusão', 'Os jogos de Lutas de Ilusão chegam ao Nintendo Switch, PlayStation 5, Xbox, Steam, Android e iOS em 2027. Conheça o LDI Tama, o primeiro da fila.', 'Jogos de console', 'Em 2027 o universo de Lutas de Ilusão sai do navegador e chega a todas as plataformas: Nintendo Switch, PlayStation 5, Xbox, Steam, Android e iOS.'],
    es: ['Juegos de Consola — Switch, PS5, Xbox, Steam y Móvil | Luchas de Ilusión', 'Los juegos de Luchas de Ilusión llegan a Nintendo Switch, PlayStation 5, Xbox, Steam, Android e iOS en 2027. Conoce LDI Tama, el primero de la fila.', 'Juegos de consola', 'En 2027 el universo de Luchas de Ilusión sale del navegador y llega a todas las plataformas: Nintendo Switch, PlayStation 5, Xbox, Steam, Android e iOS.'],
  },
  '/games/consoles/ldi-tama': {
    meta: ['0.7', 'weekly'],
    en: ['LDI Tama — Virtual Pet for Switch, PS5, Xbox, PC & Mobile | Illusion Fight', 'You work odd jobs so your pet can live like royalty. LDI Tama launches on Nintendo Switch in February 2027 and is also coming to PlayStation 5, Xbox, Steam, Android and iOS. Watch the trailer.', 'LDI Tama', 'Hatch an egg, adopt one of ten troublemakers and work seven odd jobs, from delivery to mascot dancing, to give your pet a life of luxury: a decorated home, good food and trips to Paris, Tokyo and the Pantanal.'],
    pt: ['LDI Tama — Bichinho Virtual para Switch, PS5, Xbox, PC e Celular | Lutas de Ilusão', 'Você rala nos bicos e o seu pet vive como rei. LDI Tama chega ao Nintendo Switch em fevereiro de 2027 e também sai para PlayStation 5, Xbox, Steam, Android e iOS. Assista ao trailer.', 'LDI Tama', 'Choque um ovo, adote um dos dez encrenqueiros e encare sete bicos, da entrega no trânsito à dancinha de mascote, para dar vida de luxo ao seu pet: casa decorada, comida boa e viagens para Paris, Tóquio e o Pantanal.'],
    es: ['LDI Tama — Mascota Virtual para Switch, PS5, Xbox, PC y Móvil | Luchas de Ilusión', 'Tú trabajas en changas y tu mascota vive como reina. LDI Tama llega a Nintendo Switch en febrero de 2027 y también sale para PlayStation 5, Xbox, Steam, Android e iOS. Mira el tráiler.', 'LDI Tama', 'Eclosiona un huevo, adopta a uno de los diez traviesos y haz siete changas, del reparto a bailar disfrazado de mascota, para darle a tu mascota una vida de lujo: casa decorada, buena comida y viajes a París, Tokio y el Pantanal.'],
  },
  '/games/ldi': {
    meta: ['0.6', 'monthly'],
    en: ['LDI Legends — Free Narrative RPG | Illusion Fight', 'Play LDI Legends, the free narrative RPG of the Illusion Fight universe, right in your browser.', 'LDI Legends', 'Step into the narrative adventure and write your story in the LDI arena.'],
    pt: ['LDI Lendas — RPG narrativo grátis | Lutas de Ilusão', 'Jogue LDI Lendas, o RPG narrativo grátis do universo de Lutas de Ilusão, direto no navegador.', 'LDI Lendas', 'Entre na aventura narrativa e escreva sua história na arena LDI.'],
    es: ['Leyendas LDI — RPG narrativo gratis | Luchas de Ilusión', 'Juega Leyendas LDI, el RPG narrativo gratis del universo de Luchas de Ilusión, directo en el navegador.', 'Leyendas LDI', 'Entra en la aventura narrativa y escribe tu historia en la arena LDI.'],
  },
  '/games/ldi/luta/pistas': {
    meta: ['0.3', 'monthly', false],
    en: ['Rhythm Duel — LDI Legends', 'Try two, three and four lanes in rhythm combat.', 'Rhythm Duel', 'Try the LDI Legends rhythm combat prototype.'],
    pt: ['Duelo de Ritmo — Lendas do LDI', 'Teste lutas rítmicas de duas, três e quatro pistas.', 'Duelo de Ritmo', 'Teste o protótipo de combate rítmico do Lendas do LDI.'],
    es: ['Duelo de Ritmo — Leyendas LDI', 'Prueba combates rítmicos de dos, tres y cuatro carriles.', 'Duelo de Ritmo', 'Prueba el prototipo de combate rítmico de Leyendas LDI.'],
  },
  '/games/ldi-gangues': {
    meta: ['0.6', 'monthly'],
    og: '/og/gangues.jpg',
    en: ['LDI Gangs — Free Gang RPG in Your Browser | Illusion Fight', 'Build your crew, take over the streets of Marélia and fight bosses in LDI Gangs, a free gang RPG you play right in your browser.', 'LDI Gangs', 'Form your gang, recruit fighters and take every territory of Marélia, from the Track to the Rooftop.'],
    pt: ['LDI Gangues — jogo de gangue grátis no navegador | Lutas de Ilusão', 'Monte sua tropa, tome as ruas de Marélia e encare os chefões em LDI Gangues, RPG de gangue grátis direto no navegador.', 'LDI Gangues', 'Funde sua gangue, recrute lutadores e tome cada território de Marélia, da Pista até a Laje.'],
    es: ['LDI Gangues — juego de pandillas gratis en el navegador | Luchas de Ilusión', 'Arma tu banda, toma las calles de Marélia y enfrenta a los jefes en LDI Gangues, RPG de pandillas gratis directo en el navegador.', 'LDI Gangues', 'Funda tu pandilla, recluta luchadores y toma cada territorio de Marélia, de la Pista a la Azotea.'],
  },
  '/games/toptrumps': {
    meta: ['0.6', 'monthly'],
    og: '/og/toptrumps.jpg',
    en: ['LDI Trumps — Free Online Card Game in Your Browser | Illusion Fight', 'Play LDI Trumps free in your browser: collect Illusion Fight fighter cards, build decks, and face tables, towers, cups and bluffs at the Grand Casino of Kronos.', 'LDI Trumps', 'Collect cards from the Illusion Fight cast, open packs, build your deck and climb the tables, towers and cups of the Grand Casino of Kronos.'],
    pt: ['LDI Super Trunfo — Jogo de cartas grátis no navegador | Lutas de Ilusão', 'Jogue LDI Super Trunfo grátis no navegador: colecione cartas dos lutadores de Lutas de Ilusão, monte decks, encare mesas, torres, copas e blefes no Grande Cassino do Kronos.', 'LDI Super Trunfo', 'Colecione cartas do elenco de Lutas de Ilusão, abra packs, monte seu deck e desafie as mesas, torres e copas do Grande Cassino do Kronos.'],
    es: ['LDI Trumps — Juego de cartas online gratis | Luchas de Ilusión', 'Juega LDI Trumps gratis en tu navegador: colecciona cartas de los luchadores de Luchas de Ilusión, arma mazos y enfrenta mesas, torres, copas y faroles en el Gran Casino de Kronos.', 'LDI Trumps', 'Colecciona cartas del elenco de Luchas de Ilusión, abre sobres, arma tu mazo y desafía las mesas, torres y copas del Gran Casino de Kronos.'],
  },
}

export const HOME = {
  en: ['Illusion Fight — Free Fighting Webtoon, Web Novel and Browser Games', 'Illusion Fight: a brutal fighting universe in the spirit of Street Fighter, Mortal Kombat and Dragon Ball Z. Free webtoon, novel and browser games.', 'Illusion Fight: webtoon, stories and games in one universe', 'Street fights, blood and a virtual arena where the pain is real. Kim, 17, sells candy on buses to pay the bills, studies on a scholarship and fights his way up the LDI. Read the WEB SHARD webtoon and the novel chapter by chapter for free, meet the characters and play free browser games: gang RPG, card game, minigames and more, nothing to download.'],
  pt: ['Lutas de Ilusão — webtoon de luta, livro e jogos grátis | Illusion Fight', 'Lutas de Ilusão: universo de luta brutal no espírito de Street Fighter, Mortal Kombat e Dragon Ball Z. Webtoon, livro e jogos grátis no navegador.', 'Lutas de Ilusão: webtoon, histórias e jogos num universo só', 'Briga de rua, sangue e uma arena virtual onde a dor é de verdade. Kim, 17 anos, vende bala em ônibus pra pagar as contas, estuda de bolsista e sobe no LDI na porrada. Leia o webtoon WEB SHARD e o livro em capítulos, online e de graça, conheça os personagens e jogue grátis no navegador: RPG de gangue, Super Trunfo, minigames e mais, sem baixar nada.'],
  es: ['Luchas de Ilusión — webtoon de peleas, novela y juegos gratis | Illusion Fight', 'Luchas de Ilusión: universo de peleas brutal al estilo de Street Fighter, Mortal Kombat y Dragon Ball Z. Webtoon, novela y juegos gratis online.', 'Luchas de Ilusión: webtoon, historias y juegos en un solo universo', 'Peleas callejeras, sangre y una arena virtual donde el dolor es real. Kim, 17 años, vende dulces en los autobuses para pagar las cuentas, estudia becado y sube en el LDI a golpes. Lee el webtoon WEB SHARD y la novela por capítulos, online y gratis, conoce a los personajes y juega gratis en el navegador: RPG de pandillas, juego de cartas, minijuegos y más, sin descargar nada.'],
}

// Rótulos da página estática (o que o Google lê fora do título)
export const UI = {
  en: { nav: ['Stories', 'WEB SHARD', 'Games', 'Characters', 'Universes', 'Watch'], verTambem: 'See also', migalha: 'Breadcrumb', cap: 'Chapter', resto: 'Create a free account to read the next chapters before the public release.', todos: 'All chapters', personagens: 'Characters', todosPersonagens: 'All characters', lerHistorias: 'Read the stories', contos: 'Illusion Tales', todosContos: 'All Illusion Tales', livro: 'The Novel — Illusion Fight', jogos: 'Games', pagina: 'page', fatos: ['Nickname', 'Age', 'Group', 'Weapon', 'Fighting style', 'Elemental affinity', 'Ranking'], personagemTitulo: '{nome} — Illusion Fight character', capLivro: '{titulo} — Illusion Fight novel, chapter {n}', capConto: '{nome} — chapter {n}: {titulo} | Illusion Fight', hubConto: '{nome} — Illusion Tales | Illusion Fight', obraCap: '{nome} — {titulo} | Illusion Fight', ep: '{titulo} — Illusion Fight webtoon, chapter {n}', epExtra: 'Read this chapter of Illusion Fight, the action and fighting webtoon, online for free in English, Portuguese and Spanish.', livroExtra: 'Read it online for free in English. Portuguese and Spanish versions are also available.', gratis: 'Read it online for free on Illusion Fight.', oQueEWebshard: 'What is WEB SHARD', todosEps: 'Illusion Fight — all chapters' },
  pt: { nav: ['Histórias', 'WEB SHARD', 'Jogos', 'Personagens', 'Universos', 'Watch'], verTambem: 'Veja também', migalha: 'Navegação', cap: 'Capítulo', resto: 'Crie sua conta grátis pra ler os próximos capítulos antes da versão pública.', todos: 'Todos os capítulos', personagens: 'Personagens', todosPersonagens: 'Todos os personagens', lerHistorias: 'Ler as histórias', contos: 'Contos de Ilusão', todosContos: 'Todos os Contos de Ilusão', livro: 'O livro — Lutas de Ilusão', jogos: 'Jogos', pagina: 'página', fatos: ['Apelido', 'Idade', 'Grupo', 'Arma', 'Estilo de luta', 'Afinidade elemental', 'Ranking'], personagemTitulo: '{nome} — personagem de Lutas de Ilusão', capLivro: '{titulo} — Lutas de Ilusão, livro, capítulo {n}', capConto: '{nome} — capítulo {n}: {titulo} | Lutas de Ilusão', hubConto: '{nome} — Contos de Ilusão | Lutas de Ilusão', obraCap: '{nome} — {titulo} | Lutas de Ilusão', ep: '{titulo} — webtoon Lutas de Ilusão, capítulo {n}', epExtra: 'Leia este capítulo de Lutas de Ilusão, o webtoon de ação e luta, online e grátis em português, inglês e espanhol.', livroExtra: 'Leia online e grátis em português. Também em inglês e espanhol.', gratis: 'Leia online e grátis no portal de Lutas de Ilusão.', oQueEWebshard: 'O que é WEB SHARD', todosEps: 'Lutas de Ilusão — todos os capítulos' },
  es: { nav: ['Historias', 'WEB SHARD', 'Juegos', 'Personajes', 'Universos', 'Watch'], verTambem: 'Ver también', migalha: 'Navegación', cap: 'Capítulo', resto: 'Crea tu cuenta gratis para leer los próximos capítulos antes de la versión pública.', todos: 'Todos los capítulos', personagens: 'Personajes', todosPersonagens: 'Todos los personajes', lerHistorias: 'Leer las historias', contos: 'Cuentos de Ilusión', todosContos: 'Todos los Cuentos de Ilusión', livro: 'La novela — Luchas de Ilusión', jogos: 'Juegos', pagina: 'página', fatos: ['Apodo', 'Edad', 'Grupo', 'Arma', 'Estilo de pelea', 'Afinidad elemental', 'Ranking'], personagemTitulo: '{nome} — personaje de Luchas de Ilusión', capLivro: '{titulo} — Luchas de Ilusión, novela, capítulo {n}', capConto: '{nome} — capítulo {n}: {titulo} | Luchas de Ilusión', hubConto: '{nome} — Cuentos de Ilusión | Luchas de Ilusión', obraCap: '{nome} — {titulo} | Luchas de Ilusión', ep: '{titulo} — webtoon Luchas de Ilusión, capítulo {n}', epExtra: 'Lee este capítulo de Luchas de Ilusión, el webtoon de acción y peleas, online y gratis en español, portugués e inglés.', livroExtra: 'Léela online y gratis en español. También en portugués e inglés.', gratis: 'Lee online y gratis en el portal de Luchas de Ilusión.', oQueEWebshard: 'Qué es WEB SHARD', todosEps: 'Luchas de Ilusión — todos los capítulos' },
}

export const preencher = (modelo, vars) => modelo.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
