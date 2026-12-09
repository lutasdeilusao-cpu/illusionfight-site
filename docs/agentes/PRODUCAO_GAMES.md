# Linha de produção de games do Isaías (acabamento)

> Quando ler: antes de dar QUALQUER coisa de jogo como pronta (tela, mecânica, feedback, item, missão), em qualquer jogo/engine (web, Unity, Switch). Complementa [UI_JOGOS.md](UI_JOGOS.md), que trata de layout.
> Atualizado: 2026-12-09
> Documento vivo: todo chat que aprender algo novo sobre o gosto do Isaías acrescenta aqui (seção certa, uma linha, com o porquê). Não apagar regra de outro chat sem ele pedir.

## Quem é o revisor
- O Isaías é muito criterioso e revisa pelo detalhe: o jogo "bonito" não está pronto enquanto um elemento pequeno parecer protótipo. Ele SEMPRE vai voltar nesses detalhes, então antecipe.
- "Pronto" = parece produto de loja (Switch/Play), não demo. Se uma peça ainda é retângulo de CSS/uGUI, texto solto ou sem som, não está pronta.

## Regra de ouro: todo elemento visível tem 3 camadas
1. **Arte**: peça gerada (transparente, alpha 0), nunca caixa chapada. Inclui balão de fala, aviso, toast, faixa, moldura de painel, botão, barra.
2. **Movimento**: entra e sai com animação (pop-up com escala 0.8→1.05→1, fade, slide); nada aparece/some seco.
3. **Som**: abrir, confirmar, cancelar, receber mensagem, ganhar moeda, erro. Cada evento tem um sfx curto (pacote grátis com licença conferida ou ElevenLabs SFX).
Se faltar uma das três, a peça está inacabada.

## O que ele gosta (gosto geral, vale pra todo jogo)
- **Tudo com arte**: nada de caixa/retângulo cru; até aviso, balão, faixa e moldura são peças desenhadas.
- **Texto bem alinhado e leitura fácil**: sempre pensar no fundo atrás do texto (contraste, placa/arte de apoio, margem interna); texto nunca em cima de ornamento ou de cenário poluído.
- **Nada serrilhado**: arte limpa, bordas suaves (sem recorte por cor, sem escala ruim, filtro/mipmap certo, resolução suficiente pro tamanho na tela).
- **Arte sempre com fundo transparente** (alpha 0, conferida por script); só cenário/tela de referência tem fundo.
- **Movimento**: personagem e UI vivos (idle, expressões, pop-up, transições).
- **Som e ambiente**: SFX de cada ação + som ambiente do lugar.
- **VFX**: efeitos visuais na tela (brilho, partículas, faíscas, corações, poeira) reforçando cada ação.
- **Personalização**: variações de cor/estilo/tamanho, acessórios; gera tempo de jogo.
- São detalhes pequenos, mas mudam a experiência inteira: tratar como requisito, não enfeite.

## Endorfina: recompensa em TUDO (extremamente importante)
- Toda ação do jogador, por menor que seja (alimentar, carinho, comprar, completar missão, subir barra), tem que dar sensação de recompensa: o player precisa se sentir premiado por cada coisinha.
- Barra de progresso/carregamento de ação nunca é só um retângulo enchendo: arte própria, brilho correndo, pulso ao encher, número/ícone saltando (+18), e ao completar: explosão de partículas (estrelas, corações, moedas), som de recompensa, leve tremida/escala.
- Ganhos voam até o destino (moeda até o contador, coração até a barra de amizade) com som em escada (pitch subindo em sequência).
- Combo/sequência ganha feedback crescente; nível novo = momento de festa (tela, som, VFX).
- Revisar o jogo inteiro com esse olhar: em cada ação, perguntar "o que o jogador sente agora?".

## Personagem e mundo vivos
- Personagem nunca parado: idle, piscar, expressões de tempos em tempos, reação a cada ação.
- Coisas bobas e engraçadas valem muito (pet que se esconde atrás do móvel, bunda aparecendo).
- Economia: toda atividade tem itens em vários níveis (barato/lento → caro/rápido) e o jogador precisa ter de onde tirar a moeda.

## Processo
- Estudar as referências antes de gerar; fichas de personagem antes de cena.
- Arte só pela automação do ChatGPT, transparente, salva na biblioteca `Personagens/Games/<Jogo>/` com prompt + inventário.
- Cenário modular: gerar o cômodo vazio, depois cada móvel um a um, depois as variações.
- Tutorial curto na 1ª vez de toda mecânica, com Pular.
- Conferir em várias resoluções e com print antes de dizer pronto; mandar o print pro celular dele.
- Melhoria num jogo que existe em várias plataformas (ex.: Tama Unity + portal + app Play) vai para todas.

## Checklist antes de "pronto"
- [ ] Tem arte (nenhum retângulo/caixa crua)?
- [ ] Entra/sai animado?
- [ ] Tem som (SFX + ambiente) e VFX?
- [ ] Cada ação dá recompensa visível e sonora (endorfina)?
- [ ] Arte transparente e sem serrilhado?
- [ ] Texto com margem, legível sobre o fundo, em todos os idiomas (asiáticos revisados 2x)?
- [ ] Controle/toque coerente com a plataforma (Switch: só botões, A confirma, B cancela)?
- [ ] Print conferido e enviado?
