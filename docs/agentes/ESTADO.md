# Estado atual
> Quando ler: no início de toda sessão. Atualizar ao fim de cada tarefa (substituir, não acumular).
> Atualizado: 2026-12-08

## Versões no ar (tabela jogo | versão)
Fonte: `src/config/version.js` (HEAD) e git log dos últimos 4 dias.

| Jogo | Versão |
|---|---|
| Site (SiteLDI) | 10.487.108 na main; no ar ainda 10.487.105 (deploy pendente) |
| LDI Tama | 4.4.1 |
| Jack Dream Beer | 0.14.11 (JACK_PREVIEW_VERSION; JACK_VERSION 5.4.1) |
| LDI Lendas | 3.57.6 |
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
| Outros (PP, TS, TM, KP) | 2.3.2, 6.0.6, 6.0.4, 1.4.2 |

## Em andamento (com comando para retomar, se houver)
- **Chaves cruas no Lendas (08/12, Opus):** a tradução da área (`src/i18n/lendas/<lang>.json`) chegava depois da tela. `LanguageProvider` agora cobre a tela (`.ldi-traduzindo`) até a área/idioma carregar; testado com JSON atrasado 3 s: 0 chave visível. v10.487.108 na main.
- **Boot do portal (08/12, Opus):** PWA ficava preso no texto cru de SEO quando o bundle falhava/demorava (vinheta sumia aos 4 s). Corrigido em `index.html` (vigia: recarrega sem cache até 2x, depois "Tentar de novo" PT/EN/ES), testado no Playwright (normal, 404, lento). Commit na main em v10.487.106; **falta o deploy no gh-pages** (passo 5 do DEPLOY.md), barrado pela permissão automática do Claude Code: o Isaias libera ou roda.
- **Jack Dream Beer: resíduos da visão do Isaias (07/12).** Não confirmado no git: combos e poder especial de Jack, Kim e Nina; HP no topo da tela (o HUD 1951 entrou em 0.14.9/0.14.11, conferir se cobre). Depois de cada bloco, rodar o Bot de Caos do Jack (ver doc `qa-caos-jack` na memória; conferir o comando antes de rodar).
- Nenhuma outra tarefa de código em execução segundo o git.

- **LDI Tama → APK Play Console:** 4.4.1 no ar (v10.487.100). Mobile tem repo privado `lutasdeilusao-cpu/illusion-fight-mobile`. Bot de QA no APK em `mobile/qa/apk` (`node qa/apk/rodar.mjs --sessao sN`, fora da sandbox, emulador `flyid_teste`): sessão s1 rodou 27 etapas via CDP, 0 crítico/alto; 2 médios fracos (bot não arrasta comida; tela 360×640 px irreal). Lacunas do bot: Opções, troca de idioma do sistema, fonte 130%, monkey inconclusivos. Pré-lançamento 4.5.0 (site 10.487.101) na cópia local: cooldown de Carinho/Conversar, tutoriais por mecânica e congelamento semanal de sequência; regressão do save validada em Node. QA visual pendente. Expedições offline, desbloqueio de pets e expansão de vínculo seguem entre as propostas de `mobile/docs/ANALISE_GAMEPLAY_TAMA.md`. Falta: sprites dos puzzles (ChatGPT deslogado) → 4.4.2; tirar bolinha Pokébola de `puzzle-picnic.webp`/`cenario-dia.webp`; teste longo no celular do Isaias; keystore (guardar fora do PC) + AAB release; política de privacidade, ficha PT/EN/ES, banner 1024×500, IARC, Data Safety, teste fechado (12 testadores × 14 dias).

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
