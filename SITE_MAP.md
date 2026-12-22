# ILLUSIONFIGHT.COM — MAPA DO SITE E DO PROJETO

> Referência do estado atual do projeto para navegação humana e contexto de IA.
> `SITE_VERSION` **10.490.1**.
> Última atualização: 20/12/2026.
> Este documento descreve só o que existe hoje. Histórico de mudanças não pertence aqui.
> Regras de trabalho, arquivos proibidos e decisões arquiteturais: `AGENTS.md`.

## 1. Visão geral

- Site oficial: `https://illusionfight.com/`
- Repositório: `https://github.com/lutasdeilusao-cpu/illusionfight-site`
- Aplicação: SPA React hospedada no GitHub Pages, com domínio próprio e fallback de rotas.
- Stack: Vite 8, React 19, React Router 7, Zustand 5, Framer Motion 12, Supabase JS 2, React Helmet Async, React Markdown e three.js (só no painel do golpe do LDI Gangues, carregado sob demanda).
- Backend: Supabase para autenticação, persistência, realtime e Edge Functions; Stripe para assinaturas.
- Idiomas: inglês (raiz), português (`/pt/...`) e espanhol (`/es/...`). O prefixo do endereço vira o `basename` do roteador (`src/lib/idiomaUrl.js`); sem prefixo, vale a conta, depois `ldi-locale`, depois o idioma do aparelho.
- Estilos: CSS global e arquivos `.css` associados aos componentes; sem CSS-in-JS.
- Fontes (Google Fonts, carregadas em `index.html`): IBM Plex Sans, Rajdhani, JetBrains Mono, Share Tech Mono, Orbitron, Bebas Neue, Bangers (base); **Cinzel** + **Cormorant Garamond** + **EB Garamond** + **Fira Code** (temas dos universos em `Universo.css`). Tokens em `src/index.css` (`--font-display`, `--font-body`, `--font-mono`, `--font-title`).
- Versões: todas centralizadas em `src/config/version.js`.
- Build: `npm run build` executa Vite e depois `scripts/prerender-routes.js`; sourcemaps estão habilitados.

- **Demo da Steam no painel (migration 056):** a coleta marca a origem `steam` (versão do shell em `campanha`); `profiles.origem_cadastro` ('web'/'steam') vem do signUp, e `steam_primeiro_em`/`steam_visto_em` são gravados por `marcar_acesso_steam()` quando a conta entra pela demo. Aba **Steam** do painel (`PainelSteam.jsx`, RPC `painel_steam`).

## 2. Entradas e composição global

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Entrada HTML, metadados, analytics, restauração da URL da SPA e a **abertura (vinheta)** — ver §2.1 |
| `src/main.jsx` | Montagem React e composição dos providers |
| `src/App.jsx` | Layout global e fonte de verdade das rotas client-side |
| `src/index.css` | Reset, variáveis e estilos globais |
| `vite.config.js` | Vite com `base: '/'` e `build.sourcemap: true` |
| `public/404.html` | Captura URLs diretas no GitHub Pages e redireciona para a SPA |
| `public/sitemap.xml` | Sitemap público para buscadores; não confundir com este documento |
| `public/_redirects` | Normalização de URLs públicas |
| `public/CNAME` | Domínio oficial |
| `public/manifest.webmanifest` | Instalação PWA e abertura fullscreen/standalone em dispositivos compatíveis |
| `public/sw.js` | Service worker: push notifications + cache de áudio da Rádio Nina (músicas/propagandas do R2, `nina-audio-v1`) |

### 2.1 Abertura (vinheta de carregamento)

Inline em `index.html`, **antes** do React — um componente montaria tarde demais. Objetivo: cobrir o vão entre o HTML estático de SEO que já vem no `#root` (gerado por `prerender-routes.js`, texto cru sem o visual real) e o momento em que o bundle React monta por cima. Sem ela o visitante veria o texto cru antes do site.

- **Detecção é por cache real, não por dia de calendário.** `prerender-routes.js` extrai o hash de conteúdo do chunk de entrada (ex.: `index-qeKNvZ-p.js` — o mesmo em toda rota) e grava em `<meta name="ldi-build">`. O script compara esse hash com `localStorage['ldi-intro-build']` (o hash do último build que terminou de montar nesse navegador — gravado só no evento `ldi:ready`, nunca no teto de segurança).
  - **Hash bate** (`provavelCache = true`, bundle quase certo já em cache — deploy não mudou): modo silencioso — mesma classe `--static` (logo/wordmark visíveis na hora, sem animação), **sem som**, **sem espera mínima** (`MIN = 0`). Cobre só o necessário e some assim que o React monta.
  - **Hash não bate ou nunca visitou** (deploy novo ou 1ª visita — cache miss de verdade): show completo — logo com scale-in + glow pulsante, wordmark em `RacingGames` com varredura de luz, barra de progresso ciano→roxo, som. Duração **mínimo 2 s, teto absoluto 4 s**. Com `prefers-reduced-motion` vira `--static` (sem keyframes, sem som, sem espera mínima).
  - O show completo toca **uma vez por sessão** (`sessionStorage['ldi-intro-sessao']`); depois disso a vinheta só cobre o carregamento, sem espera. Clique, toque ou tecla pulam a espera mínima (o texto cru continua coberto até o app montar). Com `prefers-reduced-motion`, nunca há show nem espera.
  - Em ambos os casos, teto de **4 s** como rede de segurança caso `ldi:ready` nunca dispare.
- `App.jsx` dispara `window.dispatchEvent(new Event('ldi:ready'))` ao montar; a vinheta encerra assim que recebe o evento, respeitando o mínimo (0 ou 2000/600ms conforme o caso).
- Visual: `#ldi-intro` fixo (z-index 2147483000, acima de tudo), símbolo IF (`/favicon-ldi.png`, já em cache pelo ícone da aba — zero download extra). Texto: `LUTAS DE ILUSÃO` (pt/es) ou `ILLUSION FIGHT` (en) via `ldi-locale`.
- Som: `public/sounds/intro.mp3` (Mixkit #164, licença Mixkit, 1,9 s, mono 64 kbps, `loudnorm` + fade) tocado a `volume 0.22`, só quando é cache miss de verdade. Autoplay pode ser bloqueado pelo navegador antes da 1ª interação — o `play()` rejeitado é engolido e **a entrada nunca depende do som**.
- Outros sons de arquivo de verdade (fora dos bips sintetizados de `src/lib/sfx.js`) — mesma convenção `public/sounds/<jogo>-*.mp3`, banco gratuito de uso comercial + nota de licença aqui: `gangues-saves-impact.mp3`/`gangues-saves-tijolo.mp3` (`GanguesSaveSelect.jsx`); `gangues-trinca-corrente.mp3` (trecho de "Metal chain" da SoundDino, royalty-free/sem atribuição), `gangues-trinca-soco.mp3` ("Body punch quick hit" da Mixkit, licença Mixkit) e `gangues-trinca-ahh.mp3` (grito do próprio Trinca, arquivo fornecido pelo Isaias, sem licença de terceiro) — soco animado do Trinca, `DramaticDice.jsx`.
- Ao terminar, o overlay é removido do DOM (não só escondido) e `html.ldi-intro-on` (trava de scroll) é retirada.

Ordem dos providers em `src/main.jsx`:

```text
ReaderProvider
└── HelmetProvider
    └── BrowserRouter (basename = prefixo de idioma)
        └── AuthProvider
            └── DixProvider
                └── AchievementsProvider
                    └── TutorialProgressProvider
                        └── EventosProvider
                            └── LanguageProvider
                                └── RadioNinaProvider
                                    └── App
```

Componentes montados globalmente por `App.jsx`: `AnalyticsPageView`, `AfinidadeTracker` (uso do portal para recomendações), `DebugLogTracker` (só contas admin), `AnalyticsTracker`, `ScrollToTopOnNav`, `DesktopShellBar` (só runtime steam-demo), `Navbar`, `SearchModal`, `Footer`, `TrialBanner`, `ScrollToTop`, `LDINotification`, `RadioNina`, `UnifiedNotification` e `CookieBanner`. `AnalyticsTracker` registra cliques, submits e profundidade de scroll sem capturar valores digitados. A Navbar é uma faixa azul-escura de 48 px, fixa e com espaçador no fluxo, mantendo o hero abaixo dela (§10.1). O hambúrguer é a única navegação; não existe barra de links de desktop. O `TrialBanner` fica no fluxo normal, depois do rodapé, e só aparece quando o visitante chega ao fim da página; o `readerMode` oculta Navbar, TrialBanner e Footer durante leitura.

## 3. Rotas atuais

`src/App.jsx` é a autoridade. Parâmetros dinâmicos aparecem com `:id`. Os jogos da vitrine passam por `GameSessionRoute`, que só mede a sessão de jogo.

### 3.1 Site e conteúdo

| Rota | Página | Arquivo principal |
|---|---|---|
| `/` | Home | `src/pages/site/Home/Home.jsx` |
| `/personagens` | Catálogo de personagens | `src/pages/content/Personagens.jsx` |
| `/personagens/:id` | Detalhe de personagem | `src/pages/content/PersonagemDetalhe.jsx` |
| `/historias` | Hub de histórias no padrão WEB SHARD (destaque, estante, próximos, recentes) | `src/pages/content/historias/HistoriasHub.jsx` |
| `/historias/lutas-de-ilusao` | Página do título da linha principal | `src/pages/content/historias/HistoriaTitulo.jsx` (`tipo="livro"`) |
| `/historias/lutas-de-ilusao/:id` | Leitor de capítulo | `src/pages/content/LivroCapitulo.jsx` |
| `/historias/contos` | Hub filtrado só nos Contos de Ilusão | `src/pages/content/historias/HistoriasHub.jsx` (`tipo="conto"`) |
| `/historias/contos/:historia(/:cap)` | Título do conto e leitor | `src/pages/content/historias/HistoriaTitulo.jsx` (`tipo="conto"`) / `ContoCapitulo.jsx` |
| `/historias/:slug` | Título de obra de outro universo (Mundo das Sombras, Mar de Cinzas) | `src/pages/content/historias/HistoriaTitulo.jsx` (`tipo="obra"`) |
| `/historias/:slug/:cap` | Leitor de capítulo de obra | `src/pages/content/ObraCapitulo.jsx` |
| `/livro` → `/historias`, `/livro/contos` → `/historias/contos`, `/livro/:id` → `/historias/lutas-de-ilusao/:id` | Redirects 301 legados | `src/App.jsx` (`LegacyLivroRedirect`) + `public/_redirects` + `public/livro/index.html` + prerender REDIRECTS |
| `/webtoon` | Hub WEB SHARD (títulos, destaque, capítulos recentes, manifesto) | `src/pages/content/webshard/WebshardHub.jsx` |
| `/webtoon/:param` | Slug de título → página do título; senão capítulo de Lutas de Ilusão (URL legada `/webtoon/01`; `/webtoon/00` antigo redireciona pro 01) | `src/pages/content/webshard/WebshardRota.jsx` → `WebshardTitulo.jsx` / `WebshardLeitor.jsx` |
| `/webtoon/:slug/:cap` | Leitor dos demais títulos (`lutas-de-ilusao` redireciona pra URL legada) | `src/pages/content/webshard/WebshardRota.jsx` → `WebshardLeitor.jsx` |
| `/musicas` | Músicas | `src/pages/content/Musicas.jsx` |
| `/universos` | Portal dos universos (entrada) | `src/pages/content/UniversosHub/UniversosHub.jsx` |
| `/universos/lutas-de-ilusao` | Lore do universo LDI, página interativa por seções (hero com sigilo, Personagens, Mitologia só para assinante/creator/admin, Dois mundos MDR/MDI, Mapa com radar, Linha do tempo que acende, Arena com roda de elementais e régua do SDR, Xakaxi com cartas que viram, Glossário com busca) e índice flutuante embaixo | `src/pages/content/universo-ldi/UniversoLDI.jsx` (seções em `universo-ldi/secoes/`) |
| `/universos/:universo` | Worldbuilding (Mundo das Sombras, Mar de Cinzas) | `src/pages/content/Universo.jsx` |
| `/mundo` → `/universos`, `/mundo/:universo` → `/universos/:universo` | Redirects 301 legados | `src/App.jsx` (`LegacyLivroRedirect`) + `public/_redirects` + `public/mundo/index.html` + prerender REDIRECTS |
| `/autor` | Porta de entrada das Histórias do Autor (índice dos capítulos) + a versão curta da trajetória | `src/pages/site/Autor.jsx` |
| `/historias/autor` · `/historias/autor/:cap` | Histórias do Autor: a vida real do Isaias em capítulos, 1ª pessoa. Dado em `historias/autor.json` + `historias/autor/{pt,en,es}/NN.md` (só aparece capítulo com texto); começa exclusivo de creator | `src/pages/content/historias/HistoriaTitulo.jsx` · `src/pages/content/AutorCapitulo.jsx` |
| `/loja` | Loja | `src/pages/site/Loja/Loja.jsx` |
| `/quiz` | Quiz | `src/pages/site/Quiz.jsx` |
| `/custos` | Como o projeto existe (custos e por que tudo é grátis agora) | `src/pages/site/Custos.jsx` |
| `/termos`, `/privacidade`, `/faq`, `/contato` | Páginas institucionais (PT/EN/ES), um componente só com o texto em `institucional.<pagina>` do i18n | `src/pages/site/Institucional/Institucional.jsx` |
| `/tama/privacidade` | Política de Privacidade do LDI Tama (pública, PT/EN/ES, âncora `#data-deletion` pra exclusão de dados) | `src/pages/site/TamaPrivacidade/TamaPrivacidade.jsx` |
| `/web-shard` | Explicação do termo próprio "WEB SHARD" (SEO) — linkado a partir de `/webtoon` | `src/pages/site/WebShard.jsx` |
| `/calendario` | Hub público de lançamentos; capítulos e WEB SHARD gerados das datas `liberacao` dos índices (`data/season-one-schedule.js`), games por fase | `src/pages/site/Calendario/Calendario.jsx` |

### 3.2 Plataforma e conta

| Rota | Página | Arquivo principal |
|---|---|---|
| `/assinar` | "100% grátis": o que é grátis, conta grátis e a assinatura como "em breve" (sem planos, preços nem PIX; `planos.json` e `lib/stripe.js` ficam pro futuro) | `src/pages/platform/Assinar.jsx` |
| `/leaderboard` | Rankings | `src/pages/platform/Leaderboard.jsx` |
| `/login` | Login | `src/pages/platform/Login.jsx` |
| `/cadastro` | Cadastro | `src/pages/platform/Cadastro.jsx` |
| `/perfil` | Perfil, progresso, coleção e conta | `src/pages/platform/Perfil/Perfil.jsx` |
| `/creators` | Creators do portal (illusionfight.com, pt/en/es): porta com login, termos, NeoGuide servindo livros, webtoon, jogos, artes, press kit (`/presskit/illusion-fight-presskit.zip`, montado no build por `scripts/gerar-presskit.cjs` com as artes, as artes de divulgação geradas por `scripts/presskit/gerar-artes.cjs` e os textos de imprensa `scripts/presskit/<idioma>.txt`), ficha técnica e dúvidas. Acesso pela tag `is_creator` (migration 052), concedida na aba Creators do painel ou por link de convite (`/creators?convite=CODIGO`, migrations 053/055) | `src/pages/creators/Creators.jsx` |
| `/watch` | Vídeos oficiais com autoplay por rolagem, som compartilhado e reações anônimas; depois da primeira reação, convite pro canal do YouTube (`youtube_prompt_view`/`youtube_cta_click`) | `src/pages/content/watch/Watch.jsx` | gratuito |
| `/creators/destaques` | Destaques dos creators: o creator envia o link do conteúdo que fez (YouTube, TikTok, Instagram, X, Twitch, Kwai) e embaixo fica a vitrine pública do que o admin aprovou (migration 054) | `src/pages/creators/CreatorsDestaques.jsx` |
| `/creator` | Somente no portal, redirect para `/creators` | `Navigate` em `src/App.jsx` |
| `/admin` (`ROTA_PAINEL`) | Área do Administrador, abre em **Números**. Seções em ordem: **Números** (Visão, Agora, Sessões, Steam), **Projeto** (resumo pronto/em andamento/falta, "o que entrou nos últimos 30 dias" gerado do git log a cada build em `src/data/painel-novidades.json` por `scripts/gerar-novidades.cjs`, e cada grupo da Temporada 1 com o que não está pronto primeiro; `PainelProjeto`), **Dinheiro**, **Tarefas** (quadro simples a fazer / em progresso / em teste / feito: cada tarefa é texto + prints no bucket privado `tarefas`; em teste: Corrigido → feito, Não corrigiu → volta pra a fazer com o porquê e print novo; feito some depois de 7 dias; sem prioridade, prazo, responsável ou revisor; `PainelTarefas`, migration 064; pelo terminal: `node scripts/tarefas.cjs`) e **Mais** (Creators e Logs). Escondido, só `is_admin`, `noindex` | `src/pages/painel/Painel.jsx` |

**Ver como (só conta admin):** botão "Ver como Admin / Usuário" no menu (hambúrguer) e na navbar do desktop. No modo Usuário a conta admin vê o site como conta grátis comum: `AuthContext` entrega o perfil sem admin, creator e assinatura, e `ADMIN_EMAILS` (`config/launch.js`) não reconhece ninguém. O painel `/admin`, o botão de troca e o analytics usam o admin real (`adminReal`, `ADMIN_EMAILS_REAIS`). Escolha em `localStorage['ldi-ver-como']`; trocar recarrega a página.

### 3.3 Catálogo e jogos

| Rota | Jogo/função | Arquivo principal | Acesso |
|---|---|---|---|
| `/games` | Entrada da área de games: escolha entre jogos web (grátis, jogue agora) e jogos de console | `src/pages/games/Games.jsx` | Público |
| `/games/web` | Vitrine dos jogos web grátis, os 3 da Temporada 1 (Gangues, Lendas, Super Trunfo); admin vê a lista dos fora do catálogo | `src/pages/games/GamesWeb.jsx` | Público |
| `/games/consoles` | Vitrine dos jogos de console (linha 2027: Switch, PS5, Xbox, Steam, Android, iOS), lida de `consoles/catalogo.js` | `src/pages/games/consoles/Consoles.jsx` | Público |
| `/games/consoles/:slug` | Página de cada jogo de console (história, trailer do YouTube, bicos, pets, plataformas). Hoje: `ldi-tama` | `src/pages/games/consoles/JogoConsole.jsx` | Público |
| `store.illusionfight.com/login`, `store.illusionfight.com/cadastro` | Cliente, desenvolvedor ou creator | `src/pages/store/StoreAcesso.jsx` | 10.489.6 |
| `store.illusionfight.com/`, `store.illusionfight.com/buscar`, `store.illusionfight.com/:slug` | Vitrine LDI e parceiros. A loja existe só no subdomínio: illusionfight.com/ldi-store/* e /store/* redirecionam pra cá preservando caminho, idioma e busca | `src/pages/store/LdiStore.jsx`, `src/pages/store/StoreJogo.jsx`, `src/App.jsx` | 10.489.6 |
| `store.illusionfight.com/conta`, `store.illusionfight.com/desejos` | Biblioteca com download privado e lista de desejos | `src/pages/store/Vitrine.jsx` | 10.489.6 |
| `store.illusionfight.com/envie-seu-jogo` | Submissões protegidas por Turnstile | `src/pages/store/StoreEnvie.jsx` | 10.489.6 |
| `store.illusionfight.com/carrinho`, `store.illusionfight.com/painel-demo`, `store.illusionfight.com/launcher`, `store.illusionfight.com/:slug/demo` | Carrinho, painel de demonstração, launcher e demo | `src/App.jsx` | 10.489.6 |
| `store.illusionfight.com/criador` | Extrato do estúdio centavo a centavo (10.490.0): cada venda com data, hora, país, meio de pagamento, valor pago, imposto, taxa, comissão da LDI, comissão do creator e o que fica com o estúdio; saldo e taxa de saque; por jogo, por país e por hora; fonte Simulação, Teste ou Real. Aba Creators com a porcentagem por jogo, convite e lista de creators (10.489.6) | `src/pages/store/StoreCriador.jsx`, `src/pages/store/VendasParceiro.jsx`, `src/pages/store/Extrato.jsx`, `src/pages/store/financeiro.js` | Parceiro ou admin da LDI Company |
| `store.illusionfight.com/creator` | Creator da loja (afiliados): perfil, link próprio por jogo, cópias vendidas, ganho por cópia, aceite de convite do estúdio, e cada venda dos links dele com jogo, data, hora, país, valor e comissão (10.490.0, RPC `store_creator_vendas` da migration 079). `/creators` na loja redireciona pra cá; não é a área Creators do portal | `src/pages/store/StoreCreator.jsx`, `src/pages/store/creators.jsx`, `src/pages/store/afiliados.js` | 10.489.6 |
| `store.illusionfight.com/como-voce-recebe` | Guia de pagamentos | `src/pages/store/StoreComoRecebe.jsx` | 10.489.6 |
| `store.illusionfight.com/` e iniciais por idioma, para quem não é admin nem convidado | Loja fechada (LOJA_FECHADA): página pública "em breve" indexada; o resto da loja só com login de admin ou convidado (migration 078) | `src/pages/store/PortaoLoja.jsx`, `src/pages/store/StoreEmBreve.jsx`, `src/pages/store/acessoLoja.js` | 10.489.8 |
| `store.illusionfight.com/*` (caminho desconhecido) e `/central` para quem não é admin | 404 da própria loja, sem índice, com saída para o portal (antes caía no portal) | `src/pages/store/StoreNaoEncontrada.jsx` | 10.489.7 |
| `store.illusionfight.com/central` | Central da loja (sem link em lugar nenhum), 10.490.0: resumo financeiro (bruto, impostos, taxas, LDI, creators, estúdios, "para onde foi cada centavo", vendas por dia, candidatos a chamariz), cada venda com estúdio, jogo, data, hora, país e a conta aberta, estúdios, ranking de jogos com tendência, países e horários, filtros por estúdio, jogo e país, planilha CSV; fonte Simulação, Teste ou Real. Tráfego ao vivo (visitas e interações por dia), submissões, curadoria e lojas. Quem não é admin vê a página 404 | `src/pages/store/StoreCentral.jsx` | Só admin |
| `/games/toptrumps` | Super Trunfo oficial (Confronto 6.7.16: foco espacial, inspeção do deck, retomada de partida, abertura clássica, cassino, torres com modificadores de replay, copas com ranking local, blefe, cofre, reações na mesa, toast de conquistas e controle de reset por slot) | `src/pages/games/TopTrumps/confronto/Confronto.jsx` | Público |
| `/games/toptrumps/v2` | Redirect legado para `/games/toptrumps` | `Navigate` em `src/App.jsx` | Redirect |
| `/games/toptrumps/lobby` | Redirect legado para o lobby compartilhado | `Navigate` em `src/App.jsx` | Redirect |
| `/games/multiplayer/lobby` | Lobby multiplayer compartilhado | `src/pages/games/MultiplayerLobby/MultiplayerLobby.jsx` | |
| `/games/toptrumps/multiplayer` | Partida Top Trumps multiplayer | `src/pages/games/TopTrumps/TopTrumpsMP.jsx` | |
| `/games/toptrumps/confronto` | Redirect legado para `/games/toptrumps` | `Navigate` em `src/App.jsx` | Redirect |
| `/games/ldi` | Título do Lendas do LDI (capa da revista → sumário, com Rádio Nina nas opções) | `src/pages/games/LDI/Lobby.jsx` | gratuito |
| `/games/ldi/game` | História LDI (cenas, escolhas, diário, jogos das Veias, vitória automática e fim) | `src/pages/games/LDI/Game.jsx` | gratuito |
| `/games/ldi/luta/pistas` | Teste de duelos rítmicos de 2, 3 e 4 pistas | `src/pages/games/LDI/batalha/PistasLab.jsx` | Link direto, fora do sitemap |
| `/games/ldi/luta` | Laboratório da luta rítmica | `src/pages/games/LDI/batalha/BatalhaLab.jsx` | Só admin (a própria página confere; no dev abre para todos) |
| `/games/ldi/jogos` | Laboratório dos jogos do Lendas (todos os jogos das Veias, direto) | `src/pages/games/LDI/jogos/JogosLab.jsx` | Só admin (no dev abre para todos) |
| `/games/jackcandy` | Jack Dream Beer 0.14.17 (campanha Marelia 1951, oficial) | `src/pages/games/JackDreamBeer/JackPreview.jsx` | só admin (fora do catálogo); `/games/jackdreambeer/preview` redireciona |
| `/games/minigames` | Coleção MiniGames | `src/pages/games/MiniGames/MiniGames.jsx` | só admin (fora do catálogo) |
| `/games/ldi-gangues` | LDI Gangues | `src/pages/games/Gangues/GanguesRoute.jsx` | |
| `/games/ldi-tatics` | Arena LDI Tatics | `src/pages/games/ArenaTatics/ArenaTaticsRoute.jsx` | só admin (fora do catálogo) |
| `/games/pesadelo` | Pesadelo Particular | `src/pages/games/PesadeloParticular/PP.jsx` | só admin (fora do catálogo) |
| `/games/duelo` | Duelo LDI | `src/pages/games/Duelo/DueloRoute.jsx` | só admin (fora do catálogo) |
| `/games/tamagoshi` | Tamagoshi LDI | `src/pages/games/Tamagoshi/Tamagoshi.jsx` | só admin (fora do catálogo) |

### 3.4 Kernel Games

Os Kernel Games usam layout portrait compartilhado em `src/pages/games/KernelGames/KernelGame.css` e i18n comum em `KernelGames/_shared/`.

| Rota | Jogo | Diretório | Acesso |
|---|---|---|---|
| `/games/kernel-panic` | Kernel Panic | `src/pages/games/KernelGames/KernelPanic/` | só admin |
| `/games/sliding-rafael` | Sliding Rafael | `src/pages/games/KernelGames/SlidingRafael/` | só admin |
| `/games/codigo-perdido` | Código Perdido | `src/pages/games/KernelGames/CodigoPerdido/` | só admin |
| `/games/maze-rafael` | Maze Rafael | `src/pages/games/KernelGames/MazeRafael/` | só admin |
| `/games/glitch-rafael` | Glitch Rafael | `src/pages/games/KernelGames/GlitchRafael/` | só admin |
| `/games/bullet-hell-rafael` | Bullet Hell Rafael | `src/pages/games/KernelGames/BulletHellRafael/` | só admin |
| `/games/stabilizer-rafael` | Stabilizer Rafael | `src/pages/games/KernelGames/StabilizerRafael/` | só admin |

### 3.5 Laboratório e fallback

| Rota | Função | Arquivo principal |
|---|---|---|
| `/prototype` | Índice de protótipos | `src/pages/lab/Prototype/Prototype.jsx` |
| `/prototype/srgrm` | Protótipo SRGRM 3v3 | `src/pages/lab/Prototype/SRGRM/SRGRM.jsx` |
| `/preview-privado/webtoon-00-comparar` | Comparação privada de páginas do WEB SHARD (imagens repostas por `scripts/restaurar-preview-privado.cjs` na preparação do deploy) | `src/pages/preview/WebtoonCompare.jsx` |
| `/games/ldi-arena` | LDI Arena (só admin; `/prototype/arenatestbed` redireciona) | `src/pages/lab/Prototype/ArenaTestbed/ArenaTestbed.jsx` |
| `*` | Página 404 interna (fica até a pessoa escolher: home, quadrinhos, games, histórias) | `src/pages/site/NotFound/NotFound.jsx` |

### 3.6 Arquitetura de Histórias e Universos

- **`/historias`** (`historias/HistoriasHub.jsx`) — no padrão do WEB SHARD: destaque da linha principal (capa oficial do WEB SHARD), "continuar lendo" por título, estante numerada (`TituloCard`) com filtro do farol, **próximos capítulos** com a cascata assinante → conta → público (`CascataLiberacao`) e **capítulos recentes**. `/historias/contos` é o mesmo hub com `tipo="conto"`.
- **Página de título** (`historias/HistoriaTitulo.jsx`) — uma só pra linha principal, conto e obra: `TituloHero` (capa, selos, sinopse), farol completo, bloco "o universo" (obras), link da Amazon, lista de capítulos (`historias/HistoriaCapLinha.jsx`, o `.ws-cap` do WEB SHARD + resumo) e o `LerAntesCta`.
- **Dado**: `src/lib/historias/catalogo.js` junta `historias/lutas-de-ilusao.json` / `contos.json` / `obras.json` no formato de título do WEB SHARD — a UI nunca lê os índices direto. A linha principal puxa nome/chamada/sinopse/capa de `webshard-titulos.json` (uma fonte só do produto). Sem arte própria → `ComingSoon.png` (padrão do projeto). Acesso em `src/hooks/useHistoriasAcesso.js` (espelho do `useWebshardAcesso`: Cap. 01 do livro sempre livre, contos pela Beta, resto pela cascata).
- **Leitor único**: `LivroCapitulo.jsx`, `ContoCapitulo.jsx` e `ObraCapitulo.jsx` só resolvem o dado e entregam para `src/components/Leitor/LeitorCapitulo.jsx` (barra, ajustes, fim do capítulo com reações e recomendação). Visitante sem conta lê o capítulo inteiro e vê o `ConviteConta` no fim.
- **Recomendação**: `src/lib/historias/recomendacoes.js` + `historico.js` (histórico de leitura local) e `src/lib/recomendacao/afinidade.js` (uso do portal, sincronizado em `perfil_afinidade` para quem tem conta).
- **Gating de conteúdo não-lançado:** `data_publicacao` futura (`2099-01-01` nas obras) → badge "Em breve" pro público; `estaDisponivel(cap, isAdmin)` libera pra admin. Mesmo mecanismo dos contos, sem lógica de auth nova.
- **Cross-links entre histórias:** citações de eventos viram `[texto](/historias/lutas-de-ilusao/capitulo-0N)` ou `[texto](/historias/contos/NN/NN)`, renderizados client-side por `readerMdComponents` (`src/lib/mdComponents.jsx`).

## 4. Organização do código

```text
src/
├── App.jsx                 # rotas e shell global
├── main.jsx                # providers e montagem
├── assets/                 # imagens, cartas e assets processados pelo Vite
├── components/             # componentes reutilizáveis e globais
├── config/                 # site, versões, trial e lançamentos
├── context/                # estado global React Context
├── data/                   # conteúdo editorial e catálogos globais
├── hooks/                  # hooks reutilizáveis
├── i18n/                   # traduções gerais e específicas
├── lib/                    # Supabase, Stripe, áudio, cartas e notificações
└── pages/
    ├── content/            # historias (hub/obras), universo (worldbuilding), livro/contos, webtoon, mundo, músicas, personagens
    ├── games/              # catálogo e módulos independentes dos jogos
    ├── lab/                # protótipos e testbeds
    ├── painel/             # painel de administrador
    ├── platform/           # autenticação, perfil, assinatura, ranking
    ├── preview/            # páginas privadas de comparação
    └── site/               # home, autor, loja, quiz, custos e 404
```

Cada jogo mantém componentes, dados, hooks/engine e store próprios dentro de seu diretório quando necessário. Stores Zustand atuais incluem Gangues, Arena Tatics, Duelo, LDI, Pesadelo Particular e Tamagoshi. Top Trumps concentra sua lógica em hooks e componentes próprios.

## 5. Módulos globais importantes

### 5.1 Contextos

| Arquivo | Responsabilidade |
|---|---|
| `AuthContext.jsx` | Sessão, usuário, perfil, login e logout |
| `DixContext.jsx` | Carteira e transações DIX |
| `AchievementsContext.jsx` | Conquistas, persistência e notificações |
| `EventosContext.jsx` | Eventos globais da plataforma |
| `LanguageContext.jsx` / `LanguageProvider.jsx` | Locale e função `t()` |
| `TutorialProgressContext.jsx` | Progresso de tutoriais |
| `ReaderContext.jsx` | Modo de leitura imersivo |

### 5.2 Bibliotecas e hooks

| Arquivo | Responsabilidade |
|---|---|
| `src/lib/supabase.js` | Cliente Supabase |
| `src/lib/stripe.js` | Checkout, cancelamento e preços |
| `src/lib/notificationManager.js` | Fila central de notificações |
| `src/lib/analytics.js` | Consent Mode, identidade pseudônima, propriedades de usuário, eventos e pageviews SPA enviados ao Google Analytics |
| `src/lib/profileProvisioning.js` | Provisionamento idempotente de `profiles` a partir do usuário autenticado e metadata |
| `src/lib/sfx.js` | Efeitos sonoros globais |
| `src/lib/topTrumpsCardImages.js` | Resolução central das artes Top Trumps |
| `src/lib/topTrumpsCardAccess.js` | Regras de acesso às cartas Top Trumps |
| `src/lib/idiomaUrl.js` | Prefixo de idioma do endereço e `basename` do roteador |
| `src/lib/painelColeta.js` | Coleta própria de visitas do painel (`painel_registrar`) |
| `src/lib/debugLog.js` | Log de depuração das contas admin (`debug_logs`) |
| `src/lib/lazyWithReload.js` | `lazy()` que recarrega 1x se o chunk sumiu após deploy |
| `src/lib/releaseAccess.js` | Nível de acesso do visitante (elite = Ancestral, conta, público) e a data de liberação de cada item para esse nível |
| `src/lib/creator.js` / `src/lib/creatorConvite.js` | Tag de creator ativa e resgate do convite guardado no navegador (RPC `creator_resgatar_convite`) |
| `src/lib/sessionAnalytics.js` | Tempo real de leitura e de jogo (só conta com a aba visível): `chapter_*`, `webtoon_*`, `game_*` |
| `src/lib/versaoNova.js` | Atualização forçada: compara o build no ar com o da página e recarrega (fora de jogo na hora; dentro, no `pontoSeguro`) |
| `src/lib/colunaApp.js` | Mede a largura útil sem a barra de rolagem e corrige `--app-gutter`/`--app-vw` |
| `src/lib/runtimePlatform.js` | Detecta o cliente (web ou `steam-demo`) e bloqueia compra externa dentro da demo |
| `src/lib/recomendacao/` | Afinidade por uso do portal (`perfil_afinidade`) e recomendados da Home |
| `src/lib/webshard/` / `src/lib/historias/` | Catálogos, progresso e reações do WEB SHARD e das histórias |
| `src/hooks/useLeaderboardDB.js` | Consultas do leaderboard |
| `src/hooks/usePresence.js` | Presença realtime |
| `src/hooks/useTopTrumpsMP.js` | Operações multiplayer Top Trumps |
| `src/hooks/useReadingCompletionGate.js` | Controle de conclusão de leitura |
| `src/hooks/useHistoriasAcesso.js` / `src/hooks/useWebshardAcesso.js` | Quem pode abrir cada capítulo de texto / do WEB SHARD (cascata assinante → conta → público, beta, creator, admin) |
| `src/hooks/useBarraAutoOculta.js` | Barra de leitura que some ao descer (leitor de texto e WEB SHARD) |

### 5.3 Componentes reutilizáveis

- Navegação e shell: `Navbar`, `Footer`, `ScrollToTop`, `ScrollToTopOnNav`, `SearchModal`, `CookieBanner`, `TrialBanner`, `DeferredSection` (carga por proximidade).
- Leitura: `Leitor/` (leitor único de texto), `ConviteConta` (convite de conta grátis com `placement`: `fim_capitulo` (livro e contos), `fim_webtoon` (fim do episódio), `home_desktop` e `home_celular`, só pra visitante; evento `signup_prompt_view` ao aparecer na tela), `ConviteSessao` (montado no `App.jsx`: convite flutuante de conta grátis pra visitante, uma vez por sessão, depois de 25 s navegando por conteúdo (inclusive lendo episódio do webtoon) ou 60 s dentro de um jogo; fora da home, Watch, cadastro/login, admin, Gangues e partidas ao vivo; placement `sessao_webtoon|historias|games|universo|site` com a página; eventos `signup_prompt_view`, `signup_cta_click`, `signup_login_click`, `signup_prompt_dismiss`. `lib/conviteSessao.js` faz o convite do meio do capítulo e o do jogo das Gangues contarem como o convite da sessão), `Reacoes` (reações anônimas, RPC `webshard_reagir`), `Recomendacoes`, `ShareButton`.
- Acesso: `LoginGate`, `GameSessionRoute` (mede a sessão de cada jogo), `SoAdmin` (rota só de admin, em `App.jsx`), `GuestNotice`. Não existe ficha no produto: todo jogo abre direto; sem conta, o progresso some ao recarregar ou fechar.
- Loja: `/loja` mostra os produtos físicos de `produtos.json` (todos "Em breve"). `ShopSection` + `ProdutoDigitalCard` (starter pack de DIX, skin, de `loja-digital.json`) existem, mas não estão montados em nenhuma página.
- Notificações: `AchievementToast`, `LDINotification`, `UnifiedNotification`.
- Home/conteúdo: no celular a inicial é `HomeStreaming` (estilo app de streaming: chips de categoria, destaque rotativo de tela quase cheia com Ler/Jogar agora, Info e as redes sociais logo abaixo, Pra você/Continuar, fileiras de cartazes do WEB SHARD, Jogos, Histórias e Músicas); de 900px pra cima, `src/pages/site/Home/` em ordem: `HeroSlideshow` (banner rotativo de 5 artes, obrigatório), `PraVoce` (recomendados), `HomeGames`, `HomeHistorias`, `LatestEpisodes` (WEB SHARD), `MusicSection`, apoio, `NowLive`. A Home só mostra o que já dá para ler ou jogar; as vitrines consomem os catálogos oficiais.
- Histórias: `HistoriaCapLinha` (`src/pages/content/historias/`) — linha de capítulo em texto sobre o `.ws-cap` do WEB SHARD.
- Farol (`src/components/Farol/`) — badge de peso (leve/média/pesada), canonicidade e tags de temática. Dados em `historias/contos.json` / `historias/obras.json` (`peso`, `canon`, `temas[]`, `selo`); labels em `pages.contos.peso_*` / `tema_*` (temas incluem `sobrenatural`, `opressao`, `horror_cosmico`, `resistencia`). Usado em `historias/HistoriasHub.jsx` (estante + filtro por peso) e `historias/HistoriaTitulo.jsx`.
- Universo: `src/lib/mdComponents.jsx` (`readerMdComponents`) transforma links `/...` do markdown em `<Link>` do React Router — usado por todos os leitores (livro, conto, obra) para as citações cruzadas.
- Jogos/resultado: `BackToGamesBtn`, `Jokempo`, `Puzzles`, `ResultCard`, `TopTrumpsCard`.
- Mídia: `RadioNina` — tocador único do site (barra no rodapé, `/musicas` e a Home comandam o mesmo áudio por `useRadio()`), MP3 do R2 via Worker `illusionfightsongs`; catálogo em `src/data/musicas.json` (`arquivo` = nome no R2). Pasta `src/components/RadioNina/`: `RadioNinaContext.jsx` (provider, roda o motor uma vez), `RadioNina.jsx` (casca), `useRadioNina.js` (motor de áudio + fila + eventos GA), `RadioNinaPlaylist.jsx` (painel), `radio-nina.playlist.js` (Supabase CRUD), `radio-nina.config.json` (base/cores/aberturas/excluir/títulos), `radio-nina.i18n.json`. 1ª faixa = abertura oficial do locale. Progresso/seek estilo streaming, painel de playlist, e playlist salva por conta (`radio_nina_playlists`). A cada 2 músicas ouvidas toca 1 **propaganda** do idioma do site (pastas R2 `MaketingBR/EN/ES/`, servidas pelo Worker em `/ads/<lang>`; shuffle-bag sem repetir a última). Eventos GA4: `radio_ligar`, `radio_play`, `radio_completa`, `radio_pular`, `radio_ad`, `radio_playlist_salva`. A barra é um rodapé real: publica `--radio-nina-h` (54px/0) em `:root`, e `body`/nav flutuante do leitor reservam essa altura. Modo compacto = bolinha arrastável pros 4 cantos (`ldi-radio-nina-canto`). Volume no `ldi-radio-nina-vol`. Também: `PlatformIcons`, `SocialBar`.

## 6. Conteúdo, dados e assets

### 6.1 Dados editoriais globais

| Área | Fonte |
|---|---|
| Personagens | `src/data/personagens-{pt,en,es}.json` |
| Mundo/lore | `src/data/mundo-{pt,en,es}.json` (`mitologia` = texto da seção Mitologia); cosmologia completa e canon em `docs/LDI/MITOLOGIA.md` |
| Livro (linha principal) | `src/data/historias/lutas-de-ilusao.json` (com `resumo_*` / `tagline_*` e `liberacao.{elite,conta,publico}` por capítulo; a chave `elite` é o tier Ancestral) e `src/data/historias/lutas-de-ilusao/{pt,en,es}/capitulo-NN.md` |
| Calendário público | `src/data/season-one-schedule.js` reúne as 39 linhas da timeline da Temporada 1 (Portal: assinante/conta grátis/público, sempre -15/0/+15 dias entre si, + Outras Plataformas com ritmo próprio) + `SEASONS_OVERVIEW` (panorama T1-T6, só T1 marcada como confirmada, T2+ é projeção explícita). `Calendario.jsx` renderiza uma grade mês a mês real (nov/2026–jan/2028, ano de 2027 inteiro, todo mês aparece mesmo sem evento) com bolinhas por dia (assinante/conta/público/outras), igual nas abas Capítulos e WEB SHARD; as datas de acesso que alimentam o gate ficam nos três índices editoriais |
| Contos de Ilusão | `src/data/historias/contos.json` (com `resumo_{pt,en,es}` por capítulo) e `src/data/historias/contos/<id>/{pt,en,es}/NN.md` |
| Obras (Mundo das Sombras, Mar de Cinzas) | `src/data/historias/obras.json` (`peso`, `canon:false`, `selo`, `idiomas`, `capitulos[].data_publicacao`) e `src/data/historias/obras/<slug>/<lang>/NN.md`; arte webp em `src/assets/obras/<slug>/` (capa + `cap-NN`). Gating por `data_publicacao` futura + bypass de admin |
| Worldbuilding dos universos | `src/data/universo-index.json` (define abas; uma aba pode ter `partes: [...]`) e `src/data/universo/<slug>/<lang>/<secao>.json` — **array de blocos tipados** (`prose`, `card`, `box`, `callout`, `timeline`, `personagens`, `protagonista`, `tabela`, `quote`, `lista`, `sub`, `tags`) renderizado por `Universo.jsx`. `/universos/lutas-de-ilusao` usa o formato (`mundo-{pt,en,es}.json` + `universo-ldi/`); paleta de cada universo em `UniversoTemas.css` |
| WEB SHARD (webtoon) | Títulos em `src/data/webshard-titulos.json`; capítulos de Lutas de Ilusão em `src/data/episodios.json`; páginas em `public/webtoon/<cap>/<idioma>/`; capas/miniaturas em `src/assets/webshard/`; lógica em `src/lib/webshard/` (catálogo, progresso, reações — tabela `webshard_reacoes`, migration 042) |
| Músicas | `src/data/musicas.json` |
| Loja | `src/data/produtos.json` e `src/data/loja-digital.json` |
| Quiz | `src/data/quiz-pt.json` |
| Busca | `src/data/search-index.js` |
| Planos | `src/data/planos.json` |
| Países | `src/data/paises.js` |
| Notificações/home | `src/data/notificacoes.json` e `src/data/nowlive.json` |
| Conquistas | `src/data/achievements-*.json` e `achievements-strings-*.json` |
| Cartas Top Trumps | `src/data/supertrunfo-{pt,en,es}.json` |

Arquivos do livro são carregados por `import.meta.glob`; ao mover leitores, os caminhos relativos precisam ser conferidos. A publicação é controlada por `historias/lutas-de-ilusao.json`. Páginas do webtoon ficam em `public/` porque exigem URL direta. Demais assets devem ficar em `src/assets/` e ser importados pelo código.

### 6.2 i18n

Carregamento **por idioma e por área**: o visitante baixa só o núcleo do idioma que usa, e a área pesada chega quando ele entra nela.

| Pasta | Conteúdo | Quando carrega |
|---|---|---|
| `src/i18n/core/<lang>.json` | Navegação, home, histórias, conta, loja, quiz, calendário | Sempre, só o idioma ativo |
| `src/i18n/games/<lang>.json` | Strings de dentro dos jogos (inclui `pp` e `games.toptrumps`), `tatics`, `multiplayer_lobby` | Ao entrar em `/games/<jogo>` |
| `src/i18n/prototype/<lang>.json` | Laboratório | Ao entrar em `/lab` |
| `src/i18n/consoles/<lang>.json` | Jogos de console (vitrine e página de cada jogo, `consoles.*`) | Ao entrar em `/games/consoles` |
| `src/i18n/store/<lang>.json` | LDI Store em oito idiomas (en, pt, es, fr, ja, ko, zh-Hans, zh-Hant), catálogo, SEO e painéis | Ao entrar em store.illusionfight.com |
| `src/i18n/gangues-<lang>.json` | LDI Gangues (grande) | `useGanguesI18n()`, ao abrir o jogo |

`src/i18n/locales.js` expõe `carregarCore(locale)`, `carregarArea(area, locale)`, `areaDaRota(pathname)` e `LOCALE_LABELS`. O `LanguageProvider` segura a renderização até o núcleo chegar — é o que evita a página piscar com as chaves cruas; a vinheta de abertura cobre essa espera. Ao trocar de idioma o dicionário antigo continua valendo até o novo chegar, então não há tela em branco.

Chave nova vai no arquivo da área correspondente, nunca num monolito, e precisa existir nos três idiomas. O catálogo `/games` usa `site.games.*`, que fica no núcleo — só as telas de dentro puxam o pedaço pesado.

Kernel Games mantém i18n próprio em `src/pages/games/KernelGames/_shared/i18n/`.

Namespaces de conteúdo relevantes: `nav.links`, `pages.livro`, `pages.contos` (`peso_*`, `canon_*`, `tema_*`), `pages.historias`, `pages.obra`, `pages.mundoHub`, `pages.universo`.

### 6.3 Inventário de conteúdo

| Frente | O que existe | Calendário |
|---|---|---|
| Lutas de Ilusão (texto) | 28 capítulos escritos em pt/en/es | 18 com data na Temporada 1 (assinante de 15/11/2026 a 30/09/2027); 19–28 sem data (2099) |
| WEB SHARD — Lutas de Ilusão | 9 capítulos + 6 especiais no índice; 01–04 com páginas prontas nos 3 idiomas (54, 65, 65, 64 páginas) | 1 por mês para o assinante a partir de 15/11/2026; só o 01 sai do `so_admin` hoje |
| WEB SHARD — Heróis da Cidade | Título visível só para admin (`herois-episodios.json`) | Sem data |
| Contos de Ilusão | 7 contos, 76 capítulos nos 3 idiomas | Abertos a todos até 31/10/2026; depois pelo calendário |
| Obras | Mundo das Sombras (6 caps., à venda na Amazon) e Mar de Cinzas (4 caps., em avaliação) | Mundo das Sombras nos hiatos (assinante e conta) |
| Histórias do Autor | Capítulos em `historias/autor.json` | Exclusivo de creator |
| Músicas | 32 faixas no catálogo, Rádio Nina com bloqueio por data para as da T1 | 9 músicas da T1, 1 por mês de lançamento |
| Jogos no catálogo | LDI Gangues (7 bairros), Lendas do LDI (5 Veias), Super Trunfo (30 cartas, SP e MP) | Lançamento 15/11/2026 |
| Planos | Ranqueado (grátis) e Ancestral, a única assinatura (R$10 · $5 · €5), `src/data/planos.json` | Checkout Stripe, fora da demo Steam |

## 7. Multiplayer e persistência dos jogos

- O lobby oficial compartilhado está em `/games/multiplayer/lobby` e usa `useSharedLobbyMachine` dentro de `src/pages/games/MultiplayerLobby/`.
- O Top Trumps fornece seu adaptador ao lobby e mantém a partida em `TopTrumpsMP.jsx`.
- A state machine de turno multiplayer está em `src/pages/games/TopTrumps/hooks/useMultiplayerTurnMachine.js`.
- Artes Top Trumps usam `src/assets/images/cards/characters/card-NN.png` e são resolvidas exclusivamente por `src/lib/topTrumpsCardImages.js`.
- Persistência específica permanece dentro de cada módulo de jogo; não há store global compartilhada entre jogos.

## 8. Supabase e Stripe

- Projeto Supabase: `dvxfrzixtetdzmdrzkpx`.
- Cliente: `src/lib/supabase.js`.
- Migrações locais: `supabase/migrations/004_*.sql` até `055_creator_convite_multiplo.sql`; alguns números se repetem.
- Principais domínios persistidos: perfis, fichas, DIX, conquistas, saves de jogos, Tamagoshi, Arena, decks/ranking/partidas Top Trumps, submissões compartilhadas, playlist da Rádio Nina (`radio_nina_playlists`, 1 por usuário) e o LDI Gangues (`gangues_saves` = a gangue/save, N por usuário — teto por tier em `GANGUES_SAVE_SLOT_LIMITS`; `gangues_fichas` = os lutadores recrutados, cascade no save). Esquema do Gangues em `038_gangues_church_unified.sql`. Também: reações do WEB SHARD e dos leitores (`webshard_reacoes`, 042), painel (`painel_eventos`, `painel_pagamentos`, `painel_custos`, `painel_ips_excluidos`), `debug_logs` (046), `perfil_afinidade` (047), saves e habilidades do Lendas do LDI (050, 051) e a área Creator (052 tag `is_creator`/`creator_ate`, 053 e 055 convites, 054 envios de conteúdo). Progresso de jogo só existe na conta — não há save local.
- RLS usa o usuário autenticado como autoridade nos dados pessoais.

| Edge Function | Função | JWT |
|---|---|---|
| `create-checkout-session` | Cria sessão Stripe Checkout | Sim |
| `stripe-webhook` | Recebe eventos Stripe | Não |
| `cancel-subscription` | Agenda cancelamento da assinatura | Sim |

As Edge Functions ficam em `supabase/functions/`; o frontend de assinatura está em `src/lib/stripe.js` e `src/pages/platform/Assinar.jsx`.

## 9. GitHub Pages, SEO e deploy

- `public/404.html` e o script de restauração em `index.html` sustentam deep links da SPA no GitHub Pages.
- `scripts/prerender-routes.js` roda após o build e gera um HTML estático por rota indexável, em três idiomas (raiz em inglês, `/pt/`, `/es/`), com `canonical`, `hreflang`, JSON-LD (`WebSite`, `Organization`, `WebPage`, `ProfilePage`, `Book`, `Chapter`, `ComicSeries`, `ComicStory`, `VideoGame`) e, nos capítulos liberados, o mesmo trecho que o visitante sem conta lê. Textos SEO das páginas fixas em `scripts/seo-textos.js`; `ogImage` por rota (miniaturas dos contos em `public/og/contos/`, geradas por `scripts/gerar-og-contos.cjs`).
- `/login/` e `/cadastro/` saem com `noindex` e fora do sitemap; rotas privadas, de admin e de laboratório não entram.
- Redirects estáticos: `/livro*` → `/historias*`, `/mundo*` → `/universos*`, `/games/toptrumps/lobby`, `/games/toptrumps/confronto` → `/games/toptrumps`, `/games/toptrumps/v2` → `/games/toptrumps`. Links internos da Navbar/Footer usam barra final para evitar o 301 do GitHub Pages.
- Divisão de código por rota com `lazyWithReload`; na Home, seções abaixo da dobra carregam por proximidade.
- `public/sitemap.xml` lista as URLs indexáveis nos três idiomas.
- Deploy: na mão, só com git (sem script): auditoria de CSS do Gangues, `npm run build`, reposição do preview privado e R2; commit/push da fonte; cópia do `dist/` para o worktree `gh-pages`, commit e push; e conferência da versão no ar antes de dar como pronto. Passo a passo no AGENTS.md.
- O portal pode ser instalado como PWA no Android. Quando aberto pelo ícone instalado, solicita `fullscreen`, com fallback para `standalone`; uma aba comum do navegador não pode esconder suas barras automaticamente.

## 10. Camadas visuais globais

### 10.1 Coluna única mobile

O portal é **mobile only**: uma visão só, a do celular, em qualquer plataforma. Não existe visão desktop nem breakpoint que revele layout de tela grande — num monitor o site é o mesmo app de celular numa coluna centralizada, com o resto da tela servindo de moldura.

A coluna vive em `src/index.css` e toda página herda (nenhuma repete `max-width`):

| Token | Valor | Papel |
|---|---|---|
| `--app-w` | `480px` | Largura máxima da coluna (`#root`). Nunca muda. |
| `--app-gutter` | `max(0px, (100vw - --app-w) / 2)` | Moldura de cada lado; `0` em telas estreitas. Confina os overlays `position: fixed`. |
| `--app-vw` | `min(100vw, --app-w)` | Largura real da coluna. Substitui as unidades `vw`. |

De 320px (iPhone SE) a 430px (Pro Max) a coluna ocupa 100% da tela; acima disso trava em 480px e centraliza.

Overlays `fixed` escapam do `#root`, então são presos à coluna por `left/right: var(--app-gutter)`: Navbar, Rádio Nina (barra e paleta), CookieBanner, TrialBanner, LDINotification, UnifiedNotification, drawer-overlay e SearchModal. O drawer da navbar é ancorado só pela direita e seu deslocamento de fechado soma `--app-gutter`, senão estacionaria visível ao lado da coluna em vez de sair da tela. O `ScrollToTop` recua 16px da borda direita da coluna.

Media queries de viewport e unidades `vw` medem a tela, não a coluna, e por isso quebram a visão única no desktop — as regras de conversão estão em `AGENTS.md` e na Bíblia §4.

### 10.2 Linguagem visual única

`src/styles/design-system.css` (importado por `index.css`) guarda a linguagem do portal, extraída da navbar/drawer. Toda área usa os mesmos tokens; página nenhuma escreve hex novo.

| Token | Papel |
|---|---|
| `--if-cyan` / `--if-teal` | Ciano de assinatura e a base mais sóbria. |
| `--if-amber` / `--if-amber-soft` | Destaque, premium, apoiar. |
| `--if-cta` / `--if-cta-edge` | Laranja de conversão (Conta Grátis, Entrar). |
| `--if-ok` / `--if-danger` | Estado: liberado, erro. |
| `--if-violet` / `--if-pink` / `--if-blood` | Identidade curada para distinguir jogos. |
| `--if-panel`, `--if-glass`, `--if-glow-corner`, `--if-edge`, `--if-hair` | Superfícies e fios. |
| `--if-cut` | Canto chanfrado (10px). O portal corta o canto, não arredonda. |

Primitivas: `.if-panel`, `.if-btn` (`--ghost`/`--primary`/`--amber`), `.if-field`, `.if-label`, `.if-eyebrow`, `.if-title`, `.if-item` (+`__index`), `.if-badge`, `.if-divider`, `.if-page-head`, `.if-stagger`.

Motores de jogo que desenham em canvas mantêm hex literal: `ctx.fillStyle` não resolve `var()`.

| Camada | z-index |
|---|---:|
| DesktopShellBar (só runtime steam-demo) | 2147483647 |
| SearchModal | 2000 |
| AchievementToast | 1500 |
| Navbar | 1000 |
| Rádio Nina (paleta) | 501 |
| Rádio Nina (barra/mini) | 500 |
| CookieBanner | 200 |
| LDINotification | 150 |
| ScrollToTop | 100 |
| MusicSection dropdown | 50 |

CSS de jogos é global após importação pelo Vite: seletores devem ser limitados ao wrapper do módulo para não vazar para o restante do site.

## 11. Desktop Windows e Steam Demo

- O shell Windows usa Tauri 2 em `src-tauri/` e carrega exclusivamente o portal oficial online com `client=steam-demo` e `shellVersion=0.1.1`.
- A demo Steam usa App ID `5188520`, Depot Windows `5188521`, identificador `com.illusionfight.steam.demo` e executável `IllusionFightDemo.exe`. A janela abre maximizada e com decorações do SO (`decorations: true`, `fullscreen: false`), garantindo o X nativo.
- `src/lib/runtimePlatform.js` centraliza a detecção do cliente e preserva o contexto na sessão. No cliente Steam Demo, checkouts externos ficam indisponíveis; a experiência web permanece inalterada.
- `DesktopShellBar` (`src/components/DesktopShellBar/`) renderiza só no runtime `steam-demo`: barra fixa no topo com "Voltar aos Games" e "Fechar" (fecha a janela via `window.__TAURI__.window`, capability `core:window:allow-close` em `src-tauri/capabilities/default.json`). É a saída de emergência do jogador — z-index máximo.
- **Status:** a demo está publicada na Steam (página da demo `5188520`, ligada ao app principal `1876210`) para o Steam Next Fest de outubro/2026. Ela abre o portal online: o que o jogador vê é o site do dia, e todo deploy muda a demo junto.
- `npm run desktop:dev` abre o shell, `npm run desktop:build` gera o instalador e `npm run desktop:steam` prepara `steam/content/` para SteamPipe.
- Instruções e VDFs de exemplo ficam em `steam/`; nenhuma credencial ou SDK da Steam faz parte do repositório.

## 12. Versões atuais

Fonte única: `src/config/version.js`. Versão atual de cada módulo.

| Constante | Módulo | Versão |
|---|---|---:|
| `SITE_VERSION` | Site global | **10.490.0** |
| `PP_VERSION` | Pesadelo Particular | 2.3.2 |
| `LDI_VERSION` | Lendas do LDI | **3.67.3** |
| `JACK_PREVIEW_VERSION` | Jack Dream Beer (campanha Marelia 1951) | 0.14.17 |
| `JACK_VERSION` | Jack Dream Beer | 5.4.1 |
| `GANGUES_VERSION` | LDI Gangues | **3.131.0** |
| `TAMA_VERSION` | Tamagoshi LDI | **4.6.11** |
| `DUELO_VERSION` | Duelo LDI | 2.8.1 |
| `MINIGAMES_VERSION` | MiniGames | 4.3.7 |
| `TS_VERSION` | Top Trumps single-player | **6.7.14** |
| `TM_VERSION` | Top Trumps multiplayer | 6.0.4 |
| `TATICS_VERSION` | Arena LDI Tatics | 7.5.1 |
| `SRGRM_VERSION` | SRGRM 3v3 | 3.5.0 |
| `ARENATESTBED_VERSION` | LDI Arena | 6.26.0 |
| `KP_VERSION` | Kernel Panic | 1.4.2 |
| `SLIDING_VERSION` | Sliding Rafael | 1.4.4 |
| `CODIGO_VERSION` | Código Perdido | 1.3.3 |
| `MAZE_VERSION` | Maze Rafael | 1.1.4 |
| `GLITCH_VERSION` | Glitch Rafael | 1.1.7 |
| `BULLETHELL_VERSION` | Bullet Hell Rafael | 1.1.3 |
| `STABILIZER_VERSION` | Stabilizer Rafael | 1.1.2 |

## 13. Onde procurar primeiro

| Necessidade | Fonte principal |
|---|---|
| Rotas e gates ativos | `src/App.jsx` |
| Ordem dos providers | `src/main.jsx` |
| Regras obrigatórias do projeto | `AGENTS.md` |
| Versões | `src/config/version.js` |
| Catálogo visível de jogos | `src/pages/games/Games.jsx` |
| Conteúdo e traduções | `src/data/` e `src/i18n/` |
| Produção de quadrinho — regras críticas (base de tudo, ler primeiro) | `docs/WEBSHARD/MANDAMENTOS_WEBSHARD.md` |
| WEBSHARD LDI — guia de produção (formato, composição, letreiro, cor, safe area, elenco, Sala A-304, publicação, tradução) | `docs/WEBSHARD/WEBSHARD_GUIA_DE_PRODUCAO.md`; o build emite o MD em `/docs/webshard/`, sem duplicar fonte em `public/` |
| Guias por título | `docs/WEBSHARD/MDS_GUIA_DE_PRODUCAO.md` (Mundo das Sombras), `docs/WEBSHARD/HDC_GUIA_DE_PRODUCAO.md` (Heróis da Cidade) |
| Histórias, obras e cross-links | `src/data/historias/obras.json`, `src/data/historias/obras/`, `src/lib/historias/catalogo.js` · `src/pages/content/historias/` |
| Worldbuilding dos universos | `src/data/universo-index.json`, `src/data/universo/`, `src/pages/content/Universo.jsx` (blocos tipados) |
| Estado de um jogo | `src/pages/games/<Jogo>/store/` ou hooks do próprio módulo |
| Esquema/evolução do backend | `supabase/migrations/` |
| Assinaturas | `src/lib/stripe.js` e `supabase/functions/` |
| Shell Windows / Steam Demo | `src-tauri/`, `src/lib/runtimePlatform.js` e `steam/README.md` |
| SEO indexável | `public/sitemap.xml` e `scripts/prerender-routes.js` |
| Documentação do LDI Arena (GDD único) | `docs/Games/LDIArena/LDI_ARENA_GDD.md` |
| LDI Gangues — bíblia única (lore E mecânica: mundo, facções, combate, progressão) | `docs/Games/Gangues/LDI_GANGUES_GDD.md` |
| Lendas do LDI — GDD (estado atual e direção da próxima versão) | `docs/Games/LDILendas/LDI_LENDAS_GDD.md` |
| Especial de Halloween: roteiro oficial revisado em 19/10/2026; 3 lançamentos de 51 páginas narrativas + 9 editoriais, quatro POVs, continuidade, prompts de fichas e inventário de referências | `docs/WEBSHARD/Especiais/HALLOWEEN_ROTEIRO_OFICIAL.md`; build: `/docs/webshard/especiais/HALLOWEEN_ROTEIRO_OFICIAL.md` |
