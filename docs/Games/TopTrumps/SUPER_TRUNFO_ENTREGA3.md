# Super Trunfo · Entrega 3

Implementação local na `main`. Site 10.487.161 e Super Trunfo 6.7.5. Sem commit e sem deploy.

## Jogabilidade

- A partir de 900 px em paisagem, diálogo, clássico e mapa ocupam a altura disponível em duas colunas. Retrato, cartas ou cenário ficam no palco à esquerda. Balão, atributos ou destinos ficam à direita, com escala tipográfica baseada na altura. A composição vertical permanece no celular.
- A compra abre o saquinho, passa pelo rasgo e revela as cartas uma por uma com `Carta.jsx`, brilho por raridade e silhueta para retrato pendente. Três fichas voam da carta repetida para o saldo. Esc, B, toque longo ou o botão Pular encerram a apresentação. A compra e o crédito já ficam gravados antes da apresentação. Os cinco nomes de saquinho têm suporte no importador e na animação. Rua e Clube são os packs disponíveis na economia atual.
- O rolo final desacelera, fica suspenso e cai no dígito definitivo. Vitória, derrota e jackpot têm efeitos distintos e tremor no palco. O saldo conta os créditos quando a aposta é liquidada. A configuração de movimento do jogo e `prefers-reduced-motion` retiram o tremor, o giro e as transições de impacto.

## Arte importada

`node scripts/supertrunfo-arte-importa.mjs` importou 23 WebP na qualidade 82. São 12 avatares de gala, o brilho de evento, o fundo da entrada, os saquinhos fechados e abertos de Rua, Clube, Alta e Kronos, além do Neon fechado. Os retratos das fichas foram recortados no close frontal. As dimensões e o alpha dos cantos foram conferidos nos WebP gerados.

| Estado | Peças |
|---|---|
| PNG ausente | Todas as 13 poses do Pajé e da NeoGuide, os fundos da varanda e da fachada, as duas orientações do Saguão, os avatares Thunderbolt, Yawanari e Sarah Mikael, os dois balões, as três figurinhas e os três VFX de slot. |
| Alpha inválido | `brilho_comum.png`, `brilho_elite.png`, `ficha_25_caveira.png` e `pack_neon_aberto.png`. |

Enquanto essas peças estão pendentes, a interface reaproveita os retratos do baralho para o Pajé e a NeoGuide, usa marcadores para os cenários e mantém equivalentes em CSS para saquinho, brilho, fichas e impacto. [Inventário de arte](ARTE_ESPERADA.md)

## Verificação

- `nice -n 19 npm run build` terminou com pré-renderização. O Vite ainda sinaliza chunks grandes e importação dinâmica em Gangues.
- O Playwright usa Chrome e login de QA na rota real `/games/toptrumps/confronto`. O robô joga os cinco turnos clássicos, percorre o convite, a entrada e a NeoGuide, confere o save da abertura, revela um pack, monta o deck, aposta na Rua e chega ao placar. A carteira isolada de teste recebe 900 fichas depois da confirmação do save, pois a mesada inicial de 300 não cobre o pack de 400.
- `QA_MODOS=web` cobre toque 390×844, mouse e teclado 1366×768 e gamepad 1920×1080 por `navigator.getGamepads`. `QA_MODOS=switch` usa o mesmo gamepad simulado a 1920×1080 com o Vite iniciado por `VITE_ST_PLATAFORMA=switch` e verifica as dicas A/B.
- Os cinco modos passaram com **106 verificações e 0 falhas**. A rodada adicional de toque 360×640 com `prefers-reduced-motion: reduce` passou com **19 verificações e 0 falhas**. As capturas ficam em `/tmp/st-qa/` e `/tmp/st-qa-360/`. Logs em `/tmp/st-qa3-web.log`, `/tmp/st-qa3-switch.log` e `/tmp/st-qa3-360.log`.
- As duas instâncias Vite desta entrega em `[::1]:4795` foram encerradas pelos respectivos PIDs. A instância IPv4 já ocupava `127.0.0.1:4795` antes do QA.
