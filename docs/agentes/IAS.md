# IAs do LDI: hierarquia e como chamar cada uma

> Quando ler: antes de delegar qualquer tarefa ou se você for uma IA que recebeu uma tarefa delegada.
> Atualizado: 2026-12-07 (motores testados nesta data)

## Hierarquia (decisão do Isaias, 07/12/2026)

| Nível | Quem | Papel |
|---|---|---|
| 1 | **Claude Opus** | Orquestrador e revisor geral. Decide, divide, revisa, publica. |
| 2 (confiança) | **Gemini 4 Neon** (`agy`) e **Codex GPT-6** (`codex`) | Tarefas de maior responsabilidade: feature num jogo, refatoração, investigação longa, tradução de página. |
| 3 (braçal) | **Claude Sonnet / Haiku** (subagente) e **Qwen4 local** | Varredura, resumo, lote, conversão, extração, rascunho. |

- O Opus **não** faz trabalho braçal: delega e revisa.
- O Opus revisa **o diff e o resultado**, nunca a conversa inteira do operário (é aí que se gasta token).
- Tarefa trivial com teste/validador automático passando não precisa de revisão do Opus.
- Quem estiver no comando sem o Opus (Gemini ou Codex abrindo a sessão) segue a mesma régua: delega braçal pra baixo, revisa o que volta.

## Escolha rápida

| Tarefa | Vai pra |
|---|---|
| Ler/resumir muitos arquivos, achar onde está algo | Haiku (subagente Explore) |
| Escrever doc, script isolado, ajuste pequeno conhecido | Sonnet |
| Lote de texto: legendas, i18n, CSV, mensagens de commit, resumo de log | Qwen local (com validador) |
| Feature/correção num jogo, multi-arquivo | Codex ou Gemini Neon |
| Duas opiniões independentes num bug difícil | Codex **e** Gemini em paralelo, Opus compara |
| Deploy, versão, texto canônico de marca, decisão de design | Opus (nunca delega) |

## Como chamar (todos rodam sem interface, saída no terminal)

```bash
# Gemini 4 Neon (Antigravity CLI)
agy -p "tarefa" --mode accept-edits --output-format text     # --effort low|medium|high
agy -c -p "continua"                                         # continua a última conversa

# Codex GPT-6 (CLI da extensão do VS Code; atalho em ~/.local/bin/codex)
codex exec "tarefa"                                          # -C <pasta> para mudar diretório
codex exec resume --last "continua"

# Qwen4 local (PolyStrata, porta 8080; conferir antes: curl -s localhost:8080/v1/models)
ANTHROPIC_BASE_URL=http://127.0.0.1:8080 ANTHROPIC_API_KEY=local claude -p "tarefa"
# ou API direta: /v1/chat/completions (OpenAI) ou /v1/messages (Anthropic)
```

Guia do Qwen com benchmarks e o que **não** delegar: `../../../DOCS/IA/QWEN4_LOCAL_GUIA_AGENTES.md`.
Resumo: 32k de contexto, bom pra texto e script isolado, **não confiável pra editar código multi-arquivo sozinho**; disputa RAM/CPU com render e Chrome, então roda um por vez.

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
5. **Formato da resposta**: arquivos alterados + resumo em até 10 linhas + dúvidas.

## Autoria nos commits

Todo commit leva no fim o trailer de quem fez o trabalho, pra revisão saber a origem:
```
Feito-por: codex | gemini-neon | qwen-local | claude-sonnet | claude-opus
```
(Além do `Co-Authored-By` que a ferramenta já põe.)

## Memória

- Regras e conhecimento: `AGENTS.md` (índice) → `docs/agentes/*.md`.
- Estado do dia: `docs/agentes/ESTADO.md`. Toda IA atualiza ao terminar uma tarefa (substitui, não acumula).
- Aprendeu uma regra nova com o Isaias? Escreva no doc dedicado do assunto, não só na memória privada da sua ferramenta.
