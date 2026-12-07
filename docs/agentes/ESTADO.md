# Estado atual
> Quando ler: no início de toda sessão. Atualizar ao fim de cada tarefa (substituir, não acumular).
> Atualizado: 2026-12-07

## Versões no ar (tabela jogo | versão)
Fonte: `src/config/version.js` (HEAD) e git log dos últimos 4 dias.

| Jogo | Versão |
|---|---|
| Site (SiteLDI) | 10.487.100 |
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
- **Jack Dream Beer: resíduos da visão do Isaias (07/12).** Não confirmado no git: combos e poder especial de Jack, Kim e Nina; HP no topo da tela (o HUD 1951 entrou em 0.14.9/0.14.11, conferir se cobre). Depois de cada bloco, rodar o Bot de Caos do Jack (ver doc `qa-caos-jack` na memória; conferir o comando antes de rodar).
- Nenhuma outra tarefa de código em execução segundo o git.

- **LDI Tama → APK Play Console (Gemini Neon, conversa `faf0f4b8`):** APK debug 4.4.1 aprovado no QA (390×844, 360×740). Commits 4.4.0/4.4.1 **só locais, sem push nem deploy, por pedido do Isaias**. Falta: (1) sprites dos 4 puzzles no ChatGPT (bloqueado: Chrome deslogado do ChatGPT) → vira 4.4.2; (2) teste no celular do Isaias + tirar a bolinha estilo Pokébola de `puzzle-picnic.webp`/`cenario-dia.webp`; (3) keystore + AAB release (`bundleTamaRelease`), política de privacidade com URL, ficha da loja PT/EN/ES + feature graphic 1024×500 + prints, IARC, Data Safety, teste interno.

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
