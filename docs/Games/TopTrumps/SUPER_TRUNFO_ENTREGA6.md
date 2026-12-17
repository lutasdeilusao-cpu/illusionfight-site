# Super Trunfo do Cassino · Entrega 6

Etapa 8 na `main` local. Super Trunfo 6.7.10 e Site 10.487.177. A versão do site usa o próximo patch acima da 10.487.176 encontrada no remoto após o fetch. Trabalho local, sem geração de arte, commit ou deploy.

## Acabamento das telas

- **Blefe.** Usa o feltro da mesa da partida. O retrato reage à fala do roteiro e as fichas ocupam a moldura da aposta. Pagar, Aumentar e Correr usam a arte dos botões do cassino. No celular, a cena pode rolar acima das três ações.
- **Fim da partida.** O placar amplia os números e identifica o desafiante pelo nome. O retrato reage à vitória ou à derrota e mostra uma fala do diálogo final. O painel apresenta o saldo em fichas e o troféu quando a partida premia uma campanha. Saldo positivo usa a pilha animada. Mesas e Revanche ficam no rodapé.
- **Mesas e Loja.** O desktop centraliza as cinco mesas em uma fileira nas larguras maiores e destaca as capas e os packs. No celular, os cards rolam na área interna do painel, com o botão Voltar acessível.
- **Cofre.** A arte inteira do cofre fica visível. A coleta mostra as fichas chegando em sequência e o valor creditado. As pilhas respeitam a opção do jogo e a preferência do sistema por movimento reduzido.
- As falas vêm dos roteiros do cassino. Os rótulos novos estão em PT, EN e ES em `conteudo/interface.json`. A navegação usa o controle de entrada existente.

## Verificação

O build completo passou com `nice -n 19 ionice -c3 npm run build`. O pré-render gerou 516 páginas SEO e 357 redirecionamentos. O Vite registrou avisos sobre tamanho de chunks e imports compartilhados.

O QA usa `scripts/qa/st-cassino-qa.mjs` com `vite.qa-sem-watch.config.mjs` na porta 4795. A auditoria verifica o carregamento das artes das telas trabalhadas e se as ações de Blefe e do placar ficam visíveis.

| Modo | Verificações OK | Falhas |
|---|---:|---:|
| Toque, incluindo grade responsiva | 93 | 0 |
| Mouse | 34 | 0 |
| Teclado | 33 | 0 |
| Gamepad | 33 | 0 |
| Switch simulado | 33 | 0 |
| **Total** | **226** | **0** |

O cenário complementar venceu a Torre do Kronos e a Copa Livre. Conferiu retrato com fala, fichas do prêmio, troféu no placar e na estante, movimento reduzido e o rodapé de vitória a 360×640. A capa e os dez salões foram conferidos em celular e desktop. As instâncias de QA foram encerradas pelo PID.

A [grade da etapa 8](/tmp/st-qa8-grade.jpg) reúne celular e desktop, larguras de 360 a 1366 px e texto a 130%. As capturas individuais ficam em `/tmp/st-qa8-final-prints/`.
