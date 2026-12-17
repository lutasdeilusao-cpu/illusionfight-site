# LDI Gangues

> Quando ler: antes de mexer em qualquer coisa de `src/pages/games/Gangues/**`, no catálogo/balanceamento do Gangues ou no bot-gangues.
> Atualizado: 2026-12-07

Fonte integral das decisões (com histórico e causa raiz): [`.claude/rules/gangues.md`](../../.claude/rules/gangues.md). Este arquivo é o resumo operacional; na dúvida, vale o arquivo de regras.

## Onde fica
- Rota: `/games/ldi-gangues` (`GanguesRoute.jsx`); no catálogo da T1 (lançamento 15/11/2026).
- Código: `src/pages/games/Gangues/` (`data/cenas/<bairro>/`, `engine/`, `hooks/`, `components/`, `clube/`, `assets/`). i18n: `src/i18n/gangues-<lang>.json` (pt/en/es, sempre os 3).
- Versão: `GANGUES_VERSION` em [`src/config/version.js`](../../src/config/version.js) (3.130.0 em 07/12/2026). Toda mudança sobe a versão do jogo + `SITE_VERSION` + SITE_MAP.
- Antes de todo deploy: `node scripts/gangues-css-audit.cjs` (ERRO barra o deploy; CSS foi refatorado em set/2026, sem classe morta, sem `inset:0` fixed vazando no desktop).
- 7 bairros: Pista, Feira, Baixada, Vila, Morro, Alto, Laje. Pista e Feira já são "cena" (dado); os outros seguem o formato antigo até receberem o mesmo tratamento.

## Progressão e atributos
- Atributo: SEMPRE +1 flat por nível; nunca custo escalonado (Isaias reverteu em 12/09/2026 depois de jogar: "estilo Ragnarok, todo nível sobe atributo"; já tentado duas vezes). Não reintroduzir sem pedido explícito + playtest. Catálogo regenerado por `scripts/gangues-regen-catalog.cjs`.
- PV/PM são atributos separados (mantido). Termos de ficha renomeados pra gíria de rua (Habilidade/Ataque/Defesa -> nomes temáticos; ver regras).
- Talentos: técnica base sempre; só 2 talentos vão pra luta, ativo OU passivo (v3.91.0 substitui a regra "passiva sempre vale"); toda tela que mostra talento mostra o efeito (`describeGanguesSpecialEffect`).
- Equipamento em FAIXA (`bonus:{A:[min,max]}`, PV/PM fixos) + aprimoramento; faixas ficam em `combatente.equipDados`. Exclusivo por bairro (7 categorias + épico de chefe); onde sai cada peça mora só em `data/ganguesEquipDistribuicao.js`.
- Time mora no save (`storyProgress.__time`, mín. 2, máx. 6); tela `GanguesEscalacao.jsx`.

## Balanceamento (decisões do Isaias)
- Pista = NÍVEL FIXO ponta a ponta (não persegue a ficha do jogador): 1ª luta (`sinal`) é exceção "muito fácil de propósito" (3 pts); depois sobe de 3 em 3 sem exceção (`beco`=8 ... Carvão=30, chefe quebra o padrão de propósito). Por quê: `calcularPontosTime` soma só atributo cru e ignora equipamento; escala dinâmica deixava chefe fraco.
- Dupla de inimigos: um com a ficha oficial do ponto, o outro 2-3 níveis abaixo (`GANGUES_DUPLA_DEDUCAO_MIN/MAX`); nunca desconto uniforme nos dois.
- Luta de território tem bando FIXO (`ganguesBandoFixo.js`): carta TretaVS e luta usam o mesmo bando; carta nunca pode mentir sobre a ficha.
- O inimigo mais forte de cada território é o chefão: `tetoTerritorio` (Pista 30, Feira 52). Mínimo de inimigos por bairro `GANGUES_MIN_INIMIGOS` (Feira 2 ... Laje 7), vale até na Rinha/Clube.
- Rinha = grind: 8 a 4 abaixo da ficha do mais forte (`GANGUES_RINHA_FAIXA/TETO`), luta forte (= ficha) a cada 5-8 lutas, nunca acima; teto de nível = chefe do bairro - 9 (Pista 20, Feira 24, Baixada 37, Vila 50, Morro 63, Alto 76, Laje 91); quem está no teto recebe 0 AP. Rinha deve abrir cedo em todo bairro.
- Jogo de gangue, não RPG clássico: precisa de mais Briga em Multidão; quem avança sem grindar perde tempo (não progride). Multidão só com 6+ lutadores (`GANGUES_MULTIDAO_PISO`); switch liga/desliga a qualquer momento; escolha gravada por save.
- Encontro aleatório de rua rola por tick de 110 ms, não por "passo": calibrar pela média em segundos.
- Dívida do Clube é design: "ajeite" do agiota dobra a dívida se perder; UMA vitória no Clube quita tudo ("não se desespera, fique mais forte"). NÃO reduzir a espiral.
- Aposta SÓ na birosca (Banca do Tio Dado e Clube sem dívida). Sem game over: derrota na cena arrasta a tropa à birosca e cobra a recuperação (`destinoSocorroDerrota`).
- Equipamento/XP: XP pela curva do nível (luta justa ~5,5 lutas/nível, Rinha ~11).
- Ref. numérica: [GDD](../Games/Gangues/LDI_GANGUES_GDD.md), [BALANCEAMENTO](../Games/BALANCEAMENTO_DE_JOGOS.md).

## Motor e arquitetura
- Território novo entra SÓ com dado (`data/cenas/<id>/index.js`: `ruas`, `muro`, `postes`, `posMuro`, `barreiras`...); o motor de cena não conhece bairro. Campos genéricos já existem (`trem`, `respeito`, `alerta`, `comodo.escuro`, `__chefe` em qualquer interior, `poi.fuga`, `tipo:'jogo'`): reusar antes de criar motor.
- Cômodo apertado -> cômodo novo (sala dos fundos pra agiota/aposta), nunca empilhar pino. Prédio de vários andares = um interior por andar com `passagem`.
- Uma regra de combate só: `engine/ganguesRegrasCombate.js` (motor normal e Multidão usam o mesmo; regra nova entra ali, nunca duplicada).
- Clube da Luta é módulo independente (`clube/`). Colisão sempre no dado; arte nunca define colisão (`hitsSolid` tem 2ª regra além de `collidersDaCena`).
- Mapa/cômodos em pixel art por bloco (`cena.fundo={blocos,blocoH}`), com fallback pra CSS se imagem falhar. Mapa da Pista voltou ao CSS puro até a arte nova ser refeita.
- Farm calculado SÓ na Rinha infinita; fora dela o jogo segue ao vivo no fundo. Estado que precisa sobreviver ao app ir pro fundo mora no SAVE, nunca em variável de módulo. Com automático ligado o jogo não pausa (`useGanguesManterVivo`: `<audio>` de ruído de 2 s + timers no Worker). Automático é lembrado entre lutas (`useGanguesAutoLembrado`).
- Save: reparo de save ruim vai NO CARREGAMENTO (`loadStoryProgress`), não só a correção da causa. "Já visto" de tutorial é escopado por save (nunca localStorage global; cuidado com `useState(()=>jaViu(saveId))` se `saveId` chega depois).
- Teclado/Steam: tudo por `hooks/useGanguesTeclado.js` (overlay usa `prioridade` 1). Opções (som/controles) em `GanguesOpcoes.jsx`; todo som passa pelo `sfx` master.
- Sem save local: progresso só na conta (regra geral do AGENTS.md). Única exceção, aprovada pelo Isaias em 10/12/2026: o rascunho do convidado abaixo, que só existe até ele criar conta.
- **Convidado (sem conta) tem save no navegador e ele vira save na nuvem ao criar conta** (10/12/2026, funil da vaga no LinkedIn). `store/ganguesConvidado.js`: o store grava sozinho em `localStorage['ldi-gangues-convidado:v1']` (só sem `_userId` e com elenco), `restaurarConvidado` devolve ao recarregar, e a `GanguesSaveSelect` chama `migrarConvidado` se a conta tiver vaga (cria/reaproveita o save, insere as fichas, grava o corpo, apaga o rascunho, abre o save). Migração tem trava de módulo: a tela monta 2× (StrictMode) e já gerou 2 saves iguais. Campo novo no save = entra também em `CAMPOS_CORPO`/`CAMPOS_FICHA` desse arquivo. Teste: `scratchpad/qa-convidado.cjs` (5/5 do zero).

## UI / arte
- Regras gerais em [UI_JOGOS.md](UI_JOGOS.md). No Gangues a UI é arte (CSS praticamente abolido nas peças), retrato sempre com fallback: todo `<img src>` do módulo tem `onError` (conexão ruim mostrava quadrado vazio). Overlay de PAI com `opacity` esmaga filho (foto de KO sumia).
- Farol universal nos pontos da rua: vermelho = não enfrentou, amarelo = opcional, verde = enfrentou (status de progresso, não cor do bairro).
- Corpo inteiro no card de recrutamento: apresentação automática frente/perfil/costas a cada 2-3 s (toque não era descoberto); `height` em % em filho de grid com `place-items` corta, medir no elemento certo.
- Medir com Playwright em 360x640/390x844/412x915 antes de afirmar que um corte foi corrigido.
- Card de "fala final" e telas fora do combate também precisam de retrato (passe de retratos cobre TODAS as telas; checar o card específico).
- Debug de colisores: botão no jogo (sem barra de endereço no celular), mostra TODOS os colisores incluindo faixa do muro.

## Lore (fonte manda)
- Gangues é PREQUEL: acontece ~10 anos ANTES de o Alan nascer; o Alan não aparece nem é citado pelo nome em nenhum texto do jogo. O conto 02 "Alan, o Campeão" manda sobre o GDD (Alan no jogo, se aparecer em arte, é criança ~10 anos).
- Chefe morto da Baixada = Velho do Valão (EN Old Man of the Ditch, ES Viejo del Zanjón), não o Sombra.
- Personagem do Gangues em outro jogo parte do retrato/ficha oficial (`assets/enemies/<id|slug>/neutro.png`, `assets/personagens/<slug>/`, `Artes/Personagens/LDI_Gangues/`); nunca inventar rival genérico, usar os 92 do Álbum (GDD §5).

## QA / bot
- Bot: `bot-gangues/bot.mjs`, doc [BOT_QA_PISTA.md](../Games/Gangues/BOT_QA_PISTA.md). Joga LOGADO numa conta fixa (credenciais em `.env.local`, `BOT_QA_*`), save persiste; escopo = jogador completo (grind, equipar, itens, recrutar, coleção) até o chefe Carvão, com gravação vertical 9:16 (`GRAVAR=1`).
- Só dizer "corrigido" após partida do ZERO (save apagado) em `GRAVAR=1` até o Carvão; dizer o que foi e o que não foi verificado. Fechar Chromes velhos (o bot já faz pkill do Chrome do Playwright; nunca matar o da porta 9222).
- Problema achado no QA se corrige no jogo (`src/`), nunca com desvio no bot. Bot: com dívida vai ao Clube; perdeu, farma 1 nível e volta; fecha a janela do controle do celular; caos não clica no controle.
- Simulações de balanceamento: reproduzir o resolver real (iniciativa H+d3, sem poderes no automático) antes de mexer em orçamento.
- Verificar "sem ligação causal confirmada" é aceitável; não afirmar o que não foi checado (card específico, save avançado).

## Docs relacionados
- [GDD](../Games/Gangues/LDI_GANGUES_GDD.md) · [BOT_QA_PISTA](../Games/Gangues/BOT_QA_PISTA.md) · [RELATORIO_QA_CAOS](../Games/Gangues/RELATORIO_QA_CAOS.md) · [PLANO_ITENS_RANGE](../Games/Gangues/PLANO_ITENS_RANGE.md) · [PLANO_VILA](../Games/Gangues/PLANO_VILA.md) · [PLANO_FEIRA](../Games/Gangues/PLANO_FEIRA.md) · [PLANO_DESKTOP](../Games/Gangues/PLANO_DESKTOP.md) · [UX_REDESENHO](../Games/Gangues/UX_REDESENHO.md) · [CUTSCENES_PLANO](../Games/Gangues/CUTSCENES_PLANO.md) · [PISTA_COMUNICACAO](../Games/Gangues/PISTA_COMUNICACAO.md) · [PROPOSTA_REBALANCEAMENTO](../Games/Gangues/PROPOSTA_REBALANCEAMENTO.md) · [PESQUISA_BALANCEAMENTO_RPG](../Games/Gangues/PESQUISA_BALANCEAMENTO_RPG.md)
- [BALANCEAMENTO_DE_JOGOS](../Games/BALANCEAMENTO_DE_JOGOS.md) · [UI_JOGOS](UI_JOGOS.md) · [CONTROLLER](CONTROLLER.md) · [SITE_MAP](../../SITE_MAP.md)
