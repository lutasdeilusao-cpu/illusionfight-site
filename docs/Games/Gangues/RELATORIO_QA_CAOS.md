# QA de caos — LDI Gangues

O bot joga Pista → Feira → Baixada do zero, em 15% dos ciclos faz algo inesperado (F5, sem internet, teclado amassado, cliques/mouse aleatórios, redimensionar, aba no fundo, voltar do navegador) e confere o save depois de cada ação. Ferramentas: `bot-gangues/caos.mjs`, `bot-gangues/tres_caos.sh`. Métricas: `bot-gangues/out/BALANCEAMENTO_MEDIDO.md`.

## Rodada 1 (02–03/12/2026, XP antigo) — os 3 mundos vencidos

| Mundo | Tempo ativo | Lutas | Rinha | Lutas de Rinha por nível | Resultado |
|---|---|---|---|---|---|
| Pista | ~460 min | 972 | 721 (AP 3 por lutador) | 11 → 40 subindo | Carvão vencido; Clube vencido (dívida 24.400 → 0) |
| Feira | ~47 min | 34 | 3 | — | Cobrador vencido |
| Baixada | ~120 min | 199 | 190 (52% de derrota, −31 de grana por luta) | ~30 | Fura-Bucho vencido |

Métricas arquivadas em `bot-gangues/out/metricas_rodada_0303_xp_antigo/`.

### Bugs do jogo achados e corrigidos (todos no ar)

| Versão | Bug | Correção |
|---|---|---|
| 10.484.3 | Vitória sobre o chefe gravava com 0,8 s de atraso: fechar o app logo depois perdia o chefe (a Feira ficava trancada) | Chefe e domínio do bairro gravam na hora; gravação pendente sai com `keepalive` ao fechar/esconder a aba |
| 10.484.4 | Com ação contínua (farm, luta) o save **nunca** gravava; voltar do navegador perdia o progresso | Espera máxima de 2 s entre ações; grava ao sair do jogo pela navegação do site |
| 10.484.5 | Clube da Luta sorteava o inimigo dentro do `find` → bando com lutador faltando ou vazio → tela "Nenhuma quebrada selecionada" sem saída | Sorteio 1 vez por lutador; se não montar, volta pro bairro. O Clube estava **mais fácil** do que o desenhado |
| 10.484.6 | Revanche contra o chefe com o bairro não dominado no save deixava o próximo mundo trancado pra sempre | Qualquer vitória sobre o chefe garante o domínio |

### Balanceamento aplicado (10.485.0)

**XP pela curva do nível** (PROPOSTA_REBALANCEAMENTO.md §3) no lugar do XP fixo por inimigo:

| Situação | Lutas por nível antes | Agora |
|---|---|---|
| Pista nível 10, Rinha | 22 | 11 |
| Pista nível 10, luta justa | 11 | 5,5 |
| Feira nível 28, 2 inimigos um pouco mais fracos | 48 | 8,7 |
| Baixada nível 40, Rinha | 82 | 11 |
| Baixada nível 40, história (mais forte) | 13,7 | 4 |

Mantido de propósito: a espiral de dívida do agiota e o "ajeite" (design: uma vitória no Clube quita tudo).

### Coisas de outra sessão que o QA esbarrou (não estão no ar)

- **LDI Controller** (botão "Celular como controle"): o `Tab` da luta cai nele e o `Enter` abre o QR no meio da briga; a janela não tem `role="dialog"` nem fecha com `Esc`. O bot fecha sozinho; vale corrigir no componente.

## Rodada 2 (03/12/2026, XP novo) — os 3 mundos vencidos

| Mundo | Rodada 1 (XP antigo) | Rodada 2 (XP novo) | Meta |
|---|---|---|---|
| Pista | ~460 min · 972 lutas · Rinha 11→40 lutas/nível | **58 min** · 230 lutas · Rinha ~10 lutas/nível | 60–90 min ✅ |
| Feira | ~47 min | **46 min** | 90–150 ✅ (rápida) |
| Baixada | ~120 min | 288 min de jogo ativo (último trecho, já corrigido: 159 min) | 90–150 ⚠️ |

A Baixada ficou longa por defeitos que esta rodada achou e corrigiu no meio (a rodada 3 mede limpo):

| Versão | O que estava errado | Correção |
|---|---|---|
| 10.486.3 | Com o XP novo a tropa chega da Feira no nível ~31, o 1º folgado pede 34 e a Rinha do Trilho só abria depois dele → sem farm no bairro (o bot ficou em laço) | Rinha do Trilho aberta desde a chegada |
| 10.486.5 | Tropa toda caída: a birosca oferecia o "Descansar" comum, que cobrava e não curava ninguém | Só aparece com alguém de pé |
| 10.486.7 | Recruta vinha no nível do bairro "atual" (recrutar na Pista depois da Feira dava um lutador fraco) e dava pra seguir sem recrutar | Nível **fixo** pelo mundo que abriu a vaga (Pista 21, Feira 26, Baixada 38…) e o jogo não entra em bairro com vaga aberta |
| bot | O bot não achava o botão novo de recrutar: jogou tudo com **2 lutadores** em vez de 4 (Rinha da Baixada com 64% de derrota) | Recruta pelo `.gang-roster-carousel__recrutar`; com 4: 70% de vitória |
| bot | Com dívida ia pro Clube com a tropa caída | Cura antes; perdeu, farma 1 nível e volta (dívida grande é design) |

Métricas arquivadas em `bot-gangues/out/metricas_rodada_0303_xp_novo/`.

## Rodada 3 (03/12/2026 15:52 → 18:45, tudo junto: XP novo + recrutamento + correções) — os 3 mundos vencidos

| Mundo | Rodada 2 | Rodada 3 | Lutas | Derrotas | Nível | Meta |
|---|---|---|---|---|---|---|
| Pista | 58 min | **63 min** | 224 | 0 | 1 → 24 | 60–90 ✅ |
| Feira | 46 min | **45 min** | 57 | 9 | 24 → 35 | 90–150 (rápida) |
| Baixada | 288 min | **65 min** | 84 | 11 | 34 → 45 | 90–150 (rápida) |

- **3 mundos em ~2h55** de jogo do zero, com caos (F5, sem internet, cliques aleatórios…) em 15% dos ciclos e nenhum progresso perdido.
- **Recrutamento obrigatório funcionou:** a tropa foi 2 → 3 (pós-Carvão) → 4 (pós-Cobrador); o jogo não deixou seguir com vaga aberta.
- **Rinha ~10 lutas por nível** em todos os mundos (a curva da Pista ficou lisa de 1 a 24).
- A Baixada caiu de 288 → 65 min com a Rinha do Trilho aberta, o Descansar corrigido e a tropa completa.
- Feira e Baixada ficaram abaixo da meta, mas o Isaias aprovou o ritmo dos 3 primeiros mundos (03/12): não mexer agora.
- Os avisos de "bug" desta rodada (10/74/49) são quase todos do próprio caos (tela sem saída momentânea depois de F5/sem internet, recuperada sozinho); nenhum perdeu save.

Métricas arquivadas em `bot-gangues/out/metricas_rodada_0303_r3_completa/`.

## Vila (mundo 4) — 03/12/2026 19:20 → 22:15, Ferrugem vencido

Continuando do save pós-Baixada (tropa de 5: o jogo exigiu o recrutamento na entrada).

| Medida | Valor | Meta |
|---|---|---|
| Tempo até o Ferrugem (2ª tentativa) | 144 min | 90–150 ✅ |
| Desses, tempo perdido com o bot preso | ~35 min (lutas "empacadas" de 5 min e a janela "Reputação 300 → Pegar") | — |
| Tempo de jogo limpo estimado | **~110 min** | 90–150 ✅ |
| Lutas | 107 (20 derrotas) | — |
| Nível | 45 → 59 | Ferrugem 59 ✅ |
| Rinha da Laje | 74 lutas, ~7 por nível | ~10–12 ✅ (um pouco mais rápida) |
| Clube | dívida chegou a 9.400 (2 ajeites) e uma vitória quitou tudo | design ✅ |

O bot subiu todos os andares (guarita → portaria → varal → cadeado → andar 1, 2 → trinco → andar 4, 6 → bloco inteiro → goteira → chave mestra → caixa d'água → Ferrugem) sem travar em escada nem elevador.

**Balanceamento:** dentro da meta, nenhum ajuste.

**Problemas achados (nenhum do jogo publicado):**

| Onde | O que | Feito |
|---|---|---|
| LDI Controller (outra sessão, não publicado) | O botão flutuante "📱 Celular como controle" cobre o "Segue na quebrada" do resultado da luta: dá pra ficar preso na tela de vitória | Escondido só no bot; **corrigir no componente antes de publicar** |
| bot | Não sabia apertar "Pegar" no prêmio de reputação | Ensinado |
| bot | Acusava "descanso não curou" quando só havia grana pro Descansar comum (que cura quem está de pé, não o caído) | Agora mede a vida somada da tropa |
| bot | O resumo de métricas só conhecia 3 mundos | Conhece os 7 |

Métricas arquivadas em `bot-gangues/out/metricas_rodada_0303_vila/`.

## Morro (mundo 5) — 03/12/2026 22:25 → 23:43, A Fera vencida

Antes de subir, o bot fez a volta dos avais que abrem os 3 portões da escadaria: recado do Morro (Vila) → pedágio de 600 (Pista) → 3 válvulas (Feira) → 2 Poções de Osso (Baixada). Tudo de primeira. O recrutamento da vaga da Vila foi obrigatório e funcionou (tropa de 6).

| Medida | Valor | Meta |
|---|---|---|
| Tempo ativo do bot | 75 min (3 execuções) | — |
| Desses, bot preso | ~20 min (janela "Reputação 350" e a porta do quintal da Zefa) | — |
| Tempo de jogo limpo estimado | **~55 min** | 90–150 ⚠️ rápido |
| Lutas | 65 (12 derrotas, todas na Rinha) | — |
| Nível | 60 → 69 (A Fera é 72 e caiu no nível 70) | — |
| Rinha do Morro | 49 lutas, ~6–9 por nível | ✅ |
| Clube | dívida de 1.000 (2 ajeites) quitada numa vitória | design ✅ |

**Balanceamento — proposta, não aplicada:** o Morro ficou abaixo da meta, como a Feira e a Baixada (que o Isaias aprovou assim). A Fera caiu 2 níveis abaixo do dela. Se quiser o Morro mais longo, o ajuste seria subir A Fera e a Conta do Morro (não mexe na dívida). A volta dos avais custa bem mais pro jogador do que pro bot (comprar válvula e poção, andar por 3 bairros), então o tempo real tende a ser maior.

**Problemas achados:**

| Onde | O que | Feito |
|---|---|---|
| bot | A janela de prêmio de reputação abre por cima do relatório da luta; o bot clicava no relatório (coberto) por 6 min | Fecha as janelas de cima primeiro |
| bot | Foi direto pro quintal da Zefa (porta fechada até vencer a Conta do Morro) e ficou parado no vão da porta | Ao ficar preso, tenta desgrudar com as setas e, se não andar, registra como bug do jogo. Ao reiniciar, fez a Conta e o chefe na hora. **A investigar:** se o boneco realmente fica preso no vão de uma porta fechada (seria bug do jogo) |
| jogo | Rinha do Morro só abria depois do Cupim | Aberta desde a chegada (v10.487.30) |

Métricas em `bot-gangues/out/metricas_rodada_0303_morro/`.

## Alto (mundo 6) — 04/12/2026 00:55 → 03:32, O Contador vencido

O bot pegou o recado do Alto no Morro e recrutou a vaga nova (elenco de 7; na luta entram no máximo 6, regra do jogo).

| Medida | Valor | Meta |
|---|---|---|
| Tempo ativo do bot | 118 min (7 execuções) | — |
| Desses, travado | ~55 min (os Cinco não abriam, janela "Reputação 500", menu aberto pelo caos, bilhar dessincronizado) | — |
| Tempo de jogo limpo estimado | **~60 min** | 90–150 ⚠️ rápido |
| Lutas | 37 (4 derrotas) | — |
| Nível | 77 → 86 (O Contador é 85) | ✅ |
| Os Cinco | os 5 na porrada (o Contador ganhou +5 de Porrada) | — |
| Jogos do Contador | porrinha ganha de primeira; bilhar ganho depois que o bot passou a ler a mesa | — |
| Clube | dívida de 1.000 quitada numa vitória | design ✅ |

**Balanceamento — proposta, não aplicada:** rápido como Feira, Baixada e Morro (o Isaias aprovou o ritmo). Se quiser mais longo, subir a Roda/Formação Completa e o Contador.

**Problemas achados:**

| Onde | O que | Feito |
|---|---|---|
| **jogo** | **Os Cinco não abriam pra NENHUM jogador**: eles têm retrato (contam como personagem), mas o vigia de colisão só ligava pra quem tinha `enemy`/`revezamento`/… no topo — o botão de interagir nunca acendia e o Alto travava | Vigia usa a mesma regra de personagem — **v10.487.31, no ar** |
| jogo | Rinha do Alto só abria depois da porta de aço | Aberta desde a chegada (v10.487.32) |
| bot/caos | O caos clicou no seletor de idioma e a conta do bot ficou em espanhol (as escolhas do bot são em PT) | Conta de volta pra PT; caos não clica mais em idioma |
| bot | Janela "Reputação 500" ainda prendia (clicava num botão escondido de mesmo nome) | Clica só no visível, Enter de reserva |
| bot | Menu aberto pelo caos travava o andar | Fecha o menu antes de andar |
| bot | Bilhar: a simulação desviava da mesa real (arrasto do mouse) | Lê as bolas no canvas pela cor antes de cada tacada |
| bot | Diálogo de fuga mudou de texto ("Fugir pra rua") | Aprendido |

Métricas em `bot-gangues/out/metricas_rodada_0303_alto/`.

## Laje (mundo 7, o final) — 04/12/2026 08:22 → 09:46, O Retalho vencido — JOGO ZERADO

Antes de subir, o bot pegou o recado da Laje no Alto e cortou na porrada as 6 linhas do Retalho (uma em cada bairro), então o Retalho veio sem bônus. Jogou no Médio: a Laje não abre no Fácil (design: "sobe pro Médio no mínimo").

| Medida | Valor | Meta |
|---|---|---|
| Tempo ativo do bot | ~70 min (linhas ~6 + 51 + 13) | — |
| Desses, travado | ~20 min (bot não via a sala de costura de dentro da birosca) | — |
| Tempo de jogo limpo estimado | **~50 min** | 90–150 ⚠️ rápido — e devia ser o MAIS longo |
| Lutas | ~73 (perdeu 4× a revanche do Fura-Bucho) | — |
| Nível | 86 → 97 (o Retalho é 100) | ✅ |
| Topo | fase 1 (A Costura), fase 2 (A Colcha) e o Retalho, todos de primeira | ⚠️ fácil |
| Clube | perdeu 1 vez (dívida 1.000 → 1.900), depois quitou tudo numa vitória | design ✅ |

**Balanceamento — proposta, não aplicada:** o GDD pede a Laje como o território mais longo e o chefe mais épico do jogo ("três fases de batalha pesada"), mas o bot passou o topo inteiro de primeira em ~3 min. A rua foi a parte dura (Fura-Bucho barrou 4 vezes); da sala de costura pra cima, nada barrou. Sugestão: subir as fases do Retalho (`fase_costura` 340 → ~400, `fase_colcha` 430 → ~520) e o Retalho final, e/ou dar um degrau a mais nas salas 4–6 (Tesoura, Corte Certo, Contador). Cortar as 6 linhas deixou o Retalho sem nenhum bônus — talvez cada linha cortada devesse custar mais.

**Problemas achados:**

| Onde | O que | Feito |
|---|---|---|
| jogo | nenhum bug do jogo na Laje | — |
| bot | Ficava em vai-e-vem entre mapa e modos: escolhia sempre Fácil, e a Laje bloqueia o Fácil (design) | Na Laje escolhe Médio |
| bot | Decidia o próximo passo dentro da birosca e não via a porta da sala de costura → pulava as 6 salas e farmava pro chefe | De dentro de um interior, pergunta à rua se a porta abre |
| bot | Tela final "Marélia não se costura" contou como "tela sem saída" | Falso alarme: é o fim do jogo, funciona |
| caos | "Descanso não curou" com 78 de grana (a cura com caído custa 180) | Falso alarme: faltou grana |

Métricas em `bot-gangues/out/metricas_rodada_0304_laje/`.

## Laje rebalanceada — 04/12/2026 15:26 → 22:30, O Retalho vencido (NÃO PUBLICADO)

Tempo da rinha não conta: ela upa sozinha enquanto o jogador está fora (decisão do Isaias).

| Medida | Laje antiga | Laje nova |
|---|---|---|
| Rua até o topo, sem rinha | ~45 min | **~93 min** (137 min total, 44 de rinha) |
| Topo (3 fases) | ~3 min, tudo de primeira | ~10 min: Costura e Colcha de primeira, Retalho na 2ª |
| Total de gameplay | **~50 min** | **~105 min** ✅ (meta 90–150) |
| Derrotas na rua | 4 (Fura-Bucho) | 1 Fura-Bucho, 1 Tesoura, 1 Corte Certo, 2 Contador |

**Números finais (aplicados, não publicados):** Tesoura 97, Corte Certo 98, revanche do Contador 98, fase_costura 640 (Retalho 24%), fase_colcha 600 (25%), chefe da Laje 270 × 0,40, nível recomendado 99, bônus base do Retalho +2 Porrada/Couro (+1 por linha que sobrou), a **costura** dele (levanta capanga a cada 3 rodadas), **topo sem volta** e o **segundo fôlego**: vencer uma fase devolve 50% do PV de cada um.

**O que o QA mostrou:**
- Sem grana o jogador entra em espiral (dívida 13.000, luta sem curar, Fura-Bucho barra 6×). Com grana (jogador esperto farma na Pista) a rua anda. Pensar em mais grana na própria Laje.
- Sem cura entre as fases, o topo era impossível até no nível 105 (Retalho 0/6). Com o segundo fôlego: Costura e Colcha sempre, Retalho caiu.
- A loja da Laje não vendeu poção ao bot (só equipamento) — conferir.

**Bot:** agora se prepara como jogador (reabastece até 20 poções HP/PM, não vende consumível de luta, vai à loja e se equipa antes do topo); roda leve (nice 19, zoom 1×, sem captura contínua).
