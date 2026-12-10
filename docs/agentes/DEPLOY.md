# Deploy e fluxo de mudança

> Quando ler: antes de QUALQUER mudança em arquivo do projeto (todo commit exige bump de versão) e em todo deploy.
> Atualizado: 2026-12-07

## Sempre na main
- Todo trabalho é direto na `main`. Nunca criar branch, nunca usar worktree de outra branch, nunca aceitar branch automática de sessão (`claude/...`).
- Antes de qualquer tarefa: `git fetch`, `git status`, `git branch -a`. Se houver branch com commits fora da `main`: avisar o Isaias ANTES de fazer qualquer coisa e trazer pra `main`.
- Por quê (29/09/2026): 39 commits numa branch paralela (Feira jogável) + deploy da `main` no mesmo site derrubou a Feira do ar sem ninguém notar; juntar custou merge de 30 arquivos. Branch paralela + deploy compartilhado = trabalho perdido no ar. O deploy de uma linha apaga do ar o que só existe na outra.

## Fluxo obrigatório (sem exceção, em ordem; se um passo falhar: parar e corrigir)

### 1. Bump de versão (vem primeiro)
- Editar `src/config/version.js` (arquivo único de versões; os jogos importam dele).
- Toda task que toca QUALQUER arquivo sobe `SITE_VERSION` (patch, no mínimo). Se mexeu num jogo, sobe a constante do jogo E a do site.
- Constantes por jogo (conferir o arquivo, a lista cresce): `PP_VERSION`, `LDI_VERSION`, `JACK_VERSION` (+ `JACK_PREVIEW_VERSION`), `GANGUES_VERSION`, `TATICS_VERSION`, `MINIGAMES_VERSION`, `TS_VERSION` (Top Trumps SP), `TM_VERSION` (Top Trumps MP), `TAMA_VERSION`, `DUELO_VERSION`, `SRGRM_VERSION`, `ARENATESTBED_VERSION`, `KP_VERSION`, `SLIDING_VERSION`, `CODIGO_VERSION`, `MAZE_VERSION`, `GLITCH_VERSION`, `BULLETHELL_VERSION`, `STABILIZER_VERSION`.
- Cada versão loga no console ao montar (`[LDI] versão carregada: X.X.X`).
- Ler `SITE_MAP.md` antes de mudanças que afetam rotas/versões (tabelas de rotas, componentes, dados, z-index).

### 2. SITE_MAP.md
- Atualizar o número da versão na tabela de rotas.

### 3. Preparar o pacote (nesta ordem)
```bash
node scripts/gangues-css-audit.cjs          # auditoria de CSS do Gangues; ERRO barra o deploy
npm run build                               # gerar-novidades + vite build + prerender + presskit + tirar-webtoon-dist; sourcemap:true obrigatório
node scripts/restaurar-preview-privado.cjs  # repõe /preview-privado no dist/ (o build limpa o dist inteiro)
python3 scripts/site-r2.py                  # sobe pro R2 o que fica fora do pacote (Windows: python; Linux: python3 com boto3)
grep -l "X.Y.Z" dist/assets/index-*.js      # a versão NOVA tem que estar no bundle
```
- `npm run build` LIMPA `dist/`: arquivo colado à mão em `dist/` some no deploy seguinte, sem erro (bug real: página `/preview-privado/webtoon-00-comparar` perdeu as imagens). Nunca colar nada em `dist/`; se inevitável (grande demais pro git), automatizar a reposição num script desta etapa. O `restaurar-preview-privado.cjs` reextrai de um commit fixo do `gh-pages` (que nunca é reescrito/squashado).
- `site-r2.py` tira do pacote as mídias pesadas (presskit zip, preview-privado, mp3 do LDI) e as serve pelo R2 (prefixo `site/`); sem isso o deploy de 356 MB travava no "syncing_files" do Pages.
- Páginas do WEB SHARD também ficam no R2 (`scripts/webshard-r2.py` sobe; `tirar-webtoon-dist.cjs` já roda dentro do `npm run build`). Página que não foi pro R2 aparece quebrada no ar. O pacote não pode passar de ~650 MB, senão o Pages estoura o tempo. (`webshard-r2.py` não está no fluxo acima: conferir se roda sozinho antes do build.)
- `public/.nojekyll` é obrigatório: o Jekyll do Pages não serve arquivo que começa com `_` (chunk `_rolldown_dynamic_import_helper-*.js` → 404 → Lendas/Kernel em tela preta só no ar). Não apagar. Tela preta só no ar: procurar 404 de chunk no navegador antes de mexer em código.

### 4. Commit da fonte
- `git add` só dos arquivos da task. NUNCA `git add -A` às cegas: no Linux a pasta do Windows mostra centenas de arquivos "modificados" só por quebra de linha.
- `git commit -m "<desc> + vX.Y.Z"` e depois `git push`.
- Deploy sem commit/push da fonte = deploy perdido (o código não acompanha o build publicado). Nunca pular, nunca publicar o `gh-pages` antes.

### 5. Deploy manual no gh-pages (só git; não existe script nem `npm run deploy` desde 25/11/2026)
O branch `gh-pages` tem worktree em `.gh-pages-worktree/` (dentro do projeto):
```bash
cd .gh-pages-worktree                       # se não existir: git worktree add .gh-pages-worktree gh-pages
git fetch origin gh-pages && git reset --hard origin/gh-pages
cp -r ../dist/. .                           # por cima: assets da versão anterior FICAM (aba aberta com versão velha ainda os pede)
git add -A
git status --short | grep '^D'              # não pode ter nada apagado; se tiver: git checkout HEAD -- <arquivo>
python3 ../scripts/gh-pages-limpar.py --apagar   # OBRIGATÓRIO em todo deploy
git add -A                                  # agora só podem aparecer apagados dentro de assets/
GRAPHIFY_SKIP_HOOK=1 git commit -m "Deploy vX.Y.Z"
git push origin HEAD:gh-pages
```
- `gh-pages-limpar.py` (sem `--apagar` só lista): remove de `assets/` o lixo de builds velhos; mantém o que é alcançável de qualquer arquivo fora de `assets/` e da entrada `index-*.js` dos 3 últimos deploys. Sem ele o gh-pages chegou a 1,19 GB (limite do Pages = 1 GB; deploy de 10 min). Roda dentro do worktree (exige `CNAME` e `assets/`).
- Linux: o worktree foi criado pelo Windows (o `.git` dele aponta pra `C:/...`). Rodar tudo com as variáveis exportadas, sem mexer no worktree:
```bash
export GIT_DIR="$PWD/../.git/worktrees/-gh-pages-worktree" GIT_WORK_TREE="$PWD"
```
- `GRAPHIFY_SKIP_HOOK=1` no commit do gh-pages: o `post-commit` do graphify reconstruía o grafo do site compilado (700+ arquivos), segurava arquivos do worktree e fazia o `reset/rm/clean` do deploy seguinte falhar no Windows. O `vite.config.js` ignora `.gh-pages-worktree`, `dist` e `graphify-out` no `server.watch` (o dev server chegou a 2 GB de RAM vigiando o deploy).
- Deploy > 5 min = problema: investigar, nunca só rodar de novo.

### 6. Conferir no ar ANTES de dizer "pronto"
- Nunca dizer "pronto", "publicado" ou "no ar" antes disso.
- Baixar `https://illusionfight.com/?v=<timestamp>` (cache-buster), achar o `assets/index-*.js` que a página pede, baixá-lo com cache-buster e dar `grep` na versão nova de `SITE_VERSION`.
- Pages leva 1–2 min: repetir a cada ~15s. Conferir também a mudança em si (abrir/baixar a página alterada), não só a versão. Hash de arquivo igual NÃO prova nada.

### 7. IndexNow (quando mudar página indexável/sitemap)
```bash
node scripts/indexnow-ping.cjs [limite_urls]   # pinga Bing/DDG/Yandex/Seznam com as URLs de public/sitemap.xml (padrão 100)
```
(conferir: não está no fluxo original do AGENTS.md; usar após o deploy estar no ar.)

## Atualização forçada (não remover)
- O navegador guarda a página por até 10 min (`Cache-Control: max-age=600` do Pages). Por isso o produto força atualização, estilo loja de app: a vinheta do `index.html` pergunta ao servidor, sem cache, qual build está no ar e recarrega antes de mostrar o produto; `src/lib/versaoNova.js` confere ao voltar pra aba e a cada 5 min.
- **Cada mecanismo tem a SUA trava na sessão**: vinheta = `ldi-vinheta-recarregou` (texto), `versaoNova.js` = `ldi-recarregou-build` (JSON `{build, tentativa}`, máx. 4, 20 s entre tentativas). Em 10/12/2026 as duas dividiam a mesma chave em formatos diferentes, uma quebrava a outra e a página piscava entre o HTML estático e o site em laço (85 recargas em 45 s) enquanto o CDN servia a página velha — relato de usuário com vídeo. Teste: `scratchpad/laco.cjs` (serve a rota com build velho e conta recargas).
- Navegação comum: recarrega na hora. Dentro de jogo, no `/admin` ou com a pessoa digitando: espera a próxima troca de tela (`pontoSeguro`, chamado no `App`). Uma recarga por build, sem laço.

## Relatório final (obrigatório)
- Sempre fechar com o link direto do que mudou e a tabela:
```
| Versão | Antes | Depois |
|--------|-------|--------|
| SITE_VERSION | X.X.X | → **Y.Y.Y** |
```
- Com mais detalhe: linhas por arquivo (`version.js` bump de cada constante, `SITE_MAP.md` ✅, **Commit** `hash — desc + vY.Y.Y`, **Deploy** ✅/❌), versões novas em negrito.

## Agente /ldi
- `.github/agents/ldi.agent.md` (trigger `/ldi`): mesmo workflow completo, sem micro-commits (bump → build → commit → push → deploy + relatório).
