# Arte esperada · Super Trunfo

Caminhos relativos a `src/pages/games/TopTrumps/arte/`. O Vite inclui os WebP encontrados pelo glob de `confronto/config.js` ao iniciar o servidor ou gerar o build. O nome da pose no roteiro é o nome do arquivo, sem extensão. Os espaços das imagens mantêm as dimensões de layout quando o arquivo está ausente ou falha ao carregar.

## Retratos e cenários

| Pasta | Arquivos | Formato |
|---|---|---|
| `poses/` | `paje_oi.webp`, `paje_cartas.webp`, `paje_pensando.webp`, `paje_rindo.webp`, `paje_entediado.webp`, `paje_misterio.webp`, `paje_convite.webp` | Retrato vertical com transparência. Manter escala e alinhamento entre poses. |
| `poses/` | `neoguide_acenando.webp`, `neoguide_apontando.webp`, `neoguide_explicando.webp`, `neoguide_comemorando.webp`, `neoguide_preocupada.webp`, `neoguide_piscando.webp` | Retrato vertical com transparência. |
| `cenas/` | `cena_varanda.webp`, `cassino_fachada.webp`, `cassino_entrada.webp` | Fundo opaco. Priorizar a área central para o recorte no palco vertical e horizontal. |
| `cenarios/` | `bg_saguao_ilusoes_1080x1920.webp`, `bg_saguao_ilusoes_1920x1080.webp` | Fundo opaco do mapa em 1080×1920 e 1920×1080. |
| `rivais/` | `kim.webp`, `jack.webp`, `nina.webp`, `thunderbolt.webp`, `shuntaro.webp`, `yawanari.webp`, `kronos.webp`, `nexus_phantasm.webp`, `voidhunter.webp`, `osvaldo.webp`, `lenna.webp`, `brock.webp`, `helena.webp`, `maquina.webp`, `sarah_mikael.webp` | Avatar quadrado com rosto centralizado para o recorte circular. |

## Balões e reações

| Pasta | Arquivos | Formato |
|---|---|---|
| `ui/` | `balao_dialogo.webp`, `balao_mesa.webp` | Painéis transparentes, sem lettering, com área central limpa e margem para texto. |
| `reacoes/` | `vitoria.webp`, `derrota.webp`, `aposta_alta.webp` | Figurinhas quadradas com transparência. Em espera pela arte, aparecem ✨, 💥 e 🔥 no mesmo espaço. |

A partida clássica reaproveita `retrato-XX.webp` e `verso.webp` do baralho existente na raiz de `arte/`. Para identificar um arquivo pendente no inspetor, procure `data-arte-prevista` na imagem.

## Pack e slot

| Pasta | Arquivos | Formato |
|---|---|---|
| `ui/` | `pack_<rua\|clube\|neon\|alta\|kronos>_<fechado\|aberto>.webp` | Saquinho com transparência, mesma escala e enquadramento nos dois estados. |
| `ui/` | `brilho_comum.webp`, `brilho_elite.webp`, `brilho_evento.webp`, `ficha_25_caveira.webp` | Efeitos e ficha com transparência. |
| `vfx/` | `vfx_vitoria.webp`, `vfx_derrota.webp`, `vfx_jackpot.webp` | Sobreposição transparente, com o ponto de impacto no centro. |

O importador procura PNGs pelo nome nas subpastas de `Artes/Games/Super Trunfo/{UI,Mundo,Abertura,Fundos,VFX}` e encontra os retratos numerados em `Retratos/`. Para os avatares, também busca as fichas de gala em `Artes/Personagens` e recorta os closes das folhas conhecidas. Poses e retratos saem com 1024 px de altura, fundos com 1920 px no maior lado e ícones com 512 px no maior lado. Peças com transparência exigem alpha zero nos quatro cantos. Para repetir o inventário e importar as peças disponíveis, rode `node scripts/supertrunfo-arte-importa.mjs` com Python 3 e Pillow.


## Etapa 4

O inventário segue os nomes de `retomada/arte_mundo` e `retomada/arte_sprite`. Os nomes das poses, da entrada e dos efeitos de `arte_abertura` e `arte_guia` estão nas tabelas acima.

| Peças | Destino sob `arte/` | Nomes (sem extensão) |
|---|---|---|
| Torres, arenas e acervo | raiz | `album`, `arena_ancestral`, `arena_banda`, `arena_campeao`, `arena_canonica`, `arena_elemental`, `arena_legends`, `arena_livre`, `arena_nivel50`, `cofre`, `sala_trofeus`, `torre_gala`, `torre_kronos`, `torre_rua` |
| Troféus | raiz | `trofeu_ancestral`, `trofeu_banda`, `trofeu_campeao`, `trofeu_canonica`, `trofeu_elemental`, `trofeu_legends`, `trofeu_livre`, `trofeu_nivel50`, `trofeu_platina`, `trofeu_torre_gala`, `trofeu_torre_kronos`, `trofeu_torre_rua` |
| Fundos de conversa | raiz | `conversa_bar_cassino_h`, `conversa_bar_cassino_v`, `conversa_beco_fumaca_h`, `conversa_beco_fumaca_v`, `conversa_camarim_h`, `conversa_camarim_v`, `conversa_cobertura_kronos_h`, `conversa_cobertura_kronos_v`, `conversa_corredor_neon_h`, `conversa_corredor_neon_v`, `conversa_elevador_dourado_h`, `conversa_elevador_dourado_v`, `conversa_palco_bastidor_h`, `conversa_palco_bastidor_v`, `conversa_sala_servidor_h`, `conversa_sala_servidor_v`, `conversa_templo_xakaxi_h`, `conversa_templo_xakaxi_v`, `conversa_varanda_vip_h`, `conversa_varanda_vip_v` |
| Salões e saguão | raiz | `salao_anexo_abandonado_h`, `salao_anexo_abandonado_v`, `salao_beco_do_corre_h`, `salao_beco_do_corre_v`, `salao_boate_risca_a_faca_h`, `salao_boate_risca_a_faca_v`, `salao_camarote_yohualticit_h`, `salao_camarote_yohualticit_v`, `salao_cobertura_obsidiana_h`, `salao_cobertura_obsidiana_v`, `salao_fenda_servidor_h`, `salao_fenda_servidor_v`, `salao_palco_superconcerto_h`, `salao_palco_superconcerto_v`, `salao_pavilhao_azuma_h`, `salao_pavilhao_azuma_v`, `salao_saguao_h`, `salao_saguao_v`, `salao_sala_equacoes_h`, `salao_sala_equacoes_v`, `salao_templo_xakaxi_h`, `salao_templo_xakaxi_v` |
| Mesas | raiz | `mesa_alta`, `mesa_clube`, `mesa_neon`, `mesa_rua` |
| Símbolos do slot | ui/ | `slot_simbolo_carta`, `slot_simbolo_coroa`, `slot_simbolo_diamante`, `slot_simbolo_ficha`, `slot_simbolo_kronos`, `slot_simbolo_moeda`, `slot_simbolo_raio`, `slot_simbolo_sete` |
| Folhas de pack | ui/ | `sprite_pack_alta`, `sprite_pack_clube`, `sprite_pack_kronos`, `sprite_pack_neon`, `sprite_pack_rua` |

Os fundos de conversa seguem `conversa_<ambiente>_v.webp` em retrato e `conversa_<ambiente>_h.webp` em paisagem a partir de 900 px. As cenas também procuram `poses/<pose>.webp` para cada fala do roteiro. Uma figurinha de expressão ou o retrato de gala ocupa o espaço da pose enquanto a peça não chega. A varanda, a fachada e a entrada ficam em `cenas/`. Os salões aparecem no mapa, as mesas na escolha e na partida, as folhas na abertura dos packs e os símbolos durante o giro dos rolos.


## Etapa 7

O importador encontrou os pares dos 11 salões, 20 fundos de conversa, quatro mesas, três torres, oito arenas, 12 troféus e três cenários de acervo. Encontrou as cinco folhas de pack e seus dez estados individuais, cinco fichas, sete símbolos dedicados do slot e retratos 031–100. Os retratos 001–030 já estavam no catálogo. Em `public/` foram encontrados o HTML da rota de Top Trumps e a imagem de compartilhamento, sem peças adicionais da interface do Cassino. `UI/style_frame_mesa.png` é a referência de composição da mesa. Os componentes individuais dessa referência já estão no jogo.

Para cada WebP listado abaixo, coloque um PNG com o mesmo nome-base na pasta-fonte indicada e rode `node scripts/supertrunfo-arte-importa.mjs`. Abra a rota em um servidor reiniciado ou verifique no próximo build.

**Retratos de carta** · origem `Retratos/`, destino na raiz de `arte/`, reserva com o verso do baralho.

`retrato-101.webp`, `retrato-102.webp`, `retrato-103.webp`, `retrato-104.webp`, `retrato-105.webp`


**Poses de diálogo** · origem `Mundo/`, destino `poses/`, reserva com o retrato de gala do falante. Nas falas do jogador, a reserva é o verso do baralho.

- `brock_bravo.webp`, `brock_convencido.webp`, `brock_focado.webp`, `brock_neutro.webp`, `brock_surpreso.webp`
- `helena_convencido.webp`, `helena_focado.webp`, `helena_neutro.webp`, `helena_rindo.webp`, `helena_surpreso.webp`
- `jack_convencido.webp`, `jack_focado.webp`, `jack_neutro.webp`, `jack_rindo.webp`, `jack_surpreso.webp`
- `jogador_bravo.webp`, `jogador_convencido.webp`, `jogador_focado.webp`, `jogador_rindo.webp`, `jogador_surpreso.webp`
- `kim_bravo.webp`, `kim_convencido.webp`, `kim_focado.webp`, `kim_neutro.webp`, `kim_rindo.webp`, `kim_surpreso.webp`
- `kronos_convencido.webp`, `kronos_focado.webp`, `kronos_neutro.webp`, `kronos_rindo.webp`, `kronos_surpreso.webp`
- `lenna_convencido.webp`, `lenna_focado.webp`, `lenna_neutro.webp`, `lenna_rindo.webp`, `lenna_surpreso.webp`
- `maquina_convencido.webp`, `maquina_focado.webp`, `maquina_neutro.webp`, `maquina_surpreso.webp`
- `mikael_convencido.webp`, `mikael_focado.webp`, `mikael_neutro.webp`, `mikael_surpreso.webp`
- `nexus_phantasm_convencido.webp`, `nexus_phantasm_focado.webp`, `nexus_phantasm_neutro.webp`, `nexus_phantasm_rindo.webp`, `nexus_phantasm_surpreso.webp`
- `nina_bravo.webp`, `nina_convencido.webp`, `nina_focado.webp`, `nina_neutro.webp`, `nina_surpreso.webp`
- `osvaldo_convencido.webp`, `osvaldo_focado.webp`, `osvaldo_neutro.webp`, `osvaldo_rindo.webp`, `osvaldo_surpreso.webp`
- `sarah_convencido.webp`, `sarah_neutro.webp`, `sarah_rindo.webp`, `sarah_surpreso.webp`
- `shuntaro_convencido.webp`, `shuntaro_focado.webp`, `shuntaro_neutro.webp`, `shuntaro_surpreso.webp`
- `thunderbolt_bravo.webp`, `thunderbolt_convencido.webp`, `thunderbolt_focado.webp`, `thunderbolt_neutro.webp`, `thunderbolt_rindo.webp`, `thunderbolt_surpreso.webp`
- `voidhunter_bravo.webp`, `voidhunter_convencido.webp`, `voidhunter_focado.webp`, `voidhunter_neutro.webp`, `voidhunter_surpreso.webp`
- `yawanari_convencido.webp`, `yawanari_focado.webp`, `yawanari_neutro.webp`, `yawanari_rindo.webp`, `yawanari_surpreso.webp`


**Ícones de conquistas** · origem `UI/`, destino `ui/`, reserva com o troféu de platina. As ocultas usam o ícone compartilhado enquanto estiverem bloqueadas.

- `conquista_oculta.webp`
- `conquista_primeira_partida.webp`
- `conquista_vitorias_10.webp`
- `conquista_vitorias_50.webp`
- `conquista_vitorias_100.webp`
- `conquista_sequencia_5.webp`
- `conquista_limpo_3x0.webp`
- `conquista_primeira_aposta.webp`
- `conquista_aposta_250.webp`
- `conquista_aposta_maxima.webp`
- `conquista_banca_5000.webp`
- `conquista_jackpot_3.webp`
- `conquista_primeiro_blefe.webp`
- `conquista_blefe_25.webp`
- `conquista_correr_certo.webp`
- `conquista_blefe_vencido.webp`
- `conquista_primeiro_pack.webp`
- `conquista_packs_10.webp`
- `conquista_packs_50.webp`
- `conquista_evento_pack.webp`
- `conquista_rara_garantida.webp`
- `conquista_primeira_carta.webp`
- `conquista_cartas_50.webp`
- `conquista_pagina_completa.webp`
- `conquista_album_100.webp`
- `conquista_mesa_rua.webp`
- `conquista_mesa_clube.webp`
- `conquista_mesa_neon.webp`
- `conquista_mesa_alta.webp`
- `conquista_torre_rua.webp`
- `conquista_torre_gala.webp`
- `conquista_torre_kronos.webp`
- `conquista_andares_20.webp`
- `conquista_copa_primeira.webp`
- `conquista_copas_5.webp`
- `conquista_copa_dificil.webp`
- `conquista_invicto_copa.webp`
- `conquista_primeiro_trofeu.webp`
- `conquista_trofeus_5.webp`
- `conquista_trofeus_10.webp`
- `conquista_platina.webp`


**Símbolo do slot** · origem `Mundo/slot_simbolo_carta.png`, destino `ui/slot_simbolo_carta.webp`. O encaixe já aceita o WebP de reserva produzido anteriormente a partir do verso. Uma importação do PNG dedicado substitui essa reserva.

**Balões e reações** · os PNGs `balao_dialogo.png` e `balao_mesa.png` entram em `ui/`. `vitoria.png`, `derrota.png` e `aposta_alta.png` entram em `reacoes/`. As falas reaproveitam o painel e as figurinhas de expressão existentes. As reações pós-desafio do jogador usam a coroa ou o verso conforme o resultado.
