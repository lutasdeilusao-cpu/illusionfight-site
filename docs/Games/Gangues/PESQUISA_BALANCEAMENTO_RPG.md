# Pesquisa: balanceamento de RPG de turno aplicado ao LDI Gangues

> Data: 02/12/2026. Referência geral, que serve pra outros jogos: [`../BALANCEAMENTO_DE_JOGOS.md`](../BALANCEAMENTO_DE_JOGOS.md).
> Legenda: **[DADO]** vem do código ou de fonte citada. **[FONTE: link]** = confirmado na 2ª rodada de pesquisa. **[MEMÓRIA]** = sem fonte achada. **[OPINIÃO]** é recomendação minha.
> Nenhum código foi alterado.

## 1. Como o nosso balanceamento funciona hoje [DADO, código]

**Curva AP→nível.** `ganguesApCostForLevel(L) = 5 × (L+1)` (`data/ganguesLoadout.js`). 1 XP = 1 nível (`getGanguesLevelFromXp`). Cada nível dá **+1 atributo flat** (regra fixa). Teto 99.

| Nível alvo | AP do último nível | AP acumulado desde o 1 |
|---|---|---|
| 5 | 25 | 70 |
| 10 | 50 | 270 |
| 20 (teto da Pista) | 100 | 1.045 |
| 33 (Feira) | 165 | 2.800 |
| 46 (Baixada) | 230 | 5.400 |
| 59 (Vila) | 295 | 8.845 |
| 72 (Morro) | 360 | 13.135 |
| 85 (Alto) | 425 | 18.270 |
| 99 (Laje) | 495 | 24.745 |

A curva é **quadrática no acumulado** (custo linear por nível). Pokémon Medium Fast é cúbica (n³), então a nossa é mais suave.

**AP por inimigo** (`apPorInimigo`, `ganguesVictoryResolver.js`). A base é 10. O delta é ficha do inimigo − ficha do teu mais forte:
- delta > +5: ×4 (40). Delta de +1 a +5: ×3 (30). Delta de −2 a 0: 10.
- Abaixo de −2: `10 − (|delta|−2) × tamanhoTime`, com piso de 5.
- O total é multiplicado por: chefe ×5, território (`GANGUES_AP_MULT`: Feira, Vila, Morro, Alto e Laje ×1,5; Pista e Baixada ×1) e Torre `1+floor(andar/5)`. Derrota dá 1 AP.
- O AP total é **dividido** entre quem lutou (`gainApForParticipants`). Quem caiu não ganha. O banco recebe 0,5 da média. Quem está mais de 5 níveis abaixo do mais forte ganha +15% por nível de diferença, até ×3 (catch-up). A 1ª vitória numa treta rende ×3 (`GANGUES_AP_PRIMEIRA_VITORIA`). No teto da Rinha o personagem recebe 0 e o resto vai pros outros.

**Exemplo [DADO, conta minha].** Na Pista, com time de 2 e ficha ~15, uma luta equilibrada contra 2 inimigos dá 20 AP, ou seja ~10 por cabeça. O nível 15 custa 80, então são **~8 lutas por nível**. Na Rinha (inimigo 4 a 8 abaixo) cada inimigo dá 5 a 6 AP, ~5 por cabeça, então são **~16 lutas por nível**. Na 1ª vitória de uma treta fixa (×3), uma luta só vale quase um nível inteiro.

**Dificuldade dos pontos.** A Pista tem **nível fixo**: `sinal` 3, depois sobe de 3 em 3 (8, 11, 14, 17, 20, 23, 26) até o Carvão 30. Os outros bairros usam **bando fixo por ponto** (`ganguesBandoFixo.js`). Dupla = 1 corpo cheio + 1 corpo 2 a 3 abaixo. Mínimo de inimigos por bairro: Feira 2 … Laje 7. Nenhum inimigo passa da ficha do líder do chefe (`tetoTerritorio`). O orçamento do chefe é fixo (`GANGUES_CHEFE_BUDGET`: 48 / 82 / 115 / 148 / 180 / 213 / 250) e **não escala com o jogador**. O equipamento rola em faixa a cada golpe, e a escala dinâmica usa só o atributo cru.

**Rinha.** É o farm: inimigo de 8 a 4 abaixo (pesando para −8/−7), com teto duro em −4. Uma luta "marcada" a cada 5 a 8 lutas. Não dá grana. Teto de nível = nível do chefe − 9.
**Clube da Luta.** Tem 3 rondas, sem XP, e quita toda a dívida. Quem entra limpo ganha prêmio (200 a 1.600) e pode apostar.
**Briga em Multidão.** Liga com 6 ou mais lutadores somados. É um motor separado, só com automático. O AP é o mesmo da luta normal.
**Economia.** Grana por vitória = base do bairro (10 / 15 / 20 / 30 / 40 / 55 / 75) + 5 por inimigo extra. O chefe tem mínimo de 250 a 3.000. Descanso que revive custa 30 na Pista. Na derrota não há game over: o jogador vai pra birosca e paga ×3. Sem grana, o agiota empresta 100 e a dívida vira 1.000. A loja inteira vale ~12% da ficha no teto do bairro.

**Pontos de atenção [OPINIÃO]:**
1. O nível de inimigo da Pista sobe 3 por ponto, mas o jogador sobe 1 atributo por nível. O jogador precisa de ~3 níveis entre pontos, ou seja ~25 a 50 lutas de Rinha. O Isaias quer esse grind ("quem avança sem grindar perde tempo"), mas é o ponto mais provável de cansar.
2. A penalidade abaixo da tolerância multiplica por `tamanhoTime`. Com time de 2 ou mais, quase todo inimigo de Rinha cai no piso 5. O piso fixo de 5 por inimigo, dividido entre 3 ou 4, dá menos de 2 AP por cabeça no fim do jogo, contra custo de 400 por nível. A Rinha deixa de funcionar nos bairros altos (veja §3).
3. O multiplicador de bairro alterna (Baixada ×1 entre bairros de ×1,5). Isso parece acidente.

## 2. O que os outros jogos fazem

### Pokémon
- **[DADO]** Seis curvas de XP. Medium Fast = n³ (1.000.000 no nível 100). [FONTE: https://bulbapedia.bulbagarden.net/wiki/Experience]
- **[DADO]** A Gen V usou fórmula **escalonada** pela diferença de nível. O divisor mudou de 7 para 5 e entrou o fator `((2L+10)/(L+Lp+10))^2,5`, onde L = nível do inimigo e Lp = teu nível. Bater em quem está abaixo rende menos; bater em quem está acima rende mais. As fontes divergem sobre a volta da escala nas Gens VII e VIII. [FONTE: https://bulbapedia.bulbagarden.net/wiki/Experience] [FONTE: https://pokemondb.net/pokebase/389918/much-points-gain-from-legendaries-mythicals-after-defeating]
- **[DADO]** Exp. Share da Gen VI: quem lutou recebe 100%, e os outros membros do time recebem 50% cada, sem dividir. Na Gen VII a regra é outra: metade do XP para quem lutou e metade para quem segura o item. [FONTE: https://bulbapedia.bulbagarden.net/wiki/Exp._Share] [FONTE: https://bulbapedia.bulbagarden.net/wiki/Exp._All]
- **[MEMÓRIA]** Ginásio como portão, com o líder ~2 a 5 níveis acima da rota. A crítica de que o Exp. Share global deixa o time sobrenivelado é comum na comunidade, mas não achei fonte formal.

### Dragon Quest
- **[DADO]** Metal Slime: XP alto e foge com facilidade. Rende 4.140 XP no DQIII (NES), 1.350 no DQIV (NES) e 1.035 no remake HD-2D do I&II. No DQIX foge menos porque o jogo é solo. [FONTE: https://dragon-quest.org/wiki/Metal_slime] [FONTE: https://dragonquest.fandom.com/wiki/Metal_Slime] [FONTE: https://dragon-quest.org/wiki/Slime_Hill]
- **[OPINIÃO]** Funciona como jackpot raro dentro do grind, uma recompensa variável.

### Final Fantasy clássicos / Bravely Default
- **[DADO]** FF V: o XP total é dividido entre os vivos no fim da luta. A parte do KO'd/petrificado **não** é redistribuída. No FF IV, KO'd também não ganha XP. No FF VII, KO'd e reserva ganham (atribuição incerta na fonte). [FONTE: https://finalfantasy.fandom.com/wiki/Experience_points]
- **[DADO]** Bravely Default (3DS): **slider de taxa de encontro** de −100% (zero encontros) a +100% (dobro), com 0% = normal. A dificuldade é trocável. O remaster HD usa 50% a 200% por padrão; 0% e 400% são destravados por item. [FONTE: https://gamerguides.com/bravely-default/guide/gameplay/adventuring-101/game-settings] [FONTE: https://bravelydefault.fandom.com/wiki/Difficulty_level] [FONTE: https://www.siliconera.com/can-complete-bravely-default-without-random-encounters/] [FONTE: https://kotaku.com/the-one-feature-all-modern-jrpgs-should-have-1508232852]

### Persona / Shin Megami Tensei
- **[DADO]** Press Turn (SMT III em diante): acertar fraqueza ou crítico dá ação extra. O Persona usa a variante "1 More". [FONTE: https://megatenwiki.com/wiki/Press_Turn_System] [FONTE: https://giantbomb.com/wiki/Concepts/Press_Turn_System] [FONTE: https://gamedeveloper.com/design/the-evolution-of-a-mechanic]
- **[OPINIÃO]** O efeito é deixar o trash rápido para quem conhece o inimigo. O prazo do calendário do P5 limita o grind ([MEMÓRIA]).

### Chrono Trigger / Sea of Stars / Octopath
- **[DADO]** Chrono Trigger: inimigos visíveis e evitáveis, sem encontro aleatório. Os encontros são feitos à mão e presos ao dungeon, então a curva de nível acompanha o lugar. [FONTE: https://gamedeveloper.com/design/four-key-design-decisions-to-i-chrono-trigger-i-s-sense-of-freedom] [FONTE: https://www.gamedeveloper.com/game-platforms/revisiting-random-encounters] [FONTE: https://strategywiki.org/wiki/Chrono_Trigger/Gameplay]
- **[DADO]** Sea of Stars: meta declarada de "sem encontro aleatório, sem grind". O XP vai pro time inteiro, e dá pra fazer o chefe final ~nível 20 só seguindo a história. A dificuldade vem de 22 Relics liga/desliga; uma atualização posterior trouxe presets Story/Adventure/Challenge. [FONTE: https://mobilesyrup.com/2023/09/11/sea-of-stars-level-design-sabotage-studio-thierry-boulanger-interview/] [FONTE: https://www.nintendoworldreport.com/preview/59815/sea-of-stars-hands-off-preview-and-interview] [FONTE: https://seaofstars.fandom.com/wiki/Difficulty_Presets] [FONTE: https://shacknews.com/article/136801/sea-of-stars-review-score]
- **[DADO]** Octopath: **Danger Level** (10 a 45) mostrado por área. É guia de força, não nível exato: com 3+ níveis acima é fácil, até 3 abaixo é desafiador. A habilidade Evasive Maneuvers corta ~50% dos encontros. No Octopath II, correr aumenta os encontros. [FONTE: https://www.shacknews.com/article/106090/what-are-danger-levels-in-octopath-traveler] [FONTE: https://primagames.com/tips/octopath-traveler-danger-level] [FONTE: https://finalweapon.net/2023/02/26/octopath-traveler-ii-encounter-rates-explained]

### Darkest Dungeon
- **[DADO]** Sem poder recuar, o jogador sente que não tem o que fazer contra uma mão ruim (Tyler Sigman). A curva é criticada por ser invertida: começo difícil, fim fácil. [FONTE: https://game-wisdom.com/critical/inverse-difficulty-curves-game-design]
- **[DADO]** Trava anti-farm: herói **2+ níveis acima** da expedição se recusa a ir. Herói abaixo leva 20 de estresse por nível de diferença ao entrar. Resolve XP só sai de missão concluída. A grana do começo é muito curta. [FONTE: https://darkestdungeon.wiki.gg/wiki/Expedition] [FONTE: https://darkestdungeon.wiki.gg/wiki/Glossary] [FONTE: https://www.gamepressure.com/darkestdungeon/tips-and-tricks-1/z7759b]

### Into the Breach / Slay the Spire
- **[DADO]** Slay the Spire: Ascension em degraus cumulativos (inimigos mais fortes, carta-lixo, loja pior). O núcleo é risco × recompensa, e as decisões saem de dado de playtest. [FONTE: https://saschb2b.github.io/game-mechanics/games/slay-the-spire/] [FONTE: https://pcgamer.com/slay-the-spire-designer-discusses-new-characters-and-card-game-inspirations]
- **[DADO]** Into the Breach: o piloto ganha 1 XP por PV de Vek destruído e só tem 2 níveis (25 e +50 XP segundo uma fonte; outra diverge). Cada nível dá 1 skill aleatória (+1 movimento, +2 PV etc.). Não existe grind: a progressão é curta e a dificuldade vem da escolha. [FONTE: https://www.ludo.guide/guide/into-the-breach/pilots] [FONTE: https://intothebreach.fandom.com/wiki/Pilots?oldid=3884]

### Mobile idle / gacha (AFK Arena e similares)
- **[DADO]** AFK Arena: o baú ocioso acumula até **12h** (mais com VIP) e dá XP, ouro e itens. A recompensa rápida diária vale 120 min. [FONTE: https://www.appgamer.com/afk-arena/strategy-guide/afk-rewards] [FONTE: https://gamerempire.net/afk-arena-guide-tips-tricks-strategy/]
- **[DADO]** Matemática de idle: custo `base × r^n` (AdVenture Capitalist r = 1,07; outros 1,1). O custo cresce exponencialmente e a produção cresce linear, e é isso que cria as "paredes". [FONTE: https://gamedeveloper.com/design/the-math-of-idle-games-part-i] [FONTE: https://gamedeveloper.com/disciplines/the-math-of-idle-games-part-ii] [FONTE: https://www.gamedeveloper.com/design/balancing-tips-how-we-managed-math-on-idle-idol]

### Artigos gerais de curva e economia
- **[DADO]** Desenhar a curva pelo **tempo**: inverter a curva e plugar o XP por tempo; XP do próximo nível = XP/tempo × duração desejada do nível. [FONTE: https://davideaversa.it/blog/gamedesign-math-rpg-level-based-progression/] [FONTE: https://gamedev.net/forums/topic/505262-level-progression/4295538] [FONTE: https://www.moddb.com/news/lost-dawn-experience-curve]
- **[DADO]** GDC Online 2011 (Sara Jensen Schubert, KingsIsle): as duas abordagens principais de XP por nível são curva plana e curva exponencial. [FONTE: https://www.engadget.com/2011/10/12/gdc-austin-2011-kingsisles-sara-jensen-schubert-talks-rpg-math/]
- **[DADO]** Economia = moedas, fontes (faucets), ralos (sinks) e conversores. Fonte maior que ralo gera inflação. Ralo percentual continua relevante no fim do jogo; ralo fixo perde o sentido. [FONTE: https://unity.com/how-to/what-is-in-game-economy-guide-part-1] [FONTE: https://unity.com/how-to/design-balanced-in-game-economy-guide-part-3] [FONTE: https://android-developers.googleblog.com/2015/10/virtual-currency-sources-and-sinks.html?hl=en]
- Não achei material da Lost Garden nem da Machinations nas buscas.

### Fórmulas extraídas por fãs (ROM/FAQ)
- **[DADO] Final Fantasy 1 (NES).** Do nível N pro N+1 são **39 × N²** XP (N limitado a 29). Acumulado: nível 5 = 1.171, nível 10 = 11.116, nível 20 = 96.332, nível 30 = 333.651, nível 50 = 989.641. O XP da luta é a soma dos inimigos, **dividida entre os vivos**, com mínimo de 1. Exemplos de XP por inimigo: Imp 6, Ogre 195, Giant 879, Tiamat 5.496. Dano físico = (D..2D) − Defesa. [FONTE: https://archive.rpgamer.com/games/ff/ff1/info/ff1_math.txt]
- **[DADO] Dragon Warrior / DQ1 (NES).** XP por inimigo: Slime 1, Drakee 2, Scorpion 6, Droll 10, Wizard 50, Red Dragon 100, **Metal Slime 115** (≈ 100× um Slime). Dano do herói = (Ataque − Agilidade_inimigo/2)/4 até /2. Golpe excelente com chance de 1/32. [FONTE: https://pastebin.com/pKkihMcv] [FONTE: https://gamedeveloper.com/design/number-punchers-how-i-final-fantasy-i-and-i-dragon-quest-i-handle-combat-math]
- **[DADO] Pokémon, código aberto.** A disassembly `pret/pokered` documenta as curvas de crescimento (`CalcExperience`). [FONTE: https://github.com/pret/pokered/wiki/Add-a-new-growth-rate]
- Não achei o "Algorithms FAQ" do FF6 com a fórmula de XP. O FF6 sobe só PV/PM por nível; o resto vem de equipamento e esper. [FONTE: https://finalfantasy.fandom.com/wiki/Final_Fantasy_VI_stats]

## 2B. Os 10 RPGs de turno de maior sucesso recente: como balanceiam

Critério: vendas, receita ou nota. Os números vêm das fontes citadas e são de datas diferentes.

| # | Jogo | Sucesso [DADO] | Curva/XP | Grind e ritmo | Dificuldade | Chefes | Economia | Grupo / auto |
|---|---|---|---|---|---|---|---|---|
| 1 | Pokémon Scarlet/Violet (2022) | 26,79 mi [1] | 6 curvas fixas; Exp. Share **sempre ligado** [2] | "Let's Go": auto-batalha no campo dá XP passivo [2] | **Sem escala de nível**; o jogador fica sobrenivelado se quiser [2] | Ginásios com nível fixo; a ordem livre vira problema [2] | Dinheiro de treinador | Auto-batalha no campo |
| 2 | Baldur's Gate 3 (2023) | 20 mi+ (Larian), ~23 mi est.; Metacritic 96–97 [3] | **Teto 12**, 24.000 XP no total [4] | XP vem de missão e história, não de farm | 3 modos + custom | Feitos à mão | Ouro escasso, venda | Grupo de 4, sem auto |
| 3 | Persona 5 Royal (2020) | 8,66 mi (Royal) [5] | Diferença de nível vira % no dano dado e recebido [6] | **Insta-kill** de sombra fraca com emboscada (dá XP, item e yen) [6] | No Safety não precisa grindar; no Normal às vezes [6] | O chefe do palácio é o portão; o recomendado é ficar no nível dele [6] | Yen de luta + itens | 1 More / Baton Pass |
| 4 | Dragon Quest XI (2017) | 8,5 mi (wiki) [1] | Curva clássica DQ; Metal Slime | Opção Draconian **"XP reduzido de luta fácil"**: inimigo fraco dá metade ou nada [7] | Draconian escolhido no início do save [7] | Portões de história | Ouro de luta, forja | Auto por tática |
| 5 | Clair Obscur: Expedition 33 (2025) | 8 mi+; Metacritic 92 [8] [9] | — | Guias dizem que grindar é "essencial"; tem arena de farm perto das bandeiras [10] | Story/Expeditioner/Expert, trocável fora da luta; janela de parry +40% no patch [10] [11] | Superchefe com modificadores opcionais [11] | — | Parry em tempo real |
| 6 | Honkai: Star Rail (2023, mobile) | US$1,3 bi no 1º ano [12] | XP por "Trailblaze Power" | **Stamina** de 180 no máximo; Calyx = 10 por onda, até 6 ondas de uma vez [13] | Eventos e modos de fim de jogo | Bosses semanais | Gacha + stamina | **Auto-batalha** para farm [13] |
| 7 | Metaphor: ReFantazio (2024) | 2 mi [14] | XP de arquétipo + nível | **Mata inimigo fraco no campo**, sem entrar em turno, criado para resolver o grind [15] | "Jogador odeia perder tempo ao morrer": rewind + autosave [16] | Chefes duros mesmo com o grupo matando tudo no campo [15] | — | Grupo de 4 |
| 8 | Octopath Traveler II (2023) | 1 mi em 3,5 meses; série 5 mi [17] | — | Encontro aleatório; correr aumenta, Evasive Maneuvers corta 50% [18] | **Danger Level / nível recomendado** por área: cap. 1 = 5, cap. 2 = 24 [18] | Chefe de capítulo | — | Break/Boost |
| 9 | Like a Dragon: Infinite Wealth (2024) | 1 mi na 1ª semana [19] | — | Luta de rua dá dinheiro no começo; depois o dinheiro vem da ilha Dondoko (passivo) [20] | — | — | **Fonte passiva** separada do combate [20] | Grupo de 4 |
| 10 | Sea of Stars (2023) | (venda não confirmada) | XP pro **grupo inteiro** | **Sem grind por design**; chefe final ~nv 20 só pela história [21] | 22 relics liga/desliga + presets [21] | Chefe com "locks" | — | Grupo de 3 |

Fontes da tabela:
[1] https://vgsales.fandom.com/wiki/Best-selling_role-playing_games ·
[2] https://www.gamesradar.com/turns-out-pokemon-scarlet-and-violet-do-have-level-scaling-but-not-for-you · https://gamerant.com/pokemon-scarlet-and-violet-auto-battles-better-than-exp-share-pros-cons/ · https://attackofthefanboy.com/guides/can-you-disable-the-exp-share-in-pokemon-scarlet-and-violet/ ·
[3] https://gamesradar.com/games/baldur-s-gate/baldurs-gate-3-has-sold-over-23m-copies-and-made-around-usd1-2b-so-far-analyst-claims-but-only-1-percent-of-players-have-crossed-the-500-hour-mark-in-playtime · https://respawn.outlookindia.com/gaming/gaming-news/baldurs-gate-3-hits-20-million-sales-as-larian-details-divinity · https://gamesradar.com/baldurs-gate-3-has-overtaken-zelda-tears-of-the-kingdom-to-become-metacritics-top-reviewed-game-of-2023 ·
[4] https://shacknews.com/article/137640/level-cap-bg3 ·
[5] https://www.notebookcheck.net/Sega-confirms-Persona-5-Royal-pushes-series-past-13-million-copies-sold-as-franchise-sales-surpass-23M.1157144.0.html ·
[6] https://gamerant.com/persona-5-royal-best-ways-get-exp-fast-farm-level-up/ · https://pushsquare.com/guides/persona-5-difficulty-settings-what-does-the-difficulty-level-change · https://steamcommunity.com/app/1687950/discussions/0/3470612993469412668 ·
[7] https://dragon-quest.org/wiki/Draconian_Quest ·
[8] https://www.gematsu.com/2026/04/clair-obscur-expedition-33-sales-top-eight-million ·
[9] https://game8.co/articles/latest/clair-obscur-expedition-33-title-of-highest-rated-game-of-2025-draws-praise-from-bg3s-publishing-director ·
[10] https://www.gamepressure.com/clair-obscur-expedition-33/difficulty-levels/z011950 · https://www.destructoid.com/best-places-for-xp-farming-in-clair-obscur-expedition-33 ·
[11] https://www.pcgamer.com/games/rpg/clair-obscur-expedition-33-makes-its-story-mode-even-easier-or-if-you-feel-like-a-true-sicko-enough-optional-modifiers-to-make-killing-superboss-simon-take-over-2-8-actual-years/ ·
[12] https://www.pocketgamer.biz/news/83906/honkai-star-rail-zooms-beyond-1-billion-by-first-anniversary/ ·
[13] https://www.icy-veins.com/honkai-star-rail/trailblaze-power · https://pcgamer.com/honkai-star-rail-trailblaze-exp-farm ·
[14] https://www.pushsquare.com/news/2025/06/atlus-jrpg-metaphor-refantazio-tags-on-1-million-sales-since-launch ·
[15] https://www.gamesradar.com/games/jrpg/metaphor-refantazio-wanted-to-fix-the-jrpg-grinding-problem-but-atlus-went-too-far-at-one-point-and-accidentally-broke-the-whole-combat-system · https://gamingbolt.com/metaphor-refantazio-battle-system-allows-for-defeating-weaker-enemies-immediately/amp ·
[16] https://www.pcgamer.com/games/rpg/todays-rpg-fans-are-very-sensitive-to-feeling-like-they-wasted-time-when-they-die-says-metaphor-refantazio-battle-planner-but-atlus-still-made-combat-hard-anyway ·
[17] https://gamedeveloper.com/business/-i-octopath-traveler-ii-i-has-sold-1-million-copies-in-3-5-months · https://www.nintendolife.com/news/2024/12/the-hd-2d-series-octopath-traveler-hits-another-sales-milestone ·
[18] https://game8.co/games/Octopath-Traveler-2/archives/404769 · https://finalweapon.net/2023/02/26/octopath-traveler-ii-encounter-rates-explained ·
[19] https://www.gematsu.com/2024/02/like-a-dragon-infinite-wealth-sales-top-one-million ·
[20] https://www.pcgamer.com/dondoko-island-guide-like-a-dragon-infinite-wealth ·
[21] https://mobilesyrup.com/2023/09/11/sea-of-stars-level-design-sabotage-studio-thierry-boulanger-interview/ · https://seaofstars.fandom.com/wiki/Difficulty_Presets

Fora do top 10, mas citado: **Darkest Dungeon II** troca a vila por progressão de "Candles of Hope" no Altar, e as relações entre heróis ficam por run. [FONTE: https://darkestdungeon.wiki.gg/wiki/Altar_of_Hope] [FONTE: https://store.epicgames.com/news/darkest-dungeon-2s-metagame-reboot-was-expected-and-necessary]

### Padrões que se repetem no top 10 [OPINIÃO sobre os dados acima]
1. **Luta fraca tem que ser rápida ou valer pouco, nunca as duas coisas lenta e mal paga.** P5R e Metaphor matam o fraco no campo; DQXI corta o XP do fraco; HSR passa o farm pro automático.
2. **Chefe/portão com nível fixo e nível recomendado à vista:** Pokémon SV, Octopath II, P5R.
3. **XP para o grupo todo / Exp. Share:** Pokémon e Sea of Stars. O risco documentado é sobrenivelar (SV).
4. **Dificuldade trocável e sem castigo de tempo:** E33 troca fora da luta; Metaphor tem rewind; Sea of Stars tem relics.
5. **Farm limitado:** teto de nível (BG3 em 12), stamina (HSR) ou progresso por história.
6. **Grana com fonte própria fora do combate:** Dondoko no LaD, Altar no DD2.


## 3. Recomendações para o LDI Gangues [OPINIÃO, com base nos dados acima]

### 3.1 Alvo de lutas por nível

| Faixa | Lutas por nível (luta de história) | Lutas por nível (Rinha) | Tempo por bairro |
|---|---|---|---|
| Pista (1–20) | 4–6 | 10–12 | 60–90 min |
| Feira/Baixada (20–46) | 5–7 | 10–14 | 90–120 min |
| Vila → Laje (46–99) | 6–8 | 12–15 | 120–150 min |

Regra: **Rinha ≈ 2× mais lenta que luta justa, nunca 4×.** Hoje no fim do jogo a Rinha passa de 50 lutas por nível (piso 5 contra custo de 400+).

### 3.2 Fórmula de XP sugerida (proporcional, estilo Pokémon Gen V)

`AP_inimigo = round(B(bairro) × f(delta))`, com `B` escalando junto com o custo do nível. Sugestão: `B = 10 + 0,5 × ficha_do_chefe_do_bairro` (Pista ≈ 25, Laje ≈ 60). Com isso, uma luta justa vale ~1/5 de nível em qualquer faixa.

`f(delta)` contínuo (sem degraus), com teto e piso:
- `f = clamp(1 + 0,12 × delta, 0,3, 2,5)`
- Exemplos: delta −8 → 0,3 · −4 → 0,52 · 0 → 1 · +3 → 1,36 · +5 → 1,6 · +10 → 2,2.

Exemplo na Pista (B=25), com ficha 15 contra inimigo de ficha 11 (delta −4): 13 AP. Contra 15: 25. Contra 18: 34. Hoje esses valores seriam 6 / 10 / 30. Hoje o salto de 10 para 30 em delta +1 é um degrau brusco que incentiva lutar só um pouco acima.

Divisão entre quem lutou: manter. Mas **trocar o `× tamanhoTime` da penalidade por uma fração do total**, porque a penalidade não deve depender do tamanho do time.

### 3.3 Chefes e pontos
- Manter o orçamento **fixo** do chefe como portão (igual ginásio). Alvo: o chefe exige o teto da Rinha + equipamento médio, com taxa de vitória de **~60–70%** na 1ª tentativa de um jogador que fez a história sem farmar extra. Medir com o bot (5 seguidas).
- Pontos de história: **ficha do jogador esperado +1 a +3**, não +3 fixo sobre o ponto anterior sem olhar o ganho real. Mostrar o "nível recomendado" no farol (como o Danger Level do Octopath) já existe e deve continuar.
- Somar o bônus médio de equipamento na ficha do jogador usada na escala (a investigação de 15/09 mostrou que esse é o furo real).

### 3.4 Rinha e Clube
- **Rinha** = grind rápido e seguro, no estilo Bravely Default/Metal Slime. Manter os inimigos fracos e manter o teto, mas garantir AP mínimo **proporcional ao custo do nível** (ex.: 4% do custo do nível por luta). Adicionar o "jackpot" raro: a luta marcada rende ×3 AP.
- **Clube** = válvula da dívida + grana. Está bom sem XP, porque separa as duas economias.

### 3.5 Briga em Multidão
Hoje ela é só outro motor com o mesmo AP. Sugestão: **+25% de AP e +25% de grana** quando ligada, porque é mais arriscada e mais rápida. É o equivalente ao "tá em vantagem/risco" do Darkest Dungeon. Também reduz a fricção de ligar.

### 3.6 Fixo vs proporcional
- **XP proporcional** (pela diferença de nível) nas lutas repetíveis: Rinha e rua.
- **XP fixo e generoso** nos marcos: 1ª vitória de treta (já é ×3, manter) e chefe (×5).
- Mantém o grind curto e o progresso pela história sentido.

### 3.7 Economia
- Regra: **1 luta paga ≥ 1/3 de um descanso**. Na Pista hoje é 10 contra 30, ok. Manter essa razão em todos os bairros (descanso ≈ 3 × base).
- A loja inteira deve custar ~1 a 1,5 passada pelo bairro (história + ~20 lutas de rua). Conferir com o bot quanto de grana sobra ao chegar no chefe.
- Uniformizar o `apMult` (ou subir de forma monotônica) para não ter bairro "lento" no meio do jogo.

### 3.8 Ajustes vindos do top 10 [OPINIÃO baseada na §2B]
- **Rinha = luta fraca rápida.** Inimigo 5+ abaixo deveria ser resolvido direto (vitória instantânea ou automática em ×4), como o insta-kill do P5R e do Metaphor. Pagar pouco por ela só é aceitável se ela também for curta. Esse é o maior ganho de diversão com menos mudança.
- **Piso de XP do fraco:** o DQXI chega a dar 0 no modo difícil; o modo padrão dele e o Pokémon Gen V dão pouco. Usar piso 0,3–0,5 está alinhado. Não zerar no modo normal.
- **Exp. Share/banco:** manter 0,5 pro banco (igual à Gen VI). O alerta do SV é o sobrenivelamento, e quem segura isso é o teto da Rinha que já existe.
- **Chefe:** fixo + nível recomendado no farol + derrota sem perder tempo. O jogo já leva pra birosca. Considerar "tentar de novo" direto, como o rewind do Metaphor.
- **Grana:** uma fonte passiva ou fora da porrada (Clube/Banca já são isso) segura a economia sem obrigar a farmar luta. Isso confirma o desenho atual.
