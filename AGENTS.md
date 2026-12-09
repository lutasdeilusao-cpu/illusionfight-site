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
- **[CRÍTICO] Gemini 4 Neon é SEMPRE a 1ª escolha pra delegar** (`agy -p`). Codex só se o Neon estiver fora/sem cota ou pra 2ª opinião.
- **Hierarquia das IAs**: Opus orquestra e revisa; Gemini 4 Neon (prioridade) e Codex são de confiança; Sonnet, Haiku, Qwen local e OpenCode (modelos grátis) fazem o braçal. Ver IAS.
- **Nada de texto fixo na tela**: toda string passa pelo i18n em **PT, EN e ES**.
- **Sem `style={{}}`** pra propriedade visual: CSS em arquivo.
- **Nunca** sobrescrever array inteiro (adicione itens), nem apagar `console.log` de diagnóstico sem pedido.
- **Arquivo proibido**: `e2e/routes.spec.js`.
- **Mais de 500 linhas** no arquivo tocado: proponha extração antes de crescer.
- **Mais de 2 arquivos novos** pra resolver algo: apresente a proposta e espere aprovação.
- **Supabase**: `maybeSingle()`, nunca `single()`; insert só no listener correto.
- **Verificar antes de afirmar**: confira estado (arquivo, processo, log) e no ar antes de dizer "pronto". Ajuste visual só é pronto com print de 360 a 1366 px.
- **Sem versões de arquivo**: refazer é sobrescrever no mesmo lugar; apagar teste e reprovado.
- **Render, ffmpeg e Gradle em baixa prioridade** (`nice -n 19 ionice -c3`): já travaram o PC.
- **Fale português** com o Isaias.

## Este arquivo

Fica curto. Conhecimento novo vai pro arquivo dedicado; aqui só entra regra que vale pra **toda** tarefa ou um link novo no mapa. Assunto novo sem arquivo? Crie `docs/agentes/<ASSUNTO>.md` no mesmo formato (título, "Quando ler", "Atualizado") e linke na tabela.
