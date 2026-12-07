# WEB SHARD — quadrinhos, WEBTOON e tradução de páginas

> Quando ler: antes de gerar/traduzir qualquer página de quadrinho, escrever letreiro em arte do LDI ou mexer no WEBTOON Canvas.
> Atualizado: 2026-12-07

## Regra zero
- **Ler `docs/WEBSHARD/MANDAMENTOS_WEBSHARD.md` ANTES de gerar qualquer imagem de quadrinho, toda vez.** São as regras mais críticas do projeto e vencem qualquer outro guia.
- Vale para todo quadrinho: WEB SHARD da linha principal e dos contos, Mundo das Sombras, Mar de Cinzas, Heróis da Cidade, especiais.
- Ao instruir outro agente (Codex etc.) a produzir quadrinho, mande ele ler esse arquivo antes de tudo.
- Ordem de leitura (só dois documentos): 1) `MANDAMENTOS_WEBSHARD.md` (inclui ferramentas, fila e fichas); 2) guia do produto: `LDI_GUIA_DE_PRODUCAO.md`, `MDS_GUIA_DE_PRODUCAO.md`, `HDC_GUIA_DE_PRODUCAO.md`, `Especiais/` (todos em `docs/WEBSHARD/`).
- Aprendizado novo: erro de produção, ferramenta ou truque de imagem -> `MANDAMENTOS_WEBSHARD.md`; regra de um produto só -> guia dele. **Cada regra fica num lugar só; os outros arquivos apontam pra ela.**
- Outros arquivos úteis em `docs/WEBSHARD/`: `FERRAMENTAS_AUTOMACAO.md`, `TEMPLATE_PROMPT_PAGINA.md`, `testa_prompt.py`.

## Estudar antes de gerar
- Ver e entender cada referência (cenário, ficha, página, logo) ANTES de escrever prompt. Fluxo: achar -> abrir/ver tudo -> anotar -> planejar -> gerar.
- Por quê: 27/11/2026 16 prompts de cenário foram escritos só pelos nomes dos arquivos; "Delegacia" era um terreno abandonado e tudo saiu errado.
- Mandar a referência específica de cada peça. Ver `IMAGEM_E_CHROME.md` para a geração em si.

## Tradução de página (WEB SHARD)
- **Sempre o Gemini (Nano Banana 2) primeiro; o Codex só entra se o Gemini falhar ou errar a MESMA página duas vezes** (Isaias, 08/10/2026).
- Transcrever balões do PT é trabalho braçal (NVIDIA -> Google); **adaptação de gíria, palavrão e regionalismo é sempre do agente principal**.
- Modelo `gemini-3.1-flash-image` pela chave `GEMINI_API_KEY_PANORAMA` (única conta Google com cota de imagem; nas outras a cota grátis de imagem pela API é zero). Pedir `imageConfig.imageSize: "2K"` e redimensionar ao tamanho exato do PT.
- Mesmo prompt de LOCALIZAÇÃO do Codex. Script: `LAB-NVIDIA/traduz_gemini.py <cap> <EN|ES> <pasta dos prompts> NN…` (conferir: pasta/script não encontrados no disco) -> salva `<L>/NN_gemini.png`; conferir e renomear para `NN.png` como no fluxo do Codex.
- Testes: arte idêntica, texto certo até com 6 balões e palavrão.
- Reserva: `codex exec -m gpt-5.6-terra`.
- Não servem: FLUX Kontext da NVIDIA (só imagens de exemplo); modelos grátis do Pollinations (MAI Image 2.6 acertou página leve, mas o filtro barra briga e palavrão).
- Meta AI (WhatsApp) também traduz bem, mas erra 1 letra às vezes: conferir toda página. Detalhes em `IMAGEM_E_CHROME.md`.

## Letreiro do LDI (balões e texto em arte/vídeo)
- **Nunca texto preto em balão** (27/11/2026 o Isaias chamou de "erro crítico").
- Balão branco; texto na cor da voz: Kim `#1E6FE0`, Jack `#22C55E`, Nina `#C4066A` (medida na página; mais viva que #B82E69).
- Fonte: Barlow Condensed ExtraBold (+ ExtraBold Italic ~1,9x na palavra-chave), SEM contorno na letra (1 e 2 px testados e reprovados). Arquivos em `MARKETING/ShortVideosAI/_gerador/final/fontes/`.
- Anime Ace é a fonte dos especiais (`LETREIRO.png`), não das páginas principais.
- Texto NA TELA (fora de balão: pergunta, chamada, narração): Zembrush (demo pessoal; comprar licença comercial em figureestudio.com antes de publicar), letra branca, contorno = cor da voz a 50%, glow escuro = cor da voz a 45%. Doc: `PRODUCAO_CONTEUDO/docs/FINAL_PADRAO_SHORTS.md` §10.
- Antes de pôr texto em arte, conferir a regra no WEBSHARD e olhar uma página real.
- Obs.: o AGENTS.md diz "balão branco, texto/contorno na cor da voz", mas o teste de 27/11 reprovou contorno na letra (ver contradições).

## WEBTOON Canvas (calendário e upload)
- Estreia 30/01/2027; 1 episódio/mês no dia 30 (fev = 28), 09:00, nas 3 séries: PT 1148016, EN 1148015, ES 1177901.
- Eps 01–04 = caps 01–02; eps 05/06 = cap 03 (partido na página glitch 32) em 30/05 e 30/06/2027. Caps 04 e 05 ainda precisam da página glitch do meio antes de virar eps 07–10.
- Por quê conferir a ordem: o Canvas é ruim de reordenar páginas, então SEMPRE conferir a ordem após o upload.
- Ferramentas: `WEBSHARD/LUTAS DE ILUSAO/CANVAS/gera_canvas.py`, `PRODUCAO_CONTEUDO/scripts/webtoon/agendar_canvas.py`, `conferir_canvas.py` (ambos em `PRODUCAO_CONTEUDO/scripts/webtoon/`). Docs: `SiteLDI/docs/Business/Marketing-MAP.md` §A6.1 e `PRODUCAO_CONTEUDO/docs/FERRAMENTAS_AUTOMACAO.md`.
- Miniatura sem balão de texto + emblema oficial de `MARKETING/Sociais Bases/Logos`. O logo "IF" verde é antigo e foi removido.
- QA de automação só aprova com 5 tentativas seguidas do zero + relatório.

## Pasta limpa
- Refazer = sobrescrever no mesmo arquivo; nada de v2/v3/.bak. O não aprovado é apagado; testes numa pasta só, apagada ao fim.
