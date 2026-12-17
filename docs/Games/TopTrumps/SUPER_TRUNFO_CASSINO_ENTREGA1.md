# Super Trunfo LDI · Entrega 1 do cassino

Etapa jogável local do Confronto. Versões locais do site **10.487.154** e do Super Trunfo **6.7.1**.

## Carteira e coleção

- O save v2 mantém saldo, coleção, extrato, progresso e tutoriais por slot. A coleção inicial tem 25 das 30 cartas base, excluindo as de Evento. A migração preserva as cartas válidas e o saldo anterior e credita 500 fichas de boas-vindas nos slots v1.
- O depósito é automático no primeiro acesso do dia pelo horário de Brasília. A sequência é 300, 350, 400, 450, 500, 600 e 800, com 800 nos dias consecutivos seguintes. O Resgate da Casa credita 100 fichas com saldo abaixo de 25, até duas vezes por dia. A carteira mostra os 20 movimentos mais recentes.
- A loja vende o Pack Rua por 400 fichas (3 cartas) e o Pack Clube por 1.000 (5 cartas). O catálogo soma 105 cartas, incluindo as 75 da expansão. O jogador pode navegar pelas cartas adquiridas e seus níveis na Coleção.
- As chances normais por carta são 78% Comum, 19% Elite e 3% Evento. No Clube, a quinta carta tem 85% Elite e 15% Evento. Depois de nove packs consecutivos sem Evento, a última carta do décimo pack será de Evento se as anteriores desse pack não forem. Repetidas rendem 60, 180 ou 450 fichas, conforme a raridade. Todas as compras usam fichas do jogo.

## Mesas e aposta

- Rua usa 3 cartas, teto individual 45, soma máxima de níveis 120 e aposta de 25 a 50. Clube usa 5 cartas, teto individual 70, soma máxima 280 e aposta de 50 a 500. O Clube libera com 1.000 fichas ganhas e admite 3 cartas se faltarem cartas para um deck de 5. Salão Neon e Mesa Alta exibem o aviso de bloqueio. Treino permanece gratuito.
- O jogador monta o deck com a própria coleção. A IA usa comuns na Rua e comuns ou elites no Clube. Nos dois lados, `caparCarta` recalcula as faixas acima do teto da mesa. Quando a soma excede o limite, o teto cai para a média permitida por carta. O jogo e o script de balanceamento compartilham `nivel.js`.
- O jogador aposta antes do primeiro dos três desafios do turno, após escolher a carta. O limite considera a faixa da mesa e 50% do saldo, preservando a aposta mínima enquanto houver fichas suficientes para ela. A IA cobre 1:1. Uma vitória paga o pote, mais 25% da aposta no 3×0 e mais 50% no jackpot. O jackpot exige vencer um desafio no alvo exato ou com diferença de pelo menos 30 pontos e ganhar o turno fora do desempate. O placar final mostra o resultado líquido em fichas.
- Carteira, mesa, loja e aposta têm tutoriais curtos com Pular, registrados por slot. A interface reaproveita a arte do Confronto, com o verso como marcador para cartas sem retrato. Os textos da interface usam PT, EN e ES.

## Persistência e servidor

O navegador usa `carteira.js` como camada de operações sobre o save local. A migração [070_toptrumps_cassino_carteira.sql](../../../supabase/migrations/070_toptrumps_cassino_carteira.sql) define carteira, extrato, coleção, apostas e packs, com RPCs `SECURITY DEFINER`, autenticação, bloqueio da linha da carteira e chaves de operação para reenvios. A liquidação no servidor é reservada ao serviço que futuramente apurará as partidas. A migração ficou apenas no repositório. A conexão do cliente, o motor autoritativo e a importação das coleções antigas de conta ficam para a integração com Supabase.

## Verificação

- Compilação local com `nice -n 19 npm run build`. O gerador de novidades foi impedido de escrever no arquivo em uso por outra sessão.
- Chrome com uma partida completa de Rua, seleção de deck no Clube, compra de packs, migração, economia e tutoriais. Entrada testada por mouse, teclado, toque e Gamepad API simulada. Capturas em 360×640, 390×844, 412×915, 430×932, 768×1024 e 1366×768, além da loja com texto a 130%.
- O script de nível importa a mesma fórmula do jogo. Na execução de 600 partidas, as capadas venceram 55,7% contra as nativas de nível 45–55. O algoritmo desta etapa mantém o fator 1,10 do plano.
- Nenhum commit, push, publicação ou aplicação da migração.
