# IAs do LDI: hierarquia e como chamar cada uma

> Quando ler: antes de delegar qualquer tarefa ou se você for uma IA que recebeu uma tarefa delegada.
> Atualizado: 2026-12-10 (Opus no comando; IA local primeiro no pesado; Sonnet/Haiku só em último recurso)

## [CRÍTICO] Ordem atual (Isaias, 10/12/2026 noite) — vale sobre a tabela abaixo

1. **Claude Opus**: comanda e revisa.
2. **Gemini 4 Neon** (`agy -p`, conta paga nova): prioridade logo abaixo do Opus; primeira escolha pra delegar.
3. **Workers de sempre**: OpenCode (`deepseek-v4.1-flash-free`, `big-pickle`) e IA local (Qwen, porta 8080).
4. **Codex**: só pra necessidade muito clara ou contribuição pontual.
5. Sonnet/Haiku: último recurso.

## [CRÍTICO] Hierarquia (decisão do Isaias, 10/12/2026)

| Nível | Quem | Papel |
|---|---|---|
| 1 | **Claude Opus** | Comanda: decide, divide, delega, revisa o diff e publica. Não faz braçal. |
| 2 (pesado, 1ª escolha) | **IA local** (Qwen4 no PolyStrata, porta 8080) | Todo trabalho pesado que couber nela: o PC fica livre o dia inteiro e não gasta cota de ninguém. Com o contexto certo (arquivos exatos + doc dedicado) ela trabalha bem. |
| 3 (confiança) | **Gemini 4 Neon** (`agy`, Gemini Pro) e **Codex** (`codex`, ChatGPT) | Feature ou correção multi-arquivo, investigação longa, QA com navegador ou Unity, segunda opinião. Neon sempre primeiro; Codex só pra necessidade bem clara ou ajuda pontual. |
| 4 (braçal de texto) | **OpenCode** (modelos grátis) e APIs NVIDIA/Google | Lote de texto, resumo, rascunho, quando a IA local estiver ocupada. |
| 5 (último recurso) | **Claude Sonnet / Haiku** (subagente) | Só quando nenhum dos outros serve. No máximo 1 por sessão por vez, com o motivo no relatório. Gasta o mesmo limite do Opus. |

- O Opus **não** faz trabalho braçal: delega e revisa.
- O Opus revisa **o diff e o resultado**, nunca a conversa inteira do operário (é aí que se gasta token).
- Tarefa trivial com teste/validador automático passando não precisa de revisão do Opus.
- Quem estiver no comando sem o Opus (Gemini ou Codex abrindo a sessão) segue a mesma régua: delega pra baixo, revisa o que volta.
- Por quê (10/12/2026): o limite de 5 h do Claude acabou em 41 min com subagentes Sonnet fazendo o braçal em 4 sessões ao mesmo tempo. Neon, Codex e a IA local usam cota própria ou nenhuma.

## Vigias vão pros braçais (Isaias, 10/12/2026)

Vigia de rotina (conferir processo, log, arquivo novo, relançar o que travou) é trabalho braçal: dispare `opencode run -m opencode/big-pickle "..."`, `opencode run -m opencode/deepseek-v4.1-flash-free "..."` ou um modelo menor (Haiku, Qwen local) pedindo relatório curto. O Opus só lê o relatório e julga o que exige critério (arte certa, código bom, deploy). Conta free do Neon (agy) também entra como braçal enquanto a principal estiver sem cota.

## Escolha rápida

| Tarefa | Vai pra |
|---|---|
| Ler/resumir muitos arquivos, achar onde está algo, resumir log | IA local (OpenCode se ela estiver ocupada) |
| Script isolado, doc, ajuste pequeno conhecido, lote de texto (legenda, i18n, CSV, commit) | IA local, com validador |
| Feature/correção num jogo, multi-arquivo | **Gemini Neon** (Codex só se o Neon falhar e for necessidade clara) |
| QA com navegador (Playwright) ou Unity | Gemini Neon ou Codex, com a faixa de núcleos do AGENTS.md |
| Duas opiniões independentes num bug difícil | Codex **e** Gemini em paralelo, Opus compara |
| Nenhum dos de cima serve (fora do ar, sem cota, precisa de ferramenta do Claude Code) | Subagente Sonnet ou Haiku, 1 por vez, motivo no relatório |
| Vigia (fila de QA, funil, robô rodando, acompanhamento de hora em hora) | Script do Linux + IA local (OpenCode se ela estiver ocupada). **Nunca** Opus, nunca subagente do Claude |
| Revisão de código (diff, commit, PR ou pasta) | **Open Code Review (`ocr`, Alibaba)** como filtro inicial (`ocr review` / `ocr scan` ou skill `open-code-review` / `open-code-review-delegate`); Opus faz a revisão final |
| Deploy, versão, texto canônico de marca, decisão de design | Opus (nunca delega) |

## Paralelizar sem travar o PC

- O Opus pode rodar IA local, Neon e Codex ao mesmo tempo, cada um numa tarefa e numa faixa de núcleos diferente (seção "PC compartilhado" do AGENTS.md).
- Chame pelo Bash em segundo plano, com a saída num arquivo, e leia só o fim:
  `nice -n 19 agy -p "$(cat briefing.md)" --mode accept-edits --output-format text > /tmp/claude-1000/neon-<tarefa>.log 2>&1 &`
  e depois `tail -n 40 /tmp/claude-1000/neon-<tarefa>.log`.
- Os subagentes `gemini-neon`, `codex` e `qwen-local` de `.claude/agents/` são repassadores em Haiku: use só se o Bash direto não der, porque também gastam o limite do Claude.
- Dois operários nunca mexem no mesmo arquivo ao mesmo tempo; o briefing diz quais arquivos são de quem.

## Decupar contexto (Isaias, 10/12/2026)

O Claude tem liberdade de parar e dizer ao Isaias "esse contexto está muito grande, vou decupar". Quem lê e sintetiza é o **Neon** (1ª escolha) ou o **Codex**; o Opus recebe só o resultado curto e continua dali.

Quando usar:
- A sessão passou de 150 mil tokens, ou vai passar se ler o que a tarefa pede.
- A tarefa exige ler muito antes de decidir (log grande, vários arquivos, doc longo, histórico de commits, a conversa de outra sessão).
- O retorno de um operário veio longo demais.

Como:
1. O Opus escreve num arquivo o que precisa saber (a pergunta), não o material.
2. O Neon/Codex lê o material direto do disco: arquivos, logs, `git log`, ou a conversa da própria sessão (o Claude Code guarda cada sessão como `.jsonl` em `~/.claude/projects/<pasta do projeto>/`; a mais recente aparece com `ls -t`).
3. A resposta volta num arquivo, com **no máximo uma página**, nesta ordem: objetivo e estado atual; decisões tomadas (com data e quem pediu); arquivos e linhas que importam; o que está aberto ou quebrado; próximo passo. Sem copiar trechos longos: aponta arquivo e linha.
4. O Opus confere 1 ou 2 pontos no arquivo citado antes de agir (resumo pode errar), atualiza o `ESTADO.md` com o essencial e pede ao Isaias o `/compact` ou a sessão nova, que começa lendo esse resumo.

Exemplo:
```bash
nice -n 19 agy -p "Leia ~/.claude/projects/<pasta>/<sessão>.jsonl e docs/agentes/ESTADO.md. Responda em PT, no máximo uma página: objetivo, decisões, arquivos que importam, o que está aberto, próximo passo." --output-format text > /tmp/claude-1000/decupado.md 2>&1
```

## Como chamar (todos rodam sem interface, saída no terminal)

```bash
# Gemini 4 Neon (Antigravity CLI)
agy -p "tarefa" --mode accept-edits --effort low --output-format text   # padrão low (mudar pra medium|high só se precisar)
agy -c -p "continua" --effort low                                       # continua a última conversa

# Codex GPT-6 (CLI da extensão do VS Code; atalho em ~/.local/bin/codex)
codex exec "tarefa"                                          # -C <pasta> para mudar diretório
codex exec resume --last "continua"

# Qwen4 local (PolyStrata, porta 8080; conferir antes: curl -s localhost:8080/v1/models)
ANTHROPIC_BASE_URL=http://127.0.0.1:8080 ANTHROPIC_API_KEY=local claude -p "tarefa"
# ou API direta: /v1/chat/completions (OpenAI) ou /v1/messages (Anthropic)

# OpenCode (cota grátis do OpenCode Zen; instalado via npm i -g opencode-ai em 08/12/2026)
opencode run -m opencode/big-pickle "tarefa"                 # padrão: Big Pickle (custo zero, 200k de contexto; testado 08/12)
opencode run -m opencode/deepseek-v4.1-flash-free "tarefa"   # reserva
opencode models opencode | grep free                          # lista os grátis do dia (muda sem aviso)

# Open Code Review (Alibaba, @alibaba-group/open-code-review; filtro de revisão com ~14x menos tokens)
ocr review --audience agent --background "contexto curto"    # revisa mudanças do workspace (requer ocr config provider/model)
ocr scan <pasta>                                              # varre pasta inteira
# Sem provedor próprio configurado no ocr: use a skill `open-code-review-delegate` (usa o modelo do agente atual com o filtro determinístico do OCR).
# Atenção: recall menor que revisão completa — use como filtro antes da revisão final/humana.
```

**OpenCode**: só braçal (lote, resumo, script isolado, rascunho). Modelos `*-free` podem usar o que você manda pra treino: **nunca** mandar segredo, `.env`, chave, nem material Nintendo/NDA. Estourou a cota de um modelo grátis, troca pra outro `*-free`.

Guia do Qwen com benchmarks e o que **não** delegar: `../../../DOCS/IA/QWEN4_LOCAL_GUIA_AGENTES.md`.
Resumo: 32k de contexto. Dá conta de trabalho pesado quando recebe os arquivos exatos e o doc dedicado; tarefa maior que o contexto dela vai em partes ou pro Neon. Disputa RAM/CPU com render e Chrome: roda na faixa de núcleos dela (AGENTS.md), uma tarefa por vez.

No Claude Code existem os subagentes prontos `gemini-neon`, `codex` e `qwen-local` (em `.claude/agents/`): rodam em Haiku só pra repassar a tarefa e devolver o resultado.

## APIs externas pra texto braçal (alternativa ao Qwen)

Ordem: **1º NVIDIA, 2º Google, 3º DeepSeek** (DeepSeek é crédito pago). Chaves em `.env.local` (fora do git): `NVIDIA_NIM_API_KEY`, `GEMINI_API_KEY_GAMEDEV`/`_LDI`/`_EMAIL2`, `DEEPSEEK_API_KEY`. Clientes em `Lutas de Ilusão/LAB-NVIDIA/` (conferir se a pasta ainda existe).
- NVIDIA (`integrate.api.nvidia.com/v1`, formato OpenAI): `moonshotai/kimi-k3` (balão, tradução, código com cuidado), `openai/gpt-oss-20b` (extração rápida).
- Google: `gemini-3-flash-preview`, o mais rápido e certeiro em código. Três contas: estourou uma, passa pra próxima.
- DeepSeek: `deepseek-flash`, `max_tokens` alto senão volta vazio; fraca em gíria.
- Tradução de qualquer modelo é rascunho: o orquestrador revisa gíria, peso de palavrão e quem fala.

## Briefing de passagem (obrigatório ao delegar)

O operário não leu esta conversa. Mande sempre, curto:
1. **Objetivo** em uma frase e o **critério de pronto**.
2. **Arquivos** exatos a ler (nunca "leia o projeto").
3. **Doc dedicado** do assunto (ex.: `docs/agentes/JOGO_JACK.md`), não o AGENTS.md inteiro.
4. **Proibido**: commit, push, deploy, bump de versão, mexer fora da pasta da tarefa (só o orquestrador faz isso).
5. **Recursos**: `nice -n 19 ionice -c3` e a faixa de núcleos (`taskset`) do tipo de trabalho; matar só pelo PID que abriu.
6. **Formato da resposta**: arquivos alterados + resumo em até 10 linhas + dúvidas.

## Autoria nos commits

Todo commit leva no fim o trailer de quem fez o trabalho, pra revisão saber a origem:
```
Feito-por: gemini-neon | codex | opencode | qwen-local | claude-sonnet | claude-opus
```
(Além do `Co-Authored-By` que a ferramenta já põe.)

## Memória

- Regras e conhecimento: `AGENTS.md` (índice) → `docs/agentes/*.md`.
- Estado do dia: `docs/agentes/ESTADO.md`. Toda IA atualiza ao terminar uma tarefa (substitui, não acumula).
- Aprendeu uma regra nova com o Isaias? Escreva no doc dedicado do assunto, não só na memória privada da sua ferramenta.
