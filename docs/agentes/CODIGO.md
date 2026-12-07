# Código: stack, arquitetura e armadilhas técnicas

> Quando ler: antes de escrever/alterar código (JS, JSX, CSS), Supabase, roteamento ou build.
> Atualizado: 2026-12-07

## Stack
- Vite 8 + React 19 (só JSX, sem TypeScript), React Router 7 (client-side), Zustand 5 (um store por jogo), Framer Motion 12, Supabase (`@supabase/supabase-js` v2: auth, realtime, saves), react-helmet-async (`<title>` por página), react-markdown (capítulos).
- Zero CSS-in-JS: todo componente tem seu `.css`; sem `style={{}}` para propriedade visual.
- Sem lint e sem typecheck: a única verificação é `npm run build`.
- `npm run dev` sobe o Vite; `npm run preview` serve o build local. Deploy: ver `docs/agentes/DEPLOY.md`.
- Dependências extras no `package.json` (pixi.js, three, playwright, qrcode) existem, mas a regra é: nunca migrar para nova lib de rendering sem ganho visual comprovado (lição Pixi.js).

## Ambiente
- `.env` → `VITE_DEBUG=true`; `.env.production` → `VITE_DEBUG=false`; chaves de API de terceiros em `.env.local` (fora do git).
- Domínio oficial `https://illusionfight.com/` (GitHub Pages + CNAME); Vite `base: '/'`.
- Supabase: projeto `dvxfrzixtetdzmdrzkpx.supabase.co`, client em `src/lib/supabase.js` (anon key).
- Migrations em `supabase/migrations/` (001–003 só existem no remoto). Toda tabela com RLS `auth.uid() = user_id`.

## SPA no GitHub Pages
- `public/404.html` captura o 404, extrai o caminho e redireciona para `/?/<path>`; um script no `<head>` do `index.html` restaura a URL limpa via `history.replaceState`. Não remover nem quebrar nenhum dos dois.
- `public/.nojekyll` obrigatório (ver DEPLOY.md).
- Redirect gerado sempre com barra no fim (evita salto duplo no Pages).

## Regras de conduta
- Nunca sobrescrever array inteiro: adicionar itens.
- Nunca remover `console.log` de diagnóstico sem pedido.
- Verificar que nenhum arquivo existente foi destruído antes do deploy.
- Ao mexer em `src/pages/Extras.jsx`: conferir que TODOS os cards continuam lá.
- Arquivo proibido (nunca tocar): `e2e/routes.spec.js`. ArenaTestbed não tem restrição (V1 deletado, V2 única ativa).
- Revisão visual real, não checklist: toda mudança de CSS/layout é pensada e testada visualmente; valor arbitrário sem intenção de uso de espaço é rejeitado. Sem certeza do resultado: ler os CSS existentes e entender o fluxo de layout antes de editar.
- Anti-over-engineering: antes de criar MAIS DE 2 arquivos novos para resolver um problema, apresentar a proposta e esperar aprovação explícita.
- Tamanho: arquivo tocado com mais de 500 linhas (JS, JSX, CSS) é avaliado para extração antes de acrescentar código; propor a extração, não executar sem aprovação. Exceção documentada vale pro tamanho da época: cresceu, reavalia (`ganguesEncontros.js` foi dividido ao passar de 500).
- Segurança — nenhum commit passa com: string hardcoded visível ao usuário; `style={{}}` visual; chave i18n faltando em PT/EN/ES; insert direto em tabela Supabase fora do listener correto.
- O repositório é PÚBLICO (github.com/lutasdeilusao-cpu/illusionfight-site): dado sensível (contato, e-mail, financeiro, contrato, dado pessoal) nunca vai pro git. `docs/Marketing/` e `docs/Business/` estão no `.gitignore`; arquivo novo desse tipo entra no `.gitignore` ANTES de versionar (o histórico antigo ainda guarda o que já subiu).
- Proibido histórico de mudanças no produto (Isaias, 03/10/2026): comentário, `SITE_MAP.md`, `version.js`, CSS e dados só podem DEFINIR que algo existe ou EXPLICAR como funciona. Nada de "antes era X", "corrigido em", "pedido do fulano em tal data", número de versão em comentário, "redesign de", "substitui o antigo", bug já resolvido. O histórico mora no `git log`; ao achar, remover na hora.
- Este documento e o índice crescem: a cada problema novo resolvido ou decisão de arquitetura relevante, propor a adição (sem narrar histórico: só a regra e o porquê).

## Arquitetura
- Jogos (`/games/ldi`, `/games/jackcandy`, `/games/toptrumps`...) têm `data/`, `store/`, `components/` próprios e stores Zustand independentes; não compartilham estado.
- i18n: `LanguageContext` (persistido em `ldi-locale`), `t("chave.caminho")`. Carregado por idioma e por área (`src/i18n/locales.js`: `carregarCore`, `carregarArea`, `areaDaRota`): `i18n/core/<lang>.json` (sempre), `i18n/games/<lang>.json`, `i18n/prototype/<lang>.json`, `gangues-<lang>.json` (via `useGanguesI18n()`), `i18n/lendas/<lang>.json` (rotas `/games/ldi*`), `i18n/creators/<lang>.json`. Chave nova vai no arquivo da área, nunca num monolito, e existe nos 3 idiomas. Texto novo do Lendas vai sempre em `i18n/lendas/`.
- `ReaderContext`: com `readerMode` ligado, Navbar e TrialBanner somem (WebtoonEpisodio, leitores).
- z-index (não colidir): SearchModal 2000, AchievementToast 1500, Navbar 1000, TrialBanner 998, CookieBanner 200, LDINotification 150, ScrollToTop 100, dropdown MusicSection 50.
- Assets: páginas de webtoon em `public/webtoon/` (precisam de URL direta; o site as serve pelo R2); todo o resto em `src/assets/` importado (Vite processa e dá hash).
- Capítulos do livro: `.md` em `src/data/historias/lutas-de-ilusao/{lang}/`, via `import.meta.glob`; publicação em `lutas-de-ilusao.json` (`publicado`). Tudo que é história mora em `src/data/historias/` (livro, `contos/<id>/{pt,en,es}`, `obras/<slug>/...`, `autor/`).
- Fichas: moeda virtual em `FichasContext`; jogos barram com `useFichaGate` + `ModalSemFichas`.
- Lobby multiplayer compartilhado = entrada oficial dos jogos: rota `/games/multiplayer/lobby` + `useSharedLobbyMachine` só acionam a fila oficial, observam a sala devolvida e encaminham os confirmados; cada jogo passa `game`/`mode`, dá um adaptador e mantém sua máquina de partida. Presence nunca é fonte de verdade do matchmaking. `MATCHED` não navega na hora: preparação visual de 5 s, o adaptador só recebe `onMatch(salaId)` no zero. IDs de sala/fila só em log, nunca na UI. `/games/toptrumps/lobby` é só redirect legado.
- Top Trumps MP: a state machine `useMultiplayerTurnMachine` é a autoridade ÚNICA do turno (fase, resultado, confirmações, próxima rodada); eventos Supabase, presença, animação e timers só despacham eventos; proibido alterar fase direto ou ter segundo cronômetro. Presença por sala no mesmo tópico `presenca-partida-${salaId}` (sem `userId` no nome). `entrar_fila_publica` é a autoridade que cria/concilia a sala (cliente nunca reaproveita sala antes da RPC). Barreira de 2 s antes da escolha (cronômetro de 30 s só depois dela; não remover sem garantia equivalente). PPT: 30 s, no zero o cliente envia opção aleatória por `escolherPPT`; guard `pptEscolhiRef` evita duplicata. Sala `encerrada`: prazo local de 30 s em `sessionStorage` por `salaId`; depois dele (ou sem prazo) redireciona para `/games/toptrumps`, nunca `/games`.
- Top Trumps: arte `card-NN.png` em `src/assets/images/cards/characters/`, `NN` = `id` nos 3 catálogos `supertrunfo-{pt,en,es}.json`; resolver só por `src/lib/topTrumpsCardImages.js` (proibido mapa manual de imports); validar IDs iguais nos 3 catálogos e que nenhuma cai em `card-fallback.png`.
- ID de conteúdo é NÚMERO, nunca nome/slug (personagens, itens, poções, equipamento, inimigos, cartas). Código referencia só `id`; `slug` opcional é leitura humana. Nome exibido mora no i18n (`games.<jogo>.<catalogo>.itens.<id>`), então renomear é editar JSON de idioma. Faixas de id separadas por catálogo quando dois alimentam o mesmo lugar (Gangues: consumível 1–99, equipamento 101+).
- Decisões do Gangues e do Lendas: `.claude/rules/gangues.md` e `.claude/rules/lendas.md` (carregam sozinhas ao tocar nesses jogos; em outra ferramenta, ler antes de mexer).
- Nenhum save local de jogo: progresso só na conta. `localStorage` só para preferência de interface, nunca progresso.

## Hurdles e decisões técnicas (não repetir)

### Supabase
- Sempre `maybeSingle()`, nunca `single()` (erro em resultado vazio).
- FK `profiles_id_fkey`: insert em `profiles` só depois de `SIGNED_IN`, nunca no signUp direto.
- `emailRedirectTo` = URL fixa `https://illusionfight.com/login`, nunca `window.location.origin`.
- Leitor de capítulo decide "liberado?" num efeito; o perfil chega depois do 1º render, então a dependência é o booleano `aberto` (regra de acesso), nunca só `isAdmin`.

### Build, rotas e glob
- `import.meta.glob` usa caminho relativo ao arquivo: mover componente de pasta faz o glob voltar vazio SEM erro. Conferir todo glob após mover arquivos.
- A cascata CSS final pode diferir da concatenação manual (CSS de filho antes do CSS do pai no bundle): modificador crítico precisa de especificidade suficiente ou ficar depois da base; testar com o CSS de `dist/assets/` e estilos computados no Playwright (caso: `.gang-page` sobrescreveu o scroll de `.gang-page--training`).
- SEO: `scripts/prerender-routes.js` gera o HTML estático (texto do capítulo liberado, `ogImage` por rota para o WhatsApp, 3 idiomas por endereço `/pt`, `/es` com `hreflang`; `src/lib/idiomaUrl.js` usa o prefixo como `basename`). Nunca pôr `<link rel="canonical">` no Helmet de página: anularia a versão traduzida. Página nova entra em `FIXAS` (`scripts/seo-textos.js`) nos 3 idiomas.
- Vinheta de abertura (`#ldi-intro` em `index.html`): detecta cache de verdade, não calendário. O prerender grava o hash do chunk de entrada em `<meta name="ldi-build">`; o script compara com `localStorage['ldi-intro-build']` (gravado só no evento `ldi:ready` real). Hash igual = modo silencioso; diferente/1ª visita = show completo; teto de 4 s. Não trocar por relógio/sessão.
- Trava de orientação (`#ldi-rotate-lock`, fora do React, só em jogo via `html.ldi-jogo`): `@media (orientation: landscape) and (hover: none) and (pointer: coarse)`; NUNCA só `orientation: landscape` (quebra desktop). `screen.orientation.lock()` não é confiável. Textos pt/en/es lidos de `localStorage['ldi-locale']`.
- Idioma inicial = do aparelho (`idiomaDoNavegador()`: pt→pt, es→es, resto→en); conta e endereço (`/pt`, `/es`) mandam mais.

### Canvas e Framer Motion
- Canvas height não se comporta como div em flex: medir o pai, nunca o canvas.
- Cor em canvas não aceita `var()` (falha em silêncio): motores de canvas (`drawCombatBoard.js`, `particles.js`, `GridCanvas.jsx`) usam hex literal de propósito.
- `motion.div` de posição que pode remontar com coordenadas de espaços diferentes (troca de mapa/cena): `initial={false}`; só `key` nova NÃO impede a animação de montagem.
- Ancestral com `transform`/`filter`/`will-change: transform` (todo `motion.div` animado) vira containing block de `position: fixed`: o z-index fica preso no stacking context dele e o CLIQUE vai pro elemento errado. Overlay fixed de z alto montado dentro de algo animado usa `createPortal(..., document.body)`.

### CSS
- Tokens de design em `src/styles/design-system.css`: nunca hex novo em página, usar `--if-amber`, `--if-cyan`/`--if-teal`. Assinatura visual: canto chanfrado (`clip-path`, nunca `border-radius`), eyebrow mono SEM prefixo "IF //" (nunca reintroduzir), índice numerado, varredura de luz no hover, barra ativa `inset 2px`. Primitivas: `.if-panel`, `.if-btn`, `.if-field`, `.if-eyebrow`, `.if-item`, `.if-badge`, `.if-divider`, `.if-stagger`.
- Seletor de elemento global (`header {}`) vaza (CSS do Vite é global): sempre escopar pelo wrapper do jogo (`.kp-wrapper header`) e prefixar classes.
- Elemento escondido por `opacity: 0` ainda recebe toque: esconder com `visibility: hidden; pointer-events: none`.
- Overlay `position: fixed` de tela cheia: `overscroll-behavior: none` (+ `touch-action: none` se bloqueia interação). `overflow: hidden` só bloqueia scroll programático; no toque real o bounce nativo aparece. Área com `overflow-y: auto` dentro de página mobile fixed: `overscroll-behavior: contain` (+ `-webkit-overflow-scrolling: touch`), senão o scroll-chaining vaza pra página.
- Mobile only (coluna `#root` de 480px, `--app-w: 480px`, nunca mudar; sem versão desktop de jogo/leitor): `@media`, `vw`, `position: fixed` e `background-attachment: fixed` medem o VIEWPORT. (1) `max-width` ≥ 480 é sempre verdadeiro → desembrulhar; `min-width` ≥ 480 é estilo desktop → apagar; só vale query < 480 ou não-dimensional. (2) `vw` → `calc(N * var(--app-vw) / 100)` (inclusive em `clamp()`). (3) `fixed` → confinar com `left/right: var(--app-gutter)` (drawer: só `right`). (4) `fixed` + `cover` calcula contra o viewport → usar `scroll`. Portal (≥900px, `html.is-wide`, `src/styles/desktop.css`) é a única exceção; jogos, leitor e laboratório ficam na coluna.
- Kernel Games: padding mínimo (arena 8px, HUD 6px 12px, `.cp-game-body` 8px 6px 6px, margem de menu 24px; tileSize no JS bate com o CSS: `clientWidth - 16`); teclado sem max-width, `flex: 1`, min-height 44px; layout pensado em retrato desde o início (`@media (min-width: 600px)` no fim NÃO é aceito; `.kg-page` com max-width resolve). Voltar: no gameplay `setPhase('select')` + cleanup; no menu de dificuldade `onBack` → `navigate('/games')`.
- Tudo usável com UMA mão: ação principal e controles na metade de baixo; leitura em cima; sem gesto de pinça nem duas mãos.

## graphify
- Existe grafo em `graphify-out/` (god nodes, comunidades). Em pergunta de código com `graphify-out/graph.json` presente: `graphify query "<pergunta>"` primeiro; `graphify path "<A>" "<B>"` para relações; `graphify explain "<conceito>"` para um conceito. `graphify-out/wiki/index.md` (se existir) serve de navegação ampla; `GRAPH_REPORT.md` só para revisão de arquitetura.
- `/graphify` do usuário: usar a skill/instruções instaladas antes de tudo.
- `graphify-out/` sujo é esperado (hooks/updates), não é motivo para pular o graphify.
- Depois de alterar código: `graphify update .` (só AST, sem custo de API).
- No commit do `gh-pages`: `GRAPHIFY_SKIP_HOOK=1` (ver DEPLOY.md).
