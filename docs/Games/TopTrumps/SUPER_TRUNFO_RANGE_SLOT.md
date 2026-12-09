# Super Trunfo LDI: cartas com faixa + roleta (decisão de 08/12/2026)

> Quando ler: antes de mexer no Super Trunfo ou no Confronto (`src/pages/games/TopTrumps/confronto/`).
> Atualizado: 2026-12-08

## Decisão do Isaias

O Super Trunfo será refeito em cima do **Confronto** (protótipo em `confronto/`, só em DEV).

1. **Atributo é faixa, não número.** Ex.: Kim, Potência 80–99. Na jogada sai um valor aleatório dentro da faixa.
2. **Teto 99, piso 1.** Nenhuma faixa passa de 99 (a roleta tem 2 dígitos).
3. **Apresentação estilo caça-níquel:** cada valor sorteado gira em rolos de 2 dígitos e para no número. É o momento da emoção.
4. ~~Regras do Confronto (somas, 6 objetivos)~~: substituído pela regra abaixo.
5. **Risco é o eixo do design:** faixa estreita = carta confiável; faixa larga = aposta (ex. 1–99, extremo de propósito, usar com cuidado). Isso cruza bem com objetivos de "menor" e "precisão", onde a faixa larga pode ser boa ou ruim.

## Regra do jogo (corrigida pelo Isaias depois do 1º teste, 08/12/2026)

Base é o Super Trunfo original (1 atributo contra 1 atributo), NÃO a soma de vários atributos do Confronto antigo. Erro da 1ª versão: partimos do protótipo do Confronto e da ideia do caça-níquel sem olhar o jogo original.

- Turno: cada um escolhe 1 carta da mão; ela enfrenta **3 desafios**.
- Desafio = 1 atributo contra 1 atributo. Atributo usado fica gasto no turno.
- O número sai sorteado na faixa (roleta). Desafios são contas simples: maior vence, menor vence, mais perto de X vence (e variações: maior soma dos dígitos, mais longe de 50). (Substituído: os 3 desafios são sorteados de 12, ver seção "12 desafios".)
- Quem vence mais desafios leva o turno. Empate → pedra-papel-tesoura até alguém ganhar.
- Critério muda a cada desafio (maior/menor), por isso empate repetido é raro.
- Mão de 4 ou mais cartas: Isaias gosta de ter mais cartas, a pensar com calma.
- IA: planeja os 3 desafios pela chance exata de cada faixa.

## Plano de entrega

1. Dados: converter as 30 cartas do `confronto/cartas.json` pra faixas (centro = valor atual, largura conforme personalidade do personagem). Simulador de balanceamento com milhares de partidas.
2. Regras: `regras.js` ganha `rolar(faixa)` e a IA por média/risco. Funções puras, testadas no simulador.
3. Roleta: componente de rolos de 2 dígitos (arte gerada pela automação, CSS só posiciona; mobile first, dark).
4. Tela do Confronto refeita com a roleta + tutorial curto com Pular + i18n PT/EN/ES.
5. Substituir o modo SP atual; MP depois (funções do multiplayer só existem no Supabase, exportar antes).

Divisão: Opus decide e revisa; Codex/Gemini Neon fazem regras + tela; Sonnet faz conversão de dados e simulador.

## Balanceamento (08/12/2026)

Simulador: todas as cartas contra todas, 13.050 turnos, os dois lados com a IA. Números aplicados: proposta do Gemini Neon, revisada pelo Opus (personalidades mantidas).

| | Antes | Depois |
|---|---|---|
| Vitória por carta | 36% a 65% | 46% a 54% (desvio 2,1%) |
| Atributo mais usado | Nível Xamã 30% | Agilidade 16% (todos entre 8% e 16%) |
| Empate em desafio | 3,9% (dígitos 10,7%) | 3,7% (dígitos 2,4%) |
| Turno no pedra-papel-tesoura | 5,8% | 5,2% |
| Por tier | free 51 · elite 49 · evento 47 | free 51 · elite 49 · evento 50 |

Largura das faixas: 8 (estáveis) a 38 (caóticas), média 22,7. Dígitos: empate na soma desempata pelo maior número.

## 12 desafios (08/12/2026, pedido do Isaias: "sempre maior/menor")

Os 3 desafios do turno são sorteados de 12, nenhum fixo (par e ímpar nunca juntos; no máximo 1 de alvo por turno): maior, menor, mais perto de X, chegue perto de X sem passar (estouro), caia entre X e X+20, mais longe de 50, maior/menor soma dos dígitos, maior último dígito, par, ímpar, maior número de trás pra frente. Desempates embutidos no próprio desafio. Rebalanceado pelo Neon: cartas 45–57%, desvio 2,7%, empate de desafio 3,8%, turno no PPT 5,4%.
