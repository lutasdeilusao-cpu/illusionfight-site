# Super Trunfo do Cassino · Entrega 5

Etapa 7 na `main` local. Site 10.487.168 e Super Trunfo 6.7.9. Sem geração de imagens, commit ou deploy.

## Arte integrada

- A tela inicial usa a fachada em retrato e o saguão em paisagem. O menu em paisagem também usa o saguão. O mapa dá acesso à prévia dos dez salões com fundos nas duas orientações. A NeoGuide explica como selecionar um salão na primeira visita.
- A seleção de mesa mostra o feltro de cada região. O Treino reaproveita a varanda do Pajé. Nas campanhas, os fundos de arena e torre e a estante de troféus usam as peças dedicadas. As conversas usam a arte do ambiente indicado no roteiro com a orientação da tela.
- A loja mostra o pack fechado. A abertura anima a folha de sprites e usa os PNGs importados dos estados individuais para a apresentação estática e o movimento reduzido. Os atalhos de aposta usam as fichas disponíveis por valor.
- O slot mostra os símbolos durante o giro e três linhas por rolo. A linha central revela o número sorteado. O último rolo pausa e encaixa no número final. Jackpot usa moedas e fichas existentes, fanfarra e o rótulo do bônus aplicável. A opção de SFX controla os sons do giro, das travas e do resultado.
- O importador processou 208 entradas de arte. Foram conferidos os retratos 031–100, com 077–100 incluídos na sequência do catálogo. As cartas 101–105 usam o verso. As poses pendentes usam as figurinhas de expressão ou os retratos de gala. As conquistas usam o troféu de platina até receberem seus ícones. O símbolo de carta usa o verso já importado. O inventário documenta cada nome e o local de origem. [ARTE_ESPERADA.md](ARTE_ESPERADA.md)

## Fluxos das seções 8 a 10

- O desafio seguinte ganha uma fala da NeoGuide depois de avançar numa campanha. A derrota volta ao andar com revanche e nova entrada. Uma tentativa difícil na torre preserva a dificuldade nos andares seguintes e nas revanches. O encerramento da partida abre o diálogo final ao confirmar o último turno.
- A mesa usa reações de expressão nos balões dos rivais e uma figurinha no comentário de resultado do jogador. O clássico declara empate quando o placar termina igual. Os novos textos estão nos JSONs em PT, EN e ES.
- A carteira, os prêmios de campanha, o acervo, o ranking e as conquistas são locais por slot. A migração Supabase continua pendente. O Switch foi testado em simulação no navegador. O port Unity e o hardware físico ficam fora dessa validação.

## Verificação

- Build completo com `nice -n 19 ionice -c3 npm run build`. Pré-renderização gerou 516 páginas SEO e 357 redirects. O Vite emitiu os avisos de chunks grandes e imports dinâmicos já importados estaticamente.
- A validação complementar abriu os 10 salões e carregou a arte correspondente em 390×844 e 1366×768. Também conferiu a capa da tela inicial em ambas as orientações.
- `scripts/qa/st-cassino-qa.mjs` passou com **208 verificações e zero falhas**. O Vite usou `vite.qa-sem-watch.config.mjs` na porta 4795 e as instâncias foram encerradas pelos seus PIDs.

| Modo | Verificações OK |
|---|---:|
| Toque, incluindo grade responsiva | 75 |
| Mouse | 34 |
| Teclado | 33 |
| Gamepad | 33 |
| Switch simulado | 33 |

A grade está em [st-qa7-grade.jpg](/tmp/st-qa7-grade.jpg). Inclui celular, desktop, larguras de 360, 390, 412, 430, 768 e 1366 px e texto a 130%. As capturas individuais ficam em `/tmp/st-qa7-final-prints/`.
