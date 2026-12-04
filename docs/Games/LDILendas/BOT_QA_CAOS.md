# QA de caos — Lendas do LDI

Robô que joga o Lendas como gente imprevisível e confere, a cada passo, se o jogo continua saudável. Script: `scripts/qa/lendas-caos.mjs`.

## Rodar

Com o `npm run dev` ligado (Vite em `localhost:5173`):

```bash
node scripts/qa/lendas-caos.mjs                          # 10 min, celular, semente aleatória
node scripts/qa/lendas-caos.mjs --minutos 30 --tela desktop
node scripts/qa/lendas-caos.mjs --veia 4                 # força a Veia na Encruzilhada (1 Fio, 2 Lona, 3 Faro, 4 Caô, 5 Estática)
node scripts/qa/lendas-caos.mjs --semente 4821           # repete exatamente o mesmo caos de uma rodada anterior
node scripts/qa/lendas-caos.mjs --tela desktop --entrada teclado    # joga só com teclas
node scripts/qa/lendas-caos.mjs --tela desktop --entrada controle   # joga só com um controle virtual
```

Usa o Chrome instalado (`channel: 'chrome'`). Para outro executável: `QA_CHROME=/caminho/do/chrome`.

Saída em `qa-caos/<data>-s<semente>/` (fora do git): `relatorio.md` com cada achado, a cena em que aconteceu, os últimos 15 passos até ele e um print.

## Passada completa

Primeiro o celular inteiro (toque, Veias 1 a 5); depois o desktop inteiro: mouse, só teclado e só controle, as 5 Veias em cada.

## Entradas

- `toque` (padrão): toque no celular, mouse no desktop.
- `teclado`: só teclas (setas, Enter, Espaço, números, Tab, M, Esc, PageUp/PageDown).
- `controle`: liga um controle virtual na API de gamepad do navegador e aperta só os botões dele (A, B, X, Y, Start, direcional), pelo mesmo caminho de um controle de verdade.

## O que o robô faz (sorteado a cada passo, com pesos)

| Comportamento | O que simula |
|---|---|
| leitor | lê e escolhe uma opção qualquer (ou a Veia pedida) |
| jogador | dentro de um minijogo, aperta teclas e toca nos elementos a esmo |
| apressado | martela Enter/Espaço várias vezes seguidas |
| tocador | toca em qualquer ponto da tela, inclusive vazio e rodapé |
| rolador | rola pra cima e pra baixo |
| menu | abre menu, diário e opções, clica em coisas, fecha com Esc |
| desistente | abre o menu no meio; às vezes sai do jogo e tenta voltar |
| navegador | voltar, avançar e recarregar do navegador |
| gira | troca o tamanho da tela (vira o celular) |
| teclas | aperta teclas que o jogo não usa |

A vitória automática das lutas fica ligada e o tempo do quadro em 3 s, pra o caos andar pela história. Quando chega num final, começa outra jornada.

## O que ele confere

- **erro**: erro de JavaScript na página ou `console.error`;
- **rolagem-lateral**: a página ficou mais larga que a tela;
- **sobreposicao**: dois painéis abertos ao mesmo tempo (menu + escolha, opções + pista...);
- **texto-cru**: chave de tradução aparecendo no lugar do texto (`games.ldi...`);
- **sem-saida**: nenhum botão clicável na tela e não é um final;
- **travado**: nada mudou na tela por 45 s;
- **sem-foco** (teclado/controle): painel aberto sem nenhum botão selecionado — quem joga sem mouse fica sem saída.

Antes de anotar, ele confere de novo 1,5 s depois (o que é animação passa sozinho). A capa do capítulo, a tela de VS e a trava de girar o aparelho não contam como problema. Se o navegador voltar pra fora do Lendas, ele entra de novo. O relatório lista as cenas por onde passou e é gravado a cada achado.

Achado repetido aparece uma vez só por rodada.

## Jeito de usar

1. Rodar algumas sementes diferentes, celular e desktop, e uma por Veia.
2. Cada achado tem a semente: rodar de novo com `--semente` reproduz o mesmo caminho.
3. O problema se corrige no jogo, nunca contornando no robô.
4. Comportamento novo do jogador (gesto, menu, tela nova) entra como mais uma ação em `ACOES` e um peso em `PESOS`.
