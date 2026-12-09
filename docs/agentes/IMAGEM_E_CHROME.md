# Geração de arte pela automação (ChatGPT/Chrome CDP), Dreamina, Meta AI e 3D

> Quando ler: antes de gerar qualquer imagem/arte, mexer no Chrome da automação (porta 9222) ou no pipeline 3D/Blender.
> Atualizado: 2026-12-08

## Regra geral
- **[CRÍTICO] Toda peça de arte de jogo é gerada SEM FUNDO** (alpha 0: molde, botão, painel, selo, personagem, VFX, ícone, dígito). Só tela de referência/estilo e cenário têm fundo, e isso é avisado. Conferir por script (RGBA + fração de alpha 0) antes de mostrar; mostrar sobre fundo escuro/xadrez. Pedido do Isaias 09/12/2026.
- **Arte só pela automação do ChatGPT no Chrome.** O Codex nunca gera imagem (gasta muito token): escreve código e, se faltar arte, deixa placeholder em CSS e avisa. Em toda tarefa pro Codex: "não gere imagens; se faltar arte, placeholder e me avise".
- Imagem nova pode não ter cota grátis na API (Nano Banana/Gemini só na conta PANORAMA; ver `WEBSHARD.md`).
- Refazer = sobrescrever no mesmo arquivo; apagar o não aprovado e as pastas de teste (sem v2/v3/.bak).
- Conferir cada imagem gerada antes de usar.

## Chrome da automação
- Ubuntu 24.04 desde 22/11/2026. Chrome `/usr/bin/google-chrome` com `--remote-debugging-port=9222 --user-data-dir=$HOME/webshard_refs/perfil_cdp`, logado no ChatGPT. Abrir antes de rodar scripts.
- **Onde ficam as refs (desde 08/12/2026):** as pastas de imagem (`lendas_*`, `jack_noir`, `feira_rua`, `kaggle_wan22`) moraram em `~/webshard_refs` e foram movidas para `/mnt/windows/Users/isaia/Downloads/BRANDS/Lutas de Ilusão/webshard_refs/` (falta de espaço no Linux). Em `~/webshard_refs` ficou um link simbólico com o mesmo nome, então os caminhos `~/webshard_refs/<pasta>` continuam valendo. Pasta nova de refs: criar no destino do Windows e linkar. Scripts, `venv`, `abas` e `perfil_cdp` continuam no Linux (Chrome em NTFS fica lento e pode corromper o login).
- Gerador: `~/webshard_refs/gera_chatgpt_cdp.py <saida.png> <prompt.txt> <anexos...>` (Python + websockets em `~/webshard_refs/venv`, sem Node).
- Não tentar de novo Firefox/WebDriver BiDi (login do Google recusado, snap não fecha por comando).
- **Nunca trazer o Chrome pra frente:** proibido `/json/activate` e janela visível nova; `Aba.nova()` (`lib/cdp.py`) minimiza ao conectar. Por quê: 28/11 a janela pulava na frente do Isaias trabalhando. Mostrar algo = mandar o link/arquivo. Trocar de site na mesma aba trazia o Chrome pra frente (medido com xprop) -> hoje há uma aba fixa POR SITE (`~/.cache/ldi_aba_<site>`) e só navega dentro do site. Antes de culpar o GNOME, medir com xprop.
- Ver o Chrome na mão: VNC (x11vnc no :99, porta 5999; `vncviewer localhost:5999`).

## Uma aba por automação (senão sessões trocam imagens)
- Cada automação/sessão usa UMA aba própria, sempre a mesma, recarregada a cada geração. Por quê: 05/12 havia ~30 abas do ChatGPT e duas sessões na mesma aba trocaram imagens (espólio do Jack veio com o logo do Lendas; logo LDI LEYENDAS veio 3x como cenário pixel art de outra sessão).
- `export CHATGPT_DONO=<nome>` (id guardado em `~/webshard_refs/abas/<nome>.id`) **ou** abrir aba com `curl -X PUT 127.0.0.1:9222/json/new?https://chatgpt.com/images`, anotar o id e rodar `CHATGPT_ABA=<id> gera_chatgpt_cdp.py ...`. Sem nenhuma, o gerador pega a 1ª aba do ChatGPT da lista (perigoso).
- Id da aba do Lendas: `~/webshard_refs/lendas_duelo/ABA_CHATGPT.txt`.
- Não abrir aba por geração; não fechar aba de outra automação; conferir se outra sessão está trabalhando.

## Imagem não se perde
- "Tempo esgotado sem imagem" != falha: a geração costuma terminar no chat. Abrir o chat e baixar: `~/webshard_refs/lendas_ui3/pega_chat.py <url do chat> <saida.png>` (só lê, mas navega a 1ª aba: para achar imagem perdida sem navegar, ler as abas da sessão).
- Nunca regerar por cima nem disparar geração nova na mesma aba enquanto outra roda (brigam pela aba). Por quê: 03/12 o menu do Lendas "falhou" por tempo e a imagem estava no chat ("nada é perdido, cada imagem tá num chat").
- Timeout -> olhar o chat (VNC ou pega_chat) antes de qualquer outra ação.
- Depois de relançar automação, confirmar que voltou a andar (processo + log) antes de esperar.

## PNG transparente
- Conferir por script antes de usar: fração de pixels com alpha 0 (o ChatGPT às vezes devolve fundo opaco ou xadrez desenhado). Sprite/atlas com menos de ~50% transparente = olhar e, se for fundo, gerar de novo (08/12/2026: KO do Sentinela foi pro ar opaco).
- Pedir direto: "transparent background PNG (alpha 0), no background color, no shadow on the background". **Nunca fundo magenta + chroma key.** Por quê: 03/12 recortei com script e o Isaias: "ele gera muito bem se você pedir".
- Conferir que o arquivo salvo tem canal alfa. Sprites de VFX: ver `SHORTS_E_VOZ.md`.

## Estudar referências antes de gerar
- Ver cada referência (cenário, ficha, página, logo) e entender o que mostra ANTES do prompt: achar -> ver tudo -> anotar -> planejar -> gerar. Vale também para imagens, vídeos, dublagem e docs.
- Para plataforma nova (ex.: página Steam): estudar doc oficial, melhores peças de mercado e experiência de outros devs antes de produzir; o Isaias interrompeu key art feita sem isso.

## Dreamina
- CLI `~/.local/bin/dreamina-canvas` (conta grátis, modelos grátis só Seedream 2K). Skill `dreamina-canvas-cli` cobre autorização e geração.

## Meta AI (WhatsApp) — teste de 02/12/2026
- Script `PRODUCAO_CONTEUDO/scripts/meta_ai/meta_ai.py`; guia `PRODUCAO_CONTEUDO/docs/FERRAMENTAS_AUTOMACAO.md` §Meta AI.
- Upload como FOTO com a prompt na LEGENDA ("Fotos e vídeos" + `Page.setInterceptFileChooserDialog`), nunca o input de figurinha (vira sticker e a Meta AI não recebe imagem).
- `/reset-ai` antes de cada tarefa nova (sessão contaminada mistura tudo).
- Tradução de página aprovada ("a tradução ficou hein"): mantém desenho e balões, erra 1 letra às vezes -> conferir; saída 1200×2032, redimensionar. Sem fundo transparente (xadrez falso). Nunca Esc no WhatsApp Web.

## Pipeline 3D / Blender (Kim)
- Todo modelo de personagem no Blender é feito para **shader de anime/cel**: formas limpas e de baixa frequência, nariz/boca discretos, normais do rosto copiadas de uma esfera/elipsoide (sombra em blocos), olhos estilizados, malha fechada para contorno, cabelo em mechas grandes afiadas.
- Pipeline do Kim (aprovado 23/11/2026; pasta `ANIMACAO/01/KIM_ROSTO` e `BLENDER`): corpo = boneco Sketchfab (ALexzart, CC BY) com cabeça INTACTA; cabelo Hunter Hair ajustado à mão; rosto = peças PNG transparentes do ChatGPT (olhos x5, nariz, bocas x6) só com escala uniforme + deslocamento, projetadas por vazios OLHOS/NARIZ/BOCA; troca de expressão por props `olhos`/`boca` em `kim_cabeca`.
- Rig: Mixamo (`mixamo_baixa.py`), pesos copiados para a nossa malha; cabeça rígida (100% osso Head do queixo pra cima) senão os desenhos escorregam. Cena: `BLENDER/kim_novo_na_cena.py`; câmeras de close presas a um vazio no osso da cabeça.
- Skill `blender-character-workflow` para personagens a partir de ficha. Direção noir do Jack: `JOGOS/JackDreamBeer/DIRECAO_NOIR.md`.
