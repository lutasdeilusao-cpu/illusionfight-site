# Progressão do Duelo de Ritmo

A rota alternativa apresenta as nove fichas em sequência. Cada vitória abre o próximo duelo. O jogador pode repetir a luta atual. A posição alcançada fica no navegador. A campanha continua com seu combate e suas regras atuais durante a QA.

## Elenco e balanceamento inicial

| Duelo | ID | Oponente | Pistas | Queda comum | HP | Dano base rival | Música | Padrão |
|---:|---:|---|---:|---:|---:|---:|---:|---|
| 1 | 9 | Bot de Treino | 2 | 2,65 s | 60 | 6 | 1 | Ensina uma nota de cada vez, sem rajada. |
| 2 | 1 | Saco de Pancada | 2 | 2,33 s | 120 | 8 | 1 | Alterna golpes espaçados e defesa, sem rajada. |
| 3 | 2 | StormByte_91 no beco | 2 | 2,04 s | 144 | 10 | 2 | Introduz rajadas com intervalos largos. |
| 4 | 3 | Lutadora sem Nome | 3 | 1,87 s | 168 | 12 | 3 | Abre a terceira pista e alterna chutes. |
| 5 | 4 | StormByte_91 na revanche | 3 | 1,70 s | 192 | 13 | 4 | Usa cruzados e rajadas mais frequentes. |
| 6 | 5 | GhostPulse | 3 | 1,54 s | 216 | 15 | 5 | Usa intervalos curtos e alterna lados. |
| 7 | 6 | IronVeil | 4 | 1,40 s | 240 | 17 | 6 | Abre a quarta pista e aumenta a pressão defensiva. |
| 8 | 7 | Sombra Digital | 4 | 1,27 s | 264 | 19 | 7 | Usa contratempos com mudanças de pista. |
| 9 | 8 | NULL_ENTITY | 4 | 1,13 s | 300 | 21 | 8 | Usa mais notas entre batidas e quatro rajadas. |

As rajadas usam notas de defesa com queda de 0,88 s. Bot e saco usam a faixa 01 para introduzir a mecânica no pulso mais lento. As demais fichas usam as faixas da campanha e composições próprias. Os valores são o ponto de partida para teste com jogadores.

## Inventário da campanha

As 37 opções com luta encontram as mesmas fichas em português, inglês e espanhol. O Bot de Treino aparece antes da Encruzilhada. GhostPulse, Sombra Digital e NULL_ENTITY reaparecem nas cinco Veias. Os encontros aleatórios também usam IDs do elenco e continuam dependendo do ato.

| Arquivo | Cena | Ficha | Destino da vitória | Destino da derrota |
|---|---|---|---|---|
| act1 | `1.1c` | 9 · Bot de Treino | `1.2` | Regra da cena |
| act1 | `1.3d-briga` | 2 · StormByte_91 no beco | `1.3d-pos` | Regra da cena |
| act1 | `1.4a-briga` | 4 · StormByte_91 na revanche | `1.4` | Regra da cena |
| act1 | `1.5-briga` | 3 · Lutadora sem Nome | `2.1` | Regra da cena |
| act1 | `1.5a-briga` | 5 · GhostPulse | `2.1` | Regra da cena |
| act1 | `1.4t` | 1 · Saco de Pancada | `1.4` | Regra da cena |
| act3 | `3.2-briga` | 5 · GhostPulse | `3.3_dia9` | Regra da cena |
| act3 | `3.3-briga` | 6 · IronVeil | `3.4_dia10` | Regra da cena |
| act3 | `3.6-briga` | 7 · Sombra Digital | `3.8_captura_ok` | Regra da cena |
| act4 | `4.1a-briga` | 8 · NULL_ENTITY | `4.2_vitoria` | Regra da cena |
| act4 | `4.1d-briga` | 8 · NULL_ENTITY | `4.2_vitoria_desperado` | `4.2_derrota` |
| fio | `1.fio.6` | 5 · GhostPulse | `2.fio.1` | Regra da cena |
| fio | `3.fio.4` | 7 · Sombra Digital | `4.fio.1` | Regra da cena |
| fio | `3.fio.4b` | 7 · Sombra Digital | `4.fio.1` | Regra da cena |
| fio | `4.fio.1` | 8 · NULL_ENTITY | `4.fio.remendo` | `4.2_derrota` |
| fio | `4.fio.2b` | 8 · NULL_ENTITY | `4.fio.remendo` | `4.2_derrota` |
| lona | `1.lona.5` | 4 · StormByte_91 na revanche | `2.lona.1` | Regra da cena |
| lona | `2.lona.3c` | 5 · GhostPulse | `2.lona.4` | Regra da cena |
| lona | `2.lona.5` | 4 · StormByte_91 na revanche | `2.lona.6` | Regra da cena |
| lona | `3.lona.4` | 7 · Sombra Digital | `4.lona.1` | Regra da cena |
| lona | `3.lona.4b` | 7 · Sombra Digital | `4.lona.1` | Regra da cena |
| lona | `4.lona.2` | 8 · NULL_ENTITY | `4.lona.fim` | `4.2_derrota` |
| lona | `4.lona.2b` | 8 · NULL_ENTITY | `4.lona.depe` | `4.2_derrota` |
| faro | `1.faro.5a` | 5 · GhostPulse | `1.faro.5` | `1.faro.5` |
| faro | `3.faro.4` | 7 · Sombra Digital | `4.faro.1` | Regra da cena |
| faro | `3.faro.4b` | 7 · Sombra Digital | `4.faro.1` | Regra da cena |
| faro | `4.faro.2` | 8 · NULL_ENTITY | `4.faro.fim` | Regra da cena |
| faro | `4.faro.2b` | 8 · NULL_ENTITY | `4.faro.arquivado` | `4.faro.arquivado` |
| cao | `1.cao.3` | 5 · GhostPulse | `2.cao.1` | Regra da cena |
| cao | `3.cao.3` | 7 · Sombra Digital | `4.cao.1` | Regra da cena |
| cao | `4.cao.2a` | 8 · NULL_ENTITY | `4.cao.rico` | `4.2_derrota` |
| cao | `4.cao.2b` | 8 · NULL_ENTITY | `4.cao.golpe` | `4.2_derrota` |
| cao | `4.cao.2c` | 8 · NULL_ENTITY | `4.cao.queimado` | `4.2_derrota` |
| est | `1.est.3` | 5 · GhostPulse | `2.est.1` | Regra da cena |
| est | `3.est.3` | 7 · Sombra Digital | `4.est.1` | Regra da cena |
| est | `4.est.2` | 8 · NULL_ENTITY | `4.est.fim` | `4.2_derrota` |
| est | `4.est.2b` | 8 · NULL_ENTITY | `4.est.chiado` | `4.2_derrota` |

## Espera pela QA da campanha

O commit ea59b039d trouxe Caô, Estática e o bot scripts/qa/lendas-caos.mjs. O próprio bot mantém a vitória automática ligada para percorrer as histórias. A integração depende da conclusão dessa QA. Depois dela, conferir também as lutas reais por Veia com a vitória automática desativada, incluindo derrota, revanche, encontros aleatórios e retomada de salvamento.

## Combinado para a troca do combate (Claude, sessão do Lendas)

- O inventário acima bate com as cenas de luta das cinco Veias (Fio, Lona, Faro, Caô e Estática), com as mesmas fichas em pt, en e es.
- A QA de caos está no fim: celular completo, desktop com mouse completo; faltam as rodadas só no teclado e só no controle. Até agora não apareceu problema nas lutas. As lutas rodam com a vitória automática, e a luta tutorial (Bot de Treino) para e espera o toque na nota, como foi desenhada.
- Mudanças do Claude que ainda vão para o ar e tocam o fluxo das lutas: o menu e o diário fecham a escolha aberta; o Lendas passa a reconhecer controle já conectado; no teclado e no controle a seleção fica presa na janela aberta (`controle/lendasControle.js`).
- Plano da troca, quando a QA acabar: o duelo de pistas entra no lugar de `LutaRitmo` em todas as opções com `luta` (mesma interface `onResultado(vitória|derrota, vida)`, mesmo `bolso`, mesma vitória automática), e o combate antigo sai inteiro: `LutaRitmo`, `Arena3D`, `arenaLDI.js`, `tutorial.js`, `DicaTutorial`, modelos 3D e partículas que só ele usa. Antes de apagar, conferir que nada mais importa esses arquivos.
- Quem faz cada parte: falta o Isaias dizer se o Codex integra e o Claude roda a QA de caos de novo com a vitória automática desligada, ou o contrário.

## Integração para revisão

A campanha e o laboratório administrativo usam o mesmo motor de pistas. O ID da cena seleciona a ficha. O bolso continua em 400 PV, com o dano do duelo convertido proporcionalmente. Encontros aleatórios usam metade do HP do rival e preservam o bônus de energia. O Impulso começa disponível, e a escolha de uma Veia libera a Barreira. A sequência do laboratório tem progresso próprio no navegador.

Com a vitória automática ligada, a campanha mantém a transição direta depois da tela VS. Na luta manual, o Bot de Treino espera pelo acerto das quatro primeiras notas. O botão Continuar entrega o resultado e o HP ao fluxo da campanha. Quando uma derrota tem destino no roteiro, ele é seguido. As demais lutas seguem a regra de revanche da cena.

A versão fica local para revisão. A QA de campanha com vitória automática desligada deve incluir teclado, controle e as variações de luta de cada Veia.

### Verificado nesta entrega

O build passou. No navegador local, conferi a vitória automática, o tutorial por toque com a nota congelada, a vitória sobre StormByte pelo teclado e a derrota para NULL_ENTITY com confirmação por gamepad simulado. A derrota abriu a cena esperada e aplicou a regra de PV do bolso. A revisão ainda deve cobrir a campanha inteira nas cinco Veias, com encontros aleatórios, salvamento e controle físico.

## Revisão da integração (Claude)

Conferido no navegador local, em cima do commit 15b72c012:

- Nenhum arquivo do combate antigo continua importado. As chaves de texto do tutorial existem em pt, en e es.
- Vitória automática ligada: a história passa direto pela luta tutorial e chega na Encruzilhada, sem erro.
- Vitória automática desligada: o duelo abre na luta tutorial. Com controle, A no menu aperta "Lutar", as pistas respondem e o duelo termina com o cartão de resultado e "Continuar".
- **Corrigido:** o controle do Xbox aparecia como PlayStation (□ ○ no lugar de X B), porque o nome dele também tem "Wireless Controller". Agora `ehPlaystation` (em `controlePistas.js`, usado também por `controle/lendasControle.js`) confere Xbox (nome ou fabricante 045e) antes do PlayStation (054c).
- **Para decidir:** no Bot de Treino as notas acabam por volta dos 20 s, mas a luta só termina por tempo esgotado aos ~61 s. São uns 40 s de pistas vazias. Ou a luta acaba quando as notas acabam, ou o tutorial ganha notas até o fim.
- Próximo passo da QA: passada de caos com a vitória automática desligada (`--auto 0`) em toque no celular, mouse, só teclado e só controle, nas cinco Veias, jogando as lutas de verdade.


## Ajuste após a revisão do tutorial

O Bot de Treino tem dois trechos de oito batidas e 60 PV. A última nota chega por volta de 21 segundos no relógio da faixa. O duelo termina em nocaute quando um dos lados perde todo o HP ou em tempo esgotado quando todas as notas foram resolvidas. O fim da faixa fica como limite de segurança. A pausa das quatro notas guiadas continua contando apenas o tempo de execução da música.
- **Corrigido (QA de teclado):** o menu do duelo e o cartão de resultado abriam sem nada selecionado, e o Enter não fazia nada: quem joga só no teclado ficava preso no "Lutar". Agora o `PistasLab` seleciona o botão principal (Lutar / Continuar) quando esses painéis aparecem.
- **Batalha facilitada (Claude, pedido do Isaias):** depois de 2 derrotas na mesma luta, o `Game.jsx` oferece a versão facilitada da ficha (`voo` ×1,35, vida do rival ×0,6, dano ×0,5, sem rajadas) e marca `BATALHA_FACILITADA` no save. A vitória automática ficou só no servidor de desenvolvimento.
- **Para decidir (QA):** o Bot de Treino tem 8 notas. Quem acerta as 4 guiadas e erra 3 das outras não consegue mais o nocaute e fica esperando o tempo esgotar com as pistas vazias. Na QA isso virou derrota em série no tutorial. Sugestão: o tutorial não ter derrota por tempo (ou repetir as frases até o nocaute).

## Matriz de QA — Teclado e Gamepad nas 5 Veias Oficiais (`--auto 0`)

| Veia oficial | ID | Teclado (`--auto 0`) | Gamepad físico (`--auto 0`) | Encontros / Salvamento | Observações |
|---|---|---|---|---|---|
| **Fio Solto** | `fio` | Pendente | Pendente | Pendente | Cobrir fases novas, rivais únicos e `NULL_ENTITY` |
| **Lona** | `lona` | Pendente | Pendente | Pendente | Cobrir lutas da Veia e telemetria |
| **Faro** | `faro` | Pendente | Pendente | Pendente | 7 painéis reintegrados em `c7c74550b` (Delegada) |
| **Cão** | `cao` | Pendente | Pendente | Pendente | Cobrir minigame `Rolo` + lutas sem auto-vitória |
| **Estática** | `est` | Pendente | Pendente | Pendente | Cobrir banheiro do Cubo 47, chuveiros, cartório e rolagem |
