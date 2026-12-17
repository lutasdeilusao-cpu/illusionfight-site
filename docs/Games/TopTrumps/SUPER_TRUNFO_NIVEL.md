# Super Trunfo LDI: Sistema de Nível, Nivelamento (Teto) e Mesas 2–4 Jogadores

> Quando ler: antes de implementar o cálculo de nível, nivelamento (cap), validação de deck das 4 mesas / 8 copas ou suporte a 3–4 jogadores em `src/pages/games/TopTrumps/confronto/regras.js`.
> Atualizado: 2026-12-09 · Autor: Gemini 4 Neon · Script de referência: `scripts/supertrunfo-nivel.mjs` (coerente com `scripts/supertrunfo-balanco.mjs`).

---

## 1. Fórmula do Nível (1–100)

Coerente com a métrica de orçamento de `scripts/supertrunfo-balanco.mjs`, cada carta possui 9 atributos em faixa $[min_i, max_i] \subset [1, 99]$. O **orçamento** $S$ da carta é a soma dos pontos médios das 9 faixas:

$$S = \sum_{i=1}^{9} \frac{min_i + max_i}{2}$$

Com as 105 cartas atuais (30 de `cartas.json` + 75 de `cartas-expansao.json`), as âncoras do baralho são:
- **$S_{\min} = 437{,}0$** (`#16 Thunderbolt`, `free`)
- **$S_{\max} = 556{,}5$** (`#30 Kim Primordial`, `#33 Powa — O Corrompido`, `#47 Garra Negra — Entidade`, `evento`)

O **Nível** (inteiro de 1 a 100) e a função inversa (**orçamento-alvo** de um nível $N$) são:

$$\text{nível}(S) = \text{clamp}\!\left(1,\; 100,\; \text{round}\!\left(1 + 99 \cdot \frac{S - S_{\min}}{S_{\max} - S_{\min}}\right)\right)$$

$$S_{\text{alvo}}(N) = S_{\min} + \frac{N - 1}{99} \cdot (S_{\max} - S_{\min})$$

- Para **$N = 50$**, $S_{\text{alvo}}(50) = 496{,}15$ (praticamente no centro da média geral do baralho).
- **Nota de manutenção:** recomenda-se fixar as constantes `S_MIN = 437.0` e `S_MAX = 556.5` no código do jogo para que futuras expansões não mudem o nível de cartas que o jogador já possui na coleção.

### Distribuição das 105 cartas por tier

| Tier | Qtd | Nível mín. | Nível máx. | Média | Mediana | ≤ Nv 50 | ≤ Nv 70 |
|---|---:|---:|---:|---:|---:|---:|---:|
| `free` | 40 | 1 | 68 | 36,4 | 37 | 35 | 40 |
| `elite` | 46 | 26 | 70 | 50,7 | 48 | 24 | 46 |
| `evento` | 19 | 35 | 100 | 65,6 | 68 | 5 | 12 |
| **Total** | **105** | **1** | **100** | **47,9** | **48** | **64** | **98** |

### Distribuição por faixa de nível

| Faixa de nível | Total | `free` | `elite` | `evento` |
|---|---:|---:|---:|---:|
| 1 – 20 | 8 | 8 | 0 | 0 |
| 21 – 40 | 28 | 14 | 9 | 5 |
| 41 – 50 | 28 | 13 | 15 | 0 |
| 51 – 60 | 12 | 3 | 6 | 3 |
| 61 – 70 | 22 | 2 | 16 | 4 |
| 71 – 85 | 4 | 0 | 0 | 4 |
| 86 – 100 | 3 | 0 | 0 | 3 |

*(A listagem completa das 105 cartas ordenadas por nível é impressa por `nice -n 19 node scripts/supertrunfo-nivel.mjs`.)*

---

## 2. Algoritmo de Nivelamento (Capar Carta no Nível $N$)

Quando o jogador escala uma carta com $\text{nível}(c) > N$ numa mesa ou copa com teto $N$, ela **não é bloqueada**: entra **nivelada** (selo "Nivelada" + nível original riscado) com suas 9 faixas reescaladas para $S_{\text{alvo}}(N)$.

### Por que escala multiplicativa pura e translação pura falham?
Nos 12 desafios de `regras.js` (que incluem `maior`, `menor`, `longe` de 50, `alvo` e `estouro`), a força de uma carta depende não apenas da média, mas do **contraste** (picos altos para `maior`/`longe` e vales baixos para `menor`/`longe`).
- **Escala multiplicativa pura** ($m'_i = m_i \cdot \frac{S_{\text{alvo}}}{S}$): comprime a amplitude entre pico e vale → cartas capadas caíram para **41,0%** de vitória.
- **Translação uniforme pura** ($m'_i = m_i + \Delta$): derruba os picos para a zona morta (65–74) sem aprofundar o suficiente os vales → **40,2%** de vitória.

### Fórmula calibrada: translação com preservação de contraste ($c = 1{,}10$)

Seja $\bar{m} = S / 9$ a média atual dos pontos médios da carta e $\bar{m}_{\text{alvo}} = S_{\text{alvo}}(N) / 9$. Para cada atributo $i$ com faixa $[min_i, max_i]$, centro $m_i = (min_i + max_i)/2$ e largura $w_i = max_i - min_i$:

1. **Novo centro com contraste $c = 1{,}10$:**
   $$m'_i = \bar{m}_{\text{alvo}} + c \cdot (m_i - \bar{m})$$
2. **Reconstrução preservando a largura original $w_i$** (quem é caótico continua caótico; quem é estável continua estável):
   $$min'_i = \text{round}\!\left(m'_i - \frac{w_i}{2}\right), \qquad max'_i = min'_i + w_i$$
3. **Clamping estrito em $[1, 99]$:** se $min'_i < 1$, fixa $min'_i = 1$ e $max'_i = \min(99, 1 + w_i)$; se $max'_i > 99$, fixa $max'_i = 99$ e $min'_i = \max(1, 99 - w_i)$.
4. **Ajuste fino de arredondamento:** se $|\sum (min'_i + max'_i)/2 - S_{\text{alvo}}(N)| > 0{,}5$, ajusta $\pm 1$ passo a passo nos atributos com maior folga até bater exatamente no nível $N$.

**Propriedades garantidas:**
- A ordem relativa dos 9 atributos é **100% preservada** (quem era mais forte em Potência continua mais forte em Potência).
- A largura média das faixas é preservada.
- Nenhuma faixa sai de $[1, 99]$.
- O nível recalculado pela fórmula da §1 é exatamente $N$.

### Exemplos: 3 cartas fortes capadas no Nível 50 ($c = 1{,}10$)

#### 1) `#30 Kim Primordial` (`evento`) — Nv 100 ($\Sigma = 556{,}5$, larg. 34,8) → Nv 50 ($\Sigma = 496{,}5$, larg. 34,8)
| Atributo | Original (meio) | Capada Nv 50 (meio) |
|---|---:|---:|
| `potencia` | 64–96 (80,0) | 58–90 (74,0) |
| `agilidade` | 33–69 (51,0) | 25–61 (43,0) |
| `resistencia` | 42–75 (58,5) | 35–68 (51,5) |
| `protecao` | 25–62 (43,5) | 16–53 (34,5) |
| `poder_elemental` | 59–93 (76,0) | 54–88 (71,0) |
| `poder_mental` | 43–81 (62,0) | 36–74 (55,0) |
| `nivel_xama` | 63–98 (80,5) | 57–91 (74,0) |
| `fator_caos` | 66–98 (82,0) | 58–91 (74,5) |
| `energia` | 5–41 (23,0) | 1–37 (19,0) |

#### 2) `#32 Nara — A Guerreira` (`evento`) — Nv 83 ($\Sigma = 535{,}5$, larg. 24,8) → Nv 50 ($\Sigma = 496{,}5$, larg. 24,8)
| Atributo | Original (meio) | Capada Nv 50 (meio) |
|---|---:|---:|
| `potencia` | 67–92 (79,5) | 60–85 (72,5) |
| `agilidade` | 62–86 (74,0) | 59–83 (71,0) |
| `resistencia` | 54–77 (65,5) | 50–73 (61,5) |
| `protecao` | 46–68 (57,0) | 41–63 (52,0) |
| `poder_elemental` | 48–74 (61,0) | 44–70 (57,0) |
| `poder_mental` | 43–65 (54,0) | 38–60 (49,0) |
| `nivel_xama` | 52–80 (66,0) | 48–76 (62,0) |
| `fator_caos` | 4–30 (17,0) | 1–27 (14,0) |
| `energia` | 48–75 (61,5) | 44–71 (57,5) |

#### 3) `#68 Frio Eterno — Glacial` (`elite`) — Nv 70 ($\Sigma = 520{,}5$, larg. 11,2) → Nv 50 ($\Sigma = 496{,}0$, larg. 11,3)
| Atributo | Original (meio) | Capada Nv 50 (meio) |
|---|---:|---:|
| `potencia` | 57–65 (61,0) | 55–63 (59,0) |
| `agilidade` | 33–44 (38,5) | 28–39 (33,5) |
| `resistencia` | 61–75 (68,0) | 59–73 (66,0) |
| `protecao` | 51–61 (56,0) | 48–58 (53,0) |
| `poder_elemental` | 72–86 (79,0) | 71–85 (78,0) |
| `poder_mental` | 66–78 (72,0) | 65–77 (71,0) |
| `nivel_xama` | 49–61 (55,0) | 46–58 (52,0) |
| `fator_caos` | 19–27 (23,0) | 13–22 (17,5) |
| `energia` | 62–74 (68,0) | 60–72 (66,0) |

---

## 3. Simulação IA × IA (Calibração do Nivelamento)

Simulação executada via `nice -n 19 node scripts/supertrunfo-nivel.mjs` importando diretamente `regras.js` (600 partidas completas de 5 turnos por cenário, 12 desafios, IA planejando os 3 rounds pela chance exata):
- **Pool Nativas (Nv 45–55):** 29 cartas (nível médio 48,8).
- **Pool Fortes (Nv ≥ 65):** 25 cartas (nível médio original 74,7 → capadas em 50).

| Algoritmo testado | Partidas | Vitória Capadas | Vitória Nativas | Status (meta 45–55%) |
|---|---:|---:|---:|---|
| Escala multiplicativa pura (`meio * fator`) | 600 | 41,0% | 59,0% | Fora (capada fraca) |
| Translação uniforme (`c = 1,00`) | 600 | 40,2% | 59,8% | Fora (capada fraca) |
| Contraste alto (`c = 1,22`) | 600 | 63,0% | 37,0% | Fora (capada forte) |
| **Contraste calibrado (`c = 1,10`)** | **600** | **53,8%** | **46,2%** | **Aprovado (45–55%)** |
| *Controle: Fortes SEM capar vs Nativas* | *600* | *52,5%* | *47,5%* | *Referência* |

Conclusão: com `FATOR_CONTRASTE_CAP = 1.10`, cartas fortes capadas no Nível 50 competem de igual para igual com cartas nativamente de Nível 50 (**53,8%**), sem virar "punição" nem "vantagem oculta".

---

## 4. Proposta Final: 4 Mesas, 8 Copas e Regras de 3–4 Jogadores

### 4.1. As 4 Mesas (considerando coleção inicial pequena)

O jogador começa com poucas cartas (coleção inicial / primeiros packs), então a **Mesa de Rua** usa **deck de 3 cartas** (3 turnos) para ser jogável desde o 1º minuto. A partir do Clube, o padrão sobe para **5 cartas** (com fallback automático para 3 cartas caso o jogador ainda não tenha 5 cartas elegíveis).

| Mesa | Deck (turnos) | Teto por carta (cap) | Soma máx. de níveis | Raridade permitida | Aposta mín.–máx. | Libera |
|---|---:|---:|---:|---|---:|---|
| **Mesa de Rua** | **3** | Nv 45 (cap automático) | ≤ 120 (média 40) | `free` (acima entra capada em 45) | 10–50 | Desde o início |
| **Clube** | **5** (ou 3 se coleção < 5) | Nv 70 (cap automático) | ≤ 280 (média 56) | `free`, `elite` (`evento` capada em 70) | 50–250 | 1.000 fichas ganhas |
| **Salão Neon** | **5** | Sem teto por carta | ≤ 360 (média 72) | Todas | 100–500 | 15 cartas na coleção |
| **Mesa Alta** | **5** | Sem teto | Sem limite | Todas | 500–2.000 | 1 carta `evento` |

> **Regra de soma com cap:** se a soma dos níveis do deck exceder o teto da mesa (ex.: 3 cartas de nível 50 na Mesa de Rua = 150 > 120), o jogo aplica automaticamente o cap uniforme `nivelMax = Math.floor(somaMax / tamDeck)` nas cartas acima dessa média, exibindo o selo **"Nivelada"** antes de confirmar a entrada.

### 4.2. As 8 Copas (torneios eliminatórios de 8 lugares, 3 rodadas)

| Copa | Deck | Teto por carta | Soma máx. | Regra temática | Observação para coleção pequena |
|---|---:|---:|---:|---|---|
| **1. Copa Nível 50** | 5 | **Nv 50** (cap) | ≤ 250 | Qualquer carta | Todas > 50 entram capadas em 50 |
| **2. Copa Livre** | 5 | 100 (livre) | Livre | Qualquer carta | Sem restrição |
| **3. Copa Canônica** | 3 ou 5 | Nv 70 (cap) | ≤ 210 / 350 | Só linha Canônica | 3 cartas se jogador tiver < 5 elegíveis |
| **4. Copa Legends** | 3 ou 5 | Nv 70 (cap) | ≤ 210 / 350 | Só linha Legends | 3 cartas se jogador tiver < 5 elegíveis |
| **5. Copa Elemental** | **3** | Nv 60 (cap) | ≤ 180 | 1 elemento sorteado na semana | Deck de 3 garante entrada mesmo com poucas cartas do elemento |
| **6. Copa da Banda** | **3** | Nv 65 (cap) | ≤ 195 | Só Kim, Jack e Nina (todas as roupas) | Deck de 3 (há ~12 variações no baralho) |
| **7. Copa Ancestral** | **3** | Nv 75 (cap) | ≤ 225 | Tribo de 1450 e lendas | Deck de 3; pool mais restrito |
| **8. Desafio do Campeão** | 5 | Livre (chefe fixo) | Livre | 1×1 contra chefe (ex.: David Kronos, Thunderbolt) | Prêmio: carta garantida de pack especial |

### 4.3. Regras e assinatura de funções puras para 2–4 jogadores (`regras.js`)

As funções atuais de `regras.js` (`resolverDesafio`, `vencedorDoTurno`, `turnoDecidido`, `novaPartida`) assumem 2 jogadores (`1 / -1 / 0`). Para suportar **2, 3 ou 4 jogadores** sem quebrar o 1×1 existente, a proposta é adicionar funções puras generalizadas trabalhando com **índices de jogadores** (`0 .. n-1`):

```js
/**
 * Resolve 1 desafio entre N jogadores (2 a 4).
 * @param {{ tipo: string, alvo: number | null }} desafio
 * @param {number[]} valores - valor rolado por cada jogador [v0, v1, ..., vN-1]
 * @returns {{ vencedores: number[], notas: number[], empate: boolean }}
 *   - `vencedores`: índices dos jogadores com a maior `nota(desafio, v)`.
 *   - Se `vencedores.length === 1`, vitória direta; se > 1, PPT apenas entre `vencedores`.
 */
export function resolverDesafioMulti(desafio, valores)

/**
 * Resolve pedra-papel-tesoura entre K jogadores empatados (K >= 2).
 * Regra clássica de eliminação:
 * - Se saírem 2 gestos distintos (ex.: pedra e tesoura), vence quem jogou o gesto ganhador.
 * - Se todos jogarem igual ou saírem os 3 gestos, empate (repete a rodada de PPT).
 * @param {Array<{ jogador: number, gesto: 'pedra' | 'papel' | 'tesoura' }>} jogadas
 * @returns {{ vencedores: number[], repetir: boolean }}
 */
export function resolverPPTMulti(jogadas)

/**
 * Apura o vencedor do turno (3 desafios) entre N jogadores.
 * @param {number[]} vencedoresPorRound - índice do vencedor de cada round (após PPT se houve empate)
 * @param {number} numJogadores
 * @returns {{ vencedores: number[], placar: number[], dividePote: boolean }}
 *   - `vencedores`: quem venceu mais rounds no turno.
 *   - Se `vencedores.length > 1`, `dividePote = true` (pote do turno é dividido igualmente, resto fica na casa ou vai pro maior saldo de pontos dos rounds).
 */
export function vencedorDoTurnoMulti(vencedoresPorRound, numJogadores)

/**
 * Cria uma partida para 2, 3 ou 4 jogadores com deck validado/capado.
 * @param {Array<Array<object>>} decksPorJogador - 1 deck (3 ou 5 cartas) por jogador
 * @param {{ turnos?: number, apostaMinima?: number }} [opcoes]
 * @returns {{
 *   numJogadores: number,
 *   turnos: number,
 *   turno: number,
 *   placar: number[],
 *   jogadores: Array<{ mao: object[], pilha: object[] }>
 * }}
 */
export function novaPartidaMulti(decksPorJogador, opcoes = {})
```

**Fluxo resumido em mesa de 3–4 jogadores:**
1. Todos apostam pelo menos a `apostaMinima` da mesa; `pote = soma(apostas)`.
2. Em cada um dos 3 desafios do turno, todos escolhem 1 atributo não gasto e giram a roleta.
3. `resolverDesafioMulti` apura o melhor número; se houver empate no topo, `resolverPPTMulti` resolve **apenas entre os empatados** até restar 1 vencedor do round.
4. Ao fim dos 3 rounds, `vencedorDoTurnoMulti` soma as vitórias de round: quem tiver mais leva o pote inteiro; empate no topo divide o pote igualmente entre os vencedores.
