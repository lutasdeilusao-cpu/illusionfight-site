# Passagem de bastão (quem está no comando agora)
> Quando ler: ao assumir o comando porque a IA anterior ficou sem cota.
> Atualizado: 2026-12-11 — Super Trunfo, finalização da arte

Quem comanda escreve aqui **durante** o trabalho (não só no fim), substituindo:

- **Comandante atual:** claude-opus (sessão Friday "você vai ser nossa").
- **Pedido do Isaias (palavras dele):** "finalizar o LDI SUPER TRUNFO EVOLUTION". Detalhe completo, passo a passo: [docs/Games/TopTrumps/SUPER_TRUNFO_PASSAGEM.md](../Games/TopTrumps/SUPER_TRUNFO_PASSAGEM.md).
- **Feito até agora:** retratos 101–105 e `slot_simbolo_carta` importados (OK). Filas montadas: `webshard_refs/supertrunfo/retomada/arte_poses/` (78 poses; `refs.txt` = pose|ficha de gala; Sarah/Mikael usam `retrato-037`; `jogador_*` fica fora, sem rosto canônico, reserva = verso) e `arte_conquistas/` (41 conquistas + 2 balões + 3 reações, destino `UI/`). **Rota oficial publicada na `main` (`SITE_VERSION 10.487.180` / `TS_VERSION 6.7.13`):** `Confronto` no ar em `/games/toptrumps` para todos (sem `SoAdminMesmo`), `/games/toptrumps/confronto` e `/games/toptrumps/v2` redirecionam para `/games/toptrumps`, `TopTrumpsSP` antigo removido, SEO/redirects/sitemap atualizados e `st-cassino-qa.mjs` apontado para `/games/toptrumps`.
- **Próximo passo exato (comando/arquivo):** quando as duas `roda.out` mostrarem `ARTE_FIM`: conferir por prancha + alpha nos cantos, apagar o que estiver errado e rodar de novo; depois `nice -n 19 node scripts/supertrunfo-arte-importa.mjs`, build e QA (ver arquivo do Trunfo).
- **Agentes rodando (PID, log, como conferir):** dois `bash roda.sh` (setsid) em `arte_poses/` e `arte_conquistas/`; a de conquistas espera a de poses terminar. Log: `roda.out` de cada pasta e `~/webshard_refs/supertrunfo/lote.log`. `~/webshard_refs/supertrunfo/COTA` = conta do ChatGPT no limite.
- **Não fazer:** commit/deploy sem OK do Isaias; nome do logo pendente ("Super Trunfo" é marca da Grow).

## Fila de arte (11/12, 07:48)
- Roda `~/webshard_refs/supertrunfo/fila_total.sh` (saída em `fila_total.out`): poses e depois conquistas, até 4 passadas para refazer falhas. Os `roda.sh` antigos foram encerrados.
- Cota: `gera_ficha.sh` chama `troca_conta.sh`, que alterna entre as contas lutasdeilusao e gramikgames no Chrome CDP e marca a que esgotou com `COTA_<email>`. Se as duas esgotarem, cria `COTA`, espera 2 h e tenta de novo.
- Ao ver `ARTE_FIM` em `fila_total.out`: confere.py, reimportar, build, QA nos 5 modos.
