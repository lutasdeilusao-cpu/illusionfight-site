// Catálogo dos jogos de console (Switch, PlayStation 5, Xbox, Steam, Android, iOS).
// Pra lançar um jogo novo: arte em src/assets/images/games/consoles/<slug>/,
// um item aqui e os textos em src/i18n/consoles/<lang>.json → consoles.jogos.<chave>.
// A lista (/games/consoles) e a página do jogo (/games/consoles/<slug>) leem só daqui.
import tamaCapa from '../../../assets/images/games/consoles/ldi-tama/capa.webp'
import tamaHero from '../../../assets/images/games/consoles/ldi-tama/hero.webp'
import tamaHeroVertical from '../../../assets/images/games/consoles/ldi-tama/hero-vertical.webp'
import tamaHeroSemTitulo from '../../../assets/images/games/consoles/ldi-tama/hero-sem-titulo.webp'
import tamaLogo from '../../../assets/images/games/consoles/ldi-tama/logo.webp'
import tamaPets from '../../../assets/images/games/consoles/ldi-tama/pets.webp'
import empregoEntregador from '../../../assets/images/games/consoles/ldi-tama/emprego-entregador.webp'
import empregoGarcom from '../../../assets/images/games/consoles/ldi-tama/emprego-garcom.webp'
import empregoDiarista from '../../../assets/images/games/consoles/ldi-tama/emprego-diarista.webp'
import empregoServente from '../../../assets/images/games/consoles/ldi-tama/emprego-servente.webp'
import empregoLavajato from '../../../assets/images/games/consoles/ldi-tama/emprego-lavajato.webp'
import empregoRepositor from '../../../assets/images/games/consoles/ldi-tama/emprego-repositor.webp'
import empregoPanfleteiro from '../../../assets/images/games/consoles/ldi-tama/emprego-panfleteiro.webp'

// Nome de loja/plataforma é marca: não traduz. O status de cada uma vem do i18n
// (consoles.status.<status>).
export const PLATAFORMAS = {
  switch: 'Nintendo Switch',
  ps5: 'PlayStation 5',
  xbox: 'Xbox',
  steam: 'Steam · PC',
  android: 'Google Play · Android',
  ios: 'App Store · iOS',
}

// Toda a linha de 2027 sai em todas as plataformas, nesta ordem.
const TODAS = ['switch', 'ps5', 'xbox', 'steam', 'android', 'ios']

export const JOGOS_CONSOLE = [
  {
    slug: 'ldi-tama',
    chave: 'ldi_tama',
    nome: 'LDI Tama',
    ano: 2027,
    // Vídeo do canal oficial no YouTube por idioma; sem vídeo no idioma, cai no pt.
    trailer: { pt: 'V9zH2WJ6Tfo' },
    // heroVertical já traz o logo (porta da entrada); heroPagina é a arte sem título,
    // pra página do jogo no celular, onde o logo entra por cima.
    arte: { capa: tamaCapa, hero: tamaHero, heroVertical: tamaHeroVertical, heroPagina: tamaHeroSemTitulo, logo: tamaLogo, pets: tamaPets },
    empregos: [
      { id: 'entregador', arte: empregoEntregador },
      { id: 'garcom', arte: empregoGarcom },
      { id: 'diarista', arte: empregoDiarista },
      { id: 'servente', arte: empregoServente },
      { id: 'lavajato', arte: empregoLavajato },
      { id: 'repositor', arte: empregoRepositor },
      { id: 'panfleteiro', arte: empregoPanfleteiro },
    ],
    // O Switch já está na fila de aprovação da Nintendo; o resto chega em 2027.
    plataformas: TODAS.map(id => ({ id, status: id === 'switch' ? 'aprovacao' : 'em_breve' })),
  },
]

export const jogoConsolePorSlug = (slug) => JOGOS_CONSOLE.find(j => j.slug === slug) || null

export const trailerDoJogo = (jogo, locale) => jogo.trailer[locale] || jogo.trailer.pt
