# Balanceamento de jogos: referência geral

> Vale pra qualquer jogo do LDI. Aplicação específica no Gangues: [`Gangues/PESQUISA_BALANCEAMENTO_RPG.md`](Gangues/PESQUISA_BALANCEAMENTO_RPG.md).
> **[DADO]** = fonte citada. **[FONTE: link]** = confirmado. **[MEMÓRIA]** = sem fonte achada. **[OPINIÃO]** = regra prática.

## 1. Curvas de XP e fórmulas
- **Linear** (`custo = a·L`): o acumulado cresce como L². É suave, bom pra jogo longo com +1 atributo por nível.
- **Polinomial** (`total = L³`, Pokémon Medium Fast) [DADO, [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Experience)]: o fim do jogo fica bem mais lento.
- **Exponencial** (`custo = base·r^n`; AdVenture Capitalist r = 1,07, outros 1,1): típico de idle. Custo exponencial contra produção linear cria as paredes [FONTE: https://gamedeveloper.com/design/the-math-of-idle-games-part-i].
- **Desenhar pelo tempo**: inverter a curva usando XP por tempo [FONTE: https://davideaversa.it/blog/gamedesign-math-rpg-level-based-progression/]; flat vs exponencial (GDC Online 2011) [FONTE: https://www.engadget.com/2011/10/12/gdc-austin-2011-kingsisles-sara-jensen-schubert-talks-rpg-math/].
- **Regra de ouro [OPINIÃO]:** desenhe primeiro **quantas lutas por nível** você quer em cada faixa. Depois derive o XP por luta: `XP_luta = custo(L) / lutas_alvo`. Nunca o contrário.
- **XP escalonado pela diferença de nível** [DADO, Pokémon Gen V]: `XP ∝ ((2L_inimigo+10)/(L_inimigo+L_jogador+10))^2,5`. É contínuo, sem degraus. Mata o farm de fraco e premia o risco de forma suave.
- **Fórmula linear clampada [OPINIÃO]:** `f = clamp(1 + k·delta, piso, teto)`, com k ≈ 0,1, piso 0,2–0,3 e teto 2–2,5. É fácil de explicar ao jogador.
- **Divisão em grupo:** Exp. Share Gen VI: quem lutou 100%, os outros 50% cada [FONTE: https://bulbapedia.bulbagarden.net/wiki/Exp._All]; FF V: divide entre os vivos e o KO'd perde a parte [FONTE: https://finalfantasy.fandom.com/wiki/Experience_points]. Catch-up: quem está atrás ganha mais.

## 2. Dificuldade
- **Fluxo:** desafio um pouco acima da habilidade e subindo em dente de serra. Tensão sobe dentro da área, cai depois do chefe, e a área seguinte começa um pouco acima da anterior.
- **Alvo de "médio" [OPINIÃO]:** luta comum vencida em 90–95%, com perda de 20–40% do PV. Chefe com 50–70% de vitória na 1ª tentativa para quem seguiu a rota, e ~90% depois de uma sessão de grind.
- **Controle pelo jogador:** slider de taxa de encontro e dificuldade trocável a qualquer momento (Bravely Default, −100% a +100%) [FONTE: https://gamerguides.com/bravely-default/guide/gameplay/adventuring-101/game-settings], Ascension cumulativa (Slay the Spire) [DADO, [saschb2b](https://saschb2b.github.io/game-mechanics/games/slay-the-spire/)], Relics de assistência (Sea of Stars, 22 relics liga/desliga) [FONTE: https://seaofstars.fandom.com/wiki/Difficulty_Presets].
- **Curva invertida** (começo difícil, fim fácil) é um defeito comum em jogos com progressão forte. Darkest Dungeon é o exemplo clássico [DADO, [Game Wisdom](https://game-wisdom.com/critical/inverse-difficulty-curves-game-design)]. Correção: chefe com orçamento fixo, inimigos que acompanham o jogador dentro de uma faixa e teto de nível por área.
- **Escala dinâmica** (rubber-banding): use com teto e piso. Se tudo escala, subir de nível perde o sentido (problema clássico do Oblivion) [MEMÓRIA].

## 3. Grind
- O grind é bom quando é **opcional, rápido e previsível**: auto-batalha acelerada, trash de 1 ou 2 turnos (Press Turn/1 More: fraqueza = ação extra) [FONTE: https://megatenwiki.com/wiki/Press_Turn_System].
- Ferramentas anti-tédio: XP escalonado, bônus de 1ª vitória, catch-up de quem ficou atrás, jackpot raro (Metal Slime: 4.140 XP no DQIII NES, foge fácil) [FONTE: https://dragon-quest.org/wiki/Metal_slime], teto de nível por área (impede acumular nível demais).
- **Sinal de alarme [OPINIÃO]:** mais de ~15 lutas repetidas por nível ou mais de 30 min de grind obrigatório antes de um chefe.

## 4. Chefes como portões
- Inimigo visível e evitável, com encontro feito à mão por dungeon (Chrono Trigger) [FONTE: https://gamedeveloper.com/design/four-key-design-decisions-to-i-chrono-trigger-i-s-sense-of-freedom]. Sea of Stars: sem grind, chefe final ~nível 20 só pela história [FONTE: https://mobilesyrup.com/2023/09/11/sea-of-stars-level-design-sabotage-studio-thierry-boulanger-interview/].
- Orçamento fixo, calibrado para o nível esperado + equipamento médio da área.
- Avisar o nível recomendado (Danger Level do Octopath: 3+ acima = fácil, até 3 abaixo = desafio) [FONTE: https://primagames.com/tips/octopath-traveler-danger-level].
- Pedir algo além de número: fraqueza, mecânica, fase. Assim o chefe testa a build, não só o grind.
- Recompensa grande e única (XP ×3–5, item épico, grana mínima garantida).

## 5. Recompensa sentida
- Cada sessão de 10–15 min deve dar pelo menos 1 marco visível: nível, item ou ponto novo.
- Mistura fixa + variável: base garantida + chance de drop raro.
- Números que sobem visivelmente: dano, ficha, barra de XP enchendo.
- Nunca recompensar menos por jogar melhor (ex.: luta rápida rendendo menos).

## 6. Economia
- Modelo: moedas, fontes, ralos e conversores; ralo percentual escala melhor que ralo fixo [FONTE: https://unity.com/how-to/design-balanced-in-game-economy-guide-part-3].
- Desenhe as **fontes** (luta, chefe, missão) e os **ralos** (descanso, loja, morte, dívida). Ralo maior que fonte = frustração. Fonte maior que ralo = inflação, e a grana perde valor.
- Razões práticas [OPINIÃO]: 1 luta comum ≈ 1/3 do custo de recuperação; equipar o time de uma área ≈ 1–1,5 passada completa pela área; o preço sobe na mesma proporção que a renda por área.
- Darkest Dungeon: grana curta no começo; herói 2+ níveis acima recusa missão fácil (trava anti-farm) [FONTE: https://darkestdungeon.wiki.gg/wiki/Expedition]. Mobile: moeda de grind separada da premium, e recompensa ociosa com teto (AFK Arena 12h) [FONTE: https://www.appgamer.com/afk-arena/strategy-guide/afk-rewards].
- Separe economias: XP e grana com fontes diferentes evitam que um único loop resolva tudo.

## 7. Auto-batalha e mobile
- O auto precisa jogar **pior que um humano atento** mas sem burrice visível. A luta manual deve ter valor em chefes.
- Velocidade ×2/×4 e repetição em fila.
- Paredes de progresso explícitas (estágio que pede nível X) e algo pra fazer enquanto espera: Clube, missões diárias.
- Sessão curta: a luta comum dura menos de 60 s no auto.

## 8. Métricas de QA de balanceamento
- Taxa de vitória por luta, por chefe e por faixa de nível.
- Lutas por nível (média e P90), tempo por área, PV restante médio.
- Grana ao chegar no chefe vs custo da loja; dívida média.
- Nº de derrotas por área; ponto de abandono (onde o save para).
- Uso de cada habilidade/item: se algo está em 0% ou 90%, tem problema.

## 9. Testar com bot
- Simulação headless da fórmula real (não reimplementação) com 1.000–2.000 lutas por cenário. Medir a distribuição, não só a média.
- Perfis de bot: "segue a história sem farmar", "farmador", "mínimo esforço/auto" e "equipado vs sem equipamento".
- Critério de aprovação: 5 runs seguidas do zero dentro da faixa alvo.
- Rodar a cada mudança de constante e guardar o relatório (tabela alvo × real).

## 10. Armadilhas comuns
- Degrau na fórmula (×1 → ×3 em delta +1): o jogador explora a borda.
- Escala que ignora equipamento: chefe fica fácil.
- Penalidade que depende do tamanho do time: time grande ganha quase nada.
- Multiplicadores por área fora de ordem.
- Exp. Share generoso demais: o jogador fica sobrenivelado e a dificuldade some.
- Balancear "no olho" em uma partida. Sempre medir com bot e com jogador real.

## 11. Dados de referência (fórmulas reais e top 10)
- FF1: XP do nível N→N+1 = 39·N²; o XP é dividido entre os vivos [FONTE: https://archive.rpgamer.com/games/ff/ff1/info/ff1_math.txt].
- DQ1: Slime 1 XP, Metal Slime 115 XP (jackpot ≈ 100×) [FONTE: https://pastebin.com/pKkihMcv].
- DQXI Draconian: luta fácil dá metade do XP ou nada [FONTE: https://dragon-quest.org/wiki/Draconian_Quest].
- BG3: teto 12 / 24.000 XP [FONTE: https://shacknews.com/article/137640/level-cap-bg3].
- HSR: stamina de 180 no máximo, 10 por onda, auto [FONTE: https://www.icy-veins.com/honkai-star-rail/trailblaze-power].
- Metaphor: mata o fraco no campo pra cortar o grind [FONTE: https://www.gamesradar.com/games/jrpg/metaphor-refantazio-wanted-to-fix-the-jrpg-grinding-problem-but-atlus-went-too-far-at-one-point-and-accidentally-broke-the-whole-combat-system].
- P5R: diferença de nível muda o dano em %; emboscada dá insta-kill [FONTE: https://gamerant.com/persona-5-royal-best-ways-get-exp-fast-farm-level-up/].
- Pokémon SV: Exp. Share fixo e ginásio sem escala causam sobrenivelamento [FONTE: https://www.gamesradar.com/turns-out-pokemon-scarlet-and-violet-do-have-level-scaling-but-not-for-you].
- Tabela comparativa completa: `Gangues/PESQUISA_BALANCEAMENTO_RPG.md` §2B.
- **Regra prática tirada do top 10 [OPINIÃO]:** luta fraca = rápida ou pula; chefe = fixo e anunciado; morrer não pode custar muito tempo; farm limitado por teto ou stamina.

## Fontes
- https://bulbapedia.bulbagarden.net/wiki/Experience
- https://pokemondb.net/pokebase/389918/much-points-gain-from-legendaries-mythicals-after-defeating
- https://game-wisdom.com/critical/inverse-difficulty-curves-game-design
- https://saschb2b.github.io/game-mechanics/games/slay-the-spire/
- https://pcgamer.com/slay-the-spire-designer-discusses-new-characters-and-card-game-inspirations
- https://www.gamedeveloper.com/design/designing-difficulty-in-role-playing-games
- https://www.gamedeveloper.com/design/difficulty-levels-and-why-you-should-never-use-them
