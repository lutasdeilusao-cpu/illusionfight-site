# Super Trunfo · Entrega 2

Implementação local na `main`. Site 10.487.160 e Super Trunfo 6.7.4.

## Fluxo

- A abertura começa na varanda com o Pajé, passa por cinco rodadas clássicas e pelo convite, mostra a fachada e a entrada do Cassino do Kronos e termina com a NeoGuide. O save guarda a próxima etapa. Em Opções, **Rever abertura** reproduz a sequência sem gravar progresso.
- No clássico, as cartas saem em ordem de um baralho embaralhado com cinco para cada lado. O atributo selecionado é comparado nas duas cartas pela regra de maior valor. Cada faixa vira um valor fixo pelo ponto médio arredondado. Empates na rodada deixam o placar como está. O clássico não altera fichas nem o histórico do cassino.
- O mapa abre o Saguão, com Mesas, Carteira, Loja e Coleção. Os dez salões temáticos aparecem com cadeado e aceitam foco para leitura durante a navegação. Treino, Rua e Clube continuam acessíveis por Mesas conforme os requisitos existentes.
- A NeoGuide orienta no primeiro acesso à carteira, aposta, loja, mesas e montagem do deck. Avançar ou pular registra o tutorial no slot. O save v3 preserva carteira, cartas, opções, estatísticas e tutoriais dos saves existentes. A abertura é inédita nesses saves migrados.
- As cenas têm JSON próprio e conteúdo PT, EN e ES. Na mesa, o rival é escolhido entre os nomes da área e comenta a entrada, os resultados e a aposta alta. As figurinhas aparecem com as reações. O fluxo usa toque, mouse, teclado e gamepad via `useControle.js`. A partir de 900 px, o retrato e o painel de diálogo ficam lado a lado.

A arte inédita é carregada automaticamente pelos caminhos do inventário. As capturas desta entrega usam os marcadores das peças ainda em produção. O acabamento sonoro e os modos de jogo dos salões ficam para as próximas etapas. [Inventário de arte](ARTE_ESPERADA.md)

## Verificação

- `nice -n 19 npm run build` concluído, incluindo pré-renderização. Permanecem os avisos do Vite sobre tamanho de chunks e importação dinâmica em Gangues.
- Teste local no Chromium percorreu a abertura, cinco rodadas clássicas, a entrada, o mapa, os cinco tutoriais, uma partida de Rua, as falas e figurinhas e o replay. Conferiu a preservação dos dados de um save v2, o saldo e o histórico intocados pelo clássico e a liquidação da aposta na partida de Rua. Cobriu toque, mouse, teclado e a API de gamepad com um controle simulado.
- Capturas em `/tmp/st-entrega2-prints/`, em 360×640, 390×844, 412×915, 430×932, 768×1024, 900×650 e 1366×768, além de 390×844 com texto a 130%. Inglês e espanhol conferidos na abertura.
- Login de QA e navegação pela rota real `/games/toptrumps/confronto` até o mapa conferidos em desktop. Prancha lado a lado em `/tmp/st-entrega2-prints/prancha-mobile-desktop.png`.
- O robô original `scripts/qa/st-cassino-qa.mjs` executou nas quatro resoluções e terminou com **28 OK, 12 AUSENTE e 4 FALHA**. O robô procura Mesas logo depois do slot e tenta chegar ao placar sem atravessar explicitamente a abertura, o clássico e o mapa. Em cada resolução registrou mesa, deck e aposta como ausentes e atingiu o limite de tempo antes do placar. O teste complementar atravessou esse fluxo e chegou ao placar final da Rua. Relatório original em `/tmp/st-entrega2-robo.log` e capturas em `/tmp/st-qa/`.
- O servidor desta execução rodou com `vite.qa-sem-watch.config.mjs` em `[::1]:4795` e foi encerrado pelo PID ao fim. A porta IPv4 já tinha outro Vite em execução.
