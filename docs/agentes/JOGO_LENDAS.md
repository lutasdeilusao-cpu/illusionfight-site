# LDI Lendas (graphic novel interativa)

> Quando ler: antes de mexer em `src/pages/games/LDI/**`, nas cenas/Veias/jogos/duelo do Lendas ou no bot de QA do Lendas.
> Atualizado: 2026-12-07

Decisões integrais com histórico: [`.claude/rules/lendas.md`](../../.claude/rules/lendas.md).

## Onde fica
- Rotas: `/games/ldi` (título: capa de revista -> sumário; Rádio Nina nas opções), `/games/ldi/luta` e `/games/ldi/luta/pistas` (lab de duelo, link direto fora do sitemap), `/games/ldi/luta/admin` (só admin, todas as lutas liberadas), `/games/ldi/jogos` (lab dos jogos das Veias, só admin; no dev abre pra todos).
- Código: `src/pages/games/LDI/` (`Lobby.jsx`, `Game.jsx`, `data/scenes/pt|en|es/`, `data/habilidades.js`, `jogos/` + `jogos/index.js`, `batalha/` com `PistasLab.jsx`, `pistas.js` (`DUELOS`), `campanha.js`, `ImpactoPistas.jsx`, `components/ComoJogar.jsx`, `controle/lendasControle.js`).
- Versão: `LDI_VERSION` em [`src/config/version.js`](../../src/config/version.js) (3.61.0). No catálogo da T1.
- Nome oficial: LDI LENDAS (pt), LDI LEYENDAS (es), IF LEGENDS (en); logo em arte por idioma (`assets/ui/logo-{pt,es,en}.webp`, `logo.js`); onde o nome aparece como título, usa a logo.
- Dono do escopo: um chat dedicado cuida do Lendas; pedido fora dele = avisar e mandar pra outro chat.

## Conceito e narração
- Sem ficha, sem dado, sem nível: o jogador escolhe 1 de 5 Veias (Fio Solto, Lona, Faro, Caô, Estática, ids 1-5) na Encruzilhada e aprende as 3 habilidades DELA (ids veia*10+ordem) em cenas de treino (`ensina`). Porta trancada pede habilidade (`requer:{hab}`), nunca número; habilidade de outra Veia nunca se aprende (faz rejogar valer).
- Texto muda por Veia (`{veia:N}`) e por habilidade (`{hab:ID}`). Narração é o coração: narrador em 2ª pessoa com dono, parágrafo curto, linha sozinha pra dar soco, `---` entre momentos, regra de rua virando frase. Protagonista sem gênero (nada de "rico", "parado", "menino" referido a ele).
- É GRAPHIC NOVEL: cada trecho entre `---` é um quadro (`LDI/arte/<cena>-<n>.webp`, 4:5, 768 px); narração = legenda âmbar, fala = balão branco com rabinho, sistema = terminal; página vira em 3D (perspectiva em `.ld-livro`, NUNCA no `.ld-page`, que prenderia overlays fixos), som de página (Kenney, CC0); escolhas = último painel; capítulo novo abre com a capa.
- Arte: ChatGPT via robô do navegador (protagonista sem rosto, ninguém olha pra câmera, sem texto na imagem). NeoGuide é oficial; resto do elenco tem ficha em `Personagens/Games/Lendas/Personagens/` e entra de referência em todo quadro. Painel com personagem fora da ficha é refeito.
- Cena nova entra em `data/scenes/pt/` e depois traduz pra en/es (mesmos ids e marcação). Cena com `luta` abre o duelo ao entrar; `text` é só a consequência pós-vitória (nada de luta narrada).
- Leitura: toque na tela é do leitor (para rolagem automática e contagem); rolagem automática deixa linha de âncora; Enter/Espaço/A avançam (`ld:avancar`).

## Veias: cada uma é quase um jogo
- Sequência de cenas, lugares, mentor/rival, jogos, itens e final próprios; só o começo até a Encruzilhada e os marcos (Kaeda, Engenheiro, NULL_ENTITY) são comuns, cada Veia com justificativa própria. Jogo novo é exclusivo do Lendas e nunca repete mecânica de outra Veia; os 5 minigames antigos (deslizantes, decodificador, câmeras, Simon, cabos) saíram.
- Loops: Faro = observar -> pista -> dedução; Fio Solto = invadir -> mexer no código -> fugir do rastreador; Lona = ler o corpo -> agir no tempo -> aguentar; Caô = comprar -> trocar -> convencer (dívida/reputação); Estática = ouvir -> sintonizar -> localizar.
- Caminhos completos Ato I-IV (ids `N.<veia>.*`): Faro (`fim:encerrado`/`fim:arquivado`, não é derrota), Fio (`fim:reescrito`/`fim:remendado`), Lona (`fim:campeao`/`fim:depe`), Caô (`fim:rico`/`fim:golpe`/`fim:queimado`, de `1.cao.1`), Estática (`fim:lenda`/`fim:chiado`, de `1.est.1`).
- Investigação point & click: casos com `comodos` (fundo, objetos, `portas:[{para,x,y,chega}]`, seta `porta-seta.webp`), esconderijos (`esconderijos`; pista com `dentro`) em TODA investigação; cenário grande usa Panorama (arrasta, setas, lupa/mouse virtual pra teclado e controle; sala alta rola na vertical); dica após 3 min travado (repete após 5 min, desliga por cômodo na 3ª).
- Seguir o rastro não pode ser óbvio: todas as trilhas usam a MESMA pegada; decide o que ficou no chão em cada saída; pegadas secam (`seca`); acertar o cruzamento reseta as tentativas; destino sem porta marcada (toca nas entradas). Dados em `jogos/rastro/rastros.js`.
- Fases novas de jogo são conferidas por busca/simulação ANTES de entrar (Rede, Fuga, Descosturar, O Rolo, Aguentar); scripts em `scratchpad/`.

## Duelo (luta rítmica)
- Luta = duelo de pistas do Codex (`batalha/PistasLab.jsx`, regras `pistas.js`, música/bpm `campanha.js`); pentagrama, luta 3D (three.js) e roteiro antigo foram APAGADOS e não voltam. Elenco/balanceamento: [PROGRESSAO_DUELO](../Games/LDILendas/PROGRESSAO_DUELO.md).
- Dificuldade pelo degrau da luta (`nivel` 1-7 de `DUELOS`); Bot de Treino (tutorial) e NULL_ENTITY (ficha 8) comuns, resto é rival único por Veia (id 10+ em `ELENCO_VEIA`; atlas 3x2 `sprites/elenco-<nome>.webp` 840x560 em `RIVAIS`; nome em `games.ldi.batalha.inimigos.<id>`). Rival genérico reaproveitado sai.
- NULL_ENTITY: 3 fases, uma por round, vencer as 3 seguidas; atlas próprio por fase, escala 1/1,2/1,45, +15% de vida por fase.
- Dificuldade da campanha (escolhida 1x antes do tutorial, `DIF_1..4`): Muito fácil (notas 25% mais lentas, erro 60%), Fácil (base), Médio (+15% veloz, erro 1,5x, rival +15%), Difícil (+26%, 2,1x, rival +30%); grana 1/1,3/2/3x. Marcas antigas de 3 níveis mapeiam pra Muito fácil/Fácil/Médio.
- SEM vitória automática no publicado (só `import.meta.env.DEV` pra navegação e robôs). Perdeu a mesma luta 2x: oferece batalha facilitada (notas 35% mais lentas, rival 60% da vida, metade do dano, sem rajadas; grava `BATALHA_FACILITADA`, aparece no diário e no fim).
- Perdeu desafio/luta = NÃO avança: "Tentar de novo" ou "Voltar à escolha" (`.ld-deslize`); `next_falha`, `aviso_falha` e deslizes ficam inertes; final ruim só por escolha explícita.
- Aura de poder CHEIA (nunca anel vazado): `.lp-aura` atrás do sprite (ciano jogador, vermelha rajada do rival), brilho pulsando colado no contorno, anel `aura-nota.webp` nas notas no poder. Arte ChatGPT transparente.
- K.O. estilo KOF (Isaias, 08/12/2026): na vitória o PRÓPRIO rival cai no palco em câmera lenta e fica caído (`batalha/KoQueda.jsx`, 2,2 s de queda + ~1,2 s caído, placa K.O. no meio). Arte `sprites/ko6-<slug>.webp`: atlas 3×2 com 6 quadros, 840×560, transparente, gerado com a FICHA oficial + a spritesheet de combate (`~/webshard_refs/lendas_duelo/ko6/gera_ko6.sh`). Sem ko6, a pose cai por CSS (o `ko-*.webp` antigo de 3 quadros tem fundo opaco e não é usado). Todo KO cai pra TRÁS e pra DIREITA, longe do jogador, com a cabeça terminando à direita; conferir na última linha do atlas e, se sair invertido, espelhar quadro a quadro (Isaias, 08/12/2026).
- Entrada estilo KOF (Isaias, 08/12/2026): ordem do 1º round (o tutorial também tem): 1º APRESENTAÇÃO só com o palco no centro (placar, barras, pista e botões escondidos via `data-apresentacao`), 2º VS, 3º "Round 1" + pista. A apresentação dura 4,8 s: primeiro o PROTAGONISTA faz o gesto pro rival (2,4 s, `intro6-protagonista-{chama,aponta,punho}.webp`, gesto fixo por rival em `GESTO_DO_RIVAL`), depois o RIVAL responde (2,4 s, `RivalEntrando`). "Pular" pula VS + entrada de uma vez. A splash velha de VS do Game.jsx (nomes em texto) saiu: só aparece na auto-vitória. Som (`somAbertura`/`somQueda` em `batalha/som.js`, amostras que já existem): passos + grunhido do jogador no gesto, pisada (metal no bot) + grunhido do rival, explosão+estalo no VS; no K.O., grito de dor, baque no chão (~1,45 s) e quique. A abertura espera os efeitos baixarem (até 3 s) e o Pular cala tudo. Pedido em aberto (Isaias): mais SFX/VFX e vozes de anunciante/gritos em qualquer língua pra dar o "toque humano". Próximo passo pedido: interações próprias por dupla, como as rivalidades do KOF. Arte `sprites/intro6-<slug>.webp`: 3×2, 6 quadros, 840×560, transparente, olhando pra ESQUERDA, gerada com a ficha + spritesheet de combate (`~/webshard_refs/lendas_duelo/intro6/gera_intro6.sh`). Sem arte, fica a pose normal.
- Elenco inteiro coberto (08/12/2026): 31 lutadores + bot + Saco de Pancada + NULL fases 2/3. Quem não tem ficha (bot, Saco, NULL 2/3) usa a arte do jogo como referência (`ko6/gera_extras.sh`). Bot: o prompt tem que dizer amarelo-dourado (não laranja) com juntas PRETAS, e usar a spritesheet do jogo como ref; conferir a cor média (~219,148,51). Se sair névoa de alfa baixo no fundo, zerar alfa < 20 e medir de novo.
- Poder = chuva de notas bônus (Isaias, 08/12/2026): no Impulso caem notas EXTRA (`batalha/chuvaPoder.js`, `n.extraPoder`), com chama estilo Dragon Ball saindo de trás (sem o anel `aura-nota`). Acertar dá dano; errar ou deixar passar não conta erro, não quebra combo, não dá dano. Quantidade e dano sobem com o degrau da luta (não existe nível de poder salvo).

## UI / identidade
- Identidade própria: gibi (capa de revista, quadros, balões, legendas, virar página); NUNCA copiar layout do Gangues. Regras gerais (mobile first, dark, centralizar, arte em vez de CSS, tutorial): [UI_JOGOS.md](UI_JOGOS.md). Fonte Barlow Condensed.
- Investigação (`jogos/investigacao/`): chances no quadro = **o dobro das deduções** do caso (`caso.erros` não vale mais); errou tudo = "Tentar o quadro de novo" refaz só as ligações, os objetos achados ficam (Isaias, 08/12/2026).
- Tutorial: `components/ComoJogar.jsx` (1-3 passos, "Pular"/"pular todas", ANTES de o jogo/luta montar; `localStorage['ldi-como-jogar']`; `?tutorial` força no dev). Jogo/mecânica nova nasce com `PASSOS` + `games.ldi.como_jogar.<id>` em pt/en/es.
- Controles: teclado/controle/celular (LDI Controller) em `controle/lendasControle.js`, menu de pausa e Opções em arte.

## QA / bot
- `scripts/qa/lendas-caos.mjs` (doc [BOT_QA_CAOS](../Games/LDILendas/BOT_QA_CAOS.md)), `lendas-walkthrough.mjs`, `luta-jogador.mjs`/`luta-olho.mjs`/`luta-precisao.mjs` (robôs de luta com desvio humano, tela de PC, CPU lenta, só pelo olho). Robôs por Veia em `scratchpad/lendas/` (ex.: `lona3.mjs campeao|depe`).
- Problema achado se corrige no jogo, não no bot. Registro de teclas que não acertaram no cartão do fim (admin).

## Docs relacionados
- [GDD](../Games/LDILendas/LDI_LENDAS_GDD.md) · [PLANO_REDESIGN](../Games/LDILendas/PLANO_REDESIGN.md) · [PROGRESSAO_DUELO](../Games/LDILendas/PROGRESSAO_DUELO.md) · [VEIAS_PERSONALIDADE](../Games/LDILendas/VEIAS_PERSONALIDADE.md) · [BOT_QA_CAOS](../Games/LDILendas/BOT_QA_CAOS.md) · [BALANCEAMENTO](../Games/BALANCEAMENTO_DE_JOGOS.md) · [UI_JOGOS](UI_JOGOS.md) · [CONTROLLER](CONTROLLER.md)
