# Super Trunfo · Entrega 4

Implementação local na `main`. Site 10.487.162 e Super Trunfo 6.7.6. Sem commit e sem deploy.

## Campanhas

- Torre da Rua com 6 andares, teto 45 e deck de 3. Torre de Gala com 8 andares, teto 70 e deck de 5. Torre do Kronos com 10 andares, deck de 5, sem teto e com regra de desafio que muda por andar. A coluna mostra os desafiantes em ordem crescente de baixo para cima. O slot guarda o andar, o recorde e se há revanche. A entrada é por tentativa, a vitória paga fichas e o topo libera o troféu e um Pack Especial Kronos com uma carta Evento garantida.
- As oito copas do plano têm chave, fundo de arena próprio por nome, deck temático, abertura, final e premiação conduzidas por Nexus Phantasm. A Copa Elemental sorteia o tema por rotação semanal. A chave tem oito participantes em três rodadas. O Desafio do Campeão é um duelo com Kronos. Em cada copa, o ranking local lista as participações por pontos e o geral reúne as copas do slot.
- A primeira vitória em copa libera o modo difícil das copas e as mesas Neon e Alta. A dificuldade pode ser escolhida na inscrição. Depois da platina, o jogador pode entrar pelo acervo e optar por reiniciar uma torre concluída com modificadores, mantendo o recorde e o troféu.

## Mesa e acervo

- Nas mesas com aposta, o blefe ocorre depois da entrada do turno e antes da primeira revelação. Há um aumento por turno, até o limite da mesa e do saldo. A IA usa a chance estimada das suas faixas nos desafios e um perfil por personalidade. Quando alguém corre, o vencedor recebe apenas a parte já comprometida pelo oponente. As falas vieram dos roteiros por desafiante.
- O Cofre credita horas inteiras ao entrar no slot ou no Cofre. A taxa começa em 12 fichas por hora, cresce com o nível calculado a cada três vitórias e tem teto de 24 horas. O depósito diário continua separado no extrato.
- O Álbum agrupa o catálogo por Banda, Xakaxi 1450, Legends e Gangues e aliados. Cada página completa paga 250 fichas uma vez. A Sala de Troféus apresenta a campanha e a data de conquista. As 40 conquistas vieram do JSON de referência, com dicas trilíngues para as ocultas e recompensa automática. A platina inclui troféu e moldura no acervo.
- Os diálogos usam o ambiente de cada fala, com arquivos verticais e horizontais. Os 18 roteiros foram importados. Os 80 rótulos novos ficam em `conteudo/interface.json`, carregado pelo i18n na rota do Confronto. Foram acrescentadas cenas para Nível 50, Canônica e Desafio do Campeão, ausentes do roteiro de copas original. Antes da partida aparecem as cenas de pré-desafio e de revanche. Depois aparecem as cenas de vitória ou derrota.
- O save v4 preserva cartas, fichas, estatísticas, tutoriais e abertura do v3. Na primeira migração, o relógio do Cofre parte da última gravação do save anterior. Conquistas cumulativas baseadas nas cartas e vitórias usam os totais já existentes. Eventos sem histórico completo começam a contar a partir da migração.

## Arte e verificação

- Os prompts da Etapa 4 foram inventariados em [ARTE_ESPERADA](ARTE_ESPERADA.md). A busca por nome não encontrou fontes de torres, arenas, troféus, acervo e fundos de conversa na pasta de artes do Super Trunfo. As telas usam os retratos disponíveis e fundos de reserva.
- `nice -n 19 npm run build` passou com pré-renderização. O Vite manteve o aviso de chunks grandes.
- A validação de regras confirmou migração v3→v4, teto e recoleta do Cofre, retenção de fichas ao correr, devolução de aumento não coberto, pack garantido, chave de 8 lugares, percentuais de premiação e inclusão das 105 cartas no Álbum.
- Em um slot isolado de QA, o robô jogou o último andar da Torre do Kronos e a final da Copa Livre a partir de dados de teste com resultado previsível. Confirmou a abertura do pack, o registro do título no ranking, as conquistas associadas e a exibição dos dois troféus.
- A grade visual inclui 360×640, 390×844, 412×915, 430×932, 768×1024 e 1366×768, mais um teste com fonte a 130%. A montagem da grade está em `/tmp/st-qa4-grade-final.jpg`. As capturas móveis ficam em `/tmp/st-qa4-toque/` e as de desktop em `/tmp/st-qa4-web/`.
- Com animações habilitadas, o robô passou em 129 verificações de percurso web (toque, mouse, teclado e gamepad) e 32 no Switch simulado. O teste de toque a 360×640 com movimento reduzido e a grade visual somaram 72 verificações. Todos terminaram com zero falhas.
- Após separar o dicionário da rota, a repetição com movimento reduzido passou em 121 verificações web e 30 no Switch simulado, com zero falhas. Logs finais em `/tmp/st-qa4-web.log` e `/tmp/st-qa4-switch.log`.
- As instâncias Vite de QA que abriram `[::1]:4795` foram encerradas pelos respectivos PIDs. O servidor IPv4 que já existia antes do QA foi preservado.
