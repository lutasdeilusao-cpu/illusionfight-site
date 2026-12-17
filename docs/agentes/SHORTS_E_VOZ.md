# Shorts, dublagem, vozes e agenda de postagem

> Quando ler: ao produzir, dublar, montar, agendar ou postar shorts (YouTube Shorts/TikTok), ou rodar render/ffmpeg.
> Atualizado: 2026-12-07

## Foco de redes e estoque
- Foco: **YouTube Shorts e TikTok** (@illusionfightif). Instagram desativado/suspenso: não agendar nem gastar tempo.
- Retenção (25/11/2026): 70–90% saíam no 1º segundo porque o vídeo abria na página parada. **Todo short abre no MELHOR quadro (HOOK)**; um vídeo só pras redes; CTA "CURTIR + SEGUIR" + "SIGA E ATIVE O SININHO". Análise: `SiteLDI/docs/Business/Marketing-MAP.md` §A8.5.
- Estoque SOLTO na raiz de `MARKETING/ShortVideosAI/` (sem subpasta): `NN_Nome.mp4` (sem fala, 106) e `NN_Nome_COM_FALA.mp4`. Playlists `_REVISAR_SEM_FALA.m3u` / `_REVISAR_COM_FALA.m3u`.
- Gerador em `_gerador/`: `make_short.py`, `shorts_v2.py`, `gera_roteiros.py`, `fx_novos.py`, `final/final_v3.py`.
- Capítulo precisa estar liberado no site antes de postar o short dele; "Palavras do Autor" (103) exige aprovação do Isaias.
- Estado da dublagem: ver `PRODUCAO_CONTEUDO/dublagem/FALHAS.md` e `DUBLAGEM_LOCAL/HANDOFF_29-11.md` (números do estado mudam; a memória de 26/11 dizia 104 dublados, 47 bloqueado pelo filtro do ElevenLabs, 102 sem fala; outra nota diz faltarem 95–99 — conferir).

## Dublagem (ElevenLabs, sem API: pelo site)
- Scripts: `PRODUCAO_CONTEUDO/scripts/elevenlabs/` (`el.py`, `dublar.py`, `cortar.py`, `testa_falas.py`); lote: `AMANHA_dublar_e_montar.sh` / `montar_com_fala.sh`.
- Lições que custaram crédito: **só UMA dublagem por vez** (trava `.dublando.lock`); recarregar a página antes de cada personagem; o site gera 2 versões por clique e cobra as duas, só seguir com os 2 botões "Download" visíveis; 429 com crédito = texto idêntico já gerado; `USAR_CONTEXTO=False` ("Bravara" desligada).
- Take reaproveitado só se o texto for idêntico (take de outra numeração deu fala de outro short).
- **Recortar antes de redublar:** erro de corte = recortar o take original (`dublagem/takes/<num>_<quem>.mp3`) com tempos de palavra do whisper + conferir por transcrição. Só redublar se o take original estiver errado (outra numeração, inglês falado em PT, áudio vazio). Por quê: 28/11 foram redublados 11 shorts (~7 mil de 10 mil créditos) à toa. Mostrar a conta de créditos antes de gastar.
- Fala idêntica em mais de um short: gravar UMA vez e copiar o .wav (ex.: falas do Jack nos shorts 66 e 101); procurar repetidas antes de dublar um lote.
- Não transcrever takes com Whisper antes de montar: **o Isaias é o revisor**, ouve e aponta (29/11). Gerar e montar direto. Status de automação: resumo a cada ~10 min + aviso de fim/travou.
- Depois de relançar automação, esperar ~1–2 min e confirmar processo vivo + log avançando antes de voltar a esperar.

## Vozes
- Toda voz escolhida vai para **Marketing-MAP §A2 (Vozes oficiais) E `PRODUCAO_CONTEUDO/dublagem/vozes.json`**, na mesma hora. Por quê: mesma voz sempre que o personagem aparecer, em qualquer short ou conta.
- Vozes só gratuitas, em inglês, falando português.
- **Oficiais/recorrentes** (Kim, Jack, Nina, Brock, Freddy, Helena, Pajé, Thunderbolt, NeoGuide, Primordial…): ElevenLabs com a voz cadastrada.
- **Genéricos** (figurante, plateia; 1–3 aparições): Google Cloud TTS (Gemini-TTS pt-BR) ou Chatterbox local; voz própria, nunca reaproveitar a de outro. Por quê: crédito ElevenLabs é caro e acabou várias vezes em 28/11. Classificar cada falante antes de dublar.
- Docs/scripts: `PRODUCAO_CONTEUDO/DUBLAGEM_LOCAL/` (`CHATTERBOX.md`, `scripts/gemini_tts.py`, `gerar_genericos.py`). Torcida aprovada: `scripts/torcida.py "TEXTO" saida.wav` (14 vozes Gemini-TTS, eco de arena, fundo Mixkit 363 + 2110). Chave `GEMINI_API_KEY_LDI_TTS` (ou `_PANORAMA`) em `SiteLDI/.env.local`; modelo `gemini-2.5-flash-preview-tts`, plano grátis (imagem NÃO tem cota grátis).

## Pronúncia (ElevenLabs lê literal)
- Estrangeirismo escrito como se fala, simples: "TAIGER ROBOCOP" aprovado; "TÁIGUÊÊÊR" reprovado (sem "gu" nem acentos inventados). Na dúvida, perguntar a grafia; regravar só a frase com `testa_falas.py`.
- Palavra inglesa curta que sai errada (IMPLORE): separar a sílaba final ("IMPLO-RE.") e marcar `"pt": true` na fala. Só para palavra legível em inglês; gemido/risada/frase com acento ou ç NÃO leva prefixo (gasta crédito).
- Fala INTEIRA em inglês ("FIRST... MOVE."): inglês puro, sem contexto nem grafia fonética. A fonética vale só para palavra solta no meio de fala em PT.
- Aprovados: "Fe-xôu." (+ frase pt antes), "vi-ROU... PÓÓ.", "um sete um" (171), "10 barra 10". Frase contínua usa vírgula (ponto gera pausa de respiração). Site = "portal"; dublagem "ilúsion fáit ponto com".

## Visual: VFX e final padrão
- VFX de golpe (aprovado 26/11): sprites ChatGPT estilo tinta de mangá/anime (NUNCA pixel art), fundo 100% transparente, pedir "STRICTLY NO smoke, NO haze, NO fog, NO soft glow halo", 8 quadros em grade 4×2 (gerador `~/webshard_refs/gera_chatgpt_cdp.py`).
- No vídeo: ~400–500 px, 3 frames de vídeo por quadro, tremor, posicionado NO PONTO DO IMPACTO (pontos em `_gerador/vfx_pontos/<cap>_<pag>.json`), acompanhando a rolagem. Sons em `_gerador/sfx_novos/` (licenças em `LICENCAS.md`).
- Todo VFX leva SFX + tranco de câmera; entra nos INTERVALOS entre falas, um por vez, em ordem de leitura (bloco "efeitos nos intervalos" do `make_short.py`). Sortear sem repetir seguido. Não refazer o short 01 (já postado).
- **Final padrão (27/11, todos os shorts):** cenários OFICIAIS da arena (`Artes/Personagens/Cenarios`) recompostos 9:16, personagens PNG sem fundo em 4 poses, balões vazios do GPT + texto nosso, câmera (soco de zoom, tremor, chicote) + SFX, SEM sprites de VFX. Código `final/final_v3.py`; doc `PRODUCAO_CONTEUDO/docs/FINAL_PADRAO_SHORTS.md`; pergunta da Nina por short em `dublagem/final_perguntas.json`. Por quê: v1 ficou "tosco"; arena inventada pelo GPT foi recusada.
- Letreiro: ver `WEBSHARD.md` (nunca texto preto; Barlow Condensed).

## Agenda e postagem
- Tudo sai de `PRODUCAO_CONTEUDO/agenda/AGENDA_POSTAGENS.csv` (`gerar_agenda.py`); mesmas datas em todas as redes; marcar status/link só depois de VERIFICADO na lista do Studio.
- **Versões com/sem fala do mesmo short NUNCA em dias seguidos**: 2ª versão só 2–3 dias depois. Padrão: blocos de 3 (A com, B sem, C com, A sem, B com, C sem…), 1 post/dia às 20:10. Por quê: 26/11 o plano repetiria o mesmo vídeo em sequência e o Isaias mandou parar e excluir.
- Mostrar a agenda e esperar aprovação antes de agendar em lote. Um vídeo por vez; no YouTube a miniatura = primeiro quadro (conferir no fim).
- Scripts: `scripts/youtube/agendar_short.py`, `scripts/tiktok/agendar_tiktok.py`, `scripts/postagem/agendar_dia.py`, `qa_agendamento.py`; passo a passo em `PRODUCAO_CONTEUDO/docs/FERRAMENTAS_AUTOMACAO.md` §3; agenda em Marketing-MAP §A6.0.
- Comentador idempotente/verificável: `scripts/postagem/comentar_links_webtoon.py` (inventaria YouTube, TikTok e LinkedIn Page+Pessoal; comenta + fixa + confere recarregando; estado `~/.cache/ldi_comentarios.json`; `--seco` gera `agenda/COMENTARIOS_INVENTARIO.md`; anti-spam 1/3 min global e 1/10 min por rede).

## Render em baixa prioridade
- Todo make_short/ffmpeg/lote de vídeo: `nice -n 19 ionice -c3`, `-threads 4`, `OMP/OPENBLAS=2`; em scripts de lote, dentro do próprio script. Por quê: 02/12 um render levou a carga a 106 e travou o PC.
