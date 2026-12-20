import { NA_LOJA, BASE_LOJA, ORIGEM_PORTAL, enderecoLoja } from './lib/storeHost'
import { Suspense, useState, useEffect, useRef, useCallback } from 'react'
import { Navigate, Routes, Route, useLocation, useParams } from 'react-router-dom'
import lazyWithReload from './lib/lazyWithReload'
import { ROTA_PAINEL } from './lib/painelColeta'
import { useReader } from './context/ReaderContext'
import { useAchievements } from './context/AchievementsContext'
import { useAuth } from './context/AuthContext'
import { ADMIN_EMAILS } from './config/launch'
import TrialBanner from './components/TrialBanner'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ErroLocal from './components/ErroLocal'
import ScrollToTop from './components/ScrollToTop'
import ScrollToTopOnNav from './components/ScrollToTopOnNav'
import CookieBanner from './components/CookieBanner'
import PortaoLoja from './pages/store/PortaoLoja'
import DesktopShellBar from './components/DesktopShellBar/DesktopShellBar'
import AnalyticsTracker from './components/AnalyticsTracker'
import DebugLogTracker from './components/DebugLogTracker/DebugLogTracker'
import LoginGate from './components/LoginGate/LoginGate'
import GameSessionRoute from './components/GameSessionRoute/GameSessionRoute'
const Home = lazyWithReload(() => import('./pages/site/Home/Home'))
const Musicas = lazyWithReload(() => import('./pages/content/Musicas'))
const Watch = lazyWithReload(() => import('./pages/content/watch/Watch'))
const Personagens = lazyWithReload(() => import('./pages/content/Personagens'))
const PersonagemDetalhe = lazyWithReload(() => import('./pages/content/PersonagemDetalhe'))
const HistoriasHub = lazyWithReload(() => import('./pages/content/historias/HistoriasHub'))
const HistoriaTitulo = lazyWithReload(() => import('./pages/content/historias/HistoriaTitulo'))
const LivroCapitulo = lazyWithReload(() => import('./pages/content/LivroCapitulo'))
const ContoCapitulo = lazyWithReload(() => import('./pages/content/ContoCapitulo'))
const ObraCapitulo = lazyWithReload(() => import('./pages/content/ObraCapitulo'))
const AutorCapitulo = lazyWithReload(() => import('./pages/content/AutorCapitulo'))
const Assinar = lazyWithReload(() => import('./pages/platform/Assinar'))
const ControleCelular = lazyWithReload(() => import('./pages/controle/ControleCelular'))
const Autor = lazyWithReload(() => import('./pages/site/Autor'))
const WebshardHub = lazyWithReload(() => import('./pages/content/webshard/WebshardHub'))
// Rota PRIVADA de revisão (set/2026) — sem link em navbar/footer/sitemap/
// prerender-routes.js. Só acessível por quem tem a URL direta. Apagar
// este import + a <Route> abaixo quando a comparação acabar.
const WebtoonCompare = lazyWithReload(() => import('./pages/preview/WebtoonCompare'))
const WebshardRota = lazyWithReload(() => import('./pages/content/webshard/WebshardRota'))
const UniversoLDI = lazyWithReload(() => import('./pages/content/universo-ldi/UniversoLDI'))
const UniversosHub = lazyWithReload(() => import('./pages/content/UniversosHub/UniversosHub'))
const Universo = lazyWithReload(() => import('./pages/content/Universo'))
const Quiz = lazyWithReload(() => import('./pages/site/Quiz'))
const Games = lazyWithReload(() => import('./pages/games/Games'))
const GamesWeb = lazyWithReload(() => import('./pages/games/GamesWeb'))
const Consoles = lazyWithReload(() => import('./pages/games/consoles/Consoles'))
const JogoConsole = lazyWithReload(() => import('./pages/games/consoles/JogoConsole'))
const LdiStore = lazyWithReload(() => import('./pages/store/LdiStore'))
const StoreDesejos = lazyWithReload(() => import('./pages/store/StoreDesejos'))
const StoreAcesso = lazyWithReload(() => import('./pages/store/StoreAcesso'))
const StoreConta = lazyWithReload(() => import('./pages/store/StoreConta'))
const StoreCarrinho = lazyWithReload(() => import('./pages/store/StoreCarrinho'))
const StoreLauncher = lazyWithReload(() => import('./pages/store/StoreLauncher'))
const StorePainelDemo = lazyWithReload(() => import('./pages/store/StorePainelDemo'))
const StoreDemo = lazyWithReload(() => import('./pages/store/StoreDemo'))
const StoreJogo = lazyWithReload(() => import('./pages/store/StoreJogo'))
const StoreCriador = lazyWithReload(() => import('./pages/store/StoreCriador'))
const StoreCreator = lazyWithReload(() => import('./pages/store/StoreCreator'))
const StoreNaoEncontrada = lazyWithReload(() => import('./pages/store/StoreNaoEncontrada'))
const StoreCentral = lazyWithReload(() => import('./pages/store/StoreCentral'))
const StoreEnvie = lazyWithReload(() => import('./pages/store/StoreEnvie'))
const StoreComoRecebe = lazyWithReload(() => import('./pages/store/StoreComoRecebe'))
const MiniGames = lazyWithReload(() => import('./pages/games/MiniGames/MiniGames'))
const TopTrumpsMP = lazyWithReload(() => import('./pages/games/TopTrumps/TopTrumpsMP'))
const Confronto = lazyWithReload(() => import('./pages/games/TopTrumps/confronto/Confronto'))
const MultiplayerLobby = lazyWithReload(() => import('./pages/games/MultiplayerLobby/MultiplayerLobby'))
const Leaderboard = lazyWithReload(() => import('./pages/platform/Leaderboard'))
const Login = lazyWithReload(() => import('./pages/platform/Login'))
const Cadastro = lazyWithReload(() => import('./pages/platform/Cadastro'))
const Perfil = lazyWithReload(() => import('./pages/platform/Perfil/Perfil'))
const Painel = lazyWithReload(() => import('./pages/painel/Painel'))
const Creators = lazyWithReload(() => import('./pages/creators/Creators'))
const CreatorsDestaques = lazyWithReload(() => import('./pages/creators/CreatorsDestaques'))
const Prototype = lazyWithReload(() => import('./pages/lab/Prototype/Prototype'))
const SRGRM = lazyWithReload(() => import('./pages/lab/Prototype/SRGRM/SRGRM'))
const ArenaTestbed = lazyWithReload(() => import('./pages/lab/Prototype/ArenaTestbed/ArenaTestbed'))
const LDILobby = lazyWithReload(() => import('./pages/games/LDI/Lobby'))
const LDIGame = lazyWithReload(() => import('./pages/games/LDI/Game'))
const LDIPistas = lazyWithReload(() => import('./pages/games/LDI/batalha/PistasLab'))
const LDIBatalhaLab = lazyWithReload(() => import('./pages/games/LDI/batalha/BatalhaLab'))
const LDIJogosLab = lazyWithReload(() => import('./pages/games/LDI/jogos/JogosLab'))
const JackPreview = lazyWithReload(() => import('./pages/games/JackDreamBeer/JackPreview'))
const GanguesRoute = lazyWithReload(() => import('./pages/games/Gangues/GanguesRoute'))
const GanguesFinalPreview = import.meta.env.DEV ? lazyWithReload(() => import('./pages/games/Gangues/screens/GanguesFinalPreview')) : null
const ArenaTaticsRoute = lazyWithReload(() => import('./pages/games/ArenaTatics/ArenaTaticsRoute'))
const PP = lazyWithReload(() => import('./pages/games/PesadeloParticular/PP'))
const DueloRoute = lazyWithReload(() => import('./pages/games/Duelo/DueloRoute'))
const Tamagoshi = lazyWithReload(() => import('./pages/games/Tamagoshi/Tamagoshi'))
const KernelPanic = lazyWithReload(() => import('./pages/games/KernelGames/KernelPanic/KernelPanic'))
const SlidingRafael = lazyWithReload(() => import('./pages/games/KernelGames/SlidingRafael/SlidingRafael'))
const CodigoPerdido = lazyWithReload(() => import('./pages/games/KernelGames/CodigoPerdido/CodigoPerdido'))
const MazeRafael = lazyWithReload(() => import('./pages/games/KernelGames/MazeRafael/MazeRafael'))
const GlitchRafael = lazyWithReload(() => import('./pages/games/KernelGames/GlitchRafael/GlitchRafael'))
const BulletHellRafael = lazyWithReload(() => import('./pages/games/KernelGames/BulletHellRafael/BulletHellRafael'))
const StabilizerRafael = lazyWithReload(() => import('./pages/games/KernelGames/StabilizerRafael/StabilizerRafael'))
const Loja = lazyWithReload(() => import('./pages/site/Loja/Loja'))
const Custos = lazyWithReload(() => import('./pages/site/Custos'))
const TamaPrivacidade = lazyWithReload(() => import('./pages/site/TamaPrivacidade/TamaPrivacidade'))
const Institucional = lazyWithReload(() => import('./pages/site/Institucional/Institucional'))
const WebShard = lazyWithReload(() => import('./pages/site/WebShard'))
const Calendario = lazyWithReload(() => import('./pages/site/Calendario/Calendario'))
const NotFound = lazyWithReload(() => import('./pages/site/NotFound/NotFound'))
const SearchModal = lazyWithReload(() => import('./components/SearchModal/SearchModal'))
const LDINotification = lazyWithReload(() => import('./components/LDINotification/LDINotification'))
const RadioNina = lazyWithReload(() => import('./components/RadioNina/RadioNina'))
const UnifiedNotification = lazyWithReload(() => import('./components/UnifiedNotification/UnifiedNotification'))
const ConviteSessao = lazyWithReload(() => import('./components/ConviteSessao/ConviteSessao'))
import { trackPageView } from './lib/analytics'
import { AfinidadeTracker } from './components/Recomendacoes/Recomendacoes'
import { pontoSeguro } from './lib/versaoNova'
import { guardarVoltaPosLogin } from './lib/creatorConvite'
import { creatorAtivo } from './lib/creator'
import './pages/games/Duelo/version' // side-effect: console.log version

// Jogo fora da leva atual do lançamento: só admin e creator ativo abrem
// (em andamento); o resto volta pro catálogo de jogos.
function SoAdmin({ children }) {
  const { user, perfil, carregando } = useAuth()
  if (import.meta.env.DEV && user && localStorage.getItem('ldi-qa-admin') === '1') return children
  if (ADMIN_EMAILS.includes(user?.email || '')) return children
  if (carregando || (user && !perfil)) return null
  return perfil?.is_admin === true || creatorAtivo(perfil) ? children : <Navigate to="/games" replace />
}

// Só administrador (sem creator): ferramentas de teste
// WEB SHARD reaberto pro público em 10/12/2026 (pedido do Isaias: "ninguém tá
// lendo o quadrinho"); o acesso por capítulo segue o dado (so_admin, beta,
// cascata). Só os Agradecimentos continuam fechados pra quem não é admin.
function AgradecimentosSoAdmin({ children }) {
  const { param, slug } = useParams()
  const ehAgradecimentos = param === 'agradecimentos' || slug === 'agradecimentos'
  return ehAgradecimentos ? <SoAdminMesmo to="/">{children}</SoAdminMesmo> : children
}

function SoAdminMesmo({ children, to = '/games' }) {
  const { user, perfil, carregando } = useAuth()
  if (import.meta.env.DEV && user && localStorage.getItem('ldi-qa-admin') === '1') return children
  if (ADMIN_EMAILS.includes(user?.email || '')) return children
  if (carregando || (user && !perfil)) return null
  return perfil?.is_admin === true ? children : <Navigate to={to} replace />
}

function LegacyLivroRedirect({ to }) {
  const params = useParams()
  const target = to.replace(/:(\w+)/g, (_, k) => params[k] ?? '')
  return <Navigate to={target} replace />
}

function TrocarDominio({ loja = false }) {
  const rota = useLocation()
  useEffect(() => {
    window.location.replace(loja ? enderecoLoja(window.location) : ORIGEM_PORTAL + window.location.pathname.replace(/^\/(?:fr|ja|ko|zh-hans|zh-hant)(?=\/|$)/, '') + rota.search + rota.hash)
  }, [loja, rota])
  return null
}

function AnalyticsPageView() {
  const location = useLocation()

  // Troca de tela = ponto seguro pra aplicar uma versão nova que estava esperando.
  useEffect(() => { pontoSeguro() }, [location.pathname])

  // Foi pro cadastro/login saindo de um conteúdo (jogo, história, quadrinho,
  // vídeo): depois de entrar, volta pra lá — ver destinoPosLogin.
  useEffect(() => {
    const atual = location.pathname
    if (NA_LOJA) {
      if (!/^\/(login|cadastro|perfil)(\/|$)/.test(atual)) guardarVoltaPosLogin(atual + location.search)
      return
    }
    try {
      if (/^\/(pt\/|es\/)?(games|historias|webshard|watch|contos)\b/.test(atual)) sessionStorage.setItem('ldi-ultimo-conteudo', atual)
      else if (/^\/(pt\/|es\/)?(cadastro|login)\/?$/.test(atual)) guardarVoltaPosLogin(sessionStorage.getItem('ldi-ultimo-conteudo'))
    } catch { /* sem storage */ }
  }, [location.pathname])

  useEffect(() => {
    // Espera a página trocar o <title> (Helmet + i18n da área carregando);
    // com 0ms o relatório gravava o título da tela anterior ou a chave crua.
    const timer = setTimeout(() => trackPageView(`${location.pathname}${location.search}`), 1500)
    return () => clearTimeout(timer)
  }, [location.pathname, location.search])

  return null
}

// Vitrines dentro de /games que são portal, não jogo: alargam no desktop.
const VITRINE_GAMES = /^\/games\/(web|consoles)(\/|$)/

// Portal e painel alargam no desktop; jogos e laboratório ficam na coluna de celular.
function ModoTela({ leitura }) {
  const { pathname } = useLocation()
  useEffect(() => {
    const vitrine = VITRINE_GAMES.test(pathname)
    const coluna = !vitrine && /^\/(games\/.|prototype|preview-privado)/.test(pathname)
    const texto = leitura && pathname.startsWith('/historias')
    const raiz = document.documentElement
    raiz.classList.toggle('is-wide', !coluna && !leitura)
    raiz.classList.toggle('is-leitura', Boolean(texto))
    raiz.classList.toggle('ldi-jogo', !vitrine && pathname.startsWith('/games/') && pathname.length > 7)
  }, [pathname, leitura])
  return null
}

export default function App() {
  const { readerMode } = useReader()
  const [searchOpen, setSearchOpen] = useState(false)
  const fecharBusca = useCallback(() => setSearchOpen(false), [])
  const [deferredUiReady, setDeferredUiReady] = useState(false)
  const { desbloquear } = useAchievements()
  const desbloquearRef = useRef(desbloquear)
  useEffect(() => { desbloquearRef.current = desbloquear }, [desbloquear])

  useEffect(() => {
    // Tira a UI secundária (player, notificações) do caminho crítico do
    // primeiro paint, mas garante que ela monte logo em seguida.
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setDeferredUiReady(true), { timeout: 3000 })
      : window.setTimeout(() => setDeferredUiReady(true), 1500)
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [])

  useEffect(() => {
    // Avisa a vinheta de abertura (index.html) que o app montou — ela encerra
    // respeitando o mínimo visual; nunca antes.
    window.dispatchEvent(new Event('ldi:ready'))
  }, [])

  useEffect(() => {
    const t1 = setTimeout(() => desbloquearRef.current('primeiro_acesso'), 60000)
    const t2 = setTimeout(() => desbloquearRef.current('sangue_primordial'), 600000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  return (
    <>
      <ModoTela leitura={readerMode} />
      <AnalyticsPageView />
      <AfinidadeTracker />
      <DebugLogTracker />
      <AnalyticsTracker />
      <ScrollToTopOnNav />
      {!NA_LOJA && <DesktopShellBar />}
      {!NA_LOJA && <Navbar hidden={readerMode} onSearchOpen={() => setSearchOpen(true)} />}
      {searchOpen && (
        <ErroLocal nome="busca" onErro={() => setSearchOpen(false)}>
          <Suspense fallback={null}>
            <SearchModal open={searchOpen} onClose={fecharBusca} />
          </Suspense>
        </ErroLocal>
      )}
      <Suspense fallback={<div className="route-loading" aria-hidden="true" />}>
      <div role="main" id="main-content">
      <PortaoLoja>
      <Routes>
        {/* A loja existe só no subdomínio: /ldi-store e /store (portal ou links velhos) vão pra store.illusionfight.com. */}
        <Route path="/ldi-store/*" element={<TrocarDominio loja />} />
        <Route path="/store/*" element={<TrocarDominio loja />} />
        {NA_LOJA && <>
        <Route path={BASE_LOJA + "/login"} element={<StoreAcesso />} />
        <Route path={BASE_LOJA + "/cadastro"} element={<StoreAcesso cadastro />} />
        <Route path={BASE_LOJA || '/'} element={<LdiStore />} />
        <Route path={BASE_LOJA + "/buscar"} element={<LdiStore modo="buscar" />} />
        <Route path={BASE_LOJA + "/desejos"} element={<StoreDesejos />} />
        <Route path={BASE_LOJA + "/criador"} element={<StoreCriador />} />
        <Route path={BASE_LOJA + "/central"} element={<StoreCentral />} />
        <Route path={BASE_LOJA + "/carrinho"} element={<StoreCarrinho />} />
        <Route path={BASE_LOJA + "/envie-seu-jogo"} element={<StoreEnvie />} />
        <Route path={BASE_LOJA + "/como-voce-recebe"} element={<StoreComoRecebe />} />
        <Route path={BASE_LOJA + "/launcher"} element={<StoreLauncher />} />
        <Route path={BASE_LOJA + "/conta"} element={<StoreConta />} />
        <Route path={BASE_LOJA + "/painel-demo"} element={<StorePainelDemo />} />
        <Route path={BASE_LOJA + "/:slug/demo"} element={<StoreDemo />} />
        <Route path={BASE_LOJA + "/:slug"} element={<StoreJogo />} />
        </>}
        {NA_LOJA ? <>
          {/* Área de creator da LDI Store (links de divulgação, afiliados). A área
              Creators do portal fica só em illusionfight.com/creators. */}
          <Route path="/creator" element={<StoreCreator />} />
          <Route path="/creators/*" element={<Navigate to="/creator" replace />} />
          {['termos', 'privacidade', 'contato'].map(pagina => <Route key={pagina} path={'/' + pagina} element={<Institucional key={pagina} pagina={pagina} />} />)}
          <Route path="/perfil" element={<Perfil />} />
          {['games','personagens','historias','livro','assinar','autor','musicas','watch','universos','mundo','webtoon','loja','leaderboard','quiz','prototype','custos','faq','web-shard','calendario'].map(path =>
            <Route key={path} path={'/' + path + '/*'} element={<TrocarDominio />} />)}
          {/* Caminho desconhecido na loja: 404 da própria loja, com saída para o portal.
              Antes ia direto ao portal e o cliente saía da loja sem aviso. */}
          <Route path="*" element={<StoreNaoEncontrada />} />
        </> : <>
        <Route path="/" element={<Home />} />
        <Route path="/personagens" element={<Personagens />} />
        <Route path="/personagens/:id" element={<PersonagemDetalhe />} />
        <Route path="/historias" element={<HistoriasHub />} />
        <Route path="/historias/lutas-de-ilusao" element={<HistoriaTitulo tipo="livro" />} />
        <Route path="/historias/lutas-de-ilusao/:id" element={<LivroCapitulo />} />
        <Route path="/historias/contos" element={<HistoriasHub tipo="conto" />} />
        <Route path="/historias/contos/:historia" element={<HistoriaTitulo tipo="conto" />} />
        <Route path="/historias/contos/:historia/:cap" element={<ContoCapitulo />} />
        <Route path="/historias/autor" element={<SoAdmin><HistoriaTitulo tipo="autor" /></SoAdmin>} />
        <Route path="/historias/autor/:cap" element={<SoAdmin><AutorCapitulo /></SoAdmin>} />
        <Route path="/historias/:slug" element={<HistoriaTitulo tipo="obra" />} />
        <Route path="/historias/:slug/:cap" element={<ObraCapitulo />} />
        {/* Redirects legados — /livro migrou para /historias (v10.199.0) */}
        <Route path="/livro" element={<Navigate to="/historias" replace />} />
        <Route path="/livro/contos" element={<Navigate to="/historias/contos" replace />} />
        <Route path="/livro/contos/:historia" element={<LegacyLivroRedirect to="/historias/contos/:historia" />} />
        <Route path="/livro/contos/:historia/:cap" element={<LegacyLivroRedirect to="/historias/contos/:historia/:cap" />} />
        <Route path="/livro/:id" element={<LegacyLivroRedirect to="/historias/lutas-de-ilusao/:id" />} />
        <Route path="/assinar" element={<Assinar />} />
        <Route path="/c/:codigo" element={<ControleCelular />} />
        <Route path="/autor" element={<Autor />} />
        <Route path="/musicas" element={<Musicas />} />
        <Route path="/watch" element={<Watch />} />
        <Route path="/universos" element={<UniversosHub />} />
        <Route path="/universos/lutas-de-ilusao" element={<UniversoLDI />} />
        <Route path="/universos/:universo" element={<Universo />} />
        {/* Mundo → Universos (migração v10.205.0): a rota antiga não morre. */}
        <Route path="/mundo" element={<LegacyLivroRedirect to="/universos" />} />
        <Route path="/mundo/:universo" element={<LegacyLivroRedirect to="/universos/:universo" />} />
        <Route path="/webtoon" element={<WebshardHub />} />
        <Route path="/webtoon/:param" element={<AgradecimentosSoAdmin><WebshardRota /></AgradecimentosSoAdmin>} />
        <Route path="/webtoon/:slug/:cap" element={<AgradecimentosSoAdmin><WebshardRota /></AgradecimentosSoAdmin>} />
        {/* privada, sem link em lugar nenhum — ver comentário no import acima */}
        <Route path="/preview-privado/webtoon-00-comparar" element={<WebtoonCompare />} />
        <Route path="/games/toptrumps/confronto" element={<Navigate to="/games/toptrumps" replace />} />
        <Route path="/games/toptrumps/v2" element={<Navigate to="/games/toptrumps" replace />} />
        <Route path="/games/toptrumps" element={<GameSessionRoute gameId="top_trumps" gameName="Top Trumps LDI" category="ldi"><Confronto /></GameSessionRoute>} />
        <Route path="/games/toptrumps/lobby" element={<Navigate to="/games/multiplayer/lobby?game=toptrumps&mode=free" replace />} />
        <Route path="/games/toptrumps/multiplayer" element={<GameSessionRoute gameId="top_trumps" gameName="Top Trumps LDI" category="ldi"><TopTrumpsMP /></GameSessionRoute>} />
        <Route path="/games/multiplayer/lobby" element={<GameSessionRoute gameId="top_trumps" gameName="Top Trumps LDI" category="ldi"><MultiplayerLobby /></GameSessionRoute>} />
        <Route path="/games/ldi" element={<GameSessionRoute gameId="lendas_ldi" gameName="Lendas do LDI" category="ldi"><LDILobby /></GameSessionRoute>} />
        <Route path="/games/ldi/game" element={<GameSessionRoute gameId="lendas_ldi" gameName="Lendas do LDI" category="ldi"><LDIGame /></GameSessionRoute>} />
        <Route path="/games/ldi/luta/pistas" element={<LDIPistas />} />
        {/* admin: todas as lutas liberadas pra testar */}
        <Route path="/games/ldi/luta/admin" element={<SoAdminMesmo><LDIPistas admin /></SoAdminMesmo>} />
        <Route path="/games/ldi/luta" element={<LDIBatalhaLab />} />
        <Route path="/games/ldi/jogos" element={<LDIJogosLab />} />
        {/* Jack Dream Beer: a campanha Marelia 1951 é o jogo oficial (o JackCandy antigo foi descartado em 05/12/2026) */}
        <Route path="/games/jackcandy" element={<SoAdmin><GameSessionRoute gameId="jack_dream_beer" gameName="Jack Dream Beer" category="ldi"><JackPreview /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/jackdreambeer/preview" element={<Navigate to="/games/jackcandy" replace />} />
        <Route path="/games/minigames" element={<SoAdmin><GameSessionRoute gameId="minigames" gameName="MiniGames" category="ldi"><MiniGames /></GameSessionRoute></SoAdmin>} />
        {GanguesFinalPreview && <Route path="/games/ldi-gangues/final" element={<GanguesFinalPreview />} />}
        <Route path="/games/ldi-gangues" element={<GameSessionRoute gameId="gangues" gameName="LDI Gangues" category="ldi"><GanguesRoute /></GameSessionRoute>} />
        <Route path="/games/ldi-tatics" element={<SoAdmin><GameSessionRoute gameId="tatics" gameName="LDI Tactics" category="ldi"><ArenaTaticsRoute /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/pesadelo" element={<SoAdmin><GameSessionRoute gameId="pesadelo" gameName="Pesadelo Particular" category="ldi"><PP /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/duelo" element={<SoAdmin><GameSessionRoute gameId="duelo" gameName="Duelo LDI" category="ldi"><DueloRoute /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/tamagoshi" element={<SoAdmin><GameSessionRoute gameId="tamagoshi" gameName="Tamagoshi LDI" category="ldi"><Tamagoshi /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/kernel-panic" element={<SoAdmin><GameSessionRoute gameId="kernelpanic" gameName="Kernel Panic"><KernelPanic /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/sliding-rafael" element={<SoAdmin><GameSessionRoute gameId="sliding_rafael" gameName="Sliding Rafael"><SlidingRafael /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/codigo-perdido" element={<SoAdmin><GameSessionRoute gameId="codigo_perdido" gameName="Código Perdido"><CodigoPerdido /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/maze-rafael" element={<SoAdmin><GameSessionRoute gameId="maze_rafael" gameName="Maze Rafael"><MazeRafael /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/glitch-rafael" element={<SoAdmin><GameSessionRoute gameId="glitch_rafael" gameName="Glitch Rafael"><GlitchRafael /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/bullet-hell-rafael" element={<SoAdmin><GameSessionRoute gameId="bullet_hell_rafael" gameName="Bullet Hell Rafael"><BulletHellRafael /></GameSessionRoute></SoAdmin>} />
        <Route path="/games/stabilizer-rafael" element={<SoAdmin><GameSessionRoute gameId="stabilizer_rafael" gameName="Stabilizer Rafael"><StabilizerRafael /></GameSessionRoute></SoAdmin>} />
        <Route path="/loja" element={<Loja />} />
        <Route path="/games" element={<Games />} />
        <Route path="/games/web" element={<GamesWeb />} />
        <Route path="/games/consoles" element={<Consoles />} />
        <Route path="/games/consoles/:slug" element={<JogoConsole />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/creators" element={<Creators />} />
        <Route path="/creators/destaques" element={<CreatorsDestaques />} />
        <Route path="/creator" element={<Navigate to="/creators" replace />} />
        {/* painel de administrador: rota escondida, sem link no site (ver pages/painel) */}
        <Route path={ROTA_PAINEL} element={<Painel />} />
        <Route path="/prototype" element={<Prototype />} />
        <Route path="/prototype/srgrm" element={<SRGRM />} />
        <Route path="/games/ldi-arena" element={<SoAdmin><ArenaTestbed /></SoAdmin>} />
        <Route path="/prototype/arenatestbed" element={<Navigate to="/games/ldi-arena" replace />} />
        <Route path="/custos" element={<Custos />} />
        <Route path="/tama/privacidade" element={<TamaPrivacidade />} />
        <Route path="/termos" element={<Institucional key="termos" pagina="termos" />} />
        <Route path="/privacidade" element={<Institucional key="privacidade" pagina="privacidade" />} />
        <Route path="/faq" element={<Institucional key="faq" pagina="faq" />} />
        <Route path="/contato" element={<Institucional key="contato" pagina="contato" />} />
        <Route path="/web-shard" element={<WebShard />} />
        <Route path="/calendario" element={<Calendario />} />
        <Route path="*" element={<NotFound />} />
        </>}
      </Routes>
      </PortaoLoja>
      </div>
      <Footer hidden={readerMode || NA_LOJA} />
      <TrialBanner hidden={readerMode || NA_LOJA} />
      </Suspense>
      {/* lendo um capítulo: nada por cima do texto (aviso, rádio, conquista, cookies) */}
      {!readerMode && <ScrollToTop />}
      {!NA_LOJA && deferredUiReady && !readerMode && (
        <Suspense fallback={null}>
          <LDINotification />
          <RadioNina />
          <UnifiedNotification />
        </Suspense>
      )}
      {/* convite de conta da sessão: no leitor do webtoon também (o leitor de texto tem o dele) */}
      {!NA_LOJA && deferredUiReady && (
        <Suspense fallback={null}>
          <ConviteSessao leitura={readerMode} />
        </Suspense>
      )}
      {!readerMode && <CookieBanner />}
    </>
  )
}
