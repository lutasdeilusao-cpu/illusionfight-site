# LDI Tama: unificação Unity (Switch) × Web × APK

> Quando ler: antes de portar qualquer conteúdo do Tama Unity para o web, ou de mudar dado/arte/i18n do Tama em qualquer versão.
> Atualizado: 2026-12-10. Status: **Lote 0 (fundação) FEITO** (ver seção F); lotes 1-8 pendentes. Só leitura do Unity; nada de `Docs/Consoles` nem material Nintendo (NDA) entra aqui.

## 0. Princípios

- **Conteúdo único, apresentação separada.** Dado, arte, áudio e texto vêm de uma fonte; a UI é reescrita por plataforma.
- **Switch = paisagem 16:9, só controle.** **Web e APK = MOBILE FIRST em RETRATO (390×844 primeiro, uma mão, ações embaixo), entradas mouse + teclado + TOUCH; gamepad é bônus, não o foco.** Toda tela portada da Unity foi pensada para paisagem + controle e precisa ser REDESENHADA para retrato no celular; desktop é adaptação (coluna centralizada, `safe center`, fundo próprio nos lados). Nunca copiar o layout do Switch.
- Regras do site valem: dark, arte em vez de CSS (PNG alpha 0), tutorial na 1ª vez com Pular, save só na conta, bump de versão em todo commit (ver `DEPLOY.md`, `UI_JOGOS.md`).
- APK = o mesmo web via Capacitor (`mobile/`, flavor `tama`), fica como está. Não portar nada específico para ele agora.

## A) Paridade Unity × Web

Legenda: OK = existe, PARCIAL, FALTA. Web atual (4.6.1, save v4) = Tama 2.0 "cozy": 10 pets, 5 cômodos, Mercado de 9 itens, 5 minigames, passeio automático (10-30 min), missões diárias, streak, baú, vínculo 1-20, opções, áudio no R2. Não existe moeda de trabalho.

| Feature | Unity (arquivo-chave) | Web hoje | Status |
|---|---|---|---|
| Santuário, 5 cômodos, 3 períodos, 3 pets, ações, vínculo | `TelaSantuario`, `CenaComodo` | `Santuario2.jsx`, `useTama2Store` | OK (paridade de base; conferir números do Mercado v5 com tetos) |
| Mercado por atividade, economia v5 com tetos (`acoesPagasHoje`, `minigameMoedasHoje`) | `OverlayMercado`, `TamaJogo.cs` | `MercadoModal`, `tama2Economy.js` | PARCIAL (web sem tetos diários nem passes) |
| Sala modular + Decorar (móveis com variação, compra única) | `TelaDecorar`, `TamaDecoracao`, `Data/Personalizacao/catalogo.json`, `Data/layout-sala.json` | só cenários fixos | FALTA |
| Balão de fala, passe de recompensa (barra, partículas, números) | `BalaoFala`, `Recompensa` | `BalloonFala.jsx` (sem passe) | PARCIAL |
| Passeio guiado top-down (Pracinha 2560×1600: cheirar, cavar, pular poça, foto, colisão, Y-sort, itens pagos, teto 3/dia) | `TelaPasseio`, `MapaPasseio`, `Data/Passeio/mapa-pracinha.json`, `Art/Passeio`, `-andar4.png` | só passeio automático (pet some e volta) | FALTA |
| Esconde-esconde (missão de retorno ≥30 min, 1/dia, 5 cômodos, dica quente/frio, +25 moedas +35 XP) | `ModoEsconde`, `OverlayRetorno`, `CenaComodo.PontosFixos` | não existe (há `retornoPasseioPendente` simples) | FALTA |
| Economia de trabalho: Mesada +30/dia, Dinheiro de Trabalho, 5 contas mensais (4/9/14/20/26 = 16/12/10/8/6), Carteira | `TamaEconomiaTrabalho`, `OverlayCarteira` | não existe | FALTA |
| 7 empregos (rotação semanal 7→0; 1ª sessão 40+0..10, extras 20+0..5): entregador, garçom, diarista, servente, lava-jato, repositor, panfleteiro | `UI/Empregos/*` (**CORREÇÃO 10/12: os 7 já estão jogáveis na Unity com arte completa** — `EmpregoEntregador/Garcom/Diarista/Servente/Lavajato/Repositor/Panfleteiro.cs` + `Resources/Art/Empregos/*`; o `EMPREGOS_IMPL.md` da Unity está defasado) | não existe | FALTA (portar os 7; a Unity é a referência de regras e arte) |
| Loja Premium (só Dinheiro de Trabalho): consumíveis 100 (48 h), acessórios 180/220 por pet, móveis 320/440 | `OverlayLojaPremium` | não existe | FALTA |
| Álbum: 72 ofertas/ano, 17 cenários, 5 molduras, adesivos mensais, cartão grande 832×624, 13 páginas, prêmio de página | `OverlayAlbum`, `CartaoFigurinha`, `TamaCatalogoAlbum`, `Data/Album/catalogo.json`, `Art/Album/*` | não existe | FALTA |
| Rolês (6 avulsos) e Férias 24 h (10 destinos), tempo real, pet ausente sem decaimento, retorno com figurinha, fila persistida | `OverlayRoles`, `OverlayFerias`, `TamaJogo.Saidas.cs` | só passeio automático | FALTA |
| 20 conquistas de trabalho (medalhas, 1.115 de Trabalho, popup em fila) | `TamaJogo.ConquistasTrabalho.cs`, `OverlayConquistas`, `PopupConquista` | não existe (há missões/streak) | FALTA |
| Assistente "O que fazer agora?" (prioridades, rotação, contador de urgências) | `TamaJogo.Assistente.cs`, `OverlayAssistente` | não existe | FALTA |
| Dock/menus agrupados (seletor de dock) | `OverlaySeletorDock`, `Overlays` | HUD com molduras e botões soltos | PARCIAL (redesenhar em retrato: barra inferior com grupos) |
| 7 idiomas (pt, en, es, ja, ko, zh-Hans, zh-Hant) + glossário asiático | `Resources/i18n/{lang}.json` + `falas-{lang}.json`, `Fontes` (Noto CJK) | pt/en/es (`src/i18n/games/*.json`, falas em `data/falas-criatura-*.js`) | PARCIAL (faltam ja, ko, zh-Hans, zh-Hant e fonte CJK; `locales.js` só tem os do site) |
| Sons novos (empregos, passeio, álbum, moeda, popup) | `Resources/Audio/{Ambiente,Jogo,MusicaMenu,Pets,UI}`, `Docs/AUDIO.md`, `SONS_FALTANDO.md` | `audio/` no R2 (`site/audio/tama`) com Ambiente/Jogo/Pets/UI | PARCIAL (conferir pasta a pasta; sons novos faltam) |
| Save versionado: Unity v7 (migrações V1→V7 em `SaveMigrations.cs`, 3 slots, `WriteAtomic`, backup `.bak`) | `SaveService`, `TamaSaveData` | v4 (`TAMA_SAVE_VERSION`, `migrarSaveTama`), 1 save por conta | PARCIAL (ver seção C) |
| Tela de título, 3 slots, Opções, Créditos | `TelaTitulo` | `Titulo2` (Continuar/Novo/Opções/Créditos) | PARCIAL (slots: decidir se a conta ganha 3 slots; Switch exige, web opcional) |
| Tutorial 1ª vez com Pular (`App.Ensinar`) | `OverlayAtividade`, `Ensinar` | `TamaTutorial.jsx` | OK (reaproveitar o componente para cada mecânica nova) |
| Minigames (5) | `UI/Minigames` | `MinigamesModal` + atividades | OK (conferir recordes e dificuldade) |
| Modo QA / bot | `TamaBot`, `TamaQATextos` | `qa-tama-caos.mjs`, `QaHudModal` | OK (estender o bot do web a cada lote) |

## B) Arquitetura de conteúdo único

### B.1 Fonte única
**A fonte é o projeto Unity** (mais avançado). Pasta de verdade: `JOGOS/Unity/LDI-Tama/Assets/LDI/Tama/Resources/` (`Data/`, `Art/`, `Audio/`, `i18n/`). Os arquivos já são JSON/PNG/OGG, portanto o web consome o mesmo arquivo sem conversão de formato, só empacotamento.

Dados que hoje estão no C# e precisam virar JSON (senão a "fonte" continua duplicada):

| Dado | Hoje no Unity | Novo JSON na fonte (`Resources/Data/`) | Hoje no web |
|---|---|---|---|
| Catálogo do álbum (72 ofertas + 17 cenários) | `Data/Album/catalogo.json` (já JSON) | igual | não existe |
| Personalização/móveis | `Data/Personalizacao/catalogo.json` | igual | não existe |
| Layout da sala, mapa da Pracinha | `layout-sala.json`, `Passeio/mapa-pracinha.json` | iguais | não existe |
| Empregos (7 ids, pagamentos 40/20, bônus 10/5, descrições) | `UI/Empregos/EmpregosRegistro.cs` + `TamaEconomiaTrabalho.cs` | `Economia/trabalho.json` (empregos, rotação, mesada 30, bônus, arredondamento) | não existe |
| Contas mensais (dia/valor), Loja Premium (consumíveis 100/48 h, acessórios 180/220, móveis 320/440), tetos diários | `TamaEconomiaTrabalho.cs`, `TamaJogo.cs` | `Economia/contas.json`, `Economia/premium.json`, `Economia/tetos.json` | `data/tama2Economy.js` (`MERCADO_ITENS`, `DECAY_RATES`, streak, baú) |
| 20 conquistas (id, meta, prêmio) | `TamaJogo.ConquistasTrabalho.cs` (array C#) | `Conquistas/trabalho.json` | não existe |
| Prioridades do assistente | `TamaJogo.Assistente.cs` | `Assistente/regras.json` (limiares) | não existe |
| Criaturas (10 pets, ids) | `TamaCatalogo.cs` | `Criaturas/criaturas.json` | `data/tama2Catalog.js` (`TAMA2_CRIATURAS`) |

Regras de ouro: o C# e o JS **leem** o JSON; a lógica (fórmulas) fica em cada linguagem mas os números e ids vêm só do JSON. Um teste de paridade de ids em cada lado (ver B.4) falha o build se o JSON mudar sem o código acompanhar. Lógica difícil de duplicar (rotação semanal, virada de dia segura, cobrança de contas) ganha **vetores de teste** em `Resources/Data/Testes/*.json` (entrada, relógio, saída esperada) que os dois lados executam.

### B.2 i18n
- Unity: `i18n/{pt,en,es,ja,ko,zh-Hans,zh-Hant}.json` (árvore `tama.*`) e `falas-{idioma}.json`.
- Web: `src/i18n/games/{pt,en,es}.json` + `falas-criatura-*.js` (JS, não JSON).
- Unificar: o web passa a carregar um bundle `tama` com a **mesma árvore** de chaves. Chaves com `tama.unity.*` (dicas de glifos Switch) e qualquer texto de botão "A:/B:/LS:" **nunca** vão para o web; o web tem as próprias chaves `tama.web.*` (toque/clique/tecla). Script de sync filtra: copia tudo exceto `tama.unity.*`, `tama.*.dica*` com glifos e `tama.qa.*`.
- Converter `falas-criatura-{pt,en,es}.js` para `falas-{idioma}.json` (um passo único; a fonte passa a ser o JSON do Unity). Adicionar `ja`, `ko`, `zh-Hans`, `zh-Hant` ao `locales.js` apenas para a área Tama (carregamento por área, `carregarArea`) e embarcar Noto CJK só quando o idioma estiver ativo (fonte em `Resources/Fontes`; licença em `Docs/NOTO_CJK_LICENSE.txt`, creditar na tela de Créditos).

### B.3 Arte e áudio
- Fonte: `Resources/Art/<Pasta>/<arquivo>.png` e `Resources/Audio/...ogg`. **R2 no mesmo caminho relativo**:
  - arte: `site/tama/art/<Pasta>/<arquivo>.webp` (ex.: `site/tama/art/Album/Cenarios/role-cinema.webp`, `site/tama/art/Pets/tama-alion-anim.webp`, `site/tama/art/Empregos/entregador/icone.webp`).
  - áudio: `site/audio/tama/<Pasta>/<arquivo>.ogg` (prefixo já existente; hoje sobe de `src/pages/games/Tamagoshi/audio`, passa a subir da fonte Unity).
  - dados: `site/tama/data/<arquivo>.json` e `site/tama/i18n/<idioma>.json` (versionados pelo hash no nome do manifesto, abaixo).
- Conversão: PNG → WebP **lossless/alpha preservado** (alpha 0 conferido por script; regra "arte sempre sem fundo"). Cenários opacos podem ir com qualidade alta. Pets e sprites continuam em PNG se o WebP perder alpha.
- O web deixa de ter `src/.../Tamagoshi/arte/*.webp` versionada no git: usa a URL do R2 via um helper único `tamaAsset(caminho)` (base `VITE_R2_BASE` + `/tama/art/`). Hoje os cenários e `tama-*-anim` ficam em `arte/` (glob) e os 12 cenários de cômodo carregam por glob com fallback; migrar o glob para o manifesto.
- Convenção de nomes: a do Unity manda (kebab-case, `tama-<slug>-{6x,anim,anim2,andar4}`, `comodo-<comodo>-<periodo>`, `Album/Cenarios/<tipo>-<id>`). O web não renomeia nada; se o web usa nome diferente hoje (`cenario-dia`), mapear no helper, não duplicar arquivo.
- Pastas só do Switch ficam FORA do sync: `Art/Glifos` (botões do Switch), `Docs/Consoles`, qualquer coisa de SDK/Nintendo. Para o web, glifos próprios (teclado/toque/gamepad) vivem em `src/` como arte do web.

### B.4 Script de sincronização `scripts/tama-sync.py`
- Local: `SiteLDI/scripts/tama-sync.py` (par do `site-r2.py`; usa `_wr2.cliente()`; Linux `python3` com boto3; baixa prioridade `nice -n 19`).
- Entrada: `--fonte "JOGOS/Unity/LDI-Tama/Assets/LDI/Tama/Resources"`.
- Etapas: (1) valida (JSON válido, ids únicos, todo `arquivo` citado nos catálogos existe em `Art/`, PNG com alpha, 7 idiomas com as mesmas chaves, nada de `Consoles`/SDK); (2) converte PNG→WebP; (3) gera `manifesto.json` (`{versao, arquivos:{caminho:{md5,bytes}}}`); (4) sobe só o que mudou (md5 como no `site-r2.py`) para `site/tama/...` e `site/audio/tama/...`; (5) copia JSON de dados e i18n filtrado para `SiteLDI/src/pages/games/Tamagoshi/conteudo/` (pequenos, vão no bundle e no git; arte e áudio NÃO vão no git); (6) imprime o diff e **exige bump de `TAMA_VERSION` e `SITE_VERSION`** (o fluxo de `DEPLOY.md` continua manual: build, restaurar preview, `site-r2.py`, deploy).
- `--dry-run` por padrão; `--aplicar` para gravar. Nunca apaga do R2 sem `--limpar`.
- Fluxo de mudança de conteúdo: editar no Unity → `tama-sync.py --aplicar` → bump → deploy web → (Switch: Isaias gera o build no Windows) → APK reempacota o web (Capacitor) quando houver release.
- Teste de paridade no `npm run build` (script `scripts/tama-paridade.cjs`): lê os JSON e confere que todo id referenciado no código web existe; build falha se não.

### B.5 Onde o web lê cada dado hoje (a trocar)
| Dado | Arquivo web atual |
|---|---|
| Criaturas | `data/tama2Catalog.js` (`TAMA2_CRIATURAS`, `REACOES_GRID`) |
| Economia/Mercado/streak/baú/minigames | `data/tama2Economy.js` (`MERCADO_ITENS`, `DECAY_RATES`, `ALERT_THRESHOLDS`, `STREAK_RECOMPENSAS`, `BAU_DIARIO_RECOMPENSA`, `TAMA_MINIGAMES`) |
| Falas | `data/falas-criatura-{pt,en,es}.js` + `resolverFalaPet` |
| Textos de UI | `src/i18n/games/{pt,en,es}.json` |
| Arte | `arte/*.webp` (import/glob), `components/TamaSprite6x.jsx`, `CriaturaSprite.jsx` |
| Áudio | `engine/tamaAudio.js` + `audio/` (sobe via `site-r2.py` ORIGENS) |
| Save | `store/useTama2Store.js` (persist), `store/tamaProgress.js` (`TAMA_SAVE_VERSION=4`, `migrarSaveTama`) |
| Legado v1 (NÃO portar nem apagar sem ordem) | `screens/{Gacha,Luto,Passear,...}`, `data/{criaturas,evolucoes,passeios,...}`, `useTamagoshiStore.js` |

## C) Compatibilidade de save (Unity v7 → web)

Estratégia: **web sobe para `TAMA_SAVE_VERSION = 8`**? Não: o web não deve fingir ser o número do Unity. Proposta: o web passa a ter `version: 5` com **o mesmo esquema lógico do Unity v7** (nomes de campo idênticos, mapas como objeto em vez de lista de pares) e uma **tabela `unity7 ↔ web5`** no código (`migrarSaveTama` v4→v5). Os dois lados gravam um campo `esquema: 7` (ID do contrato de conteúdo) para saber que são compatíveis. Futuro: web e Unity usam o MESMO número; ao próximo bump, subir os dois juntos.

Regra de migração v4→v5 (aditiva, sem perda): campos novos entram com os defaults abaixo; nada existente é removido; timers continuam protegidos contra relógio voltando.

| Unity v7 (`TamaSaveData`) | Web hoje (v4) | Migração/Observação |
|---|---|---|
| `pets[]` (`uid, criaturaId, apelido, fome, diversao, higiene, energia, vinculoXp, vinculoNivel, dormindo, comodo, saiuEm, voltaEm, proximoPasseioEm, ultimoTick, reacao, fala...`) | `pets[]` (mesmos nomes principais) | Igual; `ultimoTick` e ms UTC |
| `PetData.acessorios` (lista de pares) | `pets[].acessorios` | Web: objeto `{slot: id}`; novo |
| `PetData.saidaTipo/saidaId/saidaCustoPago`, `presentePasseio`, `moedasPresentePasseio`, `retornoPasseioPendente`, `itemDormirAtivo`, `itemPasseioAtivo`, `buffs[]` | `presentePasseio`, `retornoPasseioPendente` existem | Criar `saidaTipo=''`, `saidaId=''`, `saidaCustoPago=0`, `buffs=[]`; passeio automático do web vira `saidaTipo='passeio_auto'` |
| `alimentadoAteMs`, `limpoAteMs` (barreira dos consumíveis 48 h) | não existe | default 0 |
| `activeIndex` | `activeIndex` | igual |
| `soundEnabled, volumeMusica, volumeEfeitos, somDeFundo, musica, forcedTimeOfDay, idioma` | `soundEnabled, volumeMusica, volumeEfeitos, somFundo, forcedTimeOfDay` | renomear `somFundo`→`somDeFundo` na leitura; `idioma` NÃO vem do save (web usa o idioma da conta/rota); `musica` default `aleatoria`. Preferência de UI fica fora do save de progresso se a regra do site pedir |
| `moedas` (Mesada) | `moedas` | igual |
| `trabalho` (`saldo, dia, mesContas, contasPagas, empregosUsados, emprego, primeiraSessaoPaga, historico[], acessoriosComprados[]`) | não existe | default zerado. **Gancho de compra:** `trabalho.saldo` é só alterado por `creditarTrabalho(valor, origem)` e `gastarTrabalho(valor, motivo)`; `origem` aceita `'compra'` no futuro (pacotes de moedas in-app, Play Billing) sem mudar o save: a compra vira um item do `historico` com `chave='iap:<sku>'` e `trabalho=true`. Validação do recibo ficará no servidor (Supabase/edge function), nunca no cliente |
| `inventario[]` (pares) | `inventario{}` | lista↔objeto na fronteira |
| `upgrades[]` | `upgrades[]` | igual |
| `minigameMoedasHoje, acoesPagasHoje, passeiosPremiadosHoje` (+ `...Data`) | não existe (web sem tetos) | default 0 |
| `ultimoMinigame, ultimoPasseioGuiadoData, ultimoItemAtividade[]` | não existe | default vazio |
| `missoes[], missoesData, bauDiarioResgatado, streakDias, ultimoCheckin, temStreakFreeze, streakFreeze{date,week,used}` | `missoes, missoesData, bauDiarioResgatado, streakDias, ultimoCheckin` | `streakFreeze` pode estar em `tamaProgress` com outro formato: normalizar |
| `minigameRecordes[]`, `minigamePrimeiraVitoriaData` | `minigameRecordes{}`, `minigamePrimeiraVitoriaData` | lista↔objeto |
| `conquistas[]` (ids), `estatisticas[]`, `avisosConquistasTrabalho[]` | não existe | default vazio |
| `decoracoesDesbloqueadas[]`, `casaEquipada[]` | não existe | default vazio (= itens base) |
| `missaoRetorno{id,petUid,comodo,esconderijo,etapa,inicioMs}`, `ultimaMissaoRetornoMs`, `missoesRetornoHoje`, `missoesRetornoData`, `ultimaSaidaMs` | não existe | `null/0` |
| `socialHistory[]`, `tutorialsSeen[]`, `tutorialsSkipped` | `socialHistory`, tutorial em store próprio | unificar `tutorialsSeen` (chaves dos tutoriais novos: `emprego_<id>`, `esconde`, `album`, `passeio`...) |
| `album{figurinhas[],paginasPremiadas[],adesivosGanhos[],molduraPadrao}` | não existe | vazio; `adesivosGanhos` só 2..13; dedupe de `figurinhas.id` |
| `progressoTrabalho{...}` (hotel, ausências, férias/rolês distintos, `ultimaSugestaoId`...) | não existe | vazio |
| `retornosSaida[]` | não existe | vazio |
| `saveVersion` | `version` (persist) | web escreve `version: 5` + `esquema: 7` |

Pontos de atenção:
- **Slots.** Unity tem 3 slots em arquivos. Web = 1 save por conta (Supabase). Não existe import/export entre os dois nesta fase; o contrato é só de ESQUEMA igual, para um futuro "continuar no outro aparelho" (decisão do Isaias). Nenhum `localStorage` de progresso (regra do site).
- **Commit atômico.** Unity grava saldo+item+rotação juntos (`WriteAtomic`). No web: operações de economia mutam o store em um único `set`, e a conta é gravada pelo sync existente (debounce); a compra Premium deve ser uma única ação do store.
- **Relógio.** A data de economia só avança (`trabalho.dia`); reutilizar a proteção de `tamaProgress` (limite superior de timers).
- **Idempotência.** Migração v4→v5 repetida não duplica nada.
- **Validação:** teste de migração com saves fixos (v4 real da produção → v5) e vetores de teste compartilhados com o Unity.

## D) Plano de port em lotes (paralelos)

Cada lote tem o dono dos seus arquivos; nenhum edita arquivo de outro lote. Arquivos compartilhados (`Tamagoshi.jsx`, `useTama2Store.js`, `version.js`, `i18n`) só mudam no **Lote 0** (esqueleto) ou por pontos de extensão previstos (cada lote registra o seu módulo; o Lote 0 deixa a lista de registro vazia e pronta).

**Critério de pronto comum a TODOS os lotes**
- Redesenhado em RETRATO mobile first: 390×844 primeiro (uma mão, ação principal na metade de baixo, alvo ≥ 44 px), depois 360×740, 430×932, tablet e desktop 1280×800/1600×900 (coluna centralizada, `safe center`, nada grudado no topo, texto a 130 % sem corte). Prints de todos os tamanhos anexados.
- Entradas: mouse, TOUCH e teclado completos (foco visível, Esc volta, Enter confirma); gamepad funcionando via `useTamaInput` (bônus, mas não regredir).
- Textos de botão por dispositivo (seção E); sem glifo do Switch no web.
- Tutorial na 1ª vez com Pular (`TamaTutorial`), marcado em `tutorialsSeen`.
- Dark, arte em PNG/WebP alpha 0 do R2 (nada de CSS desenhando balão/botão/moldura); nenhum fundo branco/creme.
- i18n: chaves nos 7 idiomas (pt/en/es sempre; asiáticos vêm do bundle do Unity).
- `scripts/qa-tama-caos.mjs` estendido para a tela nova, sem `pageerror`/`console.error`/asset 4xx; bump de `TAMA_VERSION` + `SITE_VERSION`; `SITE_MAP.md` atualizado.

| Lote | Conteúdo | Arquivos (exclusivos) | Depende de | Estimativa |
|---|---|---|---|---|
| **0 Fundação** (serial, primeiro) | `tama-sync.py`, helper `tamaAsset()`, `conteudo/` (JSON), teste de paridade, migração de save v4→v5 com todos os campos novos (seção C), módulo `tamaTrabalho.js` com `creditarTrabalho/gastarTrabalho` (gancho de compra), pontos de registro de telas/dock, `locales` com 7 idiomas na área Tama | `scripts/tama-sync.py`, `scripts/tama-paridade.cjs`, `store/tamaProgress.js`, `store/useTama2Store.js` (só slices), `src/config/version.js`, `engine/tamaAssets.js`, `conteudo/*` | nada | 2 a 3 dias |
| **1 i18n 7 idiomas + falas** | converter falas JS→JSON, `ja/ko/zh-Hans/zh-Hant`, fonte CJK sob demanda, seletor de idioma em retrato | `i18n/games/*`, `data/falas-*`, `components/OpcoesModal.jsx` (seção idioma), CSS próprio | 0 | 1 a 2 dias |
| **2 Economia de trabalho + Carteira + Loja Premium (FEITO 10/12/2026)** | mesada +30/dia, rotação, 5 contas, Carteira (saldos, 24 movimentos, contas), Loja Premium (3 abas), buffs 48 h | `engine/tamaEconomiaTrabalho.js`, `screens/Carteira.jsx`, `screens/LojaPremium.jsx`, CSS próprio | 0 | 3 a 4 dias |
| **3 Empregos (estrutura + todos os 7) (3a e 3b FEITOS 10/12/2026)** | `OverlayEmprego` em retrato (toque/arraste, 1 mão), sessão 45-90 s, nota 0-100, pagamento; todos os 7 empregos portados da Unity | `screens/empregos/*` (um arquivo por emprego), `data` JSON de empregos | 0, 2 | 4 a 6 dias (2 empregos); +1 a 2 dias por emprego |
| **4 Passeio guiado (FEITO 10/12)** | mapa da Pracinha top-down: no celular em retrato, joystick virtual ou toque-para-andar + câmera vertical; cheirar/cavar/poça/foto; itens pagos; teto 3/dia; foto vira figurinha (gancho do Lote 5) | `screens/PasseioGuiado.jsx`, `engine/mapaPasseio.js`, CSS próprio | 0 | 4 a 5 dias |
| **5 Álbum + Rolês + Férias** | catálogo 72, álbum com 13 páginas (grade em retrato, rolagem vertical), cartão grande, molduras, adesivos, rolês/férias com tempo real e ausência do pet, retorno com figurinha | `screens/Album.jsx`, `screens/Roles.jsx`, `screens/Ferias.jsx`, `engine/tamaAlbum.js`, `engine/tamaSaidas.js` | 0, 2 (pagamento) | 5 a 7 dias |
| **6 Esconde-esconde 5 cômodos (PRONTO 10/12: `components/ModoEsconde.jsx`, `engine/tamaRetorno.js`, `Tama2Esconde.css`, `conteudo/compartilhado/esconderijos.json` via tama-sync; QA: `window.dispatchEvent(new Event('tama-esconde-qa'))`)** | missão de retorno ≥30 min, 1/dia, toque nos 5 objetos, dica quente/frio, recompensa | `components/ModoEsconde.jsx`, `engine/tamaRetorno.js`, ajuste de pontos de esconderijo por cômodo em JSON | 0 | 2 a 3 dias |
| **7 Conquistas + Assistente + dock** | 20 conquistas e medalhas, popup em fila, assistente, dock agrupado em barra inferior (retrato) | `screens/Conquistas.jsx`, `components/PopupConquista.jsx`, `components/Assistente.jsx`, `components/DockTama.jsx` | 0, 2, 3, 5 (dados) | 3 a 4 dias |
| **8 Sons novos + QA final** | sync de áudio, conferir `SONS_FALTANDO.md`, bot Playwright completo em retrato e desktop, 5 rodadas seguidas | `audio` (via sync), `scripts/qa-tama-caos.mjs` | todos | 2 dias |

Ordem: 0 → (1, 2, 4, 6 em paralelo) → (3, 5 em paralelo, após 2) → 7 → 8. Total ≈ 4 a 5 semanas de calendário com 3 a 4 agentes em paralelo; ≈ 8 a 10 semanas se serial. Arte nova (empregos restantes, telas de retrato próprias, ícones de dock) só pela automação do ChatGPT (aba própria); Codex nunca gera imagem.

Colisões a evitar: `useTama2Store.js` e `Tamagoshi.jsx` só pelo Lote 0 (cada lote depois pluga por slice/registro); `version.js` só no commit final de cada lote (um de cada vez); i18n de cada lote entra por arquivo de chaves próprio, mesclado pelo sync.

## E) Diferenças obrigatórias por plataforma

| Tema | Switch (Unity) | Web / APK (React) |
|---|---|---|
| Orientação | só horizontal 16:9 (1280×720/1920×1080) | **RETRATO mobile first** 390×844; desktop = adaptação centralizada; APK bloqueado em retrato |
| Entrada | só controle (LS/D-pad, A confirma, B cancela, X/Y extras, L/R páginas); sem mouse/teclado/toque | **mouse + teclado + TOUCH** (foco principal: toque com uma mão); gamepad bônus via `useTamaInput` |
| Texto de botão | só glifos do Switch (A:Confirmar, B:Voltar); nunca dica de teclado | por dispositivo detectado: toque ("Toque para…"), mouse/teclado ("Enter", "Esc"), gamepad (glifo) só se um pad estiver conectado; nunca mostrar glifo do Switch |
| Layout | dock lateral, painéis largos, mapa horizontal | ações embaixo, barra inferior, listas rolando na vertical, modais em folha de baixo; passeio com câmera vertical |
| Links / externo | sem links (.com), sem Sair, sem opções de vídeo, com Créditos e licenças | links permitidos só do site; "Sair" vira voltar ao catálogo; Créditos com licenças |
| Rede e conta | offline, 3 slots em arquivo, sem conta | logado, save na conta, sem save local de progresso |
| Música | Rádio Nina liberada | idem (opção já existe); autoplay só após o 1º toque |
| Compra | sem compra no jogo | Premium usa moeda de jogo; **gancho**: `creditarTrabalho(..., 'compra')` para pacotes de moedas in-app (Play Billing) no futuro, validados no servidor; não implementar agora |
| Notificações | n/a | `tamaNotifications.js` (nativo), estatísticas só no app nativo (opção ligada por padrão) |
| QA | `TamaBot` | `qa-tama-caos.mjs` (mobile e desktop, gamepad virtual) |
| NDA | SDK/documentação Nintendo só no repo privado | nada disso no SiteLDI (repo público) |

## Decisões do Isaias (10/12/2026)
1. **Web terá 3 slots de save por conta**, iguais à Unity (`TAMA_SLOTS = 3`; o armazenamento por slot na conta é trabalho de lote próprio, não do Lote 0).
2. **Save web v5 com `esquema: 7` já agora** (mesmo esquema da Unity); migração aditiva v4→v5 com defaults, sem perder progresso.
3. **Passeio em retrato: toque-para-andar + teclado/WASD**; joystick virtual fica de fora.
4. **Álbum: meses perdidos não reeditam** (igual Unity).

## Riscos e pendências
- Empregos: os 7 já existem na Unity; o web porta os 7 (Lote 3 e seguintes).
- (resolvido no Lote 0) O `JOGO_TAMA.md` e a `TAMA_PORT_SPEC.md` do Unity divergem na versão do web (4.4.1 × 4.5.1 × 4.6.1): atualizar `JOGO_TAMA.md` ao fechar o Lote 0.

## F) Lote 0 (fundação): o que ficou pronto (10/12/2026)

- `scripts/tama-sync.py` (dry-run por padrão; `--aplicar` grava; `--subir` envia ao R2 reaproveitando `cliente()` de `webshard-r2.py`, o mesmo do `site-r2.py`; nunca apaga). Faz: valida JSON/pastas proibidas, PNG→WebP (lossless com alpha conferido; opaco em q92) em staging `~/.cache/tama-sync/art` (fora do git), `conteudo/manifesto.json` (md5), copia `Data/**/*.json` para `conteudo/dados/`, i18n filtrado (sem `tama.unity.*`, `tama.qa.*`, dicas com glifo de botão; só a árvore `tama`) + `falas-*.json` para `conteudo/i18n/` (7 idiomas, 1009 chaves cada), extrai do C# (regex, só leitura; erro claro se o C# mudar) para `conteudo/compartilhado/{trabalho,contas,premium,tetos,conquistas,assistente}.json`. Exclui `Art/Glifos` e qualquer `Consoles/Nintendo/SDK`. Nada foi criado dentro do projeto Unity.
- Rodado com `--aplicar`: 357 PNGs (sem Glifos) → WebP (92 MB), nada subido ao R2 ainda (lista em `~/.cache/tama-sync/a-subir.txt`). Para subir: `nice -n 19 python3 scripts/tama-sync.py --subir` (depois do bump de versão e antes do deploy).
- `engine/tamaAssets.js`: `tamaAsset('Cenarios/comodo-cozinha-dia')` → `SITE_CDN/tama/art/Cenarios/comodo-cozinha-dia.webp?v=<md5>`; `ALIAS` para nomes web antigos. Ainda NÃO usado pelas telas (o glob `arte/*.webp` segue valendo até o R2 receber a arte).
- `store/tamaSaveV5.js` (puro): `TAMA_SAVE_VERSION = 5`, `esquema: 7`, `migrarV4ParaV5` (aditiva, idempotente, roda sempre no `migrarSaveTama`), slices vazios (`trabalho`, `album`, `conquistas`, `estatisticas`, `progressoTrabalho`, saídas, tetos diários, etc.), campos novos do pet, `creditarTrabalho/gastarTrabalho` (+ ações no store; origem `'compra'` grava `iap:<sku>`). Persistidos via `partializeV5` no `useTama2Store`.
- Testes: `node --test src/pages/games/Tamagoshi/tests/tamaSaveV5.test.mjs` (4 testes: preserva progresso, idempotência, não sobrescreve v5, crédito/gasto). O projeto não tem vitest/jest.
- Diferenças de formato web × Unity mantidas: mapas como objeto (`inventario`, `estatisticas`, `acessorios`, `ausencias`, `casaEquipada`), `somFundo` (web) × `somDeFundo` (Unity), `tutorialsSeen` objeto; conversão fica na fronteira de um futuro import/export.
- Fica para os lotes: teste de paridade de ids (`scripts/tama-paridade.cjs`) no build, pontos de registro de telas/dock, `locales` com 7 idiomas (Lote 1), armazenamento dos 3 slots, trocar o glob de arte pelo helper após subir ao R2, bump de `TAMA_VERSION`/`SITE_VERSION` (não feito: sem deploy neste lote).

## G) Lote 2 (economia de trabalho, Carteira, Loja Premium): pronto (10/12/2026)
- `engine/tamaEconomiaTrabalho.js` (puro: mesada +30/dia, contas 4/9/14/20/26, histórico 24, compra Premium atômica, tetos diários), `store/tamaEconomiaStore.js` (ações `atualizarEconomia`, `comprarPremium`, `pagarAcaoCuidado`, `limitarMoedasMinigame`, `abrirEconomia`), `screens/Carteira.jsx`, `screens/LojaPremium.jsx`, `screens/EconomiaTrabalhoHost.jsx` (pílula 💼 no topo do Santuário + portal + tutorial), `Tama2Economia.css`, `engine/tamaEconomiaI18n.js` (registra `tama.trabalho.*` da Unity; textos web PT/EN/ES).
- Pontos compartilhados tocados: `useTama2Store.js` (1 import + 2 spreads; decaimento protegido de fome/higiene com buff Premium; teto de ação paga em `usarItemMercado`; teto de 180 moedas/dia em `registrarResultadoMinigame`), `Santuario2.jsx` (host na top-meta, `enabled` e botão voltar).
- Ganchos: IAP futuro = `creditarTrabalho(v,'compra',sku)` (sem UI); botão Empregos da Carteira só aparece se `window.__TAMA_EMPREGOS__` e dispara `tama:abrir-empregos` (Lote 3). Conquista `conta_condominio_em_dia` gravada em `estatisticas`.

### Lote 1 (i18n 7 idiomas) — FEITO em 10/12/2026
- `Tamagoshi/i18n/tamaIdioma.jsx` (provider aninhado em `Tamagoshi.jsx`): idioma do jogo = override do jogador (ja/ko/zh-Hans/zh-Hant, localStorage `ldi-tama-idioma`) ou idioma do portal; dicionário vem de `conteudo/i18n/<idioma>.json` + `i18n/web-<idioma>.json` (76 chaves só do web, nos 4 asiáticos). Falas: `data/tamaFalas.js` lê `conteudo/i18n/falas-*.json` (os `falas-criatura-*.js` foram removidos).
- Fontes: Noto Sans CJK subsetadas (só os caracteres usados) em `Tamagoshi/fontes/*.woff2`, carregadas sob demanda via FontFace; mini-fontes de rótulo para o seletor. Crédito Noto (OFL) no CreditosModal.
- Seletor em `OpcoesModal` com os 7 idiomas, botões em 9-slice com `UI/botao-normal|foco` da Unity. CSS: `i18n/Tama2Idioma.css`.
- Pendência: se novas chaves web-only forem usadas, acrescentar em `i18n/web-*.json`.

## H) Empregos (Lote 3a: estrutura + Entregador + Garçom) — pronto (10/12/2026)

**O que existe.** `engine/tamaEmpregos.js` (puro: rotação, `escolherEmprego`, `concluirSessaoEmprego`; paga por `creditarTrabalho` do Lote 2; 1ª sessão 40 + 10 % da nota, extras 20 + 5 %, `RoundJs`), `store/tamaEmpregosStore.js` (ações `empregosDisponiveisHoje / empregoDoDia / primeiroTurnoPendente / escolherEmprego / concluirSessaoEmprego(id, desempenho, feito) -> {ok, moedasTrabalho, bonus, primeiraDoDia}`, 1 `set()` atômico: saldo + histórico + `empregosConcluidos` + feito em `estatisticas`), `engine/tamaEmpregosI18n.js`, `screens/empregos/{OverlayEmprego,EmpregosHost,EmpregoBase,empregosRegistro,EmpregoEntregador,EmpregoGarcom}`, `Tama2Empregos.css` (prefixo `emp-`). Pontos compartilhados tocados: `useTama2Store.js` (1 import + 1 spread) e `Santuario2.jsx` (1 import + `<EmpregosHost />` ao lado do `EconomiaTrabalhoHost`). O botão "Empregos" da Carteira aparece porque `EmpregosHost` seta `window.__TAMA_EMPREGOS__` e escuta `tama:abrir-empregos` (`detail.id` opcional).

**Fluxo (OverlayEmprego).** lista do dia -> intro (cenário + texto + pagamento) -> tutorial da 1ª vez (`tutorialsSeen['emprego_<id>']`, Entendi/Pular) -> sessão -> resumo com nota, rank, pagamento e chuva de moedas -> "Fazer outro turno" / voltar. X do topo, Esc, Backspace ou B do controle = "Desistir?" com confirmação (jogo pausa, sem pagar). Textos de catálogo/pagamento/rank/cada emprego = chaves `tama.empregos.*` da Unity (já no dicionário do Tama, 7 idiomas).

**Como criar um emprego novo (1 arquivo + 1 linha).**
1. `screens/empregos/EmpregoXxx.jsx` com:
   - `export const textos = { pt:{...}, en:{...}, es:{...}, ja, ko, 'zh-Hans', 'zh-Hant' }` com `tutorial` (obrigatório; a Unity escreve para controle de Switch, então reescreva para toque/mouse/teclado) e os rótulos dos botões. Fallback en -> pt.
   - `export default function EmpregoXxx({ api, pausado })`. `api = { finalizar({ desempenho 0..100, feito, acertos, total, destaque }), setTempo(segundos), setCabecalho(texto), toast(msg) }`. `pausado` = true com a confirmação aberta (pare o laço). `feito` = `FEITOS_EMPREGO[indice]` (exportado de `engine/tamaEmpregos.js`) só quando cumprir o feito da Unity.
   - Retorne um fragmento: HUD opcional (`<Barra/>`, `<Placa/>`), `<Palco largura altura onToque>` (palco LÓGICO fixo, escalado para caber; o toque chega em coordenadas lógicas) e `<Controles>` com `<BotaoAcao>` (dispara no `pointerdown`, alvo >= 76x84 px).
2. Uma linha em `empregosRegistro.js`: `id: () => import('./EmpregoXxx')`. Sem a linha o emprego aparece como "Em breve".

**Peças de `EmpregoBase.jsx`.** `Peca` (arte `Empregos/<id>/<nome>` ou `arte="UI/..."`, some se faltar), `Placa` (UI/faixa-dicas 9-slice), `Barra` (barra-acao), `BotaoAcao`, `Seta` (SVG), `Controles`, `Palco`, `FundoRolante` (cenário 16:9 rolando sem emenda, cópia espelhada), `useLoop(dt, ativo)`, `useEntrada({ nav(dx,dy), acao(), eixo })` (setas/WASD/Enter/Espaço + analógico/direcional/A do controle), `useEfeitos()` (`camada`, `numero`, `estouro`, `tremer`, `tremendo`), `useEmpregosI18n(textos)` -> `{ t (Unity), tc (comuns web), tw (textos do emprego), locale }`, `sfx`. Estado do jogo vai num `useRef` e um `useReducer` re-renderiza por frame (sem useState por entidade).

**Regras de retrato adotadas.** Palco 360x560 (cenário 16:9 recortado/rolando, elementos ~1,6x maiores que a Unity); toque direto nos alvos; botão de ação grande embaixo; desktop = a mesma coluna do app (480 px), palco escala até 1,7x, setas/WASD/Espaço. Entregador: 3 faixas empilhadas, toque numa faixa (ou botões/setas) troca de pista, calçada/botão = buzinar ou entregar. Garçom: toque no balcão/mesa/sujeira e ele anda e age sozinho; botão contextual (pegar/servir/limpar); no susto o botão vira dois (esq/dir).

**Lote 3b (FEITO 10/12/2026).** Os 5 empregos restantes portados e registrados em `empregosRegistro.js`: Diarista (`EmpregoDiarista.jsx`), Servente (`EmpregoServente.jsx`), Lava-Jato (`EmpregoLavajato.jsx`), Repositor/Caixa (`EmpregoRepositor.jsx` + `EmpregoRepositor.css`) e Panfleteiro (`EmpregoPanfleteiro.jsx` + `EmpregoPanfleteiro.css`), mais `empregoSegurar.js` e `Tama2Empregos3b.css`. Todos em retrato 360×560, toque direto + botões grandes + mouse/teclado/gamepad, arte de `Empregos/<id>/`, tutorial 1ª vez em 7 idiomas com Pular e pagamento via `concluirSessaoEmprego`. Conquistas de trabalho (Lote 5) leem `estatisticas[<feito>]` e `progressoTrabalho.empregosConcluidos`, já gravados aqui. Assistente (Lote 5) pode chamar `window.dispatchEvent(new CustomEvent('tama:abrir-empregos', { detail: { id } }))`.

## I) Lote 5 (Álbum + Rolês + Férias) — pronto (10/12/2026)
- `engine/tamaAlbumNucleo.js` (puro, fábrica `criarNucleo(catalogo)`; regras = TamaJogo.Album/Saidas.cs: 72 ofertas, página por mês, prêmio único 150 Mesada + 25 Trabalho + adesivo, passeio 1/lugar/dia máx 12, saídas pagas com `gastarTrabalho`, retorno por tempo REAL/offline, relógio voltando não encurta) + `engine/tamaAlbum.js` (liga o catálogo) + `engine/tamaAlbumI18n.js` (textos web em 7 idiomas; o resto vem das chaves `tama.album/roles/ferias/retorno/cat/meses` da Unity). Teste: `node --test src/pages/games/Tamagoshi/tests/tamaAlbum.test.mjs` (6).
- `store/tamaAlbumStore.js` (ações `iniciarSaida`, `atualizarSaidas`, `confirmarRetornoSaida`, `concederFigurinhaPasseio`, `trocarMolduraAlbum`, `resgatarPaginaCompleta`...), UI em `screens/album/*` (AlbumHost, OverlayAlbum, OverlaySaidas, OverlayRetorno, CartaoFigurinha) + `Tama2Album.css` (prefixo `alb-`). Retrato: grade 2 colunas, deslizar/setas troca a página (12 meses + Passeios), cartão grande em tela cheia, Mudar moldura; desktop 3 colunas + teclado (setas, Q/E ou PageUp/Down página, M moldura, Enter, Esc) e controle (L/R página).
- Gancho do Lote 4: o `AlbumHost` assina `estatisticas.ultimoPasseioGuiado`; passeio com foto vira figurinha (popup "Figurinha nova!").
- Pontos compartilhados tocados: `useTama2Store.js` (1 import + 2 spreads + 1 linha no `tick`: pet em rolê/férias não decai nem "volta" sozinho), `tamaProgress.js` (`protegerTimersPet` aceita `voltaEm` até 25 h para `saidaTipo` role/ferias e preserva a duração se o relógio voltar), `Santuario2.jsx` (1 import + `<AlbumHost />`), `Carteira.jsx` (nome do movimento `saida:<id>`).
- Pendências: arte que não existe no cache (`Album/UI/slot-vazio|capa|placa-fora`, `Album/Frente/*`; o código usa cenário escurecido + silhueta e some a camada se faltar); `MarcarAusencia` (conquista do hotel) é do lote das conquistas; `window.__TAMA_MES_DEBUG__` (1..12) muda o mês do álbum para QA.
