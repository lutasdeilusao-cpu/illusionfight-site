# Super Trunfo: passagem para finalizar (11/12/2026)

## Onde está
- O código das etapas 1 a 10 (`TS_VERSION 6.7.13`, `SITE_VERSION 10.487.180`) foi commitado na `main` e publicado em `/games/toptrumps` com OK do Isaias (11/12/2026).
- **Rota oficial atualizada (11/12/2026):** `Confronto` é o jogo oficial público em `/games/toptrumps` (sem `SoAdminMesmo`, com `<Helmet>` e `GameSessionRoute`). `/games/toptrumps/confronto` e `/games/toptrumps/v2` redirecionam para `/games/toptrumps` (SPA + redirects estáticos; `public/sitemap.xml` sem URL de confronto). O `TopTrumpsSP` antigo e seus arquivos exclusivos foram removidos; os componentes compartilhados com o multiplayer (`TopTrumpsMP`) e `PerfilColecao` foram preservados.
- Docs das entregas: `SUPER_TRUNFO_ENTREGA5.md` a `SUPER_TRUNFO_ENTREGA8.md`.
- Plano: `SUPER_TRUNFO_CASSINO_PLANO.md` §8–§10.
- Lista oficial de arte: [ARTE_ESPERADA.md](ARTE_ESPERADA.md).
- Toda a arte com prompt pronto já foi gerada: 76 retratos, Mundo, UI, Abertura, guia, loja e sprites.
- Nada está rodando. A revisão horária e o vigia estão desligados.

## O que falta
1. **Importar a arte nova para o jogo.** Os retratos 101–105 e `Mundo/slot_simbolo_carta.png` foram gerados e conferidos (alpha OK), mas ainda não foram importados. Comando, dentro de SiteLDI: `nice -n 19 node scripts/supertrunfo-arte-importa.mjs`.
2. **80 poses de diálogo.** A lista completa está em ARTE_ESPERADA.md, seção "Poses de diálogo". São 16 falantes: brock, helena, jack, jogador, kim, kronos, lenna, maquina, mikael, nexus_phantasm, nina, osvaldo, sarah, shuntaro, thunderbolt, voidhunter e yawanari. As expressões variam entre neutro, focado, convencido, surpreso, rindo e bravo. O nome do arquivo é exatamente o da lista, em PNG.
3. **41 ícones de conquista.** A lista está em ARTE_ESPERADA.md, seção "Ícones de conquistas". Os textos de cada conquista ficam em `webshard_refs/supertrunfo/retomada/textos/conquistas.json`. Tamanho 512 px, transparentes, no estilo do troféu de platina já existente.
4. **Balões e reações**, se ainda não existirem em `Artes/Games/Super Trunfo/UI`: `balao_dialogo.png`, `balao_mesa.png`, `vitoria.png`, `derrota.png`, `aposta_alta.png`.
5. **Depois da arte:**
   - importar de novo;
   - rodar build e QA nos 5 modos;
   - fazer a próxima etapa do PLANO §8–§10, se ainda houver;
   - fazer a migração do save para o Supabase, que está pendente.
6. **Decisões do Isaias antes de publicar:**
   - o nome do logo, porque "Super Trunfo" é marca da Grow;
   - commit e deploy só com o OK dele.

## Como gerar a arte
- **Chrome da automação:** só no Xvfb :99, aberto por `PRODUCAO_CONTEUDO/scripts/lib/cdp.py abrir_chrome()`. VNC na porta 5998, scale 0.8, com o viewer aberto na tela do Isaias.
- **Geração de 1 peça:** `cd ~/webshard_refs/supertrunfo && ./gera_ficha.sh "<pasta destino>" "<nome>.png" "<prompt.txt>" [referência.png]`.
  - Usa o ChatGPT, rodando com `CHATGPT_DONO=supertrunfo`; o log fica em `lote.log`.
  - Se aparecer o arquivo `~/webshard_refs/supertrunfo/COTA`, a fila para: avisar o Isaias pra trocar de conta, ou gerar pelo Gemini do Neon.
- **Fila:**
  1. Criar uma pasta `retomada/arte_poses/` com um `.txt` de prompt por pose.
  2. Copiar o `roda.sh` de `retomada/arte_guia/`, trocando o destino para `Artes/Games/Super Trunfo/Mundo`.
  3. Rodar com `setsid nice -n 19 bash roda.sh >> roda.out`.

  O `roda.sh` pula o que já existe. Fazer o mesmo com `arte_conquistas/` e destino `UI/`.
- **Prompts das poses:** usar como modelo `retomada/arte_guia/neoguide_*.txt`. A referência de cada falante é a ficha de gala em `Artes/Personagens/<nome>` (tema de gala do Cassino do Kronos).
  - Personagem do Gangues sai sempre da arte oficial.
  - Thunderbolt é o Freddy.
  - Fundo transparente com alpha 0, pedido direto.
  - O tamanho e o alinhamento têm que ser iguais entre as poses do mesmo personagem.
- **Prompts dos ícones:** um `.txt` por conquista, com o tema tirado de `conquistas.json`. Medalha ou emblema art déco dourado e neon, sem texto, transparente.
- **Conferência de cada leva:**
  - prancha com Read;
  - script conferindo alpha 0 nos 4 cantos;
  - o que estiver errado se apaga e a fila gera de novo.
- **Ordem de quem faz:** Opus comanda; o Neon (`agy -p`) faz as etapas de código; o vigia é feito por script (`retomada/vigia_bracal.sh`); o Codex só para ajuste pontual.

## Código: QA
- Build: `nice -n 19 ionice -c3 npm run build`.
- QA:
  1. Subir o Vite com `vite.qa-sem-watch.config.mjs --port 4795`.
  2. Rodar `node scripts/qa/st-cassino-qa.mjs`, que gera a grade de telas.
  3. Encerrar os processos pelo PID, nunca com `pkill -f`.
