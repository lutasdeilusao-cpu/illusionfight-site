# Proposta de rebalanceamento — LDI Gangues

Objetivo (Isaias, 02/12/2026): dificuldade **média**. Nada hardcore, nada fácil demais: o jogador tem que sentir a recompensa. Permissão pra mudar tudo, inclusive regras (Briga em Multidão, XP fixo).

Base: [PESQUISA_BALANCEAMENTO_RPG.md](PESQUISA_BALANCEAMENTO_RPG.md) (como o jogo funciona hoje + outros jogos) e o guia geral [../BALANCEAMENTO_DE_JOGOS.md](../BALANCEAMENTO_DE_JOGOS.md). Os números reais vêm do bot jogando do zero: `bot-gangues/out/BALANCEAMENTO_MEDIDO.md` (**a preencher** — seções marcadas ⏳).

Status: **pronta pra decidir** — metas, fórmulas, pesquisa (com fontes) e medição da Pista. Feira/Baixada não foram medidas (QA interrompido pra rodar o QA de caos); medir de novo depois de aplicar.

---

## 1. O problema hoje (conta em cima do código)

| Bairro | Nível médio | Custo do nível (AP) | Lutas por nível — luta justa | Lutas por nível — Rinha |
|---|---|---|---|---|
| Pista | 10 | 55 | ~7 | ~15 |
| Feira | 27 | 140 | ~14 | ~28 |
| Baixada | 40 | 205 | ~27 | ~55 |
| Vila | 53 | 270 | ~22 | ~45 |
| Morro | 66 | 335 | ~27 | ~54 |
| Alto | 79 | 400 | ~27 | ~53 |
| Laje | 92 | 465 | ~27 | ~53 |

(supondo tropa de 2→6 e inimigos 1→7 conforme o bairro)

- O AP por inimigo é quase fixo (10, ×3 ou ×4 acima, piso 5), mas o custo do nível cresce 5 por nível → do meio do jogo pra frente cada nível vira um muro e a Rinha para de servir.
- Degrau brusco: inimigo 1 nível acima já dá ×3. Convida a lutar só um pouco acima.
- Penalidade multiplicada pelo tamanho da tropa: gangue grande quase não ganha AP de inimigo fraco.
- Multiplicador por bairro alterna (Baixada ×1 entre bairros ×1,5).
- Clube da Luta: orçamento fixo por bairro → difícil demais pra quem chega fraco, fácil demais pra quem chega forte (o bot com tropa nível 44 venceu o Clube da Baixada com 99% de vida). **Já corrigido** (seção 5).

**Medido pelo bot do zero na Pista** (`bot-gangues/out/BALANCEAMENTO_MEDIDO.md`, parcial — a medição foi interrompida pra outro QA, ~47 min de jogo, nível 1 → 18, até o túnel; chefe não chegou):

- **243 lutas, só 9 de história (4%) e 232 de Rinha (95%)** — o bairro é quase todo grind.
- **Lutas por nível sobem sem parar:** nível 2–5 = 5 a 7 lutas; 9–11 = 12 a 16; 14–18 = 20 a 27. (Meta: 5–6 em luta justa / 10–12 na Rinha.)
- **XP por lutador na Rinha = 3** (a tropa de 2 pega 7 por luta), contra 8 na 1ª vitória de história. Inimigo da Rinha fica de 10 a 19 pontos de ficha abaixo da tropa.
- **Grind obrigatório antes de cada ponto cresce:** beco 27 lutas → beco_2 35 → beco_3 43 → sinaleiro 59.
- **Rinha sem grana:** 3 de grana em média por luta (história: 46).
- 1 derrota em 243; nenhuma Briga em Multidão (tropa de 2).

Ou seja: o diagnóstico da conta (seção acima) se confirma já na Pista — o grind dobra a cada ponto e é mal pago.

## 2. Metas

| Faixa | Luta justa | Rinha (grind) | Tempo por bairro |
|---|---|---|---|
| Todos os bairros | **5 a 6 lutas por nível** | **10 a 12 lutas por nível** | Pista 60–90 min · demais 90–150 min |

- Rinha = no máximo o dobro da luta justa (nunca 4×).
- Chefe = portão: **60–70% de vitória na 1ª tentativa** pra quem fez a história sem farmar além do normal.
- Ganhar sempre tem que mexer a barra de XP de um jeito visível (recompensa sentida).

## 3. XP novo (proposta)

**XP da luta medido pelo custo do próximo nível**, igual em todo bairro:

```
AP de cada inimigo = custo_do_nível(mais forte da tropa) × tamanho_da_tropa / (5,5 × nº_de_inimigos) × f(diferença)
f(d) = limitado(1 + 0,12 × d, 0,5, 2,5)        d = ficha do inimigo − ficha do teu mais forte
```

| Diferença de ficha | f | Lutas por nível |
|---|---|---|
| −8 a −5 (Rinha) | 0,5 | ~11 |
| −4 | 0,52 | ~10,6 |
| −2 | 0,76 | ~7 |
| 0 (luta justa) | 1,0 | 5,5 |
| +2 | 1,24 | 4,4 |
| +4 | 1,48 | 3,7 |
| +6 | 1,72 | 3,2 |

- Sem degraus: lutar mais acima rende mais, sempre um pouco.
- Tamanho da tropa entra no total, então gangue grande não fica sem XP.
- Divisão entre quem lutou continua (quem finaliza pega mais; quem caiu não ganha; catch-up de quem está muito atrás continua).
- **Fixo e generoso nos marcos:** 1ª vitória de cada ponto ×3 e chefe ×5 (já existem — mantém).
- **Rinha:** a luta marcada (a cada 5 a 8) rende ×3 — prêmio raro.
- **Briga em Multidão:** +25% de XP e de grana (mais risco, mais gente).
- Multiplicador por bairro: sai (a fórmula já acompanha o nível). Se ficar, só crescente.

⏳ Conferir com o medido: XP real por luta por tipo e diferença de nível.

### 3.1 O que a pesquisa (10 RPGs de turno de maior sucesso + FF/DQ/Pokémon por fontes de fã) diz desta proposta

- **Confirma:** XP proporcional à diferença com piso (DQXI, Pokémon Gen V); chefe com ficha fixa + nível recomendado à vista (ginásios do Pokémon SV, Danger Level do Octopath, palácios do P5R); XP fixo alto nos marcos, não no farm (BG3); teto no farm (BG3 trava no nível 12, Honkai por stamina); grana também fora da luta (Like a Dragon IW — pra nós, Clube e Banca).
- **Acrescenta (nova proposta):** **luta fraca da Rinha resolvida na hora** — inimigo 5+ abaixo vence direto ou no automático acelerado (P5R, Metaphor, Honkai fazem isso). "Rápida e mal paga" é aceitável; "lenta e mal paga" não.
- **Acrescenta:** **retentar o chefe sem perder tempo** (Metaphor: rewind/autosave — "o jogador odeia perder tempo ao morrer").
- **Matiza:** tamanho da tropa no total do XP — nos clássicos o total é dividido entre os vivos; o Pokémon SV ficou sobrenivelado dando XP extra a todo mundo. Dá pra manter porque o teto da Rinha segura o excesso; conferir com o bot.
- **Sem dado de apoio:** o +25% da Multidão é opinião — testar com o bot.

## 4. Dificuldade dos pontos e chefes

- Pontos de história: ficha do jogador **esperado** +1 a +3 (o esperado = seguir a história + o grind da meta acima), não +3 fixo sobre o ponto anterior.
- Chefe: orçamento fixo (portão), calibrado pela meta de 60–70% — medir com o bot (5 seguidas).
- Escala da força do jogador passa a somar a **média do equipamento** (furo conhecido desde 15/09/2026).
- Perdeu pro chefe: botão "tentar de novo" que volta direto pra luta (sem refazer o caminho).

⏳ Medido: taxa de vitória real em cada chefe e ponto, nº de tentativas.

## 5. Clube da Luta (feito, falta testar jogando)

Rondas medidas pela ficha do mais forte da tropa, teto na ficha do chefe do bairro: ronda 1 = 1 corpo (−2), ronda 2 = 2 corpos (−4), ronda 3 = 3 corpos (−3). Sem XP; quita a dívida; prêmio igual. (`clube/ganguesClubeRegras.js`)

## 6. Economia

- 1 vitória paga ≥ 1/3 de um descanso, em todo bairro (descanso ≈ 3 × grana base).
- A loja inteira do bairro custa 1 a 1,5 passada pelo bairro.
- Multidão +25% de grana.

⏳ Medido: grana ganha × gasta por bairro, quanto sobra no chefe, quantas vezes caiu em dívida.

## 7. Como aplicar e testar

1. Fechar a proposta com o Isaias (este doc + o medido).
2. Aplicar: `apPorInimigo` / `gainApForParticipants` (`engine/ganguesVictoryResolver.js`), `GANGUES_AP_MULT`, bônus da Multidão, luta marcada da Rinha, escala com equipamento.
3. Rodar o bot do zero de novo (Pista → Baixada) com as mesmas métricas e comparar com o medido antes.
4. Ajustar e repetir até bater as metas da seção 2.
