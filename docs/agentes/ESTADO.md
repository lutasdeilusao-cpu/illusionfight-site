# Estado atual
> Quando ler: no início de toda sessão. Atualizar ao fim de cada tarefa (substituir, não acumular).
> Atualizado: 2026-12-18

## Versões no ar (tabela jogo | versão)
Fonte: `src/config/version.js` (HEAD) e git log dos últimos 4 dias.

| Jogo | Versão |
|---|---|
| Site (SiteLDI) | 10.487.180 (no ar — Super Trunfo Confronto oficial em `/games/toptrumps`, carrossel da Home respeitando reduzir movimento) |
| LDI Tama | 4.6.1 |
| Jack Dream Beer | 0.14.17 (JACK_PREVIEW_VERSION; JACK_VERSION 5.4.1) |
| LDI Lendas | 3.67.3 |
| Gangues | 3.130.0 |
| Duelo | 2.8.1 |
| Mini Games | 4.3.7 |
| Tatics | 7.5.1 |
| Arena Testbed | 6.26.0 |
| Sliding | 1.4.4 |
| Maze | 1.1.4 |
| Glitch | 1.1.7 |
| Bullet Hell | 1.1.3 |
| Stabilizer | 1.1.2 |
| Código | 1.3.3 |
| SRGRM | 3.5.0 |
| Super Trunfo (`/games/toptrumps`, Confronto oficial) | TS 6.7.13 (no ar) |
| Outros (PP, TM, KP) | 2.3.2, 6.0.4, 1.4.2 |

## Em andamento (com comando para retomar, se houver)
- **Área Games com Consoles + página do LDI Tama (18/12, PR aberto, NÃO mergear sem o Isaias).** `/games` virou a entrada (Jogos web grátis × Consoles); a vitrine antiga foi para `/games/web`; `/games/consoles` lista os jogos de console de `src/pages/games/consoles/catalogo.js` e `/games/consoles/ldi-tama` é a página do Tama (trailer PT `V9zH2WJ6Tfo`; o vídeo em inglês entra em `trailer.en` quando sair). Site 10.488.0 no branch do PR. Exceção à regra da main: o Isaias pediu PR para revisar e quer ver prints antes de publicar.
- **QA ponta a ponta do Lendas (sessão LDI Lendas, 10–11/12).** Fila de 25 partidas (5 Veias × celular+toque, PC+mouse/teclado/controle, tablet+toque), um robô por vez: `scratchpad/qa_lendas/fila.sh` (vite 4796, `--entrada/--tela`), estado em `fila_estado.txt`, vigia por script `vigia_loop.sh` (Big Pickle/DeepSeek, relatório `vigia_relatorio.txt`; trava >15 min encerra a partida e anota em `refazer.txt`). Faro passou em celular/teclado/controle; refazer: faro mouse (porta do Abrigo, corrigida em 3.67.1), faro tablet (derrotas por PC carregado, não é bug), fio celular (bug do robô na Rede, corrigido). Ao fim da fila: refazer essas, corrigir no jogo o que for do jogo, deploy. Pendente conhecido: tela do nome não digita no controle (usa nome padrão). **Onde parou (11/12):** fio mouse/teclado passaram (7 lutas, 0 derrotas); fila rodando fio_desktop_controle em diante. Próximo passo: ao fim, apagar `feito_faro_tablet_toque` e refazer faro mouse/tablet + fio celular + `refazer.txt`.
- **Relatório de QA da Fernanda (11/12, v10.487.175–176).** Corrigidos busca, rodapé, /assinar (100% grátis), datas "em 2027", 404 sem redirecionar, vinheta pulável e 1x por sessão, títulos atrás da navbar, pausa do Lendas. Pendentes: QA-04 (comentários), QA-13 (layout desktop dos jogos), QA-15 (acessibilidade dos canvas), Gangues sem "voltar aos games", arte das cartas do Trunfo. QA-14 (música): não pôr trilha; a Rádio Nina cobre isso.
- **Super Trunfo Confronto (11/12, no ar em `/games/toptrumps`).** Etapas 1–10 publicadas (`TS_VERSION 6.7.13` / `SITE_VERSION 10.487.180`) como jogo oficial público em `/games/toptrumps` (`/confronto` e `/v2` redirecionam; `TopTrumpsSP` antigo removido; SEO/sitemap atualizados). Retratos 101–105 + slot_simbolo_carta importados. Fila de arte continua: 78 poses + 41 conquistas + balões/reações. Passo a passo e pendências: docs/Games/TopTrumps/SUPER_TRUNFO_PASSAGEM.md; quem comanda: docs/agentes/PASSAGEM.md. Nome do logo ainda pendente (marca Grow).
- **Jack Dream Beer: resíduos da visão do Isaias (07/12).** Não confirmado no git: combos e poder especial de Jack, Kim e Nina; HP no topo da tela (o HUD 1951 entrou em 0.14.9/0.14.11, conferir se cobre). Depois de cada bloco, rodar o Bot de Caos do Jack (ver doc `qa-caos-jack` na memória; conferir o comando antes de rodar).
- **Super Trunfo Confronto (14/12, revisão local).** Site 10.487.190 e jogo 6.7.15. Foco espacial, inspeção do deck, confirmação no Blefe, retomada de partida com aposta, prólogo acessível no primeiro acesso e giro rápido opcional. QA desktop com controle virtual e configuração visual Switch; publicação e hardware Nintendo pendentes.

- **LDI Tama → Portal & APK Play Console:** **4.6.1** no portal (site **10.487.136**): áudio completo no R2 (`site/audio/tama/`), casa com 5 cômodos (12 cenários `comodo-{banheiro,cozinha,quarto,quintal}-{dia,tarde,noite}.webp` + sala) e passeios (10–30 min, com presente), todas as 10 folhas `-anim2` limpas ativas, molduras de HUD, Opções em seções, Créditos e save web v4. Na Google Play (`com.illusionfight.tama`, trilha Teste fechado - Alpha): **4.6.0** (`4006000`) em análise; não gerar novo AAB até concluir essa revisão. Falta para polish: sprites dos puzzles, tirar bolinha Pokébola de `puzzle-picnic.webp`/`cenario-dia.webp` e teste físico no celular do Isaias.
- **Tama unificação Unity/Web/APK (pausado p/ Friday, 11/12/2026)**: plano em `TAMA_UNIFICACAO.md`. Web SEM commit/deploy/bump (só com aprovação do Isaias; antes `scripts/tama-sync.py --subir`). Lotes web FEITOS: 0, 1 i18n, 2 economia, 3a/3b/3c os 8 empregos (prints `/tmp/claude-1000/s/699504477471/scratchpad/emp2/`), 4 passeio, 5 álbum/rolês/férias, 6 esconde. Unity: regressão 8/8 verde + QA caos corrigido, commit f25031d no origin/main. FILA: Lote 7 (conquistas medalha cinza, assistente, dock "Passear", MarcarAusencia do hotel), Lote 8 (sons, QA final, tirar emoji/dica de teclado no mobile, placas de título vazias), perf Switch (`Docs/AUDITORIA_PERFORMANCE_SWITCH.md`). Arte faltando: Album/UI slot-vazio, capa, placa-fora. Vigia parada.

## Fila (numerada, por prioridade)
1. **Jack:** fechar os resíduos acima e passar o Bot de Caos a cada bloco.
2. **TikTok e YouTube Shorts:** 199 legendas de TikTok já prontas em `AGENDA_POSTAGENS.csv`. Priorizar cortes com fala (renderam 3x a 5x mais views no YouTube) e agendar a próxima janela de 30 dias do TikTok. Não agendar nada no Instagram (desativado).
3. **Futuro (depois da aprovação da Google Play Console):** esteira de APKs/AABs (Portal unificado + apps por produto, React/Vite, flavors, CI/CD).

## Pendências do Isaias (resumo de `TAREFAS_PENDENTES_ISAIAS.md`)
- **WEB SHARD**
  - [ ] Conferir no leitor (logado como admin) os caps. 02 e 03 em pt/en/es: abrem e mostram 65 e 63 páginas.
  - [ ] Aprovar títulos: cap. 02 "The Illusion Script" / "El Guion de Ilusión"; cap. 03 "Bad Habits of Illusion" / "Malos Hábitos de Ilusión" (`src/data/episodios.json`).
  - [ ] Aprovar adaptações: cap. 02 ES "¡VALISTE...!" e "MEDUSA DESPERTÓ."; cap. 03 EN "THERE ARE... NO... RULES!!!"; cap. 03 ES "te jodiste, idiota" e "lo bateó la nueva".
  - [ ] Conferir ou apagar `WEBSHARD/LDI/_descartadas/`.
- **Ferramentas de IA**
  - [ ] Codex: logado na conta Panorama, mas é só reserva (contas antigas bateram o limite de imagem). O arquivo cita volta em 07/11, data que já passou: confirmar se liberou.
  - [ ] Gemini (Nano Banana 2): só `GEMINI_API_KEY_PANORAMA` tem cota de imagem. As outras 3 contas precisam de cobrança ativa no AI Studio.
  - [ ] Pollinations: o filtro barra páginas com briga e palavrão. Usar só em página leve.
- **Gangues**
  - [ ] Testar a briga automática no Mercadão (Feira) e nos outros bairros com conta admin. Desde a v10.375.3 ela trava só na sala do chefão.
- **Projeto**
  - [ ] `src/data/historias/lutas-de-ilusao/pt/capitulo-03.md` tem mudanças sem commit (ainda não publicadas). Não mexer sem o Isaias.
- **Coreano (WEB SHARD 01, experimento)**
  - [ ] 53 páginas em `WEBSHARD/LDI/01/KO` (fora do site). Página 03 ainda com linha borrada no aviso 16+.
  - [ ] Revisão de um coreano nativo antes de publicar em qualquer lugar. Revisões em `LAB-NVIDIA/revisao_ko_01.json` e `revisao_ds_01.json`.
