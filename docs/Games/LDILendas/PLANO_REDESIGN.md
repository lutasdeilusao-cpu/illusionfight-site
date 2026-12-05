# Lendas do LDI — plano do redesenho completo

Objetivo (Isaias, 02/12/2026): o Lendas tem que ter **cara de jogo**, no mesmo nível do LDI Gangues depois do redesenho. Jogável inteiro com toque, teclado ou controle. Visual refeito com imagens novas e elenco consistente. Os 5 caminhos viram aventuras próprias, para dar vontade de rejogar. O sistema de batalha **não muda** agora: as lutas passam com vitória automática até ele ser repensado. No fim, tudo fica documentado para um bot de QA.

## 0. Feito: vitória automática (modo god)

- Botão **⚔ Auto** na barra do jogo. Ligado por padrão e lembrado no aparelho (`localStorage` `ldi-lendas-auto-vitoria`, `'0'` desliga).
- Ligado: a splash VS aparece, a luta rítmica não abre e conta como vitória. Vale para a luta de abertura de cena, para a luta pela escolha e para o encontro aleatório. Mantém o PV do bolso e sorteia o prêmio. O tutorial não gasta nem dá nada.
- Testado por um script que jogou do zero até o fim: 11 lutas puladas, nenhum erro de página.

## 1. Diagnóstico (estudo de 02/12/2026)

| Onde | Hoje | Problema |
|---|---|---|
| Lobby | Página do site: menu do site no topo, cartões, botão "GAMES.BACKTOGAMES" (chave de tradução crua), aviso de cookies | Não parece jogo |
| Leitura | Coluna estreita de celular no meio do monitor; botões de texto (SAIR, DIÁRIO, ⏱ QUADRO: 5S) | No PC sobra 2/3 da tela vazia |
| Controles | Só toque/mouse; sem teclado nem controle; escolha por clique | Fora do padrão Gangues |
| Ícones | Emoji nas Veias (⌁ ✊ ◉ ❝ ≋) e na interface | Cara de site |
| Caminhos | As 5 Veias levam **todas** para a mesma cena (`1.3`). O que muda são 58 linhas de texto e 9 portas trancadas. Só 4 escolhas dependem de evento anterior | A Veia quase não muda a aventura |
| Mundo | História em linha reta com um único "hub" (Praça Morta) | Não existe "voltar num lugar", item nem NPC que muda de fala |
| Arte | 161 quadros refeitos no ChatGPT com fichas (v10.473) e bons de estilo | Falta conferir a consistência de cada personagem quadro a quadro; falta arte de interface |

## 2. O que vai ser feito (ordem de execução)

### Etapa A — Base de jogo (controle e navegação)
1. Tirar a camada de controle do Gangues para um módulo compartilhado (`src/lib/jogoControle/`): detecção automática toque/teclado/mouse/controle, Gamepad API, navegação por setas pelo botão mais próximo, ícones Kenney Input Prompts (CC0, já no projeto). O Gangues passa a importar dele, sem mudar o comportamento.
2. Teclas do Lendas no padrão de mercado: Espaço/Enter/A avança o quadro e confirma; setas/analógico escolhem; Esc/B volta ou fecha; Tab/Y abre o diário; M/Start abre o menu de pausa; Q/E troca a velocidade da leitura.
3. Foco visível em toda escolha e menu, com som de navegar, confirmar e voltar.

### Etapa B — Telas novas (sai a cara de site)
1. **Tela de título** em tela cheia, sem o menu do site: arte viva de Marelia + logo, "aperte qualquer botão", com Continuar / Nova jornada / Jornadas / Opções / Sair.
2. **Seleção das Veias** como tela de jogo: 5 cartas grandes com arte própria (uma por Veia) no lugar dos emojis.
3. **Leitura em modo jogo**: no PC a página ocupa a altura toda, com o quadro grande e as falas ao lado (layout em duas colunas a partir de 1024 px). No celular continua em uma coluna, com o toque na metade de baixo.
4. **HUD desenhado**: Veia + habilidades, bolso (PV, grana, poção) e menu numa moldura do kit, sem botões de texto.
5. **Menu de pausa**: Continuar, Diário, Mapa da jornada, Bolso, Opções, Sair.
6. **Opções**: velocidade do quadro, tamanho do texto 100/125/150%, música, efeitos, vitória automática, idioma.
7. **Escolhas** como cartas de jogo (moldura, ícone da Veia, cadeado desenhado), em vez de lista numerada.
8. **Tela de fim** com a arte do final, as estatísticas e "o que outra Veia veria", para puxar o jogador a rejogar.

### Etapa C — Arte nova (ChatGPT pelo Chrome 9222, elenco canônico)
- **Kit de interface** no estilo do Lendas (ciano holográfico + roxo + laranja de poste): painel, botão normal/foco/apertado, carta de escolha, cadeado, moldura de quadro, ícones (diário, bolso, mapa, opções, pausa, sair, habilidade). ~14 imagens.
- **Título + 5 cartas de Veia + capas dos 4 atos + 4 finais**: ~14 imagens.
- **Auditoria das 161 artes**: comparar cada quadro com as fichas de `Personagens/Games/Lendas/Personagens/` (protagonista sem rosto, Kaeda, StormByte_91, GhostPulse, IronVeil, Sombra Digital, NULL_ENTITY, Engenheiro, mascate, lutadora) e com a ficha oficial da NeoGuide. Refazer só o que estiver fora (estimativa: 20–40 quadros).
- **Quadros das cenas novas** da Etapa D: ~1 a 3 por cena.
- Como gerar: `~/webshard_refs/gera_chatgpt_cdp.py` com a ficha de quem aparece como anexo, Chrome minimizado (nunca na frente). **Primeiro uma amostra de 3 imagens para você aprovar, depois o lote.**
- **Custo:** o ChatGPT pelo navegador não gasta crédito em dinheiro, só tempo (~1,5 min por imagem; 60–90 imagens ≈ 2 h de máquina, em segundo plano e com o limite de uso da conta).

### Etapa D — Os 5 caminhos como aventuras próprias
1. **Ato I dividido por Veia** depois da Encruzilhada (direção já aprovada no GDD §10): cada Veia tem 3–4 cenas suas antes de voltar ao tronco, aprendendo a habilidade num lugar e de um jeito próprios.
2. **Mundo com idas e voltas**: a Praça Morta e o Abrigo da Kaeda viram **lugares** que dá para revisitar. NPCs falam diferente conforme o que você carrega (nova marcação `{tem:ITEM}` / `{flag:X}`).
3. **Itens de história** (novo, simples, no save em `flags`): pegar algo num lugar abre uma conversa nova em outro. Exemplo: o crachá do vigia (Ato III) faz o mascate falar de novo e abre uma rota que antes não existia.
3b. **Economia e trocas** (Isaias, 03/12/2026: "falta ter itens, dinheiro... algo que você compra, volta, leva de um lugar pro outro, troca por alguma coisa, tem que comprar outra"). A grana do bolso, que hoje só compra poção, passa a comprar itens com vendedores da história (o mascate do chapéu, a banca da Praça, o contato da Kaeda). Os itens viram **cadeias de troca**: comprar A → levar A para alguém que troca por B → B abre uma conversa ou uma porta em outro lugar. Itens no save (`flags.itens`), aparecem no Bolso com a arte do kit, e cada escolha pode pedir item (`requer: { item }`), gastar (`gasta`) ou dar (`da`). Lutas e coleta dão grana; cada Veia tem um jeito próprio de ganhar ou economizar (o Caô pechincha, o Fio Solto acha crédito no sistema, e assim por diante).
3c. **Jogos próprios do Lendas; os 5 minigames antigos saem** (Isaias, 03/12/2026: eram resquício do treino de React, feito antes do Lendas). Vários jogos por Veia, novos, com arte de fundo transparente do ChatGPT. Detalhe em `VEIAS_PERSONALIDADE.md`.
   Ideias de partida (Isaias, 03/12/2026: "desafios dinâmicos no meio das escolhas estáticas"). Os 5 puzzles de hoje (peças deslizantes, decodificador, rota de câmeras, Simon, cabos) são genéricos. Os novos nascem da história e do formato quadrinho, curtos (30–90 s), jogáveis com toque, teclado e controle. Errar não trava: abre um caminho pior (`next_falha`).
   - **Invasão stealth:** andar pelo mapa de um prédio vista de cima, desviando do cone de visão dos vigias e das câmeras (Faro e Fio Solto veem mais).
   - **Mexer os quadros:** a página do gibi está embaralhada ou o personagem precisa passar de um quadro para o outro; arrastar/trocar quadros monta o caminho (a cara do Lendas).
   - **Entrega:** levar um item de moto ou carro pelas ruas de Marelia até uma pessoa, com tempo e atalho (liga com os itens da 3b).
   - **Lábia:** escolher a resposta certa no tempo, lendo a cara da pessoa (Caô vê mais).
   - **Sintonia:** girar a frequência até o eco aparecer (Estática).
   - **Arena de treino:** já é a luta rítmica, que fica com a vitória automática por enquanto.
   Cada Veia tem 1 minigame onde ela brilha e pode pular ou facilitar os outros.
   **Essas são ideias de partida, não a lista final** (Isaias, 03/12/2026): o desenho vem do contexto do jogo inteiro e de cada Veia. Para cada Veia, perguntar o que essa pessoa FAZ no LDI (Fio Solto mexe no código, Lona briga e lê corpo, Faro investiga, Caô negocia e trapaceia, Estática ouve o que ninguém ouve) e criar desafios com regras próprias que só fazem sentido para ela, mais desafios do tronco que cada Veia resolve de um jeito diferente. O roteiro com essa matriz (Veia × ato × desafio × item × consequência) é o ponto de conferência 3.
   **Exemplo-guia do Isaias (03/12/2026) — Faro, investigação point & click:** entrar num cômodo e investigar de verdade. A cena inteira é uma imagem gerada no ChatGPT, cheia de detalhes; os objetos que importam (sapato, quadro, gaveta...) são gerados à parte, com o mesmo estilo, e viram áreas clicáveis. Clicar num objeto dá a pista, a ideia ou o item, e a sensação tem que ser a de investigar. **Não repetir essa mecânica nas outras Veias:** cada uma ganha um jogo com esse peso e esse nível de produção, mas com mecânica própria, mais desafios menores no mesmo espírito.
4. **Missão própria de cada Veia no Ato III**: buscar X com Y, voltar em Z. Cinco cadeias de 3–5 passos, uma por Veia.
5. **Um final por Veia** no Ato IV (§10.2 do GDD).
6. **Mapa da jornada** no pause: lugares conhecidos, quem tem conversa nova e itens no bolso.
7. Texto novo na voz do Lendas (GDD §4.1), primeiro em pt; en/es depois de você aprovar, pelo `lendas_traduz.py`.

### Etapa E — Sistema para o bot de QA (só documentado; o bot sobe quando você mandar)
- `docs/Games/LDILendas/BOT_QA_LENDAS.md`: como o bot entra (lobby → nome → jogo), como lê a cena, as escolhas e as decisões, como cobre as 5 Veias e todos os finais (escolhe o que ainda não tentou, como no Gangues), checagens (cena órfã, escolha morta, porta impossível, item que nunca se pega, erro de página, arte faltando) e o relatório.
- Ganchos estáveis para o bot (`data-qa` nos botões principais) e a vitória automática.
- A base já existe: o script de teste desta etapa jogou o jogo inteiro.

## 3. Pontos de conferência com você
1. Amostra de arte (kit + 1 carta de Veia + título) antes do lote.
2. Etapas A + B prontas: prints celular / PC 1280×800 / controle.
3. Roteiro dos 5 caminhos (Etapa D) em tabela, antes de escrever as cenas.
4. Fim: tudo jogável, GDD atualizado e o plano do bot pronto para você mandar soltar.

## 4. Fora do escopo agora
- Mexer na luta rítmica.
- Tradução en/es do texto novo antes da sua aprovação.

## 5. Feito

- **Interface de gibi, toda em arte** (`assets/ui/`, PNG transparente do ChatGPT): capa de revista + sumário, balões, legendas, botões, molduras, barra, ícones; Barlow Condensed ExtraBold; dark; mobile only; tudo centralizado.
- **Menu de pausa (☰ / M / Esc / Start)** com fundo ilustrado: continuar, diário, bolso, tempo do quadro, vitória automática, **Opções**, sair. O pé da página fica livre.
- **Opções de jogo** (título e pausa): volume de efeitos e de música, sem som, tamanho do texto 100/125/150%, tempo do quadro, vitória automática, idioma e controles detectados. Deslizante, chave e abas são arte. Preferências em `controle/preferencias.js` e `batalha/som.js`.
- **Controles:** teclado e controle em tudo (`controle/lendasControle.js`).
- **Jogos do Faro** (registro em `jogos/index.js`; laboratório em `/games/ldi/jogos`, só admin, abre no dev): investigação point & click com quadro de pistas (casos Cubo 47, Vestiário da Arena Leste e Gaveta do 47 no Cartório), Seguir o rastro (mapa), Alguém mexeu aqui (diferenças medidas por pixel) e Ler o log. Cenários grandes arrastáveis (`jogos/comum/Panorama.jsx`: dedo, mouse e setas).
- **Caminho do Faro** (`data/scenes/<lang>/faro.json`): 7 cenas, a Delegada, itens, grana e os 5 jogos na história, com idas e voltas (`someQuandoFlag`).
