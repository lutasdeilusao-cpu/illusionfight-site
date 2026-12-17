# LDI Tama (Tamagoshi LDI)

> Quando ler: antes de mexer em `src/pages/games/Tamagoshi/**` ou no QA de caos do Tama.
> Atualizado: 2026-12-10

## Onde fica
- Rota: `/games/tamagoshi` (`Tamagoshi.jsx`). Só admin (fora do catálogo da T1); entra no 2º quadrimestre (15/03/2027), junto com Jack e LDI Arena.
- Código: `src/pages/games/Tamagoshi/` (`screens/` incl. `Titulo2`, `Selecao2`, `Partida`, `Santuario2`, `Alimentar`, `Banhar`, `Brincadeira`, `Passear`, `Gacha`, `Loja`, `Luto`; `components/` incl. `AtividadeInterativa`, `MercadoModal`, `MinigamesModal`, `OpcoesModal`, `QaHudModal`, `TamaSprite6x`, `useTamaInput`; `data/` criaturas, evoluções, `tama2Catalog`, `tama2Economy`, falas pt/en/es; `store/useTama2Store.js`; `arte/` cenários e minis; `engine/tamaNotifications.js`).
- Versão: `TAMA_VERSION` em [`src/config/version.js`](../../src/config/version.js) (4.6.1 em 09/12/2026; versões do 4.4.1/4.5.1 citadas na spec da Unity estão defasadas).
- Arte-fonte dos 10 pets (Alion, Draken, Indye, Kaiser, Kronik, Kroum, Lenna, Ninka, PopyStar, Yawaru): `../../../JOGOS/Tamagochi/`.

## Estado atual (v4.6 = "Tama 2.0 + Casa + Áudio")
- 10 pets; casa com 5 cômodos (sala, cozinha, banheiro, quarto, quintal) + passeios (10–30 min, espontâneo ou pelo botão Passear, às vezes com presente); 3 períodos (Dia/Tarde/Noite); até 3 pets simultâneos; tela inicial (Continuar/Novo Jogo/Opções/Créditos/Sair); molduras de HUD (`hud-barra-topo`, `hud-painel-lateral`, `hud-barra-status`); Mercado, 5 minigames, bonificações e notificações; PT/EN/ES dedicado.
- Áudio completo no R2 (`site/audio/tama/`, enviado por `scripts/site-r2.py`): música calma de menu separada da gameplay, SFX de UI/Jogo com variação de pitch, vozes dos pets (`Pets/<slug>/<emocao>_N.ogg`, fallback `_generico`), som ambiente por período (interno vs quintal). Opção única Ambiente (padrão) vs Rádio Nina (começa desligada) + liga/desliga SFX. Licenças na tela de Créditos (`CreditosModal`).
- Sprites sheets animados 4x4 RGBA: `-anim` (Idle, Comendo, Brincando, Banho) + `-anim2` (Sono, Fome/Triste, Andando, Carinho — todos os 10 pets ativos). Cenários específicos de cômodo (`comodo-{banheiro,cozinha,quarto,quintal}-{dia,tarde,noite}.webp`, 12 cenários) carregam por glob com fallback no cenário base da sala.
- Save web versionado (`version: 5`, `esquema: 7` = contrato da Unity; `migrarSaveTama` + `store/tamaSaveV5.js`, aditivo; 3 slots por conta decididos, ainda não implementados) com proteção de timers contra relógio voltando.
- Opções em gameplay por seções (Áudio / Jogo / Ações) com "Voltar ao menu principal" com confirmação; botão voltar não leva direto ao título; dicas de troca de pet só com 2+ pets.
- Atividades interativas reais: arrastar comida até a boca, esfregar esponja no banho, rebater bolinha 5x (mouse/touch/teclado/gamepad).
- HUD de QA e Modo Acelerado existem para teste; Esc/Gamepad B fecha Opções.

## Unificação com a Unity (Switch)
- Plano e decisões: [TAMA_UNIFICACAO](TAMA_UNIFICACAO.md). Conteúdo vem da Unity via `scripts/tama-sync.py` (`conteudo/` no git; arte WebP no R2 `site/tama/art/`, helper `engine/tamaAssets.js`). Lote 0 feito; lotes 1-8 pendentes. Web/APK = retrato mobile first.

## Regras de design / decisões
- Entrada em 4 dispositivos sempre: mouse, touch, teclado, gamepad (`useTamaInput`); toda atividade nova nasce com os quatro.
- Camada de plataforma em 2 eixos (mobile/desktop); full-screen no desktop não pode esmagar o palco, e 3 pets precisam caber no celular.
- Sprites sempre RGBA com alpha 0 real (não magenta + recorte; ver [UI_JOGOS](UI_JOGOS.md)); arte pela automação do ChatGPT, nunca pelo Codex.
- Tutorial na 1ª vez de cada mecânica nova, com Pular ([UI_JOGOS](UI_JOGOS.md)).
- Sem save local de jogo; progresso só na conta (regra geral do AGENTS.md).

## QA / bot
- `scripts/qa-tama-caos.mjs` (Playwright; `TAMA_QA_URL`, default o site de produção; gamepad virtual `__MOCK_PAD__`; falha em `pageerror`, `console.error` e assets 4xx de `tama-`/`cenario-`/`titulo-tama`), em viewports mobile e desktop.
- Problema achado se corrige no jogo; "pronto" só com prints em vários tamanhos.

## APK Android (1º app independente, Google Play)
- Projeto Capacitor em `mobile/` (`appId com.illusionfight.tama`, flavor `tama`, `webDir dist/tama`). **`mobile/` e `docs/Mobile/` ficam no `.gitignore` de propósito** (ordem do Isaias: "tecnologia nossa, fica local"; o repo do site é público). Nunca commitar no SiteLDI.
- Plataforma: `src/platform/index.js` (2 eixos). Build debug: `mobile/output/tama-vX.Y.Z-debug.apk` (`versionCode` = 4004001 pra 4.4.1).
- Keystore de release: ainda não existe; vai em `~/.ldi-mobile-secrets/` (`release.keystore` + `keystore.properties`), fora de qualquer git.
- Gradle sempre em baixa prioridade (`nice -n 19`).
- Estatísticas de uso (só app nativo): `engine/tamaAnalytics.js` agrupa eventos e envia a cada ~30 s e ao pausar para `public.app_events` (migration 068: INSERT anônimo com checks de lista fechada, SELECT só admin; resumo em `app_events_resumo`). `install_id` é UUID aleatório do 1º uso, sem dado pessoal e sem ID de publicidade. Opção "Estatísticas de uso" em Opções (ligada por padrão). Evento novo exige entrar no check `app_events_event_ck`.

## Docs relacionados
- [UI_JOGOS](UI_JOGOS.md) · [BALANCEAMENTO](../Games/BALANCEAMENTO_DE_JOGOS.md) · [SITE_MAP](../../SITE_MAP.md)
