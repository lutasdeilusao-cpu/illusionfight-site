# LDI Controller (celular como controle por QR Code)

> Quando ler: antes de mexer em `src/lib/ldiController/**`, `src/pages/controle/**`, `workers/ldi-controller` ou em qualquer entrada por celular dos jogos.
> Atualizado: 2026-12-07

## Onde fica
- Tarefa LDI-46 (base: [PLANO_DESKTOP §7](../Games/Gangues/PLANO_DESKTOP.md)). Um chat é dono EXCLUSIVO dela: pedido de outra coisa lá = avisar que foi engano e mandar pra outro chat; qualquer outra tarefa de controle por celular se unifica na LDI-46.
- Rota do controle (no celular): `/c/:codigo` -> `src/pages/controle/ControleCelular.jsx` (lazy, página web leve, sem instalar nada).
- Host (no jogo): `src/lib/ldiController/` (`host.js` cria a sala e mostra o QR; `conexao.js` WebSocket; `celularTeclas.js`; `PainelCelular.jsx`). Encaixes: `Gangues/components/GanguesCelularControle.jsx`, `Gangues/hooks/ganguesControle.js`, `LDI/controle/lendasControle.js`, `LDI/batalha/controlePistas.js`; Jack tem controles no celular.
- Servidor da sala: Worker + Durable Object em `workers/ldi-controller`, publicado na Cloudflare (`wss://ldi-controller.lutasdeilusao.workers.dev`, override `VITE_LDI_CONTROLLER_WS`; wrangler logado por OAuth).
- Jogos atendidos: Gangues e Lendas (primeiro jogo foi o Gangues).

## Regras de design / decisões
- Visão: primeiro passo do LDI Any Device (apps de TV Roku/Samsung/LG com o celular de controle). Por isso tem que funcionar SEM WebRTC (relay pela sala/WebSocket); o plano original (WebRTC P2P no MVP, analógico em canal `ordered:false, maxRetransmits:0`) foi o desenho inicial, o relay via Worker é o que está no ar.
- Andar = analógico (não dpad); o analógico sai da tela do jogo quando o celular é o controle. Supabase Realtime foi descartado pro input (limite de 100 msgs/s no Free; analógico a 30 Hz estoura).
- Sala: código de 4-6 caracteres sem letras ambíguas, validade ~10 min; token de uso único no `#fragmento` do QR (não vai pro servidor); NUNCA passar a sessão do usuário pro celular.
- Protocolo: host manda layout declarativo do momento (`dpad`, `botao`, `texto`; muda entre rua, menu, luta, digitar nome); celular manda `btn`, `eixo`, `txt` e `ping`.
- Reconexão automática (iOS suspende a aba ao apagar a tela); slot guardado ~60 s e ao cair TODAS as teclas daquele jogador são soltas (senão o boneco anda sozinho).
- Encaixe: celular vira "mais um gamepad" via teclas sintéticas (ganha modo `controle`, foco visível, Enter->click); jogos multijogador novos consomem `onInput(playerId, evento)`.
- Limites do iPhone: sem vibração, sem Fullscreen API, sem travar orientação (só PWA), Wake Lock só iOS 16.4+.
- Painel do QR confinado à coluna (auditoria de CSS do Gangues).

## QA / bot
- Bots fecham a janela do celular como controle e não clicam nela (caos). Teste em TV: em 04/12/2026 o servidor de dev não carregou na LG QNED 55" (webOS 22, Chromium 87); causa não isolada (peso do dev x navegador). Estudo de TV: [`docs/Business/ESTUDO_APP_TV.md`](../Business/ESTUDO_APP_TV.md). TVs de teste na rede: 192.168.100.97 (55QNED80SQA, pareada) e 192.168.100.17 (43LR6700PSA, webOS 23).
- Teste em celular real é conduzido por adb (print + logcat passo a passo) com o celular no suporte.

## Docs relacionados
- [PLANO_DESKTOP](../Games/Gangues/PLANO_DESKTOP.md) · [ESTUDO_APP_TV](../Business/ESTUDO_APP_TV.md) · [JOGO_GANGUES](JOGO_GANGUES.md) · [JOGO_LENDAS](JOGO_LENDAS.md) · [UI_JOGOS](UI_JOGOS.md)
