# LDI Gangues — revisão completa de UI e UX

Objetivo: o jogo tem que parecer e responder como um jogo profissional de console/Steam e de celular. Jogável inteiro só com toque, só com teclado, só com controle (Xbox, PlayStation, Switch, Steam Deck) ou misturando. Ensina sem pegar na mão.

## 1. Diagnóstico (QA do bot nos mundos 1–3)

| Onde | Problema | Efeito no jogador |
|---|---|---|
| 1ª tela | Janela de site perguntando "teclado ou mouse?" | Não parece jogo; o jogo deveria detectar sozinho |
| Rua | D-pad estilo Game Boy fixo embaixo | Ocupa tela, dedo tem que mirar; jogos de celular usam analógico flutuante |
| Rua | Radar/bússola com número | Aponta mas não mostra caminho; não ajuda |
| Sistemas | Rinha, loja, equipamento, poção no automático, vaga de recruta, informante de outro bairro (Duda), briga que tranca o cofre (Marreta) | O bot só achou lendo o código; o jogador não acha |
| HUD | Barra do topo não cabia (checklist sumia) — já corrigido | — |
| Menus | Cara de site (cartões, texto corrido, emoji como ícone) | Não lembra jogo |
| Opções | Poucas; sem remapear, sem tamanho de texto, sem controle | Fora do padrão Steam |

## 2. Princípios

1. **Ajuda leve por padrão, mais ajuda só quando o jogador pede, tudo desligável.** Lição do Marvel's Wolverine (2026): o rastro guia permanente foi criticado como "segura a mão do começo ao fim" (Kotaku, TheFPSReview, GamingBolt).
2. **Quem ensina é o mundo.** Mecânica nova chega pela fala de um personagem do bairro (Hades), uma de cada vez (Hollow Knight), nunca por pop-up de sistema.
3. **O jogo detecta o dispositivo** pelo último input (toque, tecla, mouse, controle) e troca os ícones na hora.
4. **Uma mão no celular**: ação na metade de baixo (regra do projeto).

## 3. Orientação (substitui o radar)

- **Câmera de objetivo novo**: sempre que um desafio termina, o jogador volta pra rua e um novo se abre, o jogo pausa ~2 s, a câmera desliza até o novo alvo (mostra o nome) e volta ao jogador — ele vê o caminho. Uma vez por objetivo; qualquer toque/tecla/botão pula.
- **Botão de dica (só quando empaca)**: aparece discreto quando o jogador fica parado sem progresso (~3 min sem ponto novo) ou perde 2× a mesma treta. Tocado, mostra por 3 s uma seta na borda da tela pro lado do objetivo (modelo do "vento guia" do Ghost of Tsushima — só quando chamado).
- **Marcos de bairro**: cada bairro com 1–2 marcos visíveis de longe (caixa d'água, antena, igreja) pra se localizar sem marcador.
- Mapa completo do bairro no pause, pra quem sente falta de mapa.
- Radar sai.

## 4. Dicas do mundo (gatilho → quem fala → o que diz, 1 linha)

| Gatilho | Quem | Dica |
|---|---|---|
| Perdeu 2× a mesma treta e o bairro tem rinha | Nego Véio | a rinha sobe a gangue |
| 1ª vez com grana ≥ preço de um equipamento | Dono da loja | tem coisa nova na loja |
| Pegou equipamento e não equipou | Nego Véio | equipa no 👤 |
| 1ª luta no automático com poção na bolsa | Nego Véio | dá pra mandar usar poção no Ajustar |
| Vaga de recruta livre | Nego Véio | tem lugar na gangue |
| Chefe exige informante de outro bairro | o próprio chefe/porteiro | quem sabe o caminho (já existe; vira fala, não aviso de 3 s) |
| 1ª briga em multidão | Nego Véio | toca no inimigo pra focar |

Cada dica aparece uma vez, não bloqueia, e vai pro **Caderno do Bairro** (menu) pra reler. Opção "Dicas: ligadas / só quando empaco / desligadas".

## 5. Controles

- **Toque**: analógico virtual flutuante (nasce onde o polegar toca, metade esquerda-baixo; zona morta ~15%); botão de ação grande à direita embaixo (≥ 56 px). Opção "analógico fixo".
- **Teclado**: tudo sem mouse; duas teclas por ação (WASD + setas); remapeável.
- **Controle**: Gamepad API (`getGamepads` no laço de quadro, mapping "standard"); A confirma, B volta, Start pausa; foco visível em todo menu; ícones Xbox / PlayStation / Switch / Deck (pacote **Kenney Input Prompts, CC0**), escolhidos pelo controle detectado + opção manual.
- Camada única de entrada (`useInput`): os componentes só recebem **ações** (mover, confirmar, voltar, menu, dica), nunca teclas.
- Remapeamento: tabela ação→tecla/botão em JSON, "aperte a nova tecla", aviso de conflito, "restaurar padrão", botão de voltar nunca remapeável.

## 6. Telas novas

- **Título**: logo sobre uma cena viva da Pista em pixel art; "Aperte qualquer botão"; menu Continuar / Novo jogo / Opções / Sair, navegável por cursor com som.
- **Pause** (Start/Esc/botão ☰): Continuar, Caderno do Bairro, Mapa, Gangue, Bolsa, Opções, Sair pro mapa.
- **Opções**: Controles (dispositivo, remapear, analógico flutuante/fixo, vibração), Áudio (música, efeitos), Vídeo (tamanho do texto 100/125/150%, alto contraste, velocidade das animações de luta), Jogo (idioma, velocidade do texto, dicas), Acessibilidade.
- Sem a pergunta "teclado ou mouse": detecção automática. No celular a única opção é toque. No computador vale o último dispositivo usado (tecla → teclado; mouse → mouse; botão/analógico do controle → controle), trocando ícones e foco na hora.
- Steam Deck: layout testado em 1280×800, menor texto ≥ 12 px.

## 7. UI — revisão visual completa

Toda tela passa pelo mesmo kit, com cara de jogo e não de site:
- **Identidade**: pixel art de rua noturna (grafite, lâmpada laranja, concreto), igual às cenas; molduras e botões desenhados, nunca caixa CSS lisa; emoji sai de toda interface (vira ícone desenhado).
- **Tipografia**: uma fonte de título (grafite, já usada no logo), uma de interface legível em pixel/condensada; tamanhos mínimos do Steam Deck (≥ 12 px reais em 1280×800) e escala 100/125/150%.
- **HUD da rua**: mínimo e nas bordas — grana/rep compactos, botão ☰ (pause), botão de dica quando houver; nada que tape o mapa. Barra do topo de duas linhas some no lugar de um HUD desenhado.
- **Tela de luta**: hierarquia clara (quem age, alvo, vida, ação); metade de cima com os lutadores em cena (não vazia); painel de golpe sem sobrepor; números de dano grandes e legíveis; um só painel por vez.
- **Interiores**: moldura desenhada em volta da sala (no lugar do preto).
- **Relatório de vitória/derrota**: curto, com a recompensa em destaque; detalhes recolhidos.
- **Menus** (título, pause, opções, gangue, bolsa, loja, ficha): mesma moldura, mesmo cursor, mesmo som de navegar/confirmar/voltar, foco visível no controle.
- **Feedback**: som e microanimação em todo botão (apertou = afunda), transições curtas entre telas (sem tela branca/carregando seca).

## 8. Arte nova (ChatGPT, estilo único)

Kit de interface em pixel art no estilo do jogo (grafite, rua, noite, tons do design system): moldura de painel, botão normal/foco/apertado, abas, barra de vida/PM, balão de fala, ícones (bolsa, gangue, ficha, caderno, mapa, dica, pause), cursor de menu, tela de título, fundo do pause. Ícones de controle vêm do Kenney (CC0), não da IA.

## 9. Ordem de execução

1. Câmera de objetivo + botão de dica + remover radar.
2. Camada de entrada (`useInput`) + controle + ícones + analógico flutuante (sai o D-pad).
3. Kit de arte de interface (ChatGPT) e aplicação nos menus.
4. Tela de título, pause e opções completas.
5. Dicas do mundo + Caderno do Bairro.
6. QA: bot nos 3 mundos + teste em 1280×800, celular e controle.

## 10. Feito (01/12/2026)

- Radar removido; câmera de objetivo novo (`useGanguesGuiaObjetivo`) e botão de dica com seta (`GanguesGuia`).
- Dispositivo detectado sozinho (`ganguesControle.js`): toque / teclado / mouse / controle (Gamepad API vira teclas). Pergunta "teclado ou mouse" apagada.
- Toque: analógico flutuante por cima do mapa; botão de ação só aparece perto de algo; faixa Game Boy removida.
- HUD do topo virou uma bolinha que abre o menu (`GanguesCenaMenu`: objetivos, bolsa, escalação, ficha, coleção, opções, briga auto, sair). Tecla M / Start. A bolinha some quando o botão de ação aparece.
- Kit de arte (ChatGPT, `assets/ui/`): painel e botão normal/foco/apertado em 9-slice (`styles/kit.css`), 9 ícones. Aplicado em menu, conversas, lojas, descanso, banca, ferreiro, bolsa, ficha, escalação, opções, diálogos, dicas, resultado.
- Tela de título (`GanguesTitulo`): Pista à noite + logo, "aperte qualquer botão", Jogar / Opções.
- Luta: palco no meio (`GanguesCombatPalco`) com o bairro de fundo e os dois do lance frente a frente.
- Relatório de luta só com o básico (recompensa, XP, nível); destaques e log completo apagados.
- Dicas do mundo (`useGanguesDicasMundo`): recruta, equipar, loja, rinha (quando empaca); 1× por save, relidas no menu, desligáveis nas Opções. Opções ganharam idioma.

Teclas no padrão de mercado (02/12/2026, decisão do Isaias: sem tela de remapear, teclas de mercado): WASD/setas anda, E/Espaço/Enter interage, Esc abre o menu (e fecha o que estiver aberto), M menu, Tab/I bolsa, F ficha, B briga automática. Controle: A/✕ confirma, B/○ volta, X/□ briga auto, Y/△ bolsa, View/Create ficha, Menu/Options abre o menu.
Ícones de tecla/botão: Kenney Input Prompts (CC0, `assets/ui/prompts/`, licença junto), componente `GanguesTecla` — teclado/mouse mostram a tecla, controle mostra Xbox ou PlayStation pelo id do Gamepad API; no toque nada aparece. Aparecem no botão de ação (que agora fica visível no PC como aviso), na bolinha do menu, nos itens do menu e no Continuar.
Falta: tamanho do texto, mapa do bairro no pause.
