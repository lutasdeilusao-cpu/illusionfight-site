# Passagem de bastão (quem está no comando agora)
> Quando ler: ao assumir o comando porque a IA anterior ficou sem cota.
> Atualizado: 2026-12-11 — Super Trunfo Evolution, coordenação e QA

Quem comanda escreve aqui **durante** o trabalho (não só no fim), substituindo:

- **Comandante atual:** Codex, nesta retomada do Friday.
- **Pedido do Isaias (palavras dele):** "finalizar o LDI SUPER TRUNFO EVOLUTION". Detalhe completo, passo a passo: [docs/Games/TopTrumps/SUPER_TRUNFO_PASSAGEM.md](../Games/TopTrumps/SUPER_TRUNFO_PASSAGEM.md).
- **Feito até agora:** retratos 101–105 e `slot_simbolo_carta` importados. A rota pública `/games/toptrumps` foi publicada como Confronto no site 10.487.180, jogo 6.7.13. As rotas `/confronto` e `/v2` redirecionam para o endereço oficial. O build local gerou os dois redirects em PT, EN e ES.
- **Retomada:** os quatro arquivos entregues pelo Codex da Crew já estavam no checkout principal (`SITE_MAP.md`, `version.js`, `Confronto.jsx`, `MesaPartida.jsx`). A Neo fez QA em `friday/team-neo`, no mesmo commit da main, sem diff para integrar. O build da revisão local 10.487.181 / 6.7.14 passou em `/tmp/st-evolution-coordenacao-build.log`.
- **QA da revisão local:** o robô em `scripts/qa/st-cassino-qa.mjs` entra direto no mapa e usa as cartas da tela nova de deck. Toque, mouse, gamepad e teclado chegaram ao fim da partida. As últimas mesas ficaram acessíveis em 360×640 com o Voltar visível. Teclado: 24 OK, duas falhas de layout nas dicas abaixo da área visível. Switch simulado: 28 OK, zero falhas. Logs e prints em `/tmp/st-evolution-coordenacao-{verificacao,teclado,switch}*`. Fechar os avisos de layout da roleta e da Copa, além de EN/ES e multiplayer na revisão final.
- **Trabalho anterior:** a regeneração do Pajé produziu uma pose e falhou nas outras seis (`/tmp/paje_roda.out`). O lote 2/3 do Neon parou por DNS (`/tmp/claude-1000/st/lote23.log`). Antes de retomar a otimização da arte, conferir o script e o backup do lote 1. Commit e deploy dependem do OK do Isaias.

## Arte do Super Trunfo concluída (11/12, 12:10)
- Fila terminou (ARTE_FIM): 78/78 poses, 46/46 conquistas e balões. Mikael refeito com a ref certa (retrato-041; a 037 é a Sarah).
- Importador: tudo OK, exceto as 5 poses `jogador_*`, que aguardam o Isaias decidir o visual do jogador.
- Rodada anterior: build OK; QA web 142 OK / 0 FALHA; QA Switch 35 OK / 0 FALHA. A versão local mais recente precisa de nova validação.
- Cota: `troca_conta.sh` troca para a outra conta quando uma esgota, e o serviço continua.
- Falta: OK do Isaias para commit/deploy da arte, visual do jogador. Nome resolvido: "Super Trunfo Evolution" (decisão do Isaias, 11/12).
