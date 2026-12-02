# Ferramentas de automação (Chrome conectado)

Todas usam o **mesmo Chrome com perfil próprio e porta de depuração 9222**. O login em cada site é manual, feito nessa janela. Chrome aberto pelo Playwright é recusado pelo Google.

```
chrome.exe --remote-debugging-port=9222 --user-data-dir=C:\webshard_refs\chatgpt_bot\perfil_cdp --force-dark-mode --enable-features=WebContentsForceDark
```

Os scripts ficam em `C:\webshard_refs\...`, num caminho **sem acento**. O navegador integrado do VS Code não sobe arquivo.

---

## 1. Gerar páginas pelo site do ChatGPT

Serve para testes e poucas páginas. Lotes continuam no Codex. Automatizar o site pode violar os termos de uso da OpenAI.

1. Abrir o Chrome acima em `https://chatgpt.com/images`.
2. Conectar com `chromium.connectOverCDP('http://127.0.0.1:9222')`. Script pronto: `C:\webshard_refs\chatgpt_bot\gera.cjs`.
3. Anexar as fichas com `setInputFiles` no `input[type=file][accept="image/*"]` que não é o de câmera. Os rótulos mudam com o idioma da conta.
4. Esperar sumirem as barras de envio, clicar no campo editável, usar `keyboard.insertText` com o prompt e clicar em Enviar.
5. A imagem pronta tem `alt` com "gerada" e `src` em `blob:`. Salvar por `fetch` dentro da página, nunca por requisição externa.

**Lote pelo ChatGPT: todo job passa por `prepara_lote.py <de> <até>`** (pasta `PRODUCAO/ferramentas` do conto). Ele monta um anexo único com uma página aprovada + `Baloes_LetreiroOficial.png`, soma as fichas de quem aparece (pessoas antes do cenário, até 8 anexos no navegador; o Codex continua com 5) e fixa fonte e cores no fim de todo prompt. Fonte descrita só em palavras sai diferente no ChatGPT e a cor varia. Revisar a primeira página do lote antes de deixar correr.

---

## 2. Gerar shorts a partir do webtoon

**O guia completo (escolha do trecho, roteiro de câmera, efeitos, SFX, música e card) está em `SHORTS_GUIA_DE_PRODUCAO.md`.** Abaixo, só o resumo.

Gerador: `MARKETING\ShortVideosAI\_gerador\make_short.py` (Python + PIL + numpy + ffmpeg).

```
python make_short.py "C:/Users/isaia/Downloads/BRANDS" "<saida>.mp4"
```

- As páginas ficam em `WEBSHARD\LUTAS DE ILUSAO\MAIN\<cap>\PT\NN.png`, com 960×1637 (já em 9:16). A história começa na página 05; as páginas 01 a 04 são capa, aviso e propaganda.
- A lista `PLAN` no topo do script define, para cada página, o hold (página inteira por 1,5 a 2s) e os passos de câmera (zoom, flash, tremor e SFX).
- Formato aprovado: tira contínua estilo webtoon, página inteira primeiro, depois os zooms, e transição em rolagem para cima com motion blur vertical.
- Música: `IsaiasLealMusic\MusicasSite\Lutas de Ilusão(Opening) - Isaias Leal Music.mp3`. O pico em 3:51.80 é alinhado automaticamente com a página marcada `kraang=True`.
- SFX: `SiteLDI\.gh-pages-worktree\arena\sfx\`.
- Card final: logos oficiais (`Personagens\Logos oficiais\LogoEnglish.png` + `LogoSquareEn.png`), fonte **Rajdhani** (`Fonts\Rajdhani`, a mesma do site) e o texto "Livro • Músicas • Games — tudo 100% grátis no site".
- A saída vai para `MARKETING\ShortVideosAI`.

---

## 3. Postar shorts no TikTok, no YouTube, no X e no LinkedIn

Scripts em `C:\webshard_refs\shorts\`, testados na postagem do short 01 em 04/11/2026. Eles usam **CDP cru** (`cdp.cjs`, WebSocket nativo do Node 22), sem Playwright.

### Preparar

1. Copiar o vídeo para `C:\webshard_refs\shorts\` com nome sem acento.
2. Criar o `meta_NN.json` com `yt_title`, `yt_desc` (com `\n`) e `tt_caption`.
3. Trocar o caminho do vídeo e o `require('./meta_NN.json')` nos scripts.
4. Confirmar que as abas do **TikTok Studio** e do **YouTube Studio** estão abertas e logadas no Chrome 9222.

### TikTok (`tiktokstudio`)

| Passo | Script | O que faz |
|---|---|---|
| 1 | `node tt.cjs` | Abre `/tiktokstudio/upload`, anexa o vídeo, fecha o aviso "Entendi" e cola a legenda. Imprime a legenda lida do DOM. |
| 2 | conferir | A legenda impressa deve ser idêntica à do `meta`. O padrão já vem com "Agora" e "Todos". |
| 3 | `node tt_click.cjs` | Confere a legenda de novo e clica em **Publicar**. |
| 4 | `node tt_confirm.cjs` | Clica em **Publicar agora** no modal "Continuar publicando?", que aparece porque a verificação de conteúdo ainda está rodando. |

Depois de publicar, o post aparece como "Conteúdo sob análise" e "Somente…" por cerca de 10 minutos e depois vira "Todos".

### YouTube (`studio.youtube.com`)

| Passo | Script | O que faz |
|---|---|---|
| 1 | `node yt1.cjs` | Abre o upload e anexa o vídeo por `DOM.setFileInputFiles`. |
| 2 | esperar | Esperar o "Envio em 100%" e a "Verificação inicial" com check. |
| 3 | `node yt2.cjs` | Preenche título e descrição e marca "Não é conteúdo para crianças". Imprime os dois campos. |
| 4 | `node yt3.cjs` | Clica em Avançar 3×, marca **Público**, confere e clica em Publicar. Imprime o link do short. |

Se o diálogo de upload fechar, o vídeo fica como **Rascunho** em Conteúdo → Shorts. Basta clicar em "Editar rascunho" e rodar `yt2` e `yt3`.

### Como os scripts funcionam

- **Conexão:** `cdp.cjs` conecta direto na aba pelo WebSocket do CDP.
- **Anexar vídeo:** `DOM.setFileInputFiles` com o caminho local, sempre com barras normais (`C:/webshard_refs/shorts/...`). O Chrome lê o arquivo direto do disco, sem limite de tamanho. Exporte sempre na qualidade máxima.
- **Legenda do TikTok:** clique real no campo, Ctrl+A e Backspace por teclas CDP, depois um único evento `paste` (`DataTransfer`) com a legenda inteira.
- **Campos do YouTube Studio:** ficam em shadow DOM. O script busca atravessando os `shadowRoot`, acha o campo pelo `aria-label` ("Adicione um título…" e "Fale sobre seu vídeo…"), dá `element.focus()` e digita. Cada quebra de linha é um `Input.dispatchKeyEvent` de Enter com `text: "\r"`.
- **Aba do YouTube sem responder:** durante o processamento do vídeo é normal. Espere alguns minutos e rode o script de novo.
- **Conferência:** antes de publicar, os scripts leem de volta do DOM a legenda, o título, a descrição e se Público está marcado. Se algo não bater, eles param.

### X / Twitter (`x.com`, desde 06/11/2026)

Conta **@IllusionFightIF**, logada no Chrome 9222. Comando: `node posta.cjs <video> <meta> x`.

**Texto:** usa `meta.x_caption`. Se o campo não existir, usa a `tt_caption` sem o `#fyp`.

**Ordem obrigatória:** cada passo só começa depois que o anterior foi confirmado na tela.

| Passo | O que o script faz | Como confirma |
|---|---|---|
| 1 | Abre `x.com/home` (composer da timeline) | O editor `[data-testid=tweetTextarea_0]` e o `input[data-testid=fileInput]` existem. |
| 2 | Anexa o vídeo com `DOM.setFileInputFiles` | Espera o anexo mostrar **"<arquivo>.mp4: Ready"**. Antes disso aparece "Uploading (x%)" e depois "Processing". Leva uns 25s para 56 MB. |
| 3 | Escreve o texto | `element.focus()` + `Input.insertText`. O clique real **não** foca o editor do X. Depois lê o texto de volta, que precisa ser idêntico ao meta. |
| 4 | Confere de novo, logo antes de postar | Texto certo, vídeo em "Ready" e botão `tweetButtonInline` habilitado. **Nunca posta sem texto.** |
| 5 | Clica em **Post** com `element.click()` | O clique por coordenada (CDP `Input.dispatchMouseEvent`) é **ignorado** pelo X nesse botão. Espera o aviso "post enviado" ou o editor vazio sem anexo. Até a confirmação **não navega**, porque sair da página cancela o envio. |
| 6 | Acha o link | Vai ao perfil e procura o post pelo começo do texto, ignorando o fixado. Exige `<time>` **depois do clique**: as versões com e sem fala têm o mesmo texto, e sem essa trava o script pegava o post antigo. |
| 7 | Prova pública | `publish.twitter.com/oembed?url=<link>` responde 200. Só então devolve `OK <link>`. |

**Regras aprendidas na marra (06/11/2026):**
- **Nunca avance de passo sem confirmar o anterior.** Um clique em Postar com o upload em andamento não faz nada. Quem recarrega achando que postou perde o envio.
- **Um script por aba.** O `posta.cjs` cria `posta.lock` e recusa rodar se já existir outro. Nenhum script de diagnóstico que navegue a aba (ex.: `xlist.cjs`) pode rodar enquanto outro posta.
- **Parar uma tarefa no Claude Code (TaskStop) mata o shell, não o `node`.** Um `posta.cjs` órfão continuou rodando e publicou um vídeo **sem texto** quando o upload de outro teste ficou pronto. Depois de parar, confira no PowerShell: `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? CommandLine -match 'posta'`.
- O perfil do X tem posts antigos em inglês. Os shorts vão com o texto em português do TikTok.

**Postar atrasado numa rede nova** (itens que já saíram nas outras): `python x_atrasados.py [x|linkedin] <id> <id> ...`. Posta um por vez, para no primeiro erro e grava `x` no `fila.json`. Usado em 06/11 para os 4 primeiros (01 e 02, com e sem fala). O vídeo e o meta ficam em `postar_x_<id>.mp4` e `meta_x_<id>.json`.

### LinkedIn (Page "Illusion Fight | LDI", desde 06/11/2026)

A Page é `linkedin.com/company/134514160`. O LinkedIn fica logado no Chrome 9222 com a conta do Isaias, que é admin da Page. Comando: `node posta.cjs <video> <meta> linkedin`.

**Texto:** usa `meta.li_caption`. Se o campo não existir, usa a `tt_caption` sem o `#fyp`.

| Passo | O que o script faz | Como confirma |
|---|---|---|
| 1 | Abre `…/company/134514160/admin/dashboard/` | O botão **Create** aparece. Se não aparecer, o LinkedIn está deslogado. |
| 2 | Create → **Start a post** | O compositor abre já como "Illusion Fight \| LDI · Post to Anyone". |
| 3 | **Add media** e anexa o arquivo em `input#media-editor-file-selector__file-input` (`DOM.setFileInputFiles`) | Abre o "Editor" com o `<video>` e o botão **Next** habilitado. |
| 4 | **Next** | Volta ao compositor com o vídeo. |
| 5 | Texto: `focus()` + `Input.insertText` no `.ql-editor` **de dentro do diálogo que tem o vídeo** | Lê de volta e o texto precisa ser idêntico. ⚠ As caixas de comentário do feed também são `.ql-editor`. Se a busca pegar a errada, a conferência falha mesmo com o texto certo. |
| 6 | Confere vídeo + texto + **Post** habilitado, depois `element.click()` | Espera o aviso **"Post successful. View post"**. O upload do vídeo acontece **depois** do clique, leva uns 20s, e **não pode sair da página** antes do aviso. |
| 7 | O link vem do `href` do "View post" (`/feed/update/urn:li:ugcPost:<id>/`) | Prova pública: a URL abre **sem login** (200) e contém o começo do texto. |

**Detalhes:**
- A aba é achada por `://www.linkedin.com/`, e não só por `linkedin.com`, porque há iframes de rastreio (demdex) com "linkedin.com" na URL.
- O LinkedIn tem detecção de robô (PerimeterX, `li.protechts.net`). O script faz 1 post por vez e com pausas. Não rode em rajada.
- Um vídeo levou ~45s ponta a ponta. Os 5 atrasados (01 e 02 com/sem fala, 03 sem fala) foram postados em 06/11 com `python x_atrasados.py linkedin <ids>`.

## 4. Postagem automática agendada (tipo cron)

Tudo em `C:\webshard_refs\shorts\`:

| Arquivo | Função |
|---|---|
| `fila.json` | A agenda: cada item tem data e hora, short, versão (com/sem fala), arquivo, textos (`meta`) e status por rede (`pendente` / `ok` com link / `falhou`). |
| `fila_gerar.py` | Gera a fila e os textos. Regenerar **zera os status**, então só rode pra uma fila nova. |
| `posta.cjs <video> <meta> <tiktok\|youtube\|x\|linkedin>` | Posta em uma rede e **confere na tela**. Só devolve `OK <link>` se a publicação foi confirmada. Espera o upload terminar e confere legenda, título, descrição e Público antes de publicar. |
| `agendador.py` | O "cron". Pega o próximo item vencido e garante o Chrome 9222 aberto (abre com o perfil logado se estiver fechado). Posta nas **quatro redes (TikTok, YouTube, X e LinkedIn)**, uma de cada vez, com 4 tentativas por rede. Item antigo sem `x`/`linkedin` na fila ganha `pendente` sozinho. Se falhar, **chama o Claude Code** (`claude -p`) pra diagnosticar e consertar, e mostra notificação no Windows. Faz uma postagem por execução. |
| `agendador.log` | Histórico de tudo que rodou. |

**Agendador do Windows:** tarefa `ShortsLDI_Postagem`, que roda **só nos horários: 14:00, 14:05, 14:10, 14:15 e 20:15, 20:20, 20:25, 20:30** (histórico: 12h/20h até 05/11; 9h/21h em 06/11; **desde 07/11: 14h e 20h15**, porque 9h e 12h não renderam) (pythonw, sem janela). Cada execução faz uma tentativa por rede. Se a 4ª falhar, chama o Claude.

**Vigia (`vigia.py`, tarefa `ShortsLDI_Vigia`, desde 06/11/2026):** roda **a cada 15 min a partir de 14:15 e de 20:30** (14:15, 14:30… / 20:30, 20:45…).
- Confere se o último item vencido da fila saiu nas **4 redes** (TikTok, YouTube, X e LinkedIn).
- Se saiu, sai calado: na prática fica "desligado" até o próximo horário.
- Se falta alguma rede, chama a publicação de novo (`agendador.main()`) **só para o que faltou**. Antes, volta o status `falhou` para `pendente`.
- Se ainda faltar, avisa no Windows e tenta de novo 15 min depois, até sair.
- Nunca roda junto com outra postagem: espera `agendador.lock` e `posta.lock` sumirem. Nos primeiros 14 min depois do horário, não faz nada, pra deixar o agendador trabalhar.
- As duas tarefas estão com **"Ativar o computador para executar"** (WakeToRun) e "executar assim que possível após perder o horário".
- O log fica no `agendador.log`, em linhas que começam com `VIGIA:`.

**PC dormindo (05/11/2026):** se a tampa estiver fechada no horário, a tarefa não roda. Ela está com "Executar assim que possível após perder o horário" ligado: quando o PC acorda, posta o item que ficou para trás. Pra postar na hora, rode `python agendador.py` em `C:\webshard_refs\shorts\`.

**Aviso "Ainda estamos verificando seu conteúdo" (05/11/2026):** com o vídeo recém-subido, o YouTube abre esse aviso ao clicar em Publicar. O `posta.cjs` e o `ytdraft.cjs` agora clicam em "Publicar mesmo assim" sozinhos.

**Envio interrompido (05/11/2026):** o link `Z9wpATXYLoY` passou no oEmbed (200) mas não tinha vídeo: o upload foi cortado quando a aba saiu da página no meio do envio. Regras: **nunca navegar a aba do Studio com upload em andamento**; a prova pública do YouTube agora exige também `playabilityStatus OK` na página `watch?v=<id>`. O "Retomar o envio" recusa o arquivo ("Arquivo incorreto"), então o jeito é excluir e repostar. `ytfinish.cjs <meta>` termina um upload já aberto no diálogo, sem navegar.

**Prova de publicação (obrigatória):** um post só vira `ok` com o **link público verificado de fora, sem login**:
- **YouTube:** `youtube.com/oembed?url=<link>` precisa responder 200. Rascunho e privado respondem 403. O link `youtube.com/shorts/<id>` aparece no diálogo **antes** de publicar, então ter o link não prova nada.
- **TikTok:** abre a página pública `tiktok.com/@illusionfightif/video/<id>` e exige `"statusCode":0` e o próprio id no JSON. O oEmbed do TikTok **não serve**, porque responde 200 até pra vídeo inexistente.
- A notificação do Windows e o `agendador.log` (linha `PUBLICO ...`) mostram os dois links públicos.
- Rascunho no YouTube se publica com `node ytdraft.cjs <id>`.

**Causa real do rascunho no YouTube (descoberta pelo Isaias em 06/11/2026):** na última etapa (Visibilidade), se **Público** não estiver marcado, o botão final vira **"Salvar"** em vez de "Publicar", e o vídeo fica rascunho/privado. Os scripts clicavam em Avançar 3× e no Público por coordenada, sem confirmar nada. Agora `posta.cjs`, `ytdraft.cjs` e `ytfinish.cjs` usam `__garantePublico()`:
1. Clica em Avançar (`element.click()`) até o rádio `PUBLIC` existir. Se não chegar na etapa Visibilidade, para com erro.
2. Marca Público até ele ficar com `aria-checked="true"`.
3. **Só clica no botão final se o texto for "Publicar".** Se for "Salvar", não clica e devolve erro. O vigia tenta de novo 15 min depois, com o mesmo `yt_id` e sem reenviar o vídeo.

**Rascunho no YouTube (corrigido em 05/11/2026):** o diálogo de upload às vezes só **salva como rascunho** em vez de publicar.
- Se o vídeo não estiver público em cerca de 1 min, o `posta.cjs` publica **o mesmo rascunho** com o `ytdraft.cjs`.
- O `posta.cjs` imprime `YTID <id>` e o agendador guarda o id em `fila.json` (`yt_id`). Na tentativa seguinte, ele **só publica esse rascunho, nunca sobe o vídeo de novo**. Em 05/11 subir de novo criou um rascunho duplicado.
- O `cdp.cjs` aceita sozinho os diálogos do navegador, como "Sair do site?". Esse diálogo travava a aba do Studio e as tentativas seguintes saíam "sem saída".
- Nunca deixe um `node` antigo rodando na mesma aba: dois scripts brigando pela aba travam o Studio.
- `lista_yt.cjs` lista os últimos shorts do canal com a visibilidade, pra encontrar rascunhos.

**Calendário atual (teste A/B):** um short por dia, de 04/11 a 15/11/2026, às **14h00 e 20h15** (horário de Brasília, desde 07/11; antes 12h/20h e depois 9h/21h, e 9h e 12h não renderam), nas quatro redes. As versões com e sem fala revezam o horário a cada dia. A ordem é 01–04, 06, 05, 07–12 (o 05 vai depois porque revela o final do Capítulo 1). Horários escolhidos pela sobreposição dos picos do TikTok e do YouTube Shorts no Brasil (almoço 12h–14h, noite 20h–22h).

**Requisitos:** o perfil `perfil_cdp` precisa estar logado no TikTok, no YouTube, no X e no LinkedIn, e o PC ligado com o usuário logado (o Chrome precisa de tela).

**Conferir:** `agendador.log`, os status em `fila.json`, ou o painel de cada rede. Pra pausar: desative a tarefa `ShortsLDI_Postagem` no Agendador de Tarefas.

## 5. Agendamento no Linux (29/11/2026)
- Calendário: `PRODUCAO_CONTEUDO/agenda/AGENDA_POSTAGENS.csv` gerado por `gerar_agenda.py` (01–106, com/sem fala 3 dias depois, 20:10). Títulos 13–106 = gancho do short; frase = pergunta da Nina. Site sem link: `illusionfight[.]com`.
- Rodar: `cd PRODUCAO_CONTEUDO/scripts/postagem; python agendar_dia.py proximo` (YouTube e confere, depois TikTok e confere; retoma de onde parou).
- Chrome da automação roda no monitor virtual **Xvfb :99** (`lib/cdp.py`), nunca aparece na tela. Uma aba/janela fixa por site.
- Armadilhas resolvidas: Enter completo no campo de data do Studio; campo de data escolhido pelo valor (o 1º visível é a hora); aviso "Sair do site?" aceito automaticamente; legenda igual entre versões com/sem fala no TikTok (confere todas as ocorrências); miniatura da lista demora a atualizar (espera e reconfere).
- Upload que falha no YouTube deixa um **Rascunho** no Studio: apagar à mão.
- **Login de uma rede nova:** o Chrome da automação fica no Xvfb :99, invisível. Para logar, fechar ele e abrir o mesmo perfil na tela (`DISPLAY=:1 google-chrome --remote-debugging-port=9222 --user-data-dir=$HOME/webshard_refs/perfil_cdp <url>`). Depois de logar, fechar de novo: o próximo script reabre no :99 sozinho. Só fazer isso com nenhum lote rodando (os lotes retomam do primeiro pendente).

## 6. LinkedIn: agendar na Page (Linux)

Page "Illusion Fight | LDI" (`linkedin.com/company/134514160`), logada no perfil da automação com a conta de admin.

- **Datas próprias:** colunas `linkedin_data` e `linkedin` na `AGENDA_POSTAGENS.csv`. O LinkedIn começou depois das outras redes, então segue a mesma ordem a partir do 01 em 30/11/2026, um por dia às 20:10. As redes novas (Instagram) usam essas mesmas datas.
- **Um post:** `scripts/linkedin/agendar_linkedin.py <video> <texto.txt> AAAA-MM-DD HH:MM [--sem-confirmar] [--seco]`.
- **Lote:** `scripts/linkedin/agendar_lote_linkedin.py [ATE_AAAA-MM-DD] [--intervalo=600]`. Agenda um por vez, espera 10 min entre posts (detecção de robô do LinkedIn), marca `programado` só depois de conferir, para no primeiro erro.
- **Apagar um agendado:** `scripts/linkedin/excluir_agendado_linkedin.py AAAA-MM-DD HH:MM`.
- **Texto:** título sem `#shorts` + linha em branco + descrição do YouTube (no LinkedIn o link é clicável).

| Passo | O que o script faz | Como confirma |
|---|---|---|
| 1 | Painel da Page → **Create** → **Start a post** | Compositor abre como "Illusion Fight \| LDI · Post to Anyone" |
| 2 | **Add media** e anexa em `input#media-editor-file-selector__file-input` → **Next** | `<video>` no compositor |
| 3 | Texto no `.ql-editor` **de dentro do diálogo** | Lê de volta e compara |
| 4 | Relógio **Schedule post** → data `#share-post__scheduled-date` (formato `12/1/2026`, sem zero à esquerda) e hora `#share-post__scheduled-time` (`8:10 PM`) → **Next** | Linha "Posting Tue, Dec 1 at 8:10 PM" no compositor |
| 5 | **Schedule** e espera a barra "Uploading… Please remain on this page" sumir | Sem erro de upload na página |
| 6 | Create → Start a post → relógio → **View all scheduled posts** | Item "Posting … at …" + título na lista |

**Armadilhas:**
- **Não sair da página durante o "Uploading…"**: o agendamento fica salvo, mas sem vídeo (a prévia dá "Something went wrong"). Foi o que aconteceu no primeiro teste: apagado e refeito.
- O LinkedIn reescreve a data sem zero à esquerda (`12/1/2026`); comparar nesse formato.
- **A lista de agendados carrega aos poucos conforme rola** (mostra só os primeiros ~10). A conferência rola o diálogo até achar o item ou a lista parar de crescer; sem isso o 11º post deu "não achei" mesmo agendado. Conferir um só, sem agendar: `agendar_linkedin.py x <texto.txt> AAAA-MM-DD HH:MM --so-conferir`.
- A lista de agendados não tem endereço próprio: só abre pelo diálogo do relógio. A prévia de cada item ("click to see detail view") mostra o `<video>`; serve para conferir a duração.
- Fuso: Brasília, pela localização ("Brasilia Standard Time, based on your location").

## 7. Instagram: agendar reel e story pelo Meta Business Suite (Linux)

Conta `@illusionfightif`. **O instagram.com não agenda**: o botão "+" do site abre só "Criar novo post" (vídeo vira reel, sem opção de agendar) e não tem story. O agendamento pelo computador é no **Meta Business Suite** (`business.facebook.com`, portfólio `business_id=1087603287618252`, ativo `asset_id=1463350390196085`), logado no perfil da automação.

- **Script:** `scripts/instagram/agendar_instagram.py reel|story <video> <legenda.txt> AAAA-MM-DD HH:MM [--seco]`. Mesmas datas e hora do LinkedIn (`linkedin_data`, 20:10). Legenda do reel = `legenda_tiktok` (fala em "link no perfil", porque link na legenda do Instagram não é clicável). Story não tem legenda.
- **Compositores:** reel em `/latest/reels_composer/?<ativo>` (etapas Create → Edit → Share); story em `/latest/story_composer/?<ativo>` (uma tela só).
- **Conferir:** reel em Content → Posts & reels → **Scheduled** (`/latest/posts/scheduled_posts?<ativo>`), linha "Reel · Mon Nov 30, 8:10pm". Story em Content → Stories → **Scheduled** (`/latest/posts/scheduled_stories?<ativo>`). O reel pode demorar ~1 min para aparecer na lista (processando).

**Armadilhas (todas resolvidas no script):**
- **Botão "Add Video" só abre o seletor de arquivo com clique "de verdade".** Clique por JS não abre. O script dá clique de mouse pelo CDP (`Input.dispatchMouseEvent`) com `Page.setInterceptFileChooserDialog` ligado e manda o arquivo pelo `backendNodeId` do evento `Page.fileChooserOpened`. Nenhuma janela abre.
- **Data: digitar não pega.** O campo abre um calendário: os dias são botões com `aria-label` "Tuesday, 1 December 2026"; a seta "<" tem `aria-label` "Previous month" (nem sempre); a ">" não é botão no HTML, fica na linha do título (`H2` "November 2026") em cima da coluna "Sat". O script avança o mês clicando ali até o dia aparecer.
- **Hora:** três `input role=spinbutton` (`aria-label` hours / minutes / meridiem) com o valor em `aria-valuenow`. Só aceitam tecla: clique de mouse no campo + uma tecla por caractere (`08`, `10`, `P`).
- **Dois botões "Schedule":** o de cima é o seletor Share now / Schedule; o do rodapé é o que agenda. Clicar sempre no ÚLTIMO, e se ele estiver desabilitado, parar (no teste, com o rodapé desabilitado, o script clicou no seletor e não agendou nada).
- **Story aceita vídeo de até 1 minuto por mídia, e até 10 mídias por story.** Acima de 1 min aparece "Video is too long" e o botão final fica desabilitado (188 dos 211 vídeos da agenda passam de 60 s). **Regra (Isaias, 30/11/2026):** vídeo longo é dividido em partes iguais de até 59 s (`partes_story()`, ffmpeg recodificando para o corte cair no tempo exato), e **todas as partes de um vídeo vão no mesmo story, no mesmo dia e horário, uma depois da outra, na ordem**. Ex.: o 01 (63 s) vira 2 × 31 s; o 03 (70,7 s) vira 2 × 35 s. Na lista Stories → Scheduled cada parte aparece numa linha ("Video · 31 seconds", mesmo horário). As partes são enviadas na ordem; a ordem de publicação a conferir no primeiro story que sair (30/11/2026 20:10).
- **Reel agendado pelo Business Suite tem que ter menos de 90 s** ("To share your video as a reel, trim the video to be less than 90 seconds"; o Next da etapa Edit fica desabilitado). 72 dos 211 vídeos têm 90 s ou mais (o maior, 2:21). **Pelo instagram.com o reel longo passa inteiro** (teste real em 30/11/2026: o 08, de 97 s, saiu completo), mas o site só posta na hora, não agenda. Por isso o lote marca esses reels como `site_no_dia` em `instagram_reel` e segue com o story; no dia, `scripts/instagram/postar_reel_site.py <video> <legenda.txt> [--seco]` posta pelo site ("+" → menu **Postar** → anexa → **Cortar: ícone "Selecionar corte" → Original** → Avançar → Avançar → legenda → Compartilhar → "Seu reel foi compartilhado"). ⚠ O corte padrão do site é **1:1**: sem escolher Original o reel sai quadrado e cortado (aconteceu no teste de 30/11/2026; o post foi apagado).
**Legenda do Instagram (30/11/2026):**
- Coluna `legenda_instagram` na agenda, personalizada por vídeo: 1ª linha = título + "| webtoon brasileiro de luta" (a busca do Instagram lê o começo da legenda); 2ª = frase do short; "👉 Capítulo N completo e grátis: link na bio (illusionfight[.]com)" (link na legenda não é clicável; o site sempre escrito `illusionfight[.]com`); "Livro, músicas e games também, tudo grátis."; **5 hashtags** (`#webtoon #webtoonbrasileiro #manhwa #anime #lutasdeilusao`), que é o limite do Instagram desde dez/2025 ([Business Today](https://www.businesstoday.in/technology/news/story/no-more-hashtag-stuffing-instagram-limits-hashtag-usage-to-just-5-per-reel-and-post-507444-2025-12-19)).
- **Business Suite:** colar (`Input.insertText`) no compositor novo funciona; quebra de linha vem do `\n`. O **"Edit reel" de um agendado NÃO salva** legenda trocada por automação: para trocar, excluir (`excluir_reel_agendado.py <data>`: linha → painel Post details → **Actions** → Delete reel) e agendar de novo (`trocar_legendas_reels.py DE ATE`).
- **instagram.com:** colar a legenda aparece na caixa e no contador "N/2.200", mas o post sai SEM descrição. Tem que **digitar tecla por tecla** (`Input.dispatchKeyEvent` com `text`, Shift+Enter nas quebras) e clicar Compartilhar com o mouse. `postar_reel_site.py` confere a descrição e o formato no post publicado e **apaga o post sozinho** se algo faltar.
- **Story** não tem descrição no Business Suite. Depois de postar um reel pelo site, o story do mesmo vídeo vai agendado para ≥ 20 min depois (limite mínimo do agendador).
- **Uma aba fixa por site** (`lib/cdp.py`): dois scripts no mesmo site ao mesmo tempo (ex.: lote do Business Suite + story avulso) brigam pela aba. Rodar um de cada vez por site.
- **Som:** o Chrome da automação abre com `--mute-audio` e toda aba da automação força vídeo/áudio mudo (`BLINDAGEM` em `lib/cdp.py`). Antes, o som dos vídeos tocava no PC do Isaias durante o upload.
- **Antecedência: só entre 20 min e 29 dias** ("A scheduled reel needs to be shared between 20 mins and 29 days from when you create it"). O lote nunca passa de hoje + 28 dias: tem que rodar todo dia para ir entrando o próximo.
- **"Add Video" às vezes não abre o seletor no 1º clique** (botão ainda carregando): o script tenta até 3 vezes, 15 s cada.
- **Capa do reel = quadro de 1,5 s** (título do gancho + "veja como tudo começou"; Isaias, 02/12/2026). Sem escolher, o Business Suite pega um quadro qualquer (o 02 saiu com "MISS" na grade). `enviar_capa()` em `agendar_instagram.py`: tira o quadro com `ffmpeg`, Thumbnail → aba **Upload image** (só troca a aba) → link **Upload image** (esse abre o seletor; clique de mouse + interceptação) → confere no print `reel_capa.jpg`. O "Edit reel" de agendado não salva por automação, então reel já agendado sem capa = `excluir_reel_agendado.py <data>` + agendar de novo. Reel já publicado: a capa só troca pelo app do Instagram.
- **Lote:** `scripts/instagram/agendar_lote_instagram.py [ATE] [--intervalo=60]`, reel e depois story de cada linha, 1 min entre programações (Isaias, 30/11/2026), para no primeiro erro, retoma do primeiro pendente. Datas = `linkedin_data`.
- **Limite de antecedência:** a documentação do Business Suite não diz. No app, sem assinatura Meta One, reel/post vai até 30 dias e story pelo app exige Meta One ([Meta: reels com antecedência](https://www.meta.com/help/subscriptions/1931535524918664/), [Meta: story no app](https://www.meta.com/help/subscriptions/1066097999375427/)). Pelo Business Suite no computador o story agenda sem assinatura ([Meta: stories no Business Suite](https://www.facebook.com/business/help/972600925713914)).
- Se um agendado falhar na hora de publicar, ele aparece com erro em Content → Scheduled, e dá pra publicar na hora por ali ([Meta: erros no Business Suite](https://www.facebook.com/business/help/816464273497113)).

## 8. X (Twitter): agendar post com vídeo (Linux, 30/11/2026)

Conta **@IllusionFightIF**, logada no perfil da automação (`perfil_cdp`) em 30/11/2026. Agenda pelo agendador do próprio x.com. **Sem link e sem fio** (Isaias, 30/11/2026); o X também não agenda fio nativamente.

- **Colunas na agenda:** `tweet` (texto), `x_data` (data) e `x` (status). Gerar/completar: `scripts/x/gerar_tweets.py` (não mexe no que já existe; `--refazer` regera os textos).
- **Tweet:** título sem `#shorts` + linha em branco + frase do short (2ª linha da `legenda_instagram`) + linha em branco + `#webtoon #webtoonbrasileiro #lutasdeilusao`. Maior = 172 de 280.
- **Datas:** mesma ordem do LinkedIn, **um dia depois** (`x_data` = `linkedin_data` + 1; o 01 vai em 01/12/2026, porque o horário de 30/11 já tinha passado), às 20:10.
- **Um post:** `scripts/x/agendar_x.py <video> <tweet.txt> AAAA-MM-DD HH:MM [--seco] [--so-conferir]`.
- **Lote:** `scripts/x/agendar_lote_x.py [ATE_AAAA-MM-DD] [--intervalo=120]`. Marca `programado` só depois de achar na lista de agendados e para no primeiro erro.

| Passo | O que o script faz | Como confirma |
|---|---|---|
| 1 | Abre `x.com/home` | `tweetTextarea_0` e `input[data-testid=fileInput]` existem e o compositor está vazio |
| 2 | Anexa o vídeo (`DOM.setFileInputFiles`) | Some a barra de progresso / "Uploading" / "Processing" do `[data-testid=attachments]` |
| 3 | `focus()` + `Input.insertText` | Lê o texto de volta, igual ao da agenda |
| 4 | Ícone **Schedule post** (`scheduleOption`) → 5 `<select>` (`SELECTOR_1` mês, `_2` dia, `_3` ano, `_4` hora 0–23, `_5` minuto) pelo setter nativo + evento `change` → **Confirm** | Diálogo mostra "Will send on Tue, Dec 1, 2026 at 8:10 PM" e "Brasilia Standard Time" |
| 5 | Botão `tweetButtonInline` vira **Schedule** → `element.click()` | Compositor esvazia |
| 6 | Abre `x.com/compose/post/unsent/scheduled` | Linha "Will send on …" + começo do texto + duração do vídeo |

**Armadilhas:**
- Na lista de agendados os **emojis viram imagem** e somem do `innerText`. A conferência compara sem emoji.
- `esperar()` com `querySelector` devolve objeto vazio (falso em Python): usar `!!`.
- **Limite de vídeo do X: 140 s** sem Premium. O `96_Bem_Vindo_De_Volta_COM_FALA` tem 141 s.
- **O X guarda no máximo 200 posts agendados** (medido em 01/12/2026; a ajuda do X não fala disso). O 201º (101_Move_COM_FALA, 20/06/2027) foi aceito no clique, o compositor esvaziou, mas ele **não entrou na lista**: o X descarta calado. A conferência pela lista é o que pega isso. Os que faltam entram conforme os agendados forem saindo (1 por dia): rodar `agendar_lote_x.py` de tempos em tempos.

**YouTube: limite diário de miniaturas (01/12/2026).** Depois de ~100 miniaturas personalizadas no mesmo dia, o Studio mostra "O limite diário de envio de miniaturas personalizadas foi alcançado. Você precisa aguardar até 24 horas" e a troca não pega (o `garantir_miniatura` falha com diferença estável ~35). O vídeo fica Programado com a miniatura automática. Na agenda ele fica `programado_sem_miniatura`: trocar a miniatura depois (Detalhes → Enviar arquivo com o 1º quadro → Salvar).
