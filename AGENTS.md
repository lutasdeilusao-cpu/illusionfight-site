# AGENTS.md: Lutas de Ilusão (illusionfight.com)

Este arquivo é a **porta de entrada** pra qualquer IA (Claude, Gemini, Codex, Qwen, OpenCode). Ele é curto de propósito: leia aqui as regras que valem sempre e abra **só** o arquivo dedicado do assunto da tarefa. Não leia todos.

## Comece por aqui

1. `git fetch && git status && git branch -a`: sempre na `main` (detalhes em DEPLOY).
2. Leia [docs/agentes/ESTADO.md](docs/agentes/ESTADO.md): o que está no ar, em andamento e na fila.
3. Abra o arquivo dedicado do assunto (tabela abaixo).
4. Ao terminar: atualize o ESTADO.md (substitua, não acumule). Regra nova aprendida com o Isaias vai pro arquivo dedicado do assunto.

## Mapa do conhecimento

| Vai mexer em… | Leia |
|---|---|
| Quem faz o quê entre as IAs, como delegar | [docs/agentes/IAS.md](docs/agentes/IAS.md) |
| Qualquer mudança que vai pro ar (versão, build, commit, deploy) | [docs/agentes/DEPLOY.md](docs/agentes/DEPLOY.md) |
| Código em geral: stack, arquitetura, hurdles técnicos, limites | [docs/agentes/CODIGO.md](docs/agentes/CODIGO.md) |
| Páginas do site, leitor, rádio, admin, notificações | [docs/agentes/SITE_PRODUTO.md](docs/agentes/SITE_PRODUTO.md) |
| Interface de qualquer jogo (mobile, dark, arte, tutorial, telas) | [docs/agentes/UI_JOGOS.md](docs/agentes/UI_JOGOS.md) |
| Acabamento de jogo: o que o Isaías exige pra dar como pronto (arte+animação+som, balão estilo WhatsApp, checklist) | [docs/agentes/PRODUCAO_GAMES.md](docs/agentes/PRODUCAO_GAMES.md) |
| LDI Gangues | [docs/agentes/JOGO_GANGUES.md](docs/agentes/JOGO_GANGUES.md) |
| LDI Lendas | [docs/agentes/JOGO_LENDAS.md](docs/agentes/JOGO_LENDAS.md) |
| Jack Dream Beer | [docs/agentes/JOGO_JACK.md](docs/agentes/JOGO_JACK.md) |
| LDI Tama | [docs/agentes/JOGO_TAMA.md](docs/agentes/JOGO_TAMA.md) |
| LDI Controller (celular como controle) | [docs/agentes/CONTROLLER.md](docs/agentes/CONTROLLER.md) |
| Outros jogos (Tatics, Arena, Duelo, Top Trumps, minigames) | [docs/agentes/JOGOS_OUTROS.md](docs/agentes/JOGOS_OUTROS.md) |
| Quadrinhos / WEB SHARD / WEBTOON | [docs/agentes/WEBSHARD.md](docs/agentes/WEBSHARD.md) |
| Shorts, dublagem, vozes, agenda | [docs/agentes/SHORTS_E_VOZ.md](docs/agentes/SHORTS_E_VOZ.md) |
| Gerar imagem (ChatGPT via Chrome), Blender/3D | [docs/agentes/IMAGEM_E_CHROME.md](docs/agentes/IMAGEM_E_CHROME.md) |
| SEO, IndexNow, redes sociais | [docs/agentes/MARKETING_SEO.md](docs/agentes/MARKETING_SEO.md) |
| Rotas, versões de cada página, inventário de componentes | [SITE_MAP.md](SITE_MAP.md) |

## Regras que valem sempre

- **Sempre na `main`, nunca branch.** Duas linhas publicando no mesmo site já derrubaram a Feira do ar (29/09/2026).
- **Toda mudança sobe versão**: `SITE_VERSION` (patch) em `src/config/version.js` + a do jogo tocado + `SITE_MAP.md`. Fluxo completo em DEPLOY.
- **Commit seletivo**: `git add` só dos arquivos da tarefa, nunca `git add -A` (no Linux a pasta do Windows mostra centenas de falsos "modificados").
- **Commit leva a autoria da IA** no fim: `Feito-por: gemini-neon | codex | opencode | qwen-local | claude-sonnet | claude-opus`.
- **[CRÍTICO] Hierarquia das IAs (Isaias, 10/12/2026)**: o **Claude Opus** comanda e revisa. Quem faz o trabalho é, nesta ordem: **IA local** (o PC fica livre o dia inteiro: todo trabalho pesado vai pra ela primeiro), **Gemini 4 Neon** (`agy`, Gemini Pro) e **Codex** (`codex`). OpenCode grátis ajuda no braçal de texto. **Subagente Sonnet ou Haiku é último recurso**: só quando nenhum dos outros serve, com o motivo escrito no relatório. Ver IAS.
- **[CRÍTICO] Economia do Claude**: o limite de 5 h acabou em 41 min em 10/12/2026. Siga a seção "Economia de tokens" abaixo em toda sessão.
- **Nada de texto fixo na tela**: toda string passa pelo i18n em **PT, EN e ES**.
- **Sem `style={{}}`** pra propriedade visual: CSS em arquivo.
- **Nunca** sobrescrever array inteiro (adicione itens), nem apagar `console.log` de diagnóstico sem pedido.
- **Arquivo proibido**: `e2e/routes.spec.js`.
- **Mais de 500 linhas** no arquivo tocado: proponha extração antes de crescer.
- **Mais de 2 arquivos novos** pra resolver algo: apresente a proposta e espere aprovação.
- **Supabase**: `maybeSingle()`, nunca `single()`; insert só no listener correto.
- **Verificar antes de afirmar**: confira estado (arquivo, processo, log) e no ar antes de dizer "pronto". Ajuste visual só é pronto com print de 360 a 1366 px.
- **Sem versões de arquivo**: refazer é sobrescrever no mesmo lugar; apagar teste e reprovado.
- **Todo processo pesado em baixa prioridade e com núcleos separados** (Unity, navegador/Playwright/vite, render/ffmpeg/Gradle, IA local): regras na seção "PC compartilhado" abaixo. Render e Gradle já travaram o PC.
- **Fale português** com o Isaias.

## Economia de tokens (Isaias, 10/12/2026)

Por quê: em 10/12/2026 o limite de 5 h do Claude acabou em 41 min e a semana foi de 53% a 66% numa janela só. Causas medidas: vários subagentes Sonnet em paralelo nas 4 sessões, orquestrador com 337 mil tokens de contexto relendo tudo a cada chamada, e vigias de hora em hora acordando o Opus.

- **Contexto até 150 mil tokens.** Passou disso: atualize o `ESTADO.md` com o que está em andamento e avise o Isaias pra rodar `/compact` (ou abrir sessão nova). Uma sessão por frente de trabalho.
- **Decupar contexto grande pelo Neon e pelo Codex.** O Claude tem liberdade de dizer ao Isaias "esse contexto está grande demais" e mandar o Neon (ou o Codex) ler o material pesado (conversa da sessão, logs, docs longos, código) e devolver um contexto curto só com o essencial. O Opus trabalha a partir desse resumo, não do material bruto. Como fazer: IAS.md, seção "Decupar contexto".
- **O Opus não faz braçal**: nada de build, deploy longo, Playwright, Unity ou varredura de log no próprio contexto. Ele manda pra IA local, Neon ou Codex e lê só o resultado.
- **Delegue por Bash em segundo plano**, com a saída num arquivo, e leia só o fim (`tail -n 40`) ou o resumo pedido. Nunca leia a conversa inteira do operário.
- **Subagente do Claude (Sonnet/Haiku) é último recurso**: no máximo 1 por sessão por vez, e diga no relatório por que os outros não serviram.
- **[CRÍTICO] Vigia é das IAs menores, nunca do Opus** (Isaias, 10/12/2026: "é só vigilância"). Robô de QA, fila, funil e qualquer acompanhamento de hora em hora rodam como script do Linux (`nohup`/`systemd --user`/`cron`) gravando um relatório em arquivo; se precisar de leitura ou análise automática, quem faz é a IA local (ou OpenCode grátis). Nada de `CronCreate`, `Monitor` ou subagente do Claude pra vigiar. O Opus só lê o relatório pronto quando o Isaias pedir ou quando o vigia avisar de um problema.
- **Log e print com economia**: `grep`/`tail` no log, nunca o arquivo inteiro; prints juntados numa montagem só por verificação.
- **Depois de um bloqueio de limite**, volte uma sessão por vez, não todas no mesmo minuto (cada uma regrava o contexto inteiro no cache).

## PC compartilhado: prioridade baixa e núcleos separados

Unity, jogo de navegador, render e a IA local rodam ao mesmo tempo no mesmo PC. Pra um não travar o outro:

```bash
# faixas de núcleos: um quarto do PC pra cada tipo de trabalho
N=$(nproc); Q=$((N/4))
UNITY="0-$((Q-1))"; NAVEGADOR="$Q-$((2*Q-1))"; RENDER="$((2*Q))-$((3*Q-1))"; IA_LOCAL="$((3*Q))-$((N-1))"
nice -n 19 ionice -c3 taskset -c "$UNITY" unity ...          # Unity / testes da Unity
nice -n 19 ionice -c3 taskset -c "$NAVEGADOR" npx vite ...   # vite, Playwright, Chrome de teste, robô de QA
nice -n 19 ionice -c3 taskset -c "$RENDER" ffmpeg ...        # render, ffmpeg, Gradle, Blender
```

- **Todo processo pesado** leva `nice -n 19 ionice -c3` e o `taskset` da sua faixa. Agentes externos (Neon, Codex) recebem a mesma regra no briefing.
- **A IA local fica com a última faixa** (`$IA_LOCAL`): ao (re)iniciar o servidor dela, prenda-o ali. Ninguém mais usa esses núcleos.
- **Um trabalho pesado por faixa.** Antes de lançar, confira `uptime` e `pgrep -a` do tipo de processo; faixa ocupada = enfileire, não empilhe.
- **Pode paralelizar entre faixas**: Unity numa, robô do navegador noutra e IA local na sua, ao mesmo tempo.
- **Matar só pelo PID** que você abriu, nunca `pkill -f` com padrão largo.

## Este arquivo

Fica curto. Conhecimento novo vai pro arquivo dedicado; aqui só entra regra que vale pra **toda** tarefa ou um link novo no mapa. Assunto novo sem arquivo? Crie `docs/agentes/<ASSUNTO>.md` no mesmo formato (título, "Quando ler", "Atualizado") e linke na tabela.
