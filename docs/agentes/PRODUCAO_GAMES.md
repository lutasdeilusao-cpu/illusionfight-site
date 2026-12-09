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

## Referências de "sensação" que ele aprova
- **Fala de personagem = mensagem de WhatsApp**: balão de arte com rabinho apontando pro falante, avatar/nome, entra com pop + "plim" de mensagem, empilha/some sozinho, opcional "digitando..." antes. Nunca uma faixa branca retangular no meio da tela (caso real: Tama, frase do Kroniki em retângulo branco, 09/12/2026).
- Faixa/aviso/aba = arte tipo botão em 9-slice que estica conforme o texto, sem moldura gigante atrás.
- Painel = moldura de arte do próprio jogo; texto nunca encostado na borda nem por cima de ornamento (margem interna real).
- Modo "tela limpa": esconder HUD e deixar o personagem vivo (expressões trocando) + só o botão de voltar.

## Personagem e mundo vivos
- Personagem nunca parado: idle, piscar, expressões de tempos em tempos, reação a cada ação.
- Coisas bobas e engraçadas valem muito (pet que se esconde atrás do móvel, bunda aparecendo).
- Personalização (móveis com variações de cor/estilo, acessórios no pet) = tempo de jogo; sempre pensar em variações.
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
- [ ] Tem som?
- [ ] Texto com margem, legível sobre o fundo, em todos os idiomas (asiáticos revisados 2x)?
- [ ] Controle/toque coerente com a plataforma (Switch: só botões, A confirma, B cancela)?
- [ ] Print conferido e enviado?
