# LDI-44: Plano da versão desktop do LDI Gangues + LDI Controller

Estudo de 02/12/2026, versão 2. Reescrito depois de ler o código tela por tela (mundo, combate, telas de entrada, modais, clube, Tauri). Nenhum código foi mexido, porque o bot de QA estava rodando.

> **Prints tirados em 02/12/2026.** Estão em `desktop_prints/`: uma prancha por tela, com os modos lado a lado (celular 390×844 · PC 1920×1080 hoje · PC com a trava "solta à força" por CSS injetado · Steam mínimo 960×540).
>
> O que os prints provaram:
> - **PC hoje:** todas as telas são a coluna de celular com faixas pretas. O mundo da Pista mostra só ~25% da largura do monitor.
> - **"Soltar" só o `--app-w` e o `--gang-gutter` NÃO alarga nada.** Lobby, mapa, mundo e combate continuam em 480, por causa do `.gang-page { max-width: 480px }`. Isso confirma que as três travas da §1 precisam mudar juntas.
> - **O título QUEBRA com a trava solta pela metade.** Ele encolhe pra uma tira de ~60px, porque usa `--app-gutter` enquanto o resto usa outra conta. Em 960×540 o jogo nem passa do título com Enter. É a prova de que a infra (fase 2) tem que ser feita inteira, numa variável só, e testada em 960×540 primeiro.
> - **Mapa da Marélia:** retrato puro. Com tela larga, ~75% da tela fica preta. Confirma o layout mapa + painel e/ou a arte deitada.
> - **Combate:** no celular, o painel do golpe ocupa a tela toda por cima do palco. No PC esse painel precisa ser um quadro central, não a tela cheia.

Caminhos: `G/` = `src/pages/games/Gangues/`.

---

## Decisões do Isaias (02/12/2026)

1. **Desktop primeiro**, LDI Controller depois.
2. **"Clicar pra andar" no PC: aprovado.**
3. **Arte nova aprovada:** laterais por mundo, `titulo-fundo` 16:9 e mapa da Marélia em paisagem. A geração passa pela nossa automação (§8.1), depois dos prints.
4. **LDI Controller: o MVP já sai em WebRTC, sem Supabase.** O personagem anda com **analógico** no celular, não com dpad.

## 0. Decisão de produto

- **Celular não muda nada.** Todo o CSS de desktop fica atrás de uma classe/condição própria.
- **Desktop = "palco" paisagem.** A altura é a tela inteira e a largura vai até 16:9. Abaixo disso o layout continua funcionando até **960×540**, que é a janela mínima do app Steam (`src-tauri/tauri.conf.json`).
- O desktop liga com tela ≥ 900px de largura, em paisagem, com `pointer: fine`. Tablet deitado continua bloqueado pela trava de orientação (`index.html:60-95`); dá pra rever depois.
- **Prioridade real: Steam.** Hoje o app Steam abre maximizado e mostra a coluna de 480px no meio de uma janela 16:9. É o mesmo problema da LDI-44, só que no produto que vai à venda.

---

## 1. Por que hoje é uma tira de celular (as travas, medidas)

A largura de 480px está presa em **três lugares independentes**. Trocar só um não resolve:

| # | Onde | O que faz |
|---|---|---|
| 1 | `src/styles/desktop.css:7` `html.ldi-jogo { --app-w: 480px }` + `App.jsx:122-131` (todo `/games/*` liga `ldi-jogo` e desliga `is-wide`) + `G/GanguesRoute.jsx:61` (repete) | Prende `#root` (`index.css:97`) em 480 |
| 2 | `src/index.css:24` `--gang-gutter: max(0px, calc((100vw - 480px)/2))` | **O 480 está escrito direto.** Quase todo modal e overlay do jogo usa `inset: 0 var(--gang-gutter)`. Mesmo trocando `--app-w`, eles continuam em 480 |
| 3 | `G/styles/pagina.css:8` `.gang-page { max-width: 480px }` | A página base de todas as telas |

Duas exceções usam `--app-gutter` em vez de `--gang-gutter`: Título (`GanguesTitulo.css`) e VictoryFinal (`GanguesVictoryFinal.css:4`).

**Regras que bloqueiam o desktop hoje** (precisam mudar antes de qualquer código):
- `AGENTS.md:162-164` (MOBILE ONLY e as "quatro armadilhas") e `:171` (Kernel Games).
- `docs/BIBLIA_DO_ISAIAS.md` §1 e §4.
- `SITE_MAP.md:361`.
- **`scripts/gangues-css-audit.cjs`**, que barra `@media` de largura ≥ 480, `vw` cru e `fixed inset:0`. Ele precisa de uma exceção para o arquivo/escopo desktop, senão bloqueia tudo.

**App Steam:** a `DesktopShellBar` (`components/DesktopShellBar/DesktopShellBar.css:3-7`) é fixa, com 34px no topo e z-index máximo. Só o Navbar e a Rádio Nina descontam essa altura; `.gang-page`, `.gang-titulo`, `.gang-clube` e `.gang-fim` não descontam. Resultado: **hoje a barra cobre 34px do topo do jogo no Steam.** É um bug independente da LDI-44, mas entra junto.

---

## 2. Infra (fase 1): a base que todo o resto usa

1. Classe `html.gang-desktop`, ligada no `GanguesRoute` quando a condição da §0 bate. É reavaliada no resize, para quem redimensiona a janela do Steam.
2. Variável nova `--gang-w`:
   - no celular = `480px`, como hoje;
   - no desktop = `min(100vw, calc((100dvh - shell) * 16 / 9))`.
3. `--gang-gutter` passa a derivar de `--gang-w`, e o 480 escrito direto sai. `.gang-page` usa `max-width: var(--gang-w)`. `--app-w` sob `gang-desktop` = `--gang-w`.
4. Variável `--shell-h` (34px no Tauri, 0 no navegador), descontada no topo de `.gang-page`, `.gang-titulo`, `.gang-clube` e `.gang-fim`.
5. Os estilos de desktop ficam num CSS próprio por área (`G/styles/desktop/*.css`), todos com o prefixo `html.gang-desktop`. O celular não lê nenhuma linha deles.
6. Testar o efeito colateral: **todos os modais alargam juntos** quando o gutter muda (ver §6). Isso é desejado, mas cada card precisa ter limite próprio.

---

## 3. Mundos (rua): o maior trabalho

**Como funciona hoje** (`G/screens/GanguesCena.jsx:513-522`, `hooks/useGanguesCenaSuave.js:34`):
- Os 7 mundos (pista, baixada, feira, morro, laje, alto, vila) têm todos **760×2840**, desenhados 1:1 em px.
- O fundo são 5 blocos de imagem de 760×568, empilhados (`CenaCenario.jsx:140-151`). Só monta o bloco que está a menos de 1,6 bloco do jogador.
- A câmera é `translate3d` puro. **Não existe zoom.**
- O fallback de viewport é 390×620 (`:513`) e a câmera não usa ResizeObserver.
- Se a tela for mais larga que 760, `camX = (760 − vw)/2`. Em 1440 de largura ficam **340px vazios de cada lado** e a câmera **para de seguir no X**.

**Plano:**
1. **Zoom de câmera (escala).** `scale = clamp(1, alturaViewport / ~760, 2)`. Na prática:
   - 1080p → ~1,4×
   - 768 → 1×
   - 540 → 1× (com 540 de altura vê-se menos do mapa, como num celular deitado)

   O `translate3d` vira `translate3d(...) scale(s)`. `camDe`/`camDeRef` passam a trabalhar em px de mundo (`vw/s`, `vh/s`). O look-ahead (±52/±60) e `CAM_TOPO_LIVRE` (66) entram na mesma escala. ResizeObserver no viewport.

   Os fundos são pixel art (`image-rendering: pixelated`), então a escala fica nítida. Vale preferir escalas "limpas" (1, 1,5, 2) se aparecer serrilhado.
2. **Laterais não navegáveis** (ideia do Isaias). Com a escala, o mapa ocupa `760·s` px de largura. Em 1920×1080 com s=1,4 isso dá ~1064px e sobram ~430px de cada lado:
   - **Etapa A (sem arte nova):** cada bloco ganha uma cópia `gang-cena-fundo--lado` à esquerda e à direita, espelhada, com blur e escurecida, rolando junto no Y. Custa zero em arte e já tira o preto.
   - **Etapa B (arte):** gerar no ChatGPT, por mundo, **faixas laterais tileáveis na vertical** (casas, muros, becos, a continuação da rua), no mesmo estilo dos blocos. Há 7 mundos × 2 lados, ou uma faixa por mundo que espelha. Antes, estudar os 5 blocos de cada mundo como referência (regra "estudar referências antes").
   - As laterais ficam **fora** da colisão. O jogador continua preso nos 760 (`useGanguesCenaMovimento`), sem mudar nada no motor.
3. **Raio de montagem dos blocos** (`CenaCenario.jsx:142`): passar a ser proporcional a `vh/s`, senão abre buraco no topo e no fundo em tela alta.
4. **Colisão** (`GanguesCenaAtores.jsx:241-244`, `getBoundingClientRect` em px de tela): com escala continua proporcional, mas precisa ser validada depois do zoom.
5. **Muro do chefe** (`mundo.css:55`, 760 fixo): fica dentro do mundo e escala junto. Ok.

**HUD da rua** (tudo `absolute` na `.gang-cena-worldpage`, que vai ocupar a tela toda):
- O menu bola (`mundo.css:15`), o painel do menu (`:21`, `min(310px, 86%)`), as barras de respeito, linhas, caderno e alerta (`baixada.css:33`, `top: 54px`, centralizadas), o gatelock, o guia, a dica (`mundo.css:263`, `left:72px; right:12px`, que **estica a tela inteira**) e o tutorial vão para os cantos da tela, que é o certo num jogo de PC. Cada um precisa de `max-width`.
- Proposta de layout desktop:
  - menu bola e dica no canto superior esquerdo;
  - barras de objetivo no topo, centro;
  - guia/objetivo no canto superior direito;
  - toasts embaixo, no centro.
  - Opcional: **menu aberto fixo** como barra lateral esquerda sobre a faixa da lateral, já que ali não tem jogo.
- `.gang-cena-toast` e `.gang-briga-auto-aviso` são `fixed` com gutter. Com o gutter novo, precisam de `max-width` (~520px).

**Controles na rua:**
- O teclado já esconde o analógico (`styles/teclado.css:23`). Não há trabalho de teclado: WASD/setas, E, Esc/M, 1–9, B, Tab/I, F e gamepad já existem (`hooks/useGanguesTeclado.js`, `useGanguesNavTeclado.js`, `ganguesControle.js`).
- **Problema real: modo `mouse`.** Ao clicar, o jogo troca para `mouse` e o analógico de arrastar volta (feito pro polegar). No desktop:
  - esconder o analógico também no modo `mouse`;
  - **clicar para andar (aprovado):**
    - o clique no mundo é convertido para coordenada de mundo, levando em conta a escala e a câmera;
    - um caminho em grade (A* na grade TILE 20, sobre a mesma colisão do `useGanguesCenaMovimento`) vira uma fila de passos;
    - um marcador aparece no destino;
    - qualquer tecla de movimento cancela;
    - clicar em NPC ou porta anda até lá e interage.
- O botão interagir de 98px (`mundo.css:171-175`) foi pensado pro polegar. No desktop, trocar por um prompt pequeno ao lado do personagem ("E — Entrar"); o `.gang-tecla` já existe.

---

## 4. Interiores

- Os cômodos são pequenos: **360–520 × 300–420 px** (`data/cenas/*/interiores.js`, padrão 440×320 em `CenaInterior.jsx:222-249`).
- Os fundos de interior em `assets/backgrounds/*-int-*` são 920×1800 retrato. Conferir no print qual parte o cômodo usa.
- Em 1080p, a 1×, o cômodo vira uma ilha de ~30% da tela no meio da parede oficial (`interiores.css:9-12`).
- **Plano:** usar a mesma câmera escalada, com escala maior que a da rua: `s = min(vh·0,8/H, vw·0,6/W)`, arredondada para 2× ou 3× em pixel art. Em volta, a parede oficial já existe. No desktop, trocar por uma versão desfocada do próprio fundo, igual à Etapa A dos mundos.

---

## 5. Combate

**Hoje** (`G/screens/GanguesCombat.jsx:284-427`, `styles/combate-hud.css`):
- `.gang-combat` tem **`max-width: 420px` e `max-height: 800px`** (`combate-hud.css:6-20`).
- Ordem vertical: topo → linha do tempo → seu time → palco → log (chat, `flex:1`) → time inimigo. Na Multidão, a barra de ação fica no rodapé.
- O palco (`:190-205`) tem `clamp(170px, 30dvh, 260px)` e mostra **só 2 retratos redondos** (quem age e o alvo), com foto de até 128px.
- Time: até 6 por lado (`MAX_PARTY_SIZE`). Multidão a partir de 6 lutadores no total.
- Overlays fixed com `--gang-gutter`: golpe, KO, dano-cena, vinheta, aviso, dados da rodada, orb, prompt da Multidão.
- O dano flutuante é relativo ao card, então escala sozinho. **Não há coordenada de VFX calculada em JS.**

**Plano (grid só no desktop):**
```
┌───────────── topo: rodada · linha do tempo · multidão ─────────────┐
│ SEU TIME     │        PALCO grande (fundo do bairro)  │  INIMIGOS  │
│ (cards em    │        + LOG embaixo do palco          │ (coluna)   │
│  coluna)     │                                        │            │
└──────────── barra de ações (kit do orb aberto, fixo) ──────────────┘
```
- Colunas de 280px na lateral em 1920 e 220px em 1366. O roster já é grid (`GanguesCombat.css:1`): só muda para `1fr` na lateral, com cards maiores.
- Palco: o componente **já recebe os times inteiros** e filtra 2. No desktop, mostrar os vivos dos dois lados no palco, com quem age em destaque. As fotos ficam em `vmin`.
- **ActionOrb:**
  - no desktop o kit fica **aberto, fixo, embaixo**, em vez de bolha flutuante de arrastar;
  - corrigir `GanguesActionOrb.jsx:88`, que usa `innerWidth`/`innerHeight` do viewport em vez do retângulo do combate.
- `.gang-auto-barra`: o `top` vem do JS (`GanguesCombat.jsx:61-70`), medido do roster inimigo. Com o inimigo virando coluna lateral, essa conta precisa ser refeita.
- Golpe: `.golpe-sprite` (227px fixo) e `.golpe-dado3d` (210×104) ficam maiores por variável. O dado 3D já mede `clientWidth`.
- Manter `body:has(.gang-auto-barra) .golpe-painel { padding-bottom: 150px }`, ou adaptar.

**Resultado e vitória** (`GanguesVictoryReport.jsx:57`, `components/resultado/resultado.css`): hoje é coluna única com botões de 100% da largura. No desktop:
- 2 colunas: à esquerda o título e os caídos; à direita lutadores, grana e reputação;
- botões embaixo, com no máximo ~720px.

---

## 6. Telas de entrada e menus

Base comum: `.gang-tela` (`styles/tela-kit.css:4-13`), com fundo `titulo-fundo.webp` em `cover`. Muitas telas reaproveitam esse fundo, e numa tela 16:9 o `cover` corta. **Conferir no print se a arte aguenta paisagem.** Se não aguentar, gerar uma versão 16:9 do `titulo-fundo`.

| Tela | Hoje | Desktop |
|---|---|---|
| **Título** (`GanguesTitulo.css:1-16`) | fixed com `--app-gutter`, logo `min(320px,82%)`, menu de 280px | Arte em tela cheia (conferir corte), logo maior, menu no terço esquerdo ou no centro |
| **SaveSelect** | parede de tijolos em %, cards de save | Cards de save lado a lado (2–3) |
| **Naming** | sem medida fixa | Painel central com no máximo ~560px |
| **Create (recrutamento)** (`lobby/recrutamento.css`) | carrossel: card de 220, laterais de 140×288, foto de 170 | Mostrar 5 cards na fileira em vez de 3, com setas e teclado iguais |
| **Modes** (`GanguesModes.css`) | lista `1fr` | Cards de modo lado a lado (grade de 2–3) |
| **Lobby/hub** (`lobby/hub.css:21-30`) | carrossel de 176×262, `.gang-page--lobby` vira block com 100dvh | Elenco inteiro numa fileira, ações à direita |
| **StoryMap** (`GanguesWorldMap.css:21-27`) | arte **retrato 1003×1569** em "cover" via `cq`. Em 16:9 cortaria quase tudo | Mapa em altura cheia (contain) à esquerda e **painel de territórios à direita**, com lista, estado e chefe. Laterais com a arte desfocada. Alternativa: gerar o mapa da Marélia em paisagem |
| **Território** (`GanguesStory.css:1-30`) | trilha vertical de botões | Trilha no centro e painel de info ao lado |
| **Progression** | fundo `cover`, coluna | Chapa central com no máximo ~720px |
| **Álbum/Troféus** (`GanguesAlbum.css`) | grade de celular | Grade de 4–6 colunas |
| **VictoryFinal** | fixed com `--app-gutter` | Chapa central e arte de fundo |
| **Batalha (Torre)** (`GanguesBatalha.css`) | grades de 2 colunas, sem largura fixa | Grade de 3–4 colunas e largura máxima |
| **Clube / Sala / Resultado** (`clube/`) | sala em px fixos do JS (`SALA`/`PORTA`, `GanguesClube.jsx:155-156`), usa o joystick da rua | Fica **fora da fase 1**. Quando entrar, mesma escala de câmera da rua |

**Modais** (quase todos `fixed; inset: 0 var(--gang-gutter)` + card com `max-width` de 320 a 460):
- Com o gutter novo eles **alargam o fundo escuro e mantêm o card estreito no centro**. Ok.
- **Exceções que esticariam errado:**
  - `.rua-folha` (`styles/cena/rua.css:76`, `max-width: var(--app-w)`) → limitar a ~560px;
  - o toast de troféu (`drop.css:73`), de ponta a ponta → limitar;
  - a ficha (`lobby/ficha.css:7`) e o VS da história (`GanguesStory.css:38-42`), que estão **ancorados embaixo** como folha de celular → no desktop, centralizar.
- `dvh` (78/84/88/94) em 540 de altura (Steam mínimo) apertam: revisar com print em 960×540.
- Jogos de mesa (bilhar/porrinha, 300×480 fixo): ficam assim por enquanto, centralizados. No desktop dá pra aplicar escala 1,5×.

---

## 7. LDI Controller (celular vira controle por QR Code)

Pedido do Isaias em 02/12/2026: reutilizável por qualquer jogo do portal.

**Como os outros fazem:**
- **Netflix:** app nativo; o QR abre o app, que pareia. O protocolo não é público. Funciona até com o jogo no navegador do PC, o que indica relay na nuvem.
  - https://help.netflix.com/en/node/602905750076006
- **AirConsole:** 100% navegador, código na tela, input por **WebRTC P2P**.
  - https://developers2.airconsole.com/faq-help
  - https://documentation.airconsole.com/handling-unstable-connections
- **Jackbox e Kahoot:** código de sala + WebSocket na nuvem. Bom para turno, ruim para ação. (Não verificado em doc oficial.)

**Transporte:**
- **Supabase Realtime Broadcast** (já usamos):
  - mediana de ~46–58 ms, p95 de 132–279 ms (benchmark da própria Supabase);
  - **limite de 100 msgs/s por projeto no Free** (500 no Pro);
  - um analógico a 30 Hz por jogador estoura isso com 3–4 jogadores no site todo.
  - Fontes: https://supabase.com/docs/guides/realtime/limits · https://supabase.com/docs/guides/realtime/benchmarks
- **WebRTC DataChannel:**
  - P2P, menor latência;
  - sinalização pelo Supabase (poucas mensagens);
  - STUN grátis na Cloudflare;
  - TURN para 4G com CGNAT a US$0,05/GB, com 1.000 GB grátis.
  - Fonte: https://developers.cloudflare.com/realtime/turn/faq/index.md
- **Fallback:** WebSocket num Cloudflare Durable Object, que cabe na pasta `workers/`.

**O controle no celular é página web, sem instalar nada.** Limitações do iPhone:
- sem vibração (`navigator.vibrate` não existe no iOS);
- sem Fullscreen API;
- sem travar orientação (só como PWA instalado);
- Wake Lock funciona a partir do iOS 16.4/18.4;
- a aba é suspensa quando a tela apaga, então a reconexão tem que ser automática.
- Fontes: https://firt.dev/notes/pwa-ios/ · https://caniuse.com/mdn-api_wakelock

**Arquitetura reutilizável:**
- `src/lib/ldiController/host.js` roda no jogo: cria a sala, mostra o QR e entrega os eventos.
- A rota leve `/c/:codigo` é o controle.
- **Sala:**
  - código de 4–6 caracteres sem letras ambíguas, com validade de ~10 min;
  - token de uso único no `#fragmento` do QR, que não vai pro servidor;
  - **nunca** passar a sessão do usuário pro celular.
- **Protocolo:**
  - o host manda o **layout declarativo** do momento (`dpad`, `botao`, `texto`), trocando entre rua, menu, luta e digitar nome;
  - o celular manda `btn`, `eixo` e `txt`, mais `ping` para medir latência.
- **Vários jogadores:** slot por jogador e Presence do Supabase.
- **Reconexão:** o slot fica guardado ~60 s, e ao cair **todas as teclas daquele jogador são soltas** (senão o boneco sai andando sozinho).
- **Encaixe no Gangues (pequeno):** `ganguesControle.js` já converte o gamepad em teclas sintéticas (`BOTAO_TECLA`, conjunto `segurando`). Extrair `aplicarEstado(fonte, teclas)`, e o celular vira "mais um gamepad". Ganha de graça o modo `controle`, o foco visível e o Enter→click.
- **Para outros jogos:**
  - os que usam teclado funcionam com teclas sintéticas;
  - jogos novos multijogador consomem `onInput(playerId, evento)`, porque tecla sintética não distingue o jogador 1 do 2.

**Decidido:** vem **depois do desktop**, e já com **WebRTC no MVP, sem Supabase**. **Andar = analógico.**

**Por que o analógico exige WebRTC:**
- o analógico manda a posição do dedo continuamente (30–60 vezes por segundo, só quando muda);
- pelo relay isso estouraria o limite de mensagens e somaria latência;
- no WebRTC P2P o canal do analógico é **não-ordenado e sem retransmissão** (`ordered:false, maxRetransmits:0`), porque só a última posição importa;
- os botões vão num canal confiável separado.

**Sinalização sem Supabase:**
- O WebRTC precisa de um ponto de encontro só pra trocar o "aperto de mão" (offer/answer/ICE), uns 10 recados.
- Proposta: um **Cloudflare Worker + Durable Object** por sala (na pasta `workers/`):
  - WebSocket pra sinalização;
  - o mesmo DO serve de **fallback de input** se o P2P falhar em ~3 s (4G com CGNAT);
  - STUN da Cloudflare e TURN da Cloudflare só se o fallback não bastar.
- Com WebSocket Hibernation, a sala parada não custa nada.

**Analógico no jogo:**
- Hoje o motor anda em grade (passos de 20px, `useGanguesCenaMovimento.js:21-74`) e já soma o input do analógico de toque (`WorldControls`, zona morta 0,15, raio de 42px).
- O analógico do celular entra **no mesmo ponto que o analógico de toque**, como vetor (x,y), e não como setas.
- O resto (A=interagir, B=voltar, Menu, Mochila, Ficha) entra pelas teclas sintéticas de `ganguesControle.js`.
- Ao cair a conexão, zerar o vetor e soltar as teclas.

**Fases:**
- **MVP (~1–1,5 semana):**
  - Worker de sala com código e QR;
  - WebRTC com fallback no DO;
  - rota leve `/c/:codigo` com **analógico + A/B/Y/Menu**, multitoque e Wake Lock;
  - layout do Gangues trocando entre **rua** (analógico + botões), **menu/luta** (setas + confirmar/voltar + 1–4) e **texto** (digitar o nome);
  - reconexão;
  - QA com iPhone e Android, em Wi-Fi e 4G, latência medida, 5 seguidas.
- **Fase 2:**
  - multijogador por slot;
  - vibração no Android;
  - PWA instalável;
  - aprovação de jogador;
  - SDK `onInput(playerId, evento)` pros outros jogos do portal.
- **Fase 3:** app nativo (vibração no iOS, orientação travada).

---

## 8. Ordem de execução

| Fase | O quê | Como validar |
|---|---|---|
| 0 | ✅ Prints de todas as telas (`desktop_prints/`) | Feito 02/12 |
| 1 | Docs (AGENTS, Bíblia, SITE_MAP) + exceção no `gangues-css-audit.cjs` | — |
| 2 | Infra: `gang-desktop`, `--gang-w`, gutter derivado, `.gang-page`, `--shell-h` (corrige também a barra do Steam) | Celular idêntico (print comparado pixel a pixel nas telas principais) |
| 3 | Mundo Pista: escala de câmera, laterais etapa A, HUD nos cantos, esconder o analógico no mouse | 1920×1080, 1366×768, 960×540, celular |
| 4 | Os outros 6 mundos + interiores | Bot percorre cada mundo no viewport desktop |
| 5 | Combate em grid + orb fixo + resultado | Luta normal, Multidão, chefe |
| 6 | Telas de entrada (ordem do fluxo: Título → Saves → Naming → Create → Lobby → Modes → StoryMap → Território → Álbum → Progressão → Vitória) | Print de cada |
| 7 | Modais com exceção (rua-folha, toast, ficha, VS) e revisão dos dvh em 540 | 960×540 |
| 8 | Arte: laterais por mundo (etapa B), `titulo-fundo` 16:9, e talvez o mapa da Marélia em paisagem | Isaias aprova cada arte |
| 9 | Clique para andar (aprovado) e Clube | Mouse em todos os mundos |
| 10 | QA final: bot com perfil desktop + celular sem regressão, 5 seguidas | Relatório |
| 11 | LDI Controller MVP (WebRTC, analógico), depois do desktop | iPhone + Android, Wi-Fi + 4G |

### 8.1 Como a arte é produzida (nossa automação)

Mesmo fluxo que fez os blocos da Feira (`~/webshard_refs/feira_rua/`: `prompt.txt`, `lote.sh`). Regras completas da automação em `PRODUCAO_CONTEUDO/docs/FERRAMENTAS_AUTOMACAO.md`; ler antes do lote.
1. **Referência primeiro.** Abrir e olhar os 5 blocos do mundo (`G/assets/backgrounds/<mundo>-bloco-N.webp`, 1520×1136 = 2× de 760×568) e anotar o que tem, conforme a regra "estudar referências antes".
2. **Base + máscara.** Para as laterais:
   - montar uma tela com o bloco original no centro e áreas vazias dos lados;
   - montar uma máscara: verde = **não tocar** (o bloco original), vermelho = **inventar a continuação** (casas, muros, becos, sem rua nova saindo, porque não é navegável).
3. **Gerar.** `~/webshard_refs/venv/bin/python ~/webshard_refs/gera_chatgpt_cdp.py <saida> <prompt.txt> <base> <mascara>`:
   - usa o Chrome 9222 no monitor virtual Xvfb :99, que nunca vem pra frente;
   - roda em lote com `timeout 590` e 2 tentativas.
4. **Compor.** Redimensionar a saída pro tamanho da base e aplicar `Image.composite(novo, original, mascara)` com blur de 3px. Assim **o bloco original continua pixel a pixel** e só as laterais são novas.
5. **Emendar na vertical.** As laterais de um bloco precisam casar com as do bloco de cima e de baixo. Gerar em ordem (1→5), mandando junto a faixa já pronta do bloco anterior como 3ª imagem de referência. Conferir as emendas lado a lado antes do lote seguinte.
6. **Amostra antes do lote:** primeiro 1 bloco da Pista → Isaias aprova → os 35 blocos (7 mundos × 5).
7. Do mesmo jeito: `titulo-fundo` 16:9 (estender as laterais da arte atual) e o mapa da Marélia em paisagem (estender, sem redesenhar os territórios, porque as plaquinhas dependem das posições).

Custo: só tempo de geração no ChatGPT (~1–3 min por imagem), umas 40 imagens + retrabalho.

## 9. Riscos

- O CSS do Gangues tem dezenas de medidas pensadas para 480 (`dvh`, px de card, `--app-vw`). O isolamento por `html.gang-desktop` evita regressão no celular, mas o volume é grande: 30 telas, ~60 componentes, ~30 CSS.
- 960×540 (Steam mínimo) é o caso mais apertado. Talvez precise de um layout "compacto paisagem" e não só o "grande".
- Bot de QA: hoje roda em 432×768. Precisa de um perfil desktop (1920×1080 e 960×540).
- LDI Controller: limite de mensagens do Supabase, iPhone sem vibração e sem tela cheia, aba suspensa ao apagar a tela, 4G com CGNAT.
