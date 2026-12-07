# Outros jogos (Top Trumps, Tatics, Arena, Duelo, MiniGames etc.)

> Quando ler: ao tocar em jogo que não seja Gangues, Lendas, Jack, Tama nem Controller.
> Atualizado: 2026-12-07

Versões sempre em [`src/config/version.js`](../../src/config/version.js); rotas em [SITE_MAP](../../SITE_MAP.md). Catálogo da T1 (lançamento 15/11/2026): só Gangues, Lendas e Super Trunfo; os demais ficam em `<SoAdmin>` (App.jsx), fora do SEO/sitemap. Roadmap: 2º quadrimestre (15/03/2027) Tama, Jack, LDI Arena; 3º (15/07/2027) Duelo, RPG 32 bits, LDI Isométrico.

| Jogo | Rota | Pasta | Versão | Acesso |
|---|---|---|---|---|
| Super Trunfo / Top Trumps | `/games/toptrumps` (+`/v2`, `/multiplayer`) | `src/pages/games/TopTrumps/` | `TS_VERSION` 6.0.6 (SP), `TM_VERSION` 6.0.4 (MP) | catálogo T1 |
| Arena LDI Tatics | `/games/ldi-tatics` | `src/pages/games/ArenaTatics/` | `TATICS_VERSION` 7.5.1 | só admin |
| LDI Arena (hexagonal, ainda não isométrico) | `/games/ldi-arena` | `src/pages/lab/Prototype/ArenaTestbed/` | `ARENATESTBED_VERSION` 6.26.0 | só admin |
| Duelo LDI | `/games/duelo` | `src/pages/games/Duelo/` | `DUELO_VERSION` 2.8.1 | só admin |
| MiniGames | `/games/minigames` | `src/pages/games/MiniGames/` | `MINIGAMES_VERSION` 4.3.7 | só admin |
| Pesadelo Particular | ver SITE_MAP | `src/pages/games/PesadeloParticular/` | `PP_VERSION` 2.3.2 | só admin |
| Kernel Games | ver SITE_MAP | `src/pages/games/KernelGames/` | `SLIDING/CODIGO/MAZE/GLITCH/BULLETHELL/STABILIZER_VERSION` | fora até o sócio mandar calendário |

## Notas por jogo
- Top Trumps: artes `src/assets/images/cards/characters/card-NN.png` resolvidas SÓ por `src/lib/topTrumpsCardImages.js`; acesso em `topTrumpsCardAccess.js`; dados `src/data/supertrunfo-{pt,en,es}.json` (30 cartas); MP usa o lobby compartilhado (`MultiplayerLobby`) e `hooks/useMultiplayerTurnMachine.js`. Docs: [SUPER_TRUNFO_ESTADO_ATUAL](../Games/TopTrumps/SUPER_TRUNFO_ESTADO_ATUAL.md), [SEASON1_30_CARDS](../Games/TopTrumps/SEASON1_30_CARDS.md), [TOP_TRUMPS_CARTAS](../Games/TOP_TRUMPS_CARTAS.md).
- Tatics: IAs com 8 personalidades de combate. Docs: [IasLDITatics](../Games/LDITatics/IasLDITatics.md), [RefactoryBattle](../Games/LDITatics/RefactoryBattleLDITatics.md), [RELATORIO_CLASSES_COMPLETO](../Games/LDITatics/RELATORIO_CLASSES_COMPLETO.md).
- Arena: GDD único [LDI_ARENA_GDD](../Games/LDIArena/LDI_ARENA_GDD.md). Duelo: [GDD](../Games/LDIDuelo/GDD.md).
- Regras gerais: sem save local (só conta); jogo novo entra no catálogo tirando `<SoAdmin>`, pondo na vitrine e no `FIXAS` do SEO; balanceamento em [BALANCEAMENTO_DE_JOGOS](../Games/BALANCEAMENTO_DE_JOGOS.md); UI em [UI_JOGOS](UI_JOGOS.md).
