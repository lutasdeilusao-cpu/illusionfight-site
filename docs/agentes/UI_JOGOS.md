# Regras gerais de UI dos jogos

> Quando ler: antes de desenhar, ajustar ou dar como pronta qualquer tela/painel/HUD de jogo (todos os jogos linkam aqui).
> Atualizado: 2026-12-07

## Mobile first + dark
- Desenhar e conferir primeiro no celular 390x844 (uma mão, ação principal na metade de baixo, alvo >= 44 px, sem espaço morto); PC é adaptação, mas nunca esquecida (a versão Steam está no ar): conferir também 1600x900/1280x800, arte em pé sem esticar/cortar, proporção mantida, centralizada, com fundo próprio nos lados.
- Todo o mundo é DARK: nenhuma tela/painel/caixa com fundo branco/creme (ardósia/tinta com letra clara). Única exceção: balão de fala branco do letreiro do LDI (texto e contorno na cor da voz, Barlow Condensed ExtraBold, nunca texto preto).
- Regra do AGENTS.md: jogos e leitor são mobile only (visão única, coluna centralizada em qualquer monitor; nada de `vw`/`position:fixed`/`@media` que meça o viewport). Exceção: Jack tem layout desktop real (>= 900 px). Produto só vertical.

## Centralizar (CRÍTICO)
- Todo conteúdo (tela, modal, painel, jogo, menu) centralizado vertical e horizontal, usando bem o espaço, com safe area leve (~8-10 px + `env(safe-area-inset-*)`). Nunca grudado no topo com vazio embaixo.
- Layout de tela cheia = flex column com `justify-content: safe center` (centra quando cabe, começa no topo quando rola, nunca corta).

## Arte em vez de CSS
- UI de jogo é ARTE gerada (balão, legenda, botão normal/foco/apertado, moldura, bilhete, selo), PNG transparente, 9-slice quando estica; CSS só posiciona e anima (nada de borda/sombra dura/clip-path de balão desenhado). Gangues "praticamente aboliu o CSS" e faz diferença.
- PNG com fundo transparente alpha 0 pedido direto ao ChatGPT; nunca magenta + recorte. Imagem só pela automação do ChatGPT (aba própria; timeout nao e falha: voltar ao chat e baixar); Codex nunca gera imagem, só placeholder.

## Identidade por jogo
- Cada jogo tem personalidade visual própria; reaproveitar ideia técnica (detecção de controle, setas) é ok, copiar layout (pilha de botões, kit 9-slice, menu-bolinha) e trocar a pele NÃO. Partir da natureza do jogo (Lendas = gibi, Jack = noir, Gangues = rua).

## Tutorial sempre
- Toda mecânica/minigame/poder/tela nova ganha explicação curta na 1ª vez (1-3 passos, imagem/demonstração, ação embaixo, marcada como vista, "Pular" sempre visível), pensando em jogador que não sabe nada. Nada corre enquanto ele lê. "Já visto" escopado por save.

## Fichas e referências
- Personagem novo (rival, figurante com fala, monstro) tem FICHA antes de entrar em painel: fundo cinza liso, corpo de frente/perfil/costas + 3 closes de rosto à direita (modelo `Personagens/Games/Lendas/Personagens/delegada.png`), em `Personagens/Games/<Jogo>/Personagens/`; entra de referência em toda imagem e o prompt descreve pele/cabelo.
- Estudar referências ANTES de gerar. Personagem do Gangues em outro jogo parte da arte oficial. Lore do Alan: o conto 02 manda sobre o GDD.

## "Pronto" só depois de ver
- Ajuste visual só é pronto com print em 360x640, 390x844, 412x915, 430x932, 768x1024, 1366x768 e texto 130% (principalmente elementos que crescem com o texto); script que troca viewport e junta tudo numa imagem.
- Tela de erro/retrato: todo `<img>` com `onError`/fallback; conexão ruim não pode deixar buraco.
- Problema achado no QA se corrige no jogo, nunca no bot.

## Docs relacionados
- [JOGO_GANGUES](JOGO_GANGUES.md) · [JOGO_LENDAS](JOGO_LENDAS.md) · [JOGO_JACK](JOGO_JACK.md) · [JOGO_TAMA](JOGO_TAMA.md) · [CONTROLLER](CONTROLLER.md) · [JOGOS_OUTROS](JOGOS_OUTROS.md)
