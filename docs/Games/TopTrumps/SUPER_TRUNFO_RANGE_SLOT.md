# Super Trunfo LDI: cartas com faixa + roleta (decisão de 08/12/2026)

> Quando ler: antes de mexer no Super Trunfo ou no Confronto (`src/pages/games/TopTrumps/confronto/`).
> Atualizado: 2026-12-08

## Decisão do Isaias

O Super Trunfo será refeito em cima do **Confronto** (protótipo em `confronto/`, só em DEV).

1. **Atributo é faixa, não número.** Ex.: Kim, Potência 80–99. Na jogada sai um valor aleatório dentro da faixa.
2. **Teto 99, piso 1.** Nenhuma faixa passa de 99 (a roleta tem 2 dígitos).
3. **Apresentação estilo caça-níquel:** cada valor sorteado gira em rolos de 2 dígitos e para no número. É o momento da emoção.
4. **Regras do Confronto continuam:** 3 rounds por turno com objetivos sorteados (maior soma, menor soma, precisão, equilíbrio, contraste, confronto posição a posição), desempate elemental.
5. **Risco é o eixo do design:** faixa estreita = carta confiável; faixa larga = aposta (ex. 1–99, extremo de propósito, usar com cuidado). Isso cruza bem com objetivos de "menor" e "precisão", onde a faixa larga pode ser boa ou ruim.

## Como a faixa entra nas regras (proposta, a confirmar)

- Cada atributo da carta vira `{ min, max }` no `cartas.json`.
- O jogador escolhe a carta e os atributos **vendo as faixas**; só depois a roleta gira e revela os valores. A decisão é sobre risco, não sobre conta.
- A IA decide pela média da faixa, com perfil de risco (cautelosa prefere faixa estreita, apostadora prefere larga).
- Precisão: alvo recalculado sobre as médias das faixas.

## Plano de entrega

1. Dados: converter as 30 cartas do `confronto/cartas.json` pra faixas (centro = valor atual, largura conforme personalidade do personagem). Simulador de balanceamento com milhares de partidas.
2. Regras: `regras.js` ganha `rolar(faixa)` e a IA por média/risco. Funções puras, testadas no simulador.
3. Roleta: componente de rolos de 2 dígitos (arte gerada pela automação, CSS só posiciona; mobile first, dark).
4. Tela do Confronto refeita com a roleta + tutorial curto com Pular + i18n PT/EN/ES.
5. Substituir o modo SP atual; MP depois (funções do multiplayer só existem no Supabase, exportar antes).

Divisão: Opus decide e revisa; Codex/Gemini Neon fazem regras + tela; Sonnet faz conversão de dados e simulador.
