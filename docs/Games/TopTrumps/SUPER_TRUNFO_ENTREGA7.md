# Super Trunfo do Cassino · Entrega 7

Etapa 9 na `main` local. Super Trunfo 6.7.11 e Site 10.487.178. A etapa reaproveita a arte do jogo e segue local, sem commit ou deploy.

## Título, Mesas e Álbum

- O Título usa o saguão do cassino em arte vertical e horizontal, com a fachada como reserva. O QA decodifica a imagem e espera a saída da cobertura de tradução antes de capturar.
- As Mesas usam uma coluna de cards nas telas estreitas. A miniatura mantém a proporção à esquerda e os requisitos ficam junto ao botão. A lista tem rolagem própria e o botão Voltar fica acessível. Salão Neon e Mesa Alta mostram “sem teto de nível”.
- O bloco de coleção do §10 destaca o prêmio de **+250 fichas** ao exibir uma página completa do álbum. O destaque respeita as preferências de movimento do jogo e do sistema. O crédito continua único por página e slot.

## Roteiros conferidos

| Arquivo ou grupo | Entrada em jogo |
|---|---|
| `abertura.json` e `roteiro_abertura.json` (1–7) | Conversa do Pajé antes das cinco rodadas do clássico. |
| `convite.json` e `roteiro_abertura.json` (8–14) | Convite depois do clássico. A fala de transição serve para qualquer placar. |
| `entrada.json` | Entrada pela fachada. |
| `boas-vindas.json` e NeoGuide `boas_vindas` | Recepção e introdução às fichas e tutoriais. |
| NeoGuide `mapa` | Primeira visita ao mapa de cada slot, com os destinos que já estão disponíveis. |
| `carteira.json` e NeoGuide `carteira` | Primeira abertura da Carteira. Explica mesada, Cofre e Resgate da Casa. |
| `aposta.json` e NeoGuide `aposta` | Primeira aposta, com limites definidos pela mesa e pelo saldo. |
| NeoGuide `blefe` | Primeira decisão de blefe, antes de Pagar, Aumentar ou Correr. |
| `loja.json` e NeoGuide `loja_packs` | Primeira visita à Loja. A garantia de Evento acompanha a regra do 10º pack. |
| `mesa.json` e NeoGuide `mesas` | Primeira visita às Mesas. Descreve o duelo atual, o treino e o ranking das copas. |
| `deck.json` | Primeira montagem de deck. |
| NeoGuide `torres` | Primeiro acesso às Torres. |
| NeoGuide `copas` | Primeiro acesso às Copas. |
| NeoGuide `album` | Primeiro acesso ao Álbum. |
| NeoGuide `trofeus` | Primeiro acesso à Sala de Troféus. |
| NeoGuide `conquistas` | Primeiro acesso às Conquistas. O texto descreve o troféu de platina que o slot já concede. |
| `roteiro_torres.json` | Rua (6 andares), Gala (8) e Kronos (10), com fala do andar antes do duelo. |
| `roteiro_copas.json` | Abertura, final e premiação na Nível 50, Livre (`mundial`), Canônica, Legends, Elemental, Banda, Ancestral e Campeão. As seis falas do bloco `copa_rua` foram adaptadas para a Nível 50, que já tem arena, troféu e ranking. |
| `roteiro_brock`, `roteiro_helena`, `roteiro_jack`, `roteiro_kim`, `roteiro_kronos`, `roteiro_lenna`, `roteiro_maquina`, `roteiro_nexus_phantasm`, `roteiro_nina`, `roteiro_osvaldo`, `roteiro_sarah_mikael`, `roteiro_shuntaro`, `roteiro_thunderbolt`, `roteiro_voidhunter` e `roteiro_yawanari` | Pré-desafio, vitória, derrota, revanche e as três famílias de blefe de cada rival. Todas as variantes de fala podem aparecer. A fala de Correr é exibida quando o rival recua após um aumento. |
| `falas-desafiantes.json` | Falas curtas na mesa para entrada, vitória, derrota e aposta alta dos 15 rivais. A cópia em `docs/Games/TopTrumps` é idêntica ao JSON do jogo. |

Os textos usam JSON em PT, EN e ES. A abertura pode ser revista em Opções. Os tutoriais novos salvam o progresso por slot e podem ser pulados.

## Verificação

O build completo passou com `nice -n 19 ionice -c3 npm run build`. O pré-render produziu 516 páginas SEO e 357 redirecionamentos. A revisão dos 29 arquivos de roteiro e da interface verificou 577 objetos trilíngues, além dos quatro grupos de falas curtas por rival em cada idioma.

O QA foi executado em Chrome, usando `vite.qa-sem-watch.config.mjs` na porta 4795. O modo Switch simula controle e plataforma no navegador. A auditoria complementar usa saves de teste para conferir o álbum completo, o crédito único, movimento reduzido, os dez salões, o topo da Torre do Kronos e o título da Copa Livre.

A carteira e as campanhas continuam locais por slot. A migração da carteira no Supabase segue pendente.

| Modo | Verificações OK | Falhas |
|---|---:|---:|
| Toque, com grade responsiva | 102 | 0 |
| Mouse | 36 | 0 |
| Teclado | 35 | 0 |
| Gamepad | 35 | 0 |
| Switch simulado | 35 | 0 |
| **Total** | **243** | **0** |

A [grade da etapa 9](/tmp/st-qa9-grade.jpg) reúne capturas de 360 a 1366 px, texto a 130% e o fim da lista de Mesas em 360×640. As capturas individuais ficam em `/tmp/st-qa9-final-prints/`. As instâncias de QA foram encerradas pelos PIDs registrados.
