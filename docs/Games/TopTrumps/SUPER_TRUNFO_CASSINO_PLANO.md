# Super Trunfo LDI: plano "Mesa das Ilusões" (cassino, fichas, packs, visual)

> Quando ler: antes de mexer em economia, aposta, packs, slot ou visual do Super Trunfo novo.
> Atualizado: 2026-12-09 · Status: **APROVADO pelo Isaias (09/12), em produção**. Alvos: portal (web), celular e **Nintendo Switch**.
> Base: estudos do Gemini Neon e do Codex (`webshard_refs/supertrunfo/retomada/`), estudo visual do Opus (Lendas/Tama/Jack) e feedback do Isaias jogando a v10.487.148.

## 0. Pedido do Isaias (09/12)
"Melhorou muito, mas ainda não é a versão final": clima de cassino e empolgação, VFX, SFX, slot maior e mais bonita, textos melhores, fichas e aposta, depósito diário (moeda que NÃO é dinheiro), packs de cartas aleatórias comprados com fichas no lugar de "ganha carta após X jogadas". Visual no nível de Lendas, Tama e Jack, sem copiar layout.

## 0b. É um JOGO, produto de arte final (Isaias, 09/12)
- **Estrutura de jogo:** tela inicial (logo + cena, "aperte qualquer botão") → **menu principal** (Iniciar jogo, Coleção, Loja de packs, Como jogar, Opções, Créditos; "Sair" só na web, nunca no Switch) → **3 slots de save** (cada slot com saldo de fichas, coleção, progresso e data; Continuar / Novo / Apagar com confirmação) → mesa.
- **Quatro entradas em todas as telas:** toque, mouse, teclado e gamepad (A confirma, B volta; no Switch só ícones de botão do Switch, nunca dica de teclado).
- **Tudo é arte gerada** (fundos, molduras, botões, placas, ícones, fichas, VFX). CSS só posiciona e anima. Nada de caixa/borda CSS como acabamento.
- **Switch:** só horizontal → o layout **horizontal** é cidadão de primeira classe (não só "PC ≥900px"); sem links, sem opção de vídeo, créditos obrigatórios. Save em slots já pensando no port (save versionado com migração).
- **Cartas:** além das 30 da T1, entram as cartas planejadas pro ano (`docs/Games/TOP_TRUMPS_CARTAS.md`, 76, e `TopTrumps/SEASON1_30_CARDS.md`), sem personagem duplicado, **balanceadas no sistema atual** (9 atributos em faixa, mesmo orçamento por raridade das 30 iniciais). Todas entram nos packs desde já; cada carta nova precisa de retrato (ficha oficial em `Artes/Personagens/` primeiro).

## 1. Decisão que só o Isaias pode tomar: packs aleatórios × ECA Digital
- Lei 15.211/2025 (ECA Digital), em vigor desde 17/03/2026, art. 20: proíbe **caixa de recompensa** em jogo dirigido a menores de 18 ou de acesso provável por eles. Definição (art. 2º): item aleatório adquirido **"mediante pagamento"**.
- Ficha nossa nunca é vendida → leitura favorável: não há pagamento. Codex aponta que a orientação oficial do governo inclui moeda do próprio jogo → leitura conservadora: pack aleatório = loot box. O MJSP já pediu à ANPD pra fiscalizar jogos com caixas de recompensa sem verificação de idade.
- Também pesa no lançamento Switch (jun/2027): aposta simulada + item aleatório sobem a classificação (PEGI/IARC 16–18).
- **Decisão do Isaias (09/12):** a lei trata de item aleatório adquirido mediante pagamento (compra); ficha ganha dentro do jogo, nunca vendida, fica fora. **Packs aleatórios liberados**, com estas condições pra continuar fora da lei:
  - ficha **nunca** é vendida nem dada por dinheiro de forma indireta: **nada de bônus de ficha por assinatura** (removido da §3), anúncio pago ou pacote promocional;
  - probabilidades e garantia sempre à mostra antes de abrir o pack (exigência Apple/Google mesmo sem dinheiro).
- Em todas: **nunca** vender ficha por dinheiro, nada de saque/troca entre jogadores, nada de cifrão, nunca "quase-acerto" fabricado (a roleta só mostra o que saiu de verdade), sem mensagem do tipo "recupere suas perdas".

## 2. Economia (números iniciais, ajustáveis)
- **Fichas LDI**, moeda só do Super Trunfo. **Depósito diário: 300** no 1º acesso do dia (horário de Brasília). Sequência de 7 dias: 300→350→400→450→500→600→800.
- **Resgate da Casa:** saldo < 25 → +100 grátis (até 2×/dia). Ninguém fica travado.
- **Aposta por turno** (cada turno tem 3 desafios), feita depois de ver os desafios e escolher a carta: atalhos 25 / 50 / 100 / 250 (máx. 500 ou 50% do saldo). A IA cobre 1:1. Vence o turno = leva o pote (2×). **Limpo 3×0 = +25%**. **Jackpot** (acertar o alvo exato ou vencer com folga ≥ 30) = +50% da aposta. Empate no pedra-papel-tesoura = pote normal.
- Modo **Treino** sem aposta, ilimitado.
- **Packs:** Pack Rua 400 fichas (3 cartas) e Pack Clube 1.000 (5 cartas, 1 rara garantida). Repetida vira ficha (comum 60, elite 180, evento 450). Chances à mostra (Rua 78/19/3%, Clube com 5ª carta rara) + garantia de Evento a cada 10 packs sem Evento.
- Simulação (Neon): casual ganha ~4.150 fichas/semana (≈4 Packs Clube), intenso ~7.000. A conferir com dados reais depois do lançamento.

## 2b. Mesas e campeonatos (Isaias, 09/12): a mesma partida, regras diferentes
Ideia: como os campeonatos com limite de nível dos jogos de monstrinho e as mesas de pôquer (cada mesa tem entrada mínima e público). Reaproveita o mesmo jogo de várias formas e dá progressão.

**Nível da carta (1–100):** calculado do orçamento (soma dos pontos médios das 9 faixas, normalizada entre a carta mais fraca e a mais forte do baralho inteiro). Aparece na carta e na coleção. Deck da mesa = 5 cartas escolhidas da coleção do slot.

**Teto de nível / nivelamento (Isaias, 09/12):** se faltar carta pra montar o deck de uma mesa ou copa, a carta acima do limite NÃO é proibida: ela entra **capada** no nível máximo da mesa (faixas reescaladas pra caber no orçamento daquele nível, mantendo o "jeito" da carta: quem é forte em potência continua mais forte em potência). Também dá pra **realinhar** o número de cartas por deck da mesa (ex.: 3 em vez de 5) pra caber com coleção pequena. A carta mostra o selo "nivelada" com o nível original riscado. Desenho detalhado: Neon (prioridade) + Codex (script de balanço).

**Mesas (partida avulsa, a qualquer hora):**
| Mesa | Regra do deck | Entrada (aposta mín.–máx. por turno) | Libera |
|---|---|---|---|
| Mesa de Rua | só cartas comuns; soma dos níveis ≤ 200 | 10–50 | desde o início |
| Clube | até elite; nenhuma carta acima do nível 70 | 50–250 | 1.000 fichas ganhas no total |
| Salão Neon | qualquer carta; soma ≤ 400 | 100–500 | ter 20 cartas |
| Mesa Alta | sem limite | 500–2.000 | ter 1 carta evento |

**Campeonatos (torneio eliminatório contra IAs com nome e deck próprio, 8 lugares, 3 rodadas):** taxa de inscrição vira o prêmio (pote do torneio) + bônus da casa; 1º leva 60%, 2º 25%, semifinalistas 7,5% cada. Regras temáticas, girando por semana:
- **Copa Nível 50:** toda carta ≤ nível 50.
- **Copa Livre:** nível 1–100.
- **Copa Canônica:** só cartas da linha Canônica. **Copa Legends:** só Legends.
- **Copa Elemental:** só um elemento (fogo, água...) sorteado na semana.
- **Copa da Banda:** só Kim, Jack e Nina (todas as roupas).
- **Copa Ancestral:** só a tribo de 1450 e as lendas.
- **Desafio do Campeão:** 1 contra 1 contra um chefe (ex.: Thunderbolt, David Kronos) com deck fixo; prêmio = carta garantida de um pack especial.
Vencer copas dá **troféus** (vitrine na Coleção) e libera mesas maiores; o chefe vencido vira carta jogável.

**Mesas de 2, 3 e 4 jogadores (Isaias, 09/12):** toda mesa e copa pode ser 1×1, de 3 ou de 4 lugares.
- Os lugares vazios são IAs (offline); depois, as mesmas mesas recebem jogadores de verdade (online, com o lobby que já existe no multiplayer antigo) e o celular como controle (LDI Controller) pra jogar junto no mesmo PC/TV/Switch.
- Regra com mais de 2: em cada desafio todos giram a máquina; vence quem fizer o melhor número pelo desafio (empate entre os melhores = pedra-papel-tesoura só entre eles). Quem vencer mais desafios no turno leva o pote do turno; empate de desafios divide o pote.
- Pote = soma das apostas de todos. Aposta mínima da mesa vale pra todo mundo.
- Tela: celular mostra só a sua máquina grande + as dos rivais em miniatura no topo; horizontal/Switch mostra 3–4 máquinas lado a lado (o jogador destacado embaixo/centro).
- Custo extra: +2–3 dias (resolução N jogadores, layout de 3–4 máquinas, IAs na mesa); online fica pra depois do offline aprovado.

**Regras de segurança (iguais às do §1):** fichas nunca compradas com dinheiro; entrada sempre em fichas do jogo; com saldo zerado, Resgate da Casa e a Mesa de Rua com entrada mínima garantem que dá pra voltar a jogar.

**Arte nova:** placa/moldura de cada mesa (4) e emblema de cada copa (8), troféus (3: ouro/prata/bronze), chaveamento do torneio (1 moldura), retratos dos rivais de IA (reusam as cartas).
**Código:** +3–4 dias (seleção de deck com validação, nível da carta, chaveamento, IAs com deck e personalidade, rotação semanal).
**Etapa:** entra como etapa 4b, depois da loja de packs (precisa de coleção pra montar deck).

## 3. Servidor (anti-trapaça)
- Saldo e sorteios **só no Supabase** (RPC `SECURITY DEFINER` com `auth.uid()`); o cliente nunca grava saldo.
- Tabelas: `tt_carteira` (saldo, último depósito, sequência, resgates, contador de garantia), `tt_extrato` (cada movimento, com id único pra não pagar duas vezes), `tt_partidas_aposta` (aposta, estado, pagamento), `tt_packs_abertos`.
- RPCs: depositar_diario, resgate, apostar_turno, fechar_turno, comprar_pack. `maybeSingle()` sempre (corrigir o `single()` em `deckPersistence.js`).
- **Migração:** cartas que cada um já tem ficam; conta antiga ganha +500 de boas-vindas; "carta por X jogadas" (`useTopTrumpsRewards`) desligado; ranking mantido (+ aba "Maiores bancas" opcional).

## 4. Visual (o que Lendas/Tama/Jack têm e o Super Trunfo não)
- **Tela de título:** logo do Super Trunfo em arte + cena-chave (mesa do cassino LDI, crupiê/rival, luzes), "aperte qualquer botão".
- **Fonte com identidade:** display art-déco (Google Fonts, licença OFL) em títulos, números e fichas.
- **Menos texto:** desafios viram **placas em arte com ícone + número**; regras vão pro tutorial com Pular.
- **Tudo em moldura de arte:** placas dos 3 desafios, histórico, explicação, painel de aposta, saldo, pote. Corrigir a faixa preta atrás do COMEÇAR.
- **Slot protagonista:** celular 390×844: na fase de giro, as 2 máquinas ocupam ~75% da tela (≈350 px de largura cada, dígitos 45% maiores); PC: 2 máquinas de 420–440 px lado a lado com o pote entre elas. **Corrigir a janela do rolo: hoje mostra ~1 dígito, o plano pede 3 (em cima, centro, embaixo).** Alavanca animada, lâmpadas correndo.
- **Texto novo (curto, com emoção, PT/EN/ES):** "Começar"→"À mesa!", "Confirmar carta"→"Baixar carta", "Jogar"→"Puxar a alavanca!", "Ver resultado"→"Conferir", "Você venceu a partida!"→"A mesa é sua!", "A IA venceu"→"A banca levou.", "Turno empatado"→"Tudo igual! Resolve na mão!", explicações no formato "{quem} levou! 74 contra 61".

## 5. Efeitos (VFX + SFX por momento)
| Momento | VFX | SFX |
|---|---|---|
| Entrar na mesa | luz âmbar acende, fumaça leve | ambiente de clube baixo |
| Embaralhar / distribuir | baralho vibra, cartas em arco | riffle + whoosh subindo de tom |
| Aposta | fichas voam pro pote, pilha da IA desliza | clack cerâmico, impacto grave |
| Alavanca / giro | alavanca baixa, lâmpadas correm, blur nos rolos | engate mecânico, catraca |
| Trava de cada rolo | overshoot + faísca | CLUNK, tom sobe a cada rolo |
| Vitória do desafio | gabinete dourado + explosão | 3 notas ascendentes |
| Jackpot / 3×0 | tremor 4 px, flash dourado, chuva de faíscas | fanfarra curta |
| Derrota | gabinete apaga, pote vai pra IA | baque seco curto |
| Pack | rasgar saquinho, feixe na cor da raridade, carta vira em 3D, repetida vira fichas | papel rasgando, riser, acorde no raro |
- Som: pacotes grátis com licença conferida (Kenney CC0) + ElevenLabs SFX quando faltar; mudo e `prefers-reduced-motion` respeitados; Pular sempre.

## 6. Arte nova (pela automação do ChatGPT, tudo transparente salvo indicação)
| Peça | Qtd |
|---|---|
| Logo Super Trunfo + cena de título (opaca, celular e PC) | 3 |
| Gabinete v2 maior + alavanca separada + lâmpadas acesas + vidro da janela | 4 |
| Feltro/mesa PC (opaco) | 1 |
| Placas de desafio (ícone por tipo: maior, menor, alvo, par/ímpar, soma, etc.) | ~12 ícones + 1 placa |
| Painéis em moldura (histórico, explicação, aposta, saldo, pote) | 5 |
| Fichas (25/50/100/250/500) + bandeja | 6 |
| Saquinhos Pack Rua/Clube (fechado e rasgado) | 4 |
| VFX em grade 4×2 (faísca, jackpot, derrota, embaralhar, rasgo de pack, repetida→ficha) | 6 |
| Moldura de foco em arte | 1 |
| **Total** | **~43 gerações** (~1 a 1,5 dia de automação) |

## 7. Etapas (cada uma testável por você antes da próxima)
1. **Visual + slot + juice + textos** (3–4 dias de código): título, placas, slot grande com 3 dígitos, VFX/SFX, textos novos, faixa preta. *Você testa a emoção da partida, sem fichas ainda.*
2. **Carteira** (2–3 dias): Supabase, saldo na tela, depósito diário com sequência, resgate. *Você entra, ganha fichas, recarrega e o saldo continua.*
3. **Aposta na mesa** (3 dias): aposta por turno, pote, bônus limpo/jackpot, modo Treino. *Você aposta e perde/ganha de verdade.*
4. **Loja e packs** (3–4 dias): vitrine, abertura com animação, repetida→ficha. *Ciclo completo jogar → apostar → comprar.*
5. **Migração + QA final** (1,5–2 dias): desligar o sistema antigo, +500 pra contas antigas, prints 360→1366 + texto 130% + toque/mouse/teclado/gamepad.
- **Total:** 13–20 dias-dev (Neon estima 13, Codex 15–20; planejar pelo maior). Código pelo Gemini Neon, revisão e publicação pelo Opus, arte pela automação.

## §8 Jogo final: conteúdo completo (pedido do Isaias, 10/12/2026)

Tudo com arte própria (nada de tela só de texto). Cada área tem ambiente, mesa e desafiantes próprios.

- **Entrada do cassino:** fachada + porta; a **NeoGuide** (de gala) recebe o jogador, guia pelo mapa e é o tutorial de cada mecânica (fala em balão, botão Pular).
- **Mesas** (Rua, Clube, Salão Neon, Mesa Alta): ambiente, feltro e desafiantes diferentes; entrada mínima e teto de nível (§2b).
- **Campeonatos (copas do §2b):** arena própria, troféu próprio, chave de desafiantes temática; troféu fica na Sala de Troféus da coleção.
- **Torres de desafio (estilo MK), 3 torres:**
  1. **Torre da Rua** — 6 andares, desafiantes do Beco/Garagem/Boate, teto Nv 45, deck 3.
  2. **Torre de Gala** — 8 andares, desafiantes de gala dos salões, teto Nv 70, deck 5.
  3. **Torre do Kronos** — 10 andares, último andar David Kronos; sem teto, deck 5, modificadores por andar (ex.: só desafios "menor vence", faixa dobrada).
  Tela da torre: coluna vertical com os retratos dos desafiantes de baixo pra cima, o jogador sobe a cada vitória; derrota = recomeça o andar pagando a entrada de novo. Recompensa por andar (fichas) + prêmio do topo (pack especial + troféu da torre). Progresso salvo por torre.
- **Ganho de fichas:** passivo = **mesada** (depósito diário §2 + rendimento do "Cofre" que acumula fichas por hora até um teto e é coletado ao entrar; aumenta com o nível do jogador); ativo = apostas, prêmio de mesa, andares de torre, copas, repetidas, conquistas. Nunca vender ficha por dinheiro real.

## §9 Visão do Isaias (11/12/2026): apresentação, diálogos e dopamina

**Plataformas e controles:** toque, teclado, mouse e gamepad em toda tela (`useControle.js`). Mobile first (vai pra app), **desktop de verdade** (layout próprio, não celular esticado) e depois port pra **Unity → Nintendo Switch**. Toda tela nasce pensando nos três.

**Abertura (diálogo de videogame):** o **Pajé** aparece em pose e conversa com o jogador; a pose muda a cada fala (retrato grande + balão). Ele convida pra uma **partidinha de Super Trunfo clássico**: te dá 5 cartas, você joga no clássico (escolhe atributo, maior número vence), sem cassino. No fim ele provoca: "mas isso não é divertido… você não gostaria de conhecer o **Cassino do Kronos**? A evolução do Super Trunfo" → convite → **entrada do cassino**.

**No cassino:** mapa com as áreas; a **NeoGuide** guia e é o tutorial.

**Diálogos sempre:** todo desafio abre com cena de diálogo dos personagens (pose + falas) e cena de "próximo desafio"; na mesa, os jogadores comentam durante a partida (falas curtas de `falas-desafiantes.json`), com retratinho e expressão.

**Reações exclusivas:** figurinhas/reações próprias do jogo que pipocam na tela no estilo **conversa de WhatsApp** (balão + figurinha), dos rivais e do jogador.

**Dopamina (jogo matemático de probabilidade com energia de cassino):**
- giro do slot com **expectativa**: desacelera devagarinho no fim, pausa, último dígito cai;
- **explosão** quando os números saem; explosão de vitória (moedas, fichas, confete, tremor) e de derrota (diferente, dramática);
- muito VFX e SFX em tudo (aposta, pack, nível, troféu).

## §10 Coleção, conquistas, ranking, blefe e slot explosivo (Isaias, 11/12/2026)

- **Troféus colecionáveis:** cada copa/torre/evento dá troféu com arte própria; ficam expostos na **Sala de Troféus** (estante art-déco, cada troféu com data e campanha).
- **Álbum de cartas:** páginas por coleção (Banda, Gangues, Xakaxi 1450, Legends…), slot vazio em silhueta pra carta que falta, contador por página, brilho ao completar página (+ prêmio em fichas).
- **Conquistas internas** (sem depender de plataforma; no Switch/Steam mapeiam depois): cada uma dá **fichas**. Tela de controle mostra **liberadas × faltando**, progresso (ex.: 7/10 vitórias), dica das ocultas, e **% de platina**. **Platina** = todas as conquistas → troféu de platina + moldura de perfil.
- **Replay / pós-platina:** desafios de replay (torres com modificador, copas em modo difícil), tudo escolhido pelo usuário: ele controla o que quer rever/rejogar e o que reseta (por slot de save).
- **Ranking de torneios:** ranking por copa e geral (pontos por colocação); local por slot primeiro, online (Supabase) depois.
- **Blefe estilo pôquer:** antes de revelar, cada jogador pode **aumentar a aposta** (raise), **pagar** (call) ou **correr** (fold) usando as regras de probabilidade do Super Trunfo Evolution (faixa do atributo, desafio sorteado). A IA blefa conforme a personalidade do desafiante (Jack blefa muito, Nina quase nunca, Kronos pressiona). Correr perde só o que já apostou.
- **Slot explosivo (padrão slots modernos):** rolos com símbolos grandes, antecipação (desacelera, treme, brilho no último rolo), multiplicadores, explosão de moedas/fichas, tela cheia de efeito na vitória grande, som crescente. Tudo com ficha do jogo — nunca dinheiro real, nunca venda de ficha, probabilidades visíveis (§1).
