# Jack Dream Beer

> Quando ler: antes de mexer em `src/pages/games/JackDreamBeer/**`, na progressão/arte/UI do Jack ou no bot de caos do Jack.
> Atualizado: 2026-12-15

## Onde fica
- Rota: `/games/jackcandy` (campanha Marelia 1951, jogo oficial; `JackPreview.jsx`). `/games/jackdreambeer/preview` redireciona. JackCandy antigo foi descartado. Só admin (fora do catálogo da T1; entra no 2º quadrimestre, 15/03/2027).
- Código: `src/pages/games/JackDreamBeer/` (`engine.js`, `progressao.js`, `combate.js`, `cervejas.js`, `masmorras.js`, `missoes.js`, `album.js`, `palco.js`, `Batalha.jsx`, `Loja.jsx`, `Cura.jsx`, `Slots.jsx`, `JackNoir.css`, `JackDesktop.css`, `testes/*.test.mjs`, `testes/simularCampanha.mjs`). Save no servidor (`tempoServidor.js`, `recuperacaoSave.js`), 3 slots com apagar (confirmação no cartão).
- Versões em [`src/config/version.js`](../../src/config/version.js): `JACK_PREVIEW_VERSION` 0.14.15 (a que vale pra `/games/jackcandy`); `JACK_VERSION` 5.4.1 é do Jack antigo.
- Material de design fora do site: `../../../JOGOS/JackDreamBeer/` ([DIRECAO_NOIR](../../../JOGOS/JackDreamBeer/DIRECAO_NOIR.md), [ETAPA_A_ESPECIFICACAO](../../../JOGOS/JackDreamBeer/ETAPA_A_ESPECIFICACAO.md), [PLANO_IMPLEMENTACAO](../../../JOGOS/JackDreamBeer/PLANO_IMPLEMENTACAO.md), [PLANO_REDESIGN](../../../JOGOS/JackDreamBeer/PLANO_REDESIGN.md), [PROPOSTA_PARTY_MARELIA_1951](../../../JOGOS/JackDreamBeer/PROPOSTA_PARTY_MARELIA_1951.md)). Fichas: `Personagens/Games/Jack Dream Beer/`.

## Regras de design / decisões
- É jogo de UPAGEM/grind/farm (idle RPG noir 8-bit): loop farmar -> upar -> equipar -> avançar.
  - Cada personagem (Jack, Nina, Kim) tem XP e nível próprios; nível sobe atributos; especificação própria (crescimento e papel diferentes).
  - Itens exclusivos por personagem (não por classe genérica), liberados por nível mínimo.
  - Muro, masmorra e chefe travam por NÍVEL MÍNIMO; repetir é livre (farm). NUNCA trava por contagem de vitórias ("3 vitórias por nível" irritou o Isaias).
  - Duração aprovada (Isaias, 15/12/2026): ~1 mês para quem abre o jogo 2 vezes por dia (simulado: 31,5 dias; 3 vezes por dia: 21 dias; bot perfeito: ~98 h). Ritmo estilo Candy Box: algo novo a cada pouco tempo, sem muro de dias. `xpParaSubir = 40*n^2` até o nível 5 e `10*n^2` depois (0.14.14). Antes era 140/308 e o jogador casual levava 5–6 meses; Becos (nível 3) pedia ~44 vitórias no Busão. Não alongar sem pedido. Becos/Carvão pedem nível 3.
  - Cerveja escura (Bock, 3% por capanga) é reservada para a cerveja do sonho e a loja: a ressaca custa notas e o barril de carvalho só puro malte (0.14.14). Com escura nesses dois, o jogador gastava a escura repondo cura/barril e nunca juntava a receita (campanha travava no Balcão).
  - Dica para quem está parado (0.14.15): 48 h de tempo de jogo no mesmo objetivo (`estado.dica`, `precisaDeDica` no engine) e o Pajé pergunta "Quer uma dica?". Se sim, mostra o próximo passo, onde fica e, se o objetivo trava por nível, o motivo e "toque em Automatizar". "Agora não"/"Entendi" silenciam por mais 48 h. Textos para leigo/criança: sem "farmar", "delegar" ou "perigo no Nv".
  - Para medir duração: simulação de jogador casual (sessões de 15 min em horários fixos) em cima de `testes/simularCampanha.mjs`; o teste de duração do bot exige Festa entre 80 e 120 h.
- Recursos: cadeia estilo Candy Box com TIPOS DE CERVEJA (pilsen, puro malte, escura, trigo, barril, ... cerveja do sonho); sem vodka/whisky/recurso genérico. Cada recurso com fonte e ritmo próprios. Cura = poção individual por membro (café, caldo, ressaca), não cerveja.
- Luta beat'em up: um inimigo por membro do bando, com vida e golpes individuais; mundo para na luta, Jack anda até o inimigo chegar (sem deslizar); travessias encenadas entre setores.
- Automático mostra a travessia/luta REAL rodando no palco (nada de barrinha de progresso) e emenda uma na outra; "acelerada" escolhida por save (admin).
- Direção noir: ~70% sombra azul-noite, luz dura em bolsões, cor só nas luzes (neon magenta/ciano, janelas âmbar), neblina, persiana, voz do Jack em 1ª pessoa. NADA de dourado/latão/art déco (recusado: "não lembra noir"). Atenção: commits 0.14.9-0.14.11 chamam a HUD de "Art-Déco 1951"; conferir contra DIRECAO_NOIR antes de mexer na moldura. Cena viva (carros, pedestres, fumaça); clima é sistema (dia/noite, chuva, neve, limpo), não chuva o tempo todo. Repensar a experiência, não remendar.
- Álbum com 92 inimigos oficiais, 21 missões. Personagens vindos do Gangues usam a arte oficial (um personagem por folha em chefe; comparar com o retrato). VFX: RGBA transparente sem fundo preto.
- Desktop REAL (exceção à regra "mobile only", só pro Jack): >= 900 px o fundo ocupa a tela toda, painéis em colunas, palco/arte maiores; celular igual. Toda tela nova do Jack tem layout desktop E celular.
- Retrato acompanha a moldura em qualquer tela; ação embaixo do texto no balão; diálogo de ausência é modal. Save não regride ao sair/voltar (fila de gravação única); recupera save após recarga.

## QA / bot
- Bot de caos: `bot-jack/caos/caos.mjs` joga como usuário (touch, mouse, teclado, controle, queda de rede, recarregar, aba no fundo, cliques repetidos, multitoque, celular lento, idioma, jogador novo). Bug vai pra arquivo com print, não é corrigido na hora; a cada ~1 h: corrigir tudo, subir versão, sessão NOVA, até uma sessão sem bug. A cada sessão também melhorar o bot (novas perturbações, oráculos). Parte do caos precisa ser em tempo real (relógio, ausência, rede).
- Rodar contra cópia congelada, nunca no :5173 (HMR do Codex gera erro falso): worktree de build, `npx vite --port 5174`, copiar `.env.local`, 2 linhas `ldi-qa-admin` no App.jsx da cópia (nunca commitar); `BASE=http://127.0.0.1:5174 SESSAO=sN node bot-jack/caos/caos.mjs`. `vite preview` não serve (barra não-admin).
- Antes: 3 rodadas limpas de 340 h aprovaram a progressão. O bot de QA mede horas até o nível exigido. Testes de motor: `node src/pages/games/JackDreamBeer/testes/*.test.mjs`.
- Problema de QA se corrige no jogo, nunca no bot. Ajuste visual só é "pronto" com prints em 360/390/412/430/768/1366 + texto 130% ([UI_JOGOS](UI_JOGOS.md)). Automação só aprovada com 5 seguidas do zero.

## Docs relacionados
- [UI_JOGOS](UI_JOGOS.md) · [BALANCEAMENTO](../Games/BALANCEAMENTO_DE_JOGOS.md) · [SITE_MAP](../../SITE_MAP.md) · [DIRECAO_NOIR](../../../JOGOS/JackDreamBeer/DIRECAO_NOIR.md)

## Desktop centralizado (Isaias, 15/12/2026)
O Isaias quer tudo centralizado. No desktop (≥900 px) as colunas laterais têm a mesma largura (`clamp(13rem, 22%, 22rem)`), o palco fica no centro exato da tela, as abas ficam centralizadas e o HUD ocupa a coluna inteira. O texto dos tickets nunca passa por baixo do canhoto com o carimbo vermelho (padding de 64 px à direita). Conferir com print em 915×412, 1366×768 e 1920×1080: as margens esquerda e direita do palco têm que ser iguais. Dentro de um local os painéis se espalham: rotas na coluna esquerda (abaixo do HUD); fala do personagem, Voltar e Diário na direita; palco centralizado na altura. Nunca empilhar tudo de um lado só.
