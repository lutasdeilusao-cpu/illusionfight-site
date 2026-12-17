# Super Trunfo do Cassino · Entrega 8

Etapa 10 na `main` local. Super Trunfo 6.7.12 e Site 10.487.179. A etapa reaproveita a arte existente do jogo e segue local, sem geração de arte, commit ou deploy.

## Bloco entregue (§8–§10)

- **Deck temático corrigido em Torres e Copas.** Corrigida a inversão de parâmetros (`tamanho` × `cartaDestaque`) na chamada de `deckTematico` em `Confronto.jsx`. Os desafiantes das torres e das copas agora entram com o deck temático de 3 ou 5 cartas centrado na sua carta-assinatura.
- **Modificador Faixa Dobrada e Replay de Torres (§8 e §10).** Implementado o modificador `faixa_dobrada` em `nivel.js` (alarga em 2× a faixa de cada atributo dentro de `[1, 99]`), incluído na rotação da Torre do Kronos (`MODIFICADORES_KRONOS`) e no seletor de modificador de replay em `TelaCampanhas` (Padrão, Menor, Maior, Faixa dobrada, Par, Ímpar, Espelho, Alvo e Estouro). O modificador ativo aparece na HUD da partida.
- **Controle de Replay e Reset por slot (§10).** `TelaOpcoes` passa a oferecer, quando há slot ativo, controles por slot para rever a abertura, rever os tutoriais da NeoGuide, resetar Torres e Copas do slot e resetar conquistas do slot (ações destrutivas com confirmação inline em dois passos), navegáveis por toque, mouse, teclado e gamepad/Switch.
- **Reações rápidas do jogador na mesa (§9).** Adicionada em `FalasMesa.jsx` e `MesaPartida.jsx` a barra de 4 figurinhas rápidas do jogador (`rindo`, `surpreso`, `serio`, `bravo`), exibindo balão estilo conversa de WhatsApp com texto trilíngue e disparando resposta imediata do rival com as falas de `falas-desafiantes.json`. Respeita `reduzirMovimento` e mantém alvo mínimo de 44×44 px.
- **Toast de conquistas e páginas do álbum (§10).** Ao liberar uma conquista ou completar uma página do álbum (+250 fichas) em `Confronto.jsx`, um aviso animado aparece no topo com ícone, nome no idioma ativo, prêmio em fichas e SFX de vitória (respeitando `opcoes.sfx` e `reduzirMovimento`).
- **Textos trilíngues (PT/EN/ES).** Todos os 29 roteiros de `webshard_refs/supertrunfo/retomada/textos` permanecem ligados, e os 15 novos rótulos da etapa entraram em `src/pages/games/TopTrumps/confronto/conteudo/interface.json` (total de 100 chaves trilíngues em PT, EN e ES).

## Verificação

- **Build:** `nice -n 19 ionice -c3 npm run build` passou sem erros (12,32 s). O pré-render gerou 528 páginas SEO e 357 redirecionamentos estáticos.
- **Testes unitários:** conferidos `deckTematico` (tamanhos 3 e 5 com carta-destaque), `prepararDeckParaMesa` com `faixa_dobrada` (alargando 9/9 atributos dentro de `[1, 99]`), os 9 modificadores de replay e as 100 chaves trilíngues de `interface.json`.
- **QA em navegador:** executado em Chrome com `vite.qa-sem-watch.config.mjs` na porta 4795 e `scripts/qa/st-cassino-qa.mjs` nos modos web e Switch simulado (`VITE_ST_PLATAFORMA=switch`). Todas as instâncias do Vite foram encerradas pelos PIDs registrados.

| Modo | Verificações OK | Falhas |
|---|---:|---:|
| Toque, com grade responsiva (360–768 px + texto 130%) | 102 | 0 |
| Mouse (1366×768) | 36 | 0 |
| Teclado (1366×768) | 35 | 0 |
| Gamepad (1920×1080) | 35 | 0 |
| Switch simulado (1920×1080) | 35 | 0 |
| **Total** | **243** | **0** |

A [grade da etapa 10](/tmp/st-qa10-grade.jpg) reúne 20 capturas de 360×640 a 1366×768, texto a 130%, Opções com controles do slot e a mesa com reações. As capturas individuais ficam em `/tmp/st-qa10-final-prints/`.

## Pendências fora desta etapa

- Migração da carteira, extrato e ranking para o Supabase (hoje locais por slot).
- Artes novas listadas em `ARTE_ESPERADA.md` (não geradas nesta etapa).
