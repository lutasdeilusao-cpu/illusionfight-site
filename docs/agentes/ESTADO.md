# Estado atual
> Quando ler: no início de toda sessão. Atualizar ao fim de cada tarefa (substituir, não acumular).
> Atualizado: 2026-12-11

## Versões no ar (tabela jogo | versão)
Fonte: `src/config/version.js` (HEAD) e git log dos últimos 4 dias.

| Jogo | Versão |
|---|---|
| Site (SiteLDI) | 10.487.176 (no ar — correções do relatório de QA da Fernanda; site vendido como 100% grátis, assinatura "em breve") |
| LDI Tama | 4.6.1 |
| Jack Dream Beer | 0.14.12 (JACK_PREVIEW_VERSION; JACK_VERSION 5.4.1) |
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
| Super Trunfo novo (`/games/toptrumps/confronto`, só admin) | TS 6.6.0 |
| Outros (PP, TM, KP) | 2.3.2, 6.0.4, 1.4.2 |

## Em andamento (com comando para retomar, se houver)
- **Relatório de QA da Fernanda (11/12, v10.487.175–176).** Corrigidos busca, rodapé, /assinar (100% grátis), datas "em 2027", 404 sem redirecionar, vinheta pulável e 1x por sessão, títulos atrás da navbar, pausa do Lendas. Pendentes: QA-04 (comentários), QA-13 (layout desktop dos jogos), QA-15 (acessibilidade dos canvas), Gangues sem "voltar aos games", arte das cartas do Trunfo. QA-14 (música): não pôr trilha; a Rádio Nina cobre isso.
- **Super Trunfo Confronto.** Revisão visual QA6 na main local (site 10.487.167, TS 6.7.8). Abertura com sprites dos cinco modelos, som e revelação em sequência. Mesas com fundo próprio, retratos dos rivais e balão junto ao falante. Diálogos desktop ampliados e estante com silhuetas dos troféus bloqueados. Importados 46 retratos (031–076) em WebP 683×1024. Build local e QA nos cinco modos com 166 verificações sem falhas, além de 33 a 360 px. Grade em `/tmp/st-qa6-grade.jpg`. A migração SQL da carteira continua sem aplicação. Ver [SUPER_TRUNFO_ENTREGA4](../Games/TopTrumps/SUPER_TRUNFO_ENTREGA4.md).
- **Jack Dream Beer: resíduos da visão do Isaias (07/12).** Não confirmado no git: combos e poder especial de Jack, Kim e Nina; HP no topo da tela (o HUD 1951 entrou em 0.14.9/0.14.11, conferir se cobre). Depois de cada bloco, rodar o Bot de Caos do Jack (ver doc `qa-caos-jack` na memória; conferir o comando antes de rodar).
- Nenhuma outra tarefa de código em execução segundo o git.

- **LDI Tama → Portal & APK Play Console:** **4.6.1** no portal (site **10.487.136**): áudio completo no R2 (`site/audio/tama/`), casa com 5 cômodos (12 cenários `comodo-{banheiro,cozinha,quarto,quintal}-{dia,tarde,noite}.webp` + sala) e passeios (10–30 min, com presente), todas as 10 folhas `-anim2` limpas ativas, molduras de HUD, Opções em seções, Créditos e save web v4. Na Google Play (`com.illusionfight.tama`, trilha Teste fechado - Alpha): **4.6.0** (`4006000`) em análise; não gerar novo AAB até concluir essa revisão. Falta para polish: sprites dos puzzles, tirar bolinha Pokébola de `puzzle-picnic.webp`/`cenario-dia.webp` e teste físico no celular do Isaias.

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
