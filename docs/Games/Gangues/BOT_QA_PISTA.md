# Bot de QA + Gravação — LDI Gangues, Mundo 1 (A Pista)

Estudo feito em 26/11/2026. Base para um bot Playwright que (1) joga como jogador normal até vencer o 1º chefe caçando bugs e (2) grava a partida inteira em vertical para virar shorts.
Caminhos relativos a `src/pages/games/Gangues/` (G/).

## Ambiente
- Rodar: `npm run dev` (Vite :5173), rota `/games/ldi-gangues`. Produção: https://illusionfight.com/games/ldi-gangues
- **Guest funciona sem Supabase** (GanguesRoute.jsx:162) — joga em memória; **não dar reload** (perde tudo).
- Ganchos só em dev: `window.__ganguesStore` (Zustand completo), `__ganguesDebugFight(ids)`, `__ganguesDebugFase(fase,[1,3])`, `?debugmapa=1`.
- Playwright 1.61 instalado, browsers NÃO (usar `channel:'chrome'` → /usr/bin/google-chrome, ou `npx playwright install chromium`). ffmpeg em /usr/bin.
- Nenhuma spec existente cobre Gangues.

## Conta do bot (decisão 26/11/2026)
- Conta fixa no Supabase de produção: `bot.qa.gangues@illusionfight.com`, senha em `.env.local` (`BOT_QA_EMAIL` / `BOT_QA_PASSWORD`). User id `38d10bc8-1a71-44c3-8f27-f6b5c85bdbf9`. Confirmação de email está OFF.
- O bot joga **logado** (não guest): o save persiste em `gangues_saves`/`gangues_fichas` e serve para jogar os próximos mundos depois. Login via `/login` como em `e2e/routes.spec.js`.
- Com login, o fluxo passa por `save-select` (`.gang-saves__spray--primary` para fundar, `.gang-saves__card` para continuar).

## Escopo: jogar como jogador real (não só correr até o chefe)
Checklist que o bot deve exercitar e registrar:
- Grind: farmar tretas repetíveis/rinha, subir nível dos personagens, ver level up e XP.
- Equipar: loja, comprar e equipar armas/armaduras, forjar na oficina, conferir que o bônus aparece na ficha.
- Itens: bolsa (I), usar poção/consumível em combate (`.gang-orb-opt--item`) e fora dele, drops.
- Recrutamento: novas recrutas (vaga liberada pós-chefe), escalação, troca de bando.
- Recursos: grana, rep, sucata, descanso, agiota (pegar e pagar dívida), socorro pós-derrota.
- Coleção/troféus (GanguesTrofeusLista), ficha (F), tutoriais todos vistos.
- Combate manual E automático, multidão sim/não, talentos (`.gang-orb-talento`), derrota proposital.
- Puzzle Simon (ferro), papos com todas as escolhas, encontros aleatórios (moto/polícia).
- Persistência: sair e voltar (reload) e conferir que o save mantém tudo.

## Gravação vertical
UI é mobile-first (colunas 420px). Viewport `432x768`, `deviceScaleFactor 2.5` → 1080×1920. Altura >700 evita controles compactos.
`recordVideo` do Playwright ~25fps/qualidade média; para qualidade de short, usar CDP `Page.startScreencast` (Chrome :9222) ou frames + ffmpeg.

## Pré-semear localStorage (elimina prompts/tutoriais)
- `ldi-gangues-controle=teclado`
- `ldi-gangues-tutorial-visto:<id>=1` para `cena_intro:pista`, `alvo_farol_v3` (**trava o bot se não pré-semear**), `combate_v4`, `ko`, `multidao_v4`, `xp_v2`, `escalacao_v1`, descanso
- `ldi-gangues-auto:guest=1`, `ldi-gangues-briga-auto:guest=1`, `ldi-gangues-multidao-escolha:guest=nao`, `ldi-gangues-velocidade-auto=3`
- Para **gravação**, NÃO pré-semear tutoriais/diálogos se quiser mostrar a experiência real.

## Fluxo (state machine `fase`, URL não muda)
loading → [pergunta controle] → naming (`#gang-nome-input`, `.gang-naming-spray`) → lobby (`.gang-lobby-convite__entrar`) → create (recrutar 2: card central → `.gang-sheet-modal__select` → `.gang-sheet-modal__close` → `.gang-recruit__arrow--right` → … → `.gang-recruit__confirm`; sugerido Trinca+Fenda) → modes (`.gang-modes-dif-btn--facil`, `.gang-modes-card--historia`) → story (`button.gang-world__region-label` "A Pista" → "Sim, bora") → territorio (cena) → TretaVS (`.gang-cena-btn--go`) → combat → victory (`.gang-match-result-btn`, `.gang-progression-prompt__confirm`, `.gang-report-primary`).
Diálogos: `.gang-dlg-skip` / Esc; tips: `.gang-tip-overlay .gang-dlg-skip`.

## Controles
- Cena: setas/WASD **segurando** (20px a cada 110ms); E/Enter interage (`.gang-world-interagir`); B briga-auto; I bolsa; F ficha. Analógico trava em automação — usar teclado.
- Pinos sem data-id → navegar por coordenadas (`data/cenas/pista/posicoes.js`) lendo `cenaProgresso.pista.posicao` no store.
- Combate: `button.gang-orb` abre por **pointerdown/up, não click**; tecla A ataca; `.gang-orb-auto` liga automático.

## Progressão da Pista até o chefe
1. sinal (NPC patrulha) → 2. ferro (Simon 5 rodadas; botões `disabled` durante exibição, aceso = `scale(1.05)`) → 3. achado (+sucata) → 4. oficina (interior, 2 sucatas) → 5. beco, beco_2, beco_3, sinaleiro, rasteira_velha
6. Portão abre com `['sinal','ferro','beco','beco_2','beco_3','oficina','sinaleiro','rasteira_velha']` → túnel (tunel_m1..m3)
7. posmuro_1 → posmuro_2 (**rep ≥ 25**) → galpão: galpao_m1, galpao_m2 (rep ≥25), escritório, **breu (260,120) = Chefe Carvão** (enemy 1500, orçamento 48 pts, 2 corpos, não suaviza).
- Bloqueios: **qualquer dívida no agiota bloqueia o chefe**; tropa toda no chão; briga-auto desligada na área do chefe (iniciar manual). Nível recomendado 20.
- Estratégia: fácil + combate auto; farmar beco_3/rinha com briga-auto até nível ~20 e rep 25; curar no descanso (birosca, 10 grana); quitar dívida.
- **Dívida sem grana pra pagar → Clube da Luta** (bot, 02/12/2026): se `dívida > 0` e `grana < dívida`, o bot vai no agiota do mundo (`CFG.agiota`), escolhe "▸ O Clube da Luta" → "Topar", toca a cutscene, sobe até a porta no saguão e "ENTRAR NA RODA", luta as 3 rondas no automático. Ajeite entre rondas: só aceita se alguém caiu ou a vida média < 60% (vencer a ronda 3 zera a dívida com ou sem ajeite; o ×2 só fica se perder — então só paga o risco quando a tropa está mal). Log: `Clube: venceu a ronda N/3 …`, `CLUBE VENCIDO: dívida X → 0` ou `Clube PERDIDO …`. Perdeu → volta ao farm e só tenta de novo 2 níveis acima (ou 40 ciclos). Sem entrar → BUG `clube`.
- Derrota desliga automáticos — religar. Encontro aleatório aos 5 min na rua (moto, depois polícia), interrompe farm.
- **Sucesso:** `__ganguesStore.getState().cenaProgresso.pista.boss === true`.

## Timings
Fade interior 2200ms · turno inimigo 2200ms (fallback 12s) · fala final 2600ms + botão próximo 1400ms · anúncio briga-auto 1,2s · auto-avanço pós-vitória 2s/3s.

## O que o QA deve registrar
Erros de console/pageerror, requests falhos, tela sem mudança >30s (travamento), screenshots por etapa, tempo por etapa, nível/rep/grana/PV ao longo do run, regressões conhecidas (portão abrindo; XP não reaplicado no Voltar; tutorial farol fechando).

## Medir fluidez do movimento
`MEDIR=1 node bot-gangues/bot.mjs` entra na Pista, segura cada seta 1,5 s e loga `MEDIDA` (px por quadro do boneco e da câmera, quadros parados). Em 27/11/2026, depois do `useGanguesCenaSuave`: andando livre, 0–1 quadro parado e velocidade entre 0,8 e 1,3 px/quadro (com a animação por passo antiga, já trocada pra linear, ainda era ~50% dos quadros parados).

## Métricas de balanceamento
- `bot-gangues/metricas.mjs` (ligado sempre no `bot.mjs`): um script na página assina o `window.__ganguesStore` e grava um evento por linha em `bot-gangues/out/metricas_<mundo>.jsonl` (acrescenta; várias execuções no mesmo arquivo). Eventos: `luta` (ponto, tipo história/farm/rinha/clube/chefe/aleatória pelo `storyTarget`, fichas em pontos A+H+D+PV+PM do inimigo e da tropa, nível máx/médio, resultado, rodadas, duração, XP por lutador pela diferença de `xp_total`, grana, itens, vida antes/depois, Multidão, poções), `nivel` (por lutador), `ponto`/`chefe` (resolvidos da cena), `grana` (com origem: loja, ferreiro, descanso, socorro, dívida, rinha, clube, luta), `divida`, `acao` (cada ida do bot: rótulo, duração, ok) e `execucao`.
- Resumo: `node bot-gangues/metricas-resumo.mjs` → `bot-gangues/out/BALANCEAMENTO_MEDIDO.md`.
- Medir do zero: `node bot-gangues/snapshot-save.cjs salvar <nome>`, `node bot-gangues/resetar-save.cjs`, apagar `out/metricas_*.jsonl` e `SLOT="Bonde Medido" bash bot-gangues/tres_mundos.sh`.
- Página recarregada no meio (dev server) é retomada: o bot detecta que o planejador sumiu, volta pra cena e reinstala; as métricas reinstalam sozinhas (addInitScript).

## Regras do jogo que o bot segue (03/12/2026)

- **Montar a gangue:** cada mundo dominado abre 1 vaga no elenco (2 + dominados, até 10). O jogo **não entra em bairro com vaga aberta**: abre o recrutamento antes (`GanguesRoute`). O recruta tem **nível fixo pelo mundo que abriu a vaga** (teto da Rinha do mundo − 5): vaga da Pista 21, Feira 26, Baixada 38, Vila 53, Morro 65, Alto 78, Laje 94. O recrutado entra sozinho na tropa. O bot trata a tela `recrutamento` e, ao entrar, também confere vagas (`recrutarSePrecisa`). O botão do lobby é `.gang-roster-carousel__recrutar`.
- **Dívida:** com dívida, vai pro **Clube da Luta**, **curando a tropa antes**. Perdeu, farma 1 nível e volta. Dívida grande é design (uma vitória no Clube quita tudo).
- **Briga em Multidão:** aceita sempre. Ela só resolve a luta em grupo mais rápido, sem mudar o bando.
- **Descanso:** com a tropa toda caída o "Descansar" comum não aparece (só curava quem está de pé). Sobram "Recuperar com os caídos" e o fiado.
- **Janela do "celular como controle"** (LDI Controller, em desenvolvimento): se abrir, o bot fecha sozinho a cada 3 s (`.gcc-painel`).
- **QA de caos:** `CAOS=0.15 bash bot-gangues/tres_caos.sh` (`CONTINUAR=1` continua do mesmo save). Rodar como serviço: `systemd-run --user --unit=ldi-qa-caos ...`. Relatório em `docs/Games/Gangues/RELATORIO_QA_CAOS.md`.
