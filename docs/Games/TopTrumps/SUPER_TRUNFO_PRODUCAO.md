# Super Trunfo LDI: documento de produção (arte final + jogo)

> Quando ler: antes de gerar arte, codar tela ou mexer no Super Trunfo novo.
> Atualizado: 2026-12-08 · Status: **ACORDADO** entre Opus, Gemini Neon e Codex (revisões de 08/12 incorporadas). Pendências só do Isaias na §12.
> Regras do jogo: [SUPER_TRUNFO_RANGE_SLOT.md](SUPER_TRUNFO_RANGE_SLOT.md) (aprovadas pelo Isaias jogando o protótipo `/games/toptrumps/confronto`).

## 0. Pedido do Isaias (08/12/2026)

- Jogo "incrível, lindo": card game de verdade em cima das regras do protótipo (faixas + 12 desafios + roleta).
- **Tudo em arte gerada** (UI, molduras, botões, VFX); CSS só posiciona e anima.
- **Molde de carta SEM números**: os números (faixas) entram por cima em código, porque vão mudar. **No mínimo 5 variações de molde.** Numeração oficial na carta.
- **Slot machine de verdade**: uma máquina de cada lado, rolos com **3 camadas visíveis** (em cima, centro, embaixo), o número "cai" no centro. Clima de aposta pra quebrar a estaticidade do Super Trunfo, sem ser jogo de azar ruim (não tem dinheiro).
- Carteado: mão visível, animação de baralho (comprar, embaralhar, jogar carta na mesa, devolver).
- Celular **e** PC; toque, mouse, teclado e gamepad.
- **Só offline (contra a IA) por enquanto.** Multiplayer fica pra depois.
- Personagens: `Artes/Personagens/` primeiro; sem ficha → livro original `DOCS/Lutas de Ilusão - A ilusão (RETCON).txt`; reaproveitar o que o WEB SHARD já fez.

## 1. Pesquisa dos nossos jogos (prints de 08/12)

| Jogo | Identidade | O que aproveitar (ideia técnica, não a pele) |
|---|---|---|
| LDI Tama | fofo, ensolarado, pintado | menu com dica de controle (mouse/toque, setas+Enter, D-pad+A) |
| LDI Lendas | capa de gibi, neon cyber, balão "APERTE QUALQUER BOTÃO" | `LDI/controle/lendasControle.js`: navegação espacial por foco (`focaveis`, `maisPerto`, camadas) |
| LDI Gangues | rua à noite, praticamente sem CSS | `Gangues/hooks/ganguesControle.js` (modo toque/teclado/mouse/controle, marca Xbox/PS, gamepad vira tecla), `GanguesTecla.jsx` + ícones Kenney, kit 9-slice `kit.css`, `GangTip.jsx` (tutorial com Pular) |
| Jack Dream Beer | pixel noir, botões em arte, layout desktop real ≥900 px | `JackDesktop.css` (desktop real), `arte.js` (glob de webp com fallback) |

Regra de identidade: **o Super Trunfo NÃO copia nenhum desses layouts.**

## 2. Identidade visual: "Mesa das Ilusões"

- **Conceito:** mesa de jogo de um clube clandestino futurista do mundo LDI (não Las Vegas genérico: nada de moeda, cifrão nem caça-níquel de fruta). O jogador lê os desafios, guarda atributos e decide quanto risco aceita; os rolos dão o suspense. Feltro escuro, madeira laqueada preta, metal dourado gasto, neon ciano e magenta (cores da marca), fichas de aposta, letreiro de lâmpadas. É dark (regra), com brilho só nas peças que importam: carta, máquina e número.
- **Estilo de desenho:** personagens no anime cel-shaded oficial das fichas (`Artes/Personagens/`); materiais da UI ricos (ouro, laca, vidro, neon) estilo card game premium. Não é pixel art (Jack) nem gibi (Lendas).
- **Frame de estilo 1** (08/12): `webshard_refs/supertrunfo/frame_mesa.png`, aguardando aprovação.
- **Personagens nas cartas:** pose de ação, recorte que "sai" da moldura, fundo do elemento.
- **Sensação de aposta sem dinheiro:** luzes, contagem, "quase" (o rolo passa raspando pelo número), jackpot visual quando vence com folga. Nada de moeda real nem compra.

## 3. A carta

### 3.1 Camadas (de baixo pra cima, todas PNG/WebP transparentes)
1. **Fundo do elemento** (8: fogo, terra, luz, água, ar, trevas, digital, neutro).
2. **Retrato do personagem** (1 por carta, 2:3, transparente, pode vazar da janela).
3. **Molde** (moldura com janelas vazias: nome, número oficial, 9 linhas de atributo, selo do elemento, selo de raridade).
4. **Acabamento de raridade** (overlay: comum / elite / evento, ver 3.3).
5. **Texto em código** (fonte legível, aguenta texto 130% e PT/EN/ES): nome, numeração `001/030`, nomes dos atributos e faixas `52–84`.
6. **Atlas de dígitos em arte só nos rolos da slot e no placar** (decisão Neon+Codex: dígito-imagem na carta pesa no DOM e perde legibilidade em 360 px).
7. **Dois elementos** (ex.: Kim = fogo/trevas): selo duplo; o fundo usa o 1º.

### 3.2 Cinco moldes (por família de personagem)
| Molde | Cartas | Clima |
|---|---|---|
| **Banda** | Kim, Jack, Nina em todas as roupas (1-15) | palco, cordas, alto-falante, metal |
| **Lendas** | Kim Ancestral, Kim Primordial, Pajé Yawanari (20, 29, 30) | tribal, osso, pedra, brilho ancestral |
| **Vilões** | VoidHunter_X, David Kronos, Brock, Walter, A Máquina (21, 22, 25, 26, 27) | cromo, vermelho, rachado |
| **Aliados** | Thunderbolt, Shuntaro, Lenna, Helena, Osvaldo (16, 17, 18, 23, 24) | rua, cotidiano, azul |
| **Digitais** | Nexus Phantasm, IA NeoGuide (19, 28) | glitch, circuito, holograma |

O molde é sempre o mesmo esqueleto (janelas nos mesmos lugares) pra o código posicionar o texto igual em todos.

### 3.3 Raridade (acabamento por cima do molde)
- **Comum (free):** metal fosco, sem brilho.
- **Elite:** prata com borda de neon ciano.
- **Evento:** ouro com efeito holográfico animado (máscara de brilho passando, sprite).

### 3.4 Numeração oficial
- Formato `001/030`, Temporada 1 (`T1`). Ordem = id atual (1-30). Vai no canto do molde (janela própria).

### 3.5 Tamanhos
- Carta grande (zoom/escolha): 2:3, gerada a 1024×1536, exportada WebP.
- Carta na mão: **miniatura própria** (384×576, só retrato + molde + nome); a carta completa (com os 9 atributos) abre ao focar/tocar. Retratos carregam sob demanda, com fallback.
- Os 5 moldes têm as **mesmas coordenadas de janela** (área segura medida), testadas com nome longo, `001/030`, `1–99` e texto 130%.

## 4. A mesa (tela de jogo)

### 4.1 Celular (390×844, vertical, uma mão): mesa por fase
Tudo junto não cabe com alvo ≥44 px, então a mesa muda por fase:
- **Escolher carta:** desafios no topo, mão em leque compacto embaixo; tocar 1× inspeciona (carta grande), botão separado confirma. Arrastar é opcional.
- **Escolher atributo:** desafio ativo em destaque, máquinas compactas no topo, ficha de 9 atributos grande embaixo + botão de ação.
- **Giro:** a ficha recolhe e as duas máquinas dominam o centro (IA em cima, jogador embaixo), com a plaquinha da faixa sobre cada uma.
- Em 360×640 o desafio ativo e a ação de baixo têm prioridade.

### 4.2 PC (≥900 px, horizontal, layout real como o Jack)
- **Exceção à regra mobile-only do UI_JOGOS**, pedida pelo Isaias ("tem que funcionar no celular e no PC"), como já é no Jack.
- Máquina do jogador à **esquerda**, da IA à **direita**, desafios no centro, mão embaixo, placar em cima. Fundo de tela cheia.

### 4.3 Slot machine
- **Gabinete** (arte): moldura dourada, letreiro de lâmpadas, alavanca.
- **2 rolos por número** (dezena e unidade), cada rolo mostra **3 dígitos** (em cima, centro, embaixo) numa janela com vidro e sombra.
- **Tira do rolo** em arte (0-9 vertical, repetível), 4 tiras (2 por máquina), animadas só com `transform: translateY` (GPU). Centro aceso, vizinhos escurecidos.
- Sorteio feito UMA vez ao confirmar; a animação só encena. **Parada em cascata:** dezena do jogador → unidade do jogador (desaceleração extra) → dezena da IA → unidade da IA. Acelera, gira borrado, desacelera, passa do ponto e volta (mola), com trava sonora. Total ~1,5–2,5 s.
- **Pular**: toque/clique/A durante o giro revela na hora; `prefers-reduced-motion` revela direto.
- Depois da trava: mostrar **por que** venceu (ex.: "74 está mais perto de 70").
- O número que cai no centro acende; vitória do desafio = luzes do gabinete piscam + VFX.
- Faixa mostrada no rolo: só os dígitos possíveis? **Proposta:** a tira tem 0-9 sempre; o resultado respeita a faixa (a faixa aparece numa plaquinha "52-84" acima do rolo).

### 4.4 Animação de baralho
- Início: baralho embaralha (sprite), distribui 5 cartas em leque.
- Escolha: carta sobe, vira e vai pra mesa; a da IA entra **virada e só vira no fim do turno** (o jogador vê o nome do atributo e o número que saiu, mas não a carta inteira: mantém o blefe das faixas).
- Fim do turno: cartas vão pro descarte; compra 1 do monte.
- Fim da partida: placar com fichas empilhando.

## 5. Telas
1. Título (logo do Super Trunfo novo, "aperte qualquer botão").
2. Menu (Jogar, Coleção, Como jogar, Opções, Sair).
3. Coleção / deck (as 30 cartas, bloqueadas em silhueta; acesso por tier já existe em `topTrumpsCardAccess.js`).
4. Mesa (seção 4), com: escolha de carta, desafio, roleta, resultado do desafio, pedra-papel-tesoura (arte das 3 mãos), fim de turno.
5. Fim de partida + recompensa (sistema atual `useTopTrumpsRewards`).
6. Tutorial de 1ª vez (padrão `GangTip`: curto, com Pular): carta e faixa, desafios, roleta, atributo gasto, empate.

## 6. Entrada (todas as telas)
- Copiar a ideia do Gangues/Lendas pra `TopTrumps/controle/` (não existe lib compartilhada): modo detectado (toque/teclado/mouse/controle), gamepad vira tecla (A=confirma, B=volta, direcional=setas, LB/RB troca carta na mão), foco navegável espacial, mouse foca ao passar.
- Ícones de dica: os SVG Kenney (CC0) já no repo; toque não mostra dica.
- Foco visível é **arte** (moldura de foco), não borda CSS; foco restaurado ao trocar de fase; entrada ignorada durante animação (confirmação única).
- Mapa: setas/D-pad navegam, Enter/A confirma, Esc/B volta (sair da partida pede confirmação), LB/RB troca carta na mão, Y/X inspeciona carta.

## 7. Som
- `src/lib/sfx.js` (sintetizado) para clique/carta; **efeitos de slot** (giro, trava de rolo, jackpot, quase) em arquivo CC0 (Kenney, como o Lendas) ou sintetizado. Música: Rádio Nina liberada.

## 8. Código
- Regras: manter `confronto/regras.js` (puro) como fonte. `cartas.json` vira dados oficiais (faixas) + `supertrunfo-{pt,en,es}.json` pra nome/descrição.
- Mapear 9 atributos novos × 8 antigos (rank_sdr, poder_explosivo saem).
- Manter: deck da conta, recompensa diária, ranking, acesso por tier.
- Pasta nova `TopTrumps/mesa/` (substitui o SP atual quando aprovado); arquivos < 500 linhas.
- i18n PT/EN/ES em `src/i18n/games/*.json` bloco `toptrumps`.
- Arte: `TopTrumps/arte/*.webp` via `import.meta.glob` com fallback (padrão Jack).

## 9. Lista de arte (estimativa de gerações no ChatGPT)

| Peça | Qtd | Obs |
|---|---|---|
| Fichas faltantes (Ensaio Jack, Ensaio Nina; Superconcerto ×3 se for figurino novo) | 2–5 | antes das cartas |
| Retratos das cartas | 30 | 1 por carta, a partir da ficha |
| Moldes | 5 | mesmo esqueleto |
| Acabamentos de raridade | 3 | + sprite de brilho holográfico |
| Fundos de elemento | 8 | |
| Atlas de dígitos | 1–2 | dígito do rolo + dígito pequeno da carta |
| Slot: gabinete, janela/vidro, tira do rolo, lâmpadas, alavanca | 5 | |
| Mesa: feltro/fundo celular, fundo PC | 2 | |
| UI: botão normal/foco/apertado, painel, placa de desafio (normal/aceso), selo de raridade, selo de elemento, verso da carta | ~12 | |
| Pedra/papel/tesoura | 3 | |
| VFX (grade 4×2): vitória, derrota, jackpot, faísca do rolo, embaralhar | 5 | sprite sheets |
| Logo + título + menu | 3 | |
| **Total** | **~80–85** | |

## 10. Ordem de produção
1. **Frame de estilo** (1 imagem da mesa no celular + 1 carta pronta) → **aprovação do Isaias** antes de qualquer lote.
2. Molde-base + 5 variações + raridades + atlas de dígitos → carta montada em código com números → aprovação.
3. Slot machine (arte + animação) → aprovação no celular.
4. **Partida inteira jogável com 5 cartas reais** (mesa por fase, baralho, PPT, entrada nos 4 modos, PC) → aprovação nos 6 tamanhos de tela. Código pelo Codex/Neon com placeholders enquanto a arte chega.
5. Fichas faltantes + retratos das outras 25 cartas (lote, conferindo cada um). Só depois da etapa 4, pra não refazer enquadramento.
6. Telas restantes (título, menu, coleção, recompensa), VFX, som, tutorial, i18n.
7. QA: prints 360→1366 + texto 130%, toque/mouse/teclado/gamepad, partida inteira com robô, tempo de quadro no celular real durante giro e distribuição.

## 11. Quem faz
- **Opus:** decide, escreve prompts de arte, gera pela automação do ChatGPT (aba própria `CHATGPT_DONO=supertrunfo`), confere cada imagem, revisa diffs, publica.
- **Codex / Gemini Neon:** código (mesa, slot, baralho, entrada, telas) — **não geram imagem**, usam placeholder até a arte chegar.
- **Sonnet:** conversões (png→webp, atlas), conferência de alfa, i18n em lote.

## 11b. Esforço estimado (código, sem arte)
Neon: 10,5–12 dias-dev. Codex: 18–27 dias-pessoa. Planejar pelo do Codex (mais conservador).

## 12. Perguntas em aberto pro Isaias
1. Superconcerto (Kim/Jack/Nina 5, 10, 15): mesma roupa do Show num palco gigante ou figurino novo?
2. Lenna: a ficha 4 vistas (boné vermelho "K", jaqueta azul) é a oficial?

## Fichas por carta da banda (confirmado pelo Isaias em 09/12/2026)

| Fase | Kim | Jack | Nina |
|---|---|---|---|
| Ensaio (garagem) | `Kim/Show/KimGuitarraSheet.png` (camisa social, boné) | `Jack/JackCasualNovaSheet.png` + WEBSHARD cap. 08 pág. 08 (regata, bateria) | `Nina/Show/NinaBaixoSheet.png` |
| Show (show pequeno) | `Kim/Show/KimGuitarraSheet_ShowPequeno.png` (camiseta rasgada, boné preto) | `Jack/Show/JackShowPequenoSheet.png` (roupa CASUAL + bandana/munhequeira: show de boteco, mudança mínima) | `Nina/Show/NinaBaixoSheet_ShowPequeno.png` |
| Superconcerto (show grande) | `Kim/Show/KimShowSheet.png` = `KimGuitarraSheet_ShowGrande.png` | `Jack/Show/JackShowSheet.png` (jaqueta vermelha) | `Nina/Show/NinaShowSheet.png` (show street) |

- Variação entre fases é mínima, de propósito.
- Lenna (carta 18) é idol: versões `Lenna/lady gaga.png` e `Lenna/beoynce.png` (palco) + 3/4 vistas (rua, disfarce). Carta usa a de palco.
- Referência visual de ensaio e superconcerto: WEBSHARD/LUTAS DE ILUSAO/MAIN/08/PT.
- Nina Escola (carta 11): `Nina/NinaEscolarBaseSheet.png` (oficial).
