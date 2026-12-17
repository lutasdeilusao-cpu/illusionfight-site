# Expansão anual do Super Trunfo LDI

A expansão inclui 58 cartas, IDs 31 a 88. São 19 free, 28 elite e 11 evento. O catálogo anual tem 76 entradas. Dessas, 18 já estão representadas na base e 58 entram na expansão. A lista da Season 1 corresponde às entradas anuais #1–30, então ela não acrescenta uma segunda leva de personagens.

Fontes do cruzamento e da conversão: [catálogo anual](../TOP_TRUMPS_CARTAS.md), [Season 1](SEASON1_30_CARDS.md), [baralho atual](../../../src/pages/games/TopTrumps/confronto/cartas.json), [regras de faixa](SUPER_TRUNFO_RANGE_SLOT.md) e [plano de produção](SUPER_TRUNFO_CASSINO_PLANO.md#0b-é-um-jogo-produto-de-arte-final-isaias-0912).

## Entradas já representadas

| ID anual | Personagem | ID atual | Correspondência |
|---:|---|---|---|
| 1 | Kim | 1–5 | Mesmo Kim nas roupas da banda |
| 2 | Jack | 6–10 | Mesmo Jack nas roupas da banda |
| 3 | Nina | 11–15 | Mesma Nina nas roupas da banda |
| 4 | Thunderbolt | 16 | Mesmo lutador elétrico |
| 5 | Shuntaro | 17 | Mesmo lutador da água |
| 7 | Nexus Phantasm | 19 | Mesmo Arauto das Arenas |
| 8 | Pajé Yawanari | 20 | Mesmo xamã imortal |
| 9 | VoidHunter_X | 21 | Mesma entidade do Vazio |
| 10 | David Kronos | 22 | Mesmo espírito primordial |
| 14 | Helena | 23 | Mesma mãe de Kim |
| 15 | Osvaldo | 24 | Mesmo porteiro e mentor |
| 19 | Brock | 25 | Mesmo líder dos capangas |
| 20 | Walter | 26 | Mesmo diretor da academia |
| 21 | A Máquina | 27 | Mesmo professor de matemática |
| 22 | IA NeoGuide | 28 | Mesma IA do sistema |
| 23 | O Narrador | 19 | Tratado como Nexus pelo papel de arauto, pelo microfone-osso compartilhado e pela referência `NexusPhaton/NexusPhaton_Narrador_v1.png` |
| 75 | Kim Primordial — Forma Liberada | 30 | Mesma manifestação do Sangue Primordial, já separada de Kim Ancestral (#29) na base |

Powa entra em sua forma histórica, com o corpo, a época e o rito de 1450 próprios. David Kronos representa seu espírito corrupto e a possessão de hospedeiros cinco séculos depois. Xakaxi é o cacique de 1450 e tem identidade própria em relação a Kim Ancestral. Garra Negra fica separada de VoidHunter_X pelas técnicas de sombra e pela origem sugerida no rito de Powa. A atribuição do Narrador ao Nexus segue também o [glossário do universo](../../LDI/Conhecimento_Otimizado/09_glossary.md).

## Conversão de tiers

| Tier antigo | Tier atual | Novas | Motivo |
|---|---|---:|---|
| Free | free | 19 | Preserva o grupo comum de civis e lutadores do circuito aberto |
| Elite | elite | 28 | Preserva a distinção dos adversários especializados |
| Lendário | evento | 6 | Reúne as figuras históricas da tribo e as formas ligadas ao rito |
| Primordial | evento | 2 | Reserva as manifestações extraordinárias e Alan ao tier especial |
| Sombra | evento | 3 | Usa o tier especial para entidades e personagens de aparição ou acesso excepcionais |

As equivalências se aplicam às cartas novas. Os tiers das 30 cartas de origem valem conforme o próprio JSON. Os moldes seguem as [cinco famílias da direção de arte](SUPER_TRUNFO_PRODUCAO.md#32-cinco-moldes-por-família-de-personagem). A expansão não traz uma nova versão da banda.

## Critérios de balanceamento

- Ponto médio de uma faixa = `(min + max) / 2`. Largura = `max - min`. Atributo forte tem ponto médio ≥ 70.
- O orçamento de uma carta combina a **soma dos nove pontos médios**, a **largura total** e a **quantidade de atributos fortes**. Cada carta nova replica uma combinação efetivamente observada no seu tier, incluindo a distribuição de larguras da carta de referência. A conversão redistribui as nove faixas completas entre os atributos.
- Os números antigos servem como sinais de perfil. Poder explosivo orienta potência, velocidade orienta agilidade e energia base orienta energia. Resistência, poder mental e fator caos mantêm o sentido. O nível xamânico antigo foi multiplicado por dez para comparar sua importância relativa. Rank SDR é uma posição competitiva e ficou fora dos nove atributos. Proteção e poder elemental derivam das habilidades, do equipamento e da descrição. A lore orienta os alvos altos e baixos, e o fator caos ajuda a escolher a largura média.
- Os extremos observados por atributo são referências descritivas e influenciaram a distribuição. As novas especializações podem estender limites de um atributo, como a potência elite de 84 para 96, dentro do orçamento e da escala 1–99. A aprovação mede orçamento e formato. Taxas de vitória dependem dos desafios e exigem simulação de partidas.
- Eletricidade e raio viram luz, como na carta atual do Thunderbolt. Gelo vira água, metal e natureza viram terra, escuridão vira trevas, vento vira ar e som vira ar. Digital cobre técnicas de dados e sistemas. Psíquico, ilusão pura, tempo, ausência de elemento e elemento desconhecido usam neutro quando a lore não oferece um elemento do vocabulário. Em cartas híbridas, o efeito central vem primeiro para orientar o fundo.

## Artes/Personagens que entram

Seleção do catálogo anual e referências anotadas na conversão. O [inventário revisado de fichas](#fichas-o-que-existe-e-o-que-falta) reúne a conferência das duas bibliotecas com o padrão de três vistas e três expressões.

| ID | Nome | Tier | Elementos | Molde sugerido | Ficha em Artes/Personagens |
|---:|---|---|---|---|---|
| 31 | Xakaxi — O Grande Cacique | evento | terra | lendas | Retrato oficial em `Tribo_Xakaxi_1450/Xakaxi.png`. Falta ficha padrão |
| 32 | Nara — A Guerreira | evento | luz | lendas | Nova ficha técnica. Há retrato em `Nara/Nara_Retrato.png` |
| 33 | Powa — O Corrompido | evento | trevas | lendas | Nova ficha técnica. Há retrato em `Inimigos/DavidKronos/Powa/Powa_Retrato.png` |
| 34 | Ryan — O Grato | free | agua | aliados | Nova ficha técnica. Há imagem em `Ryan/ryan.png` |
| 35 | Samuel — O Valentão | free | neutro | viloes | Nova ficha individual. Há referência de grupo em `Secundarios/TurmaSamuelSheet.png` |
| 36 | Roxy — A Mercenária | free | fogo | viloes | Ficha nova |
| 37 | Sarah — Estrategista de Arenia | elite | fogo | aliados | Ficha nova |
| 38 | Alex — Precisão de Draymoor | free | ar | aliados | Ficha nova |
| 39 | Mia — Amazona de Thessor | free | terra | aliados | Ficha nova |
| 40 | Jaret — Veterano de Wendor | free | agua | aliados | Ficha nova |
| 41 | Mikael — Calculista de Zylvaron | elite | luz, digital | digitais | Ficha nova |
| 42 | Isabella — Furor de Erendale | free | luz | viloes | Ficha nova |
| 43 | Tira — Estrategista de Valetis | free | agua | aliados | Ficha nova |
| 44 | Kawa — O Guerreiro Traído | evento | ar | lendas | Retrato oficial em `Tribo_Xakaxi_1450/Kawa.png`. Falta ficha padrão |
| 45 | Tawira — O Herdeiro | evento | terra, agua | lendas | Retrato oficial em `Tribo_Xakaxi_1450/Tawira.png`. Falta ficha padrão |
| 46 | Iara — A Curandeira | evento | agua, terra | lendas | Ficha nova |
| 47 | Garra Negra — Entidade | evento | trevas | viloes | Ficha nova |
| 48 | Ferro Vivo — Construto | elite | terra | digitais | Ficha nova |
| 49 | Kimura — O Espelho | elite | luz | aliados | Ficha nova |
| 50 | Doru — Trovão do Continente | elite | luz | aliados | Ficha nova |
| 51 | Sena — Vento Livre | free | ar | aliados | Ficha nova |
| 52 | Mako — Das Profundezas | elite | agua | aliados | Ficha nova |
| 53 | Kei — Sombra Dupla | elite | trevas | viloes | Ficha nova |
| 54 | Brenda — Furacão | free | fogo, ar | aliados | Ficha nova |
| 55 | Tairo — Mestre do Solo | elite | terra | aliados | Ficha nova |
| 56 | Luna — Estrelas Cadentes | elite | luz | aliados | Ficha nova |
| 57 | Rex — Fera Urbana | free | fogo | aliados | Ficha nova |
| 58 | Elara — Dragão Branco | elite | agua, ar | aliados | Ficha nova |
| 59 | Ozzy — Trovão da Rua | free | luz | aliados | Ficha nova |
| 60 | Zeph — Caçador de Bounty | elite | terra | viloes | Ficha nova |
| 61 | Ora — A Vidente | evento | neutro | lendas | Ficha nova |
| 62 | Tank — A Fortaleza | free | terra | aliados | Ficha nova |
| 63 | Asha — Feiticeira do Vento | elite | ar | lendas | Ficha nova |
| 64 | Gu — Fantasma de Ferro | elite | trevas, terra | viloes | Ficha nova |
| 65 | Neon — Hacker de Luz | elite | luz, digital | digitais | Ficha nova |
| 66 | Vera — Lama de Guerra | free | terra, agua | aliados | Ficha nova para Lama de Guerra. Há Vera no `Games/Lendas/Personagens/vera.png`, identidade sem confirmação |
| 67 | Sol Dourado — Ardente | elite | fogo, luz | aliados | Ficha nova |
| 68 | Frio Eterno — Glacial | elite | agua | aliados | Ficha nova |
| 69 | Ryu — Relâmpago Oriental | elite | luz, ar | aliados | Ficha nova |
| 70 | Ana — Terra-Mãe | elite | terra | aliados | Ficha nova |
| 71 | Vulcão — Pele de Rocha | elite | fogo, terra | aliados | Ficha nova |
| 72 | Ghost — Camaleão | elite | neutro | viloes | Ficha nova para Camaleão. O retrato homônimo de Lendas pertence a GhostPulse |
| 73 | Berto — O Monstro Calmo | free | terra | aliados | Ficha nova |
| 74 | Yuki — Vento Frio | free | agua, ar | aliados | Ficha nova |
| 75 | Cris — Trovão Urbano | free | luz | aliados | Ficha nova |
| 76 | Ferro Espiral — Engenheiro | elite | terra | aliados | Ficha nova |
| 77 | Dom — O Profeta da Arena | elite | luz | lendas | Ficha nova |
| 78 | Mari — Capoeira de Fogo | free | fogo | aliados | Ficha nova |
| 79 | Sam — Oráculo de Dados | evento | digital | digitais | Ficha nova |
| 80 | Toru — Samurai Digital | elite | luz, terra | digitais | Ficha nova |
| 81 | Bea — Sussurro da Arena | elite | ar | aliados | Ficha nova |
| 82 | Kal — Armadura Viva | elite | terra | aliados | Ficha nova |
| 83 | Pip — Ladrão de Tempo | elite | neutro | viloes | Ficha nova |
| 84 | Zara — Mestre do Veneno | elite | terra | viloes | Ficha nova |
| 85 | Hiro — Escudo Sagrado | elite | luz, terra | aliados | Ficha nova |
| 86 | São — Corredor do Vento | free | ar | aliados | Ficha nova |
| 87 | Vale das Cinzas — Destruição | evento | trevas, fogo | viloes | Ficha nova |
| 88 | Alan — O Campeão | evento | neutro | viloes | Arte parcial em `Alan/Alan17SpriteSheet.png` e `Alan/Alan17.png` |

## Perfis convertidos

| ID novo | ID do orçamento de referência | Atributos fortes (média ≥ 70) | Motivo do perfil |
|---:|---:|---|---|
| 31 | 20 | nivel_xama, poder_mental | O líder protege a tribo com a lança e o modo Guardião |
| 32 | 22 | potencia, agilidade | A guerreira montada ganha força e velocidade na Fúria Xamã |
| 33 | 30 | nivel_xama, fator_caos, poder_elemental, potencia | O rito proibido sacrifica aliados e drena vida |
| 34 | 26 | poder_mental, energia | O SBI e a aposta tática sustentam o aliado inexperiente |
| 35 | 28 | fator_caos, potencia, resistencia | Intimidação e força de grupo, sem Modo Xamã |
| 36 | 7 | potencia, fator_caos | Ofensiva mercenária amplificada conforme o contrato |
| 37 | 14 | poder_elemental, poder_mental | Planejamento preciso e chamas que se propagam |
| 38 | 11 | poder_mental, agilidade | Precisão treinada e mobilidade de dentro da névoa |
| 39 | 12 | protecao, poder_mental | Escudo e potencial ancestral da futura amazona |
| 40 | 17 | resistencia | Machadadas e vigor do Urso do Norte |
| 41 | 15 | poder_mental, protecao | Cálculo de precisão e previsão defensiva por terminal |
| 42 | 6 | agilidade, fator_caos | Fúria, velocidade e imagens múltiplas |
| 43 | 24 | poder_mental, protecao | Estratégia e barreiras de fios de gelo |
| 44 | 18 | potencia, protecao | Lança e escudo do guerreiro que resiste ao rito |
| 45 | 29 | nivel_xama, poder_mental | Arqueiro montado, atento e capaz de canalizar a tribo |
| 46 | 29 | nivel_xama, poder_mental | Ervas curativas e sabedoria ancestral |
| 47 | 30 | nivel_xama, fator_caos, poder_elemental, potencia | Apaga a luz e fica intangível com forma sombria |
| 48 | 13 | resistencia, protecao | Metal vivo sem fadiga, defesa e cálculo |
| 49 | 3 | protecao, poder_mental, agilidade | Reflete ataques e depende do repertório do adversário |
| 50 | 21 | poder_elemental | Lança de trovão e guarda disciplinada |
| 51 | 1 | agilidade, poder_elemental | Mobilidade nômade e furacão corporal |
| 52 | 10 | poder_elemental, poder_mental | Controle da água e paciência de pescador |
| 53 | 8 | agilidade | Engano e deslocamento com dois corpos |
| 54 | 23 | fator_caos, poder_elemental | Redemoinho de fogo e imprevisibilidade |
| 55 | 5 | poder_elemental | Abalos e golpes pesados com pouca velocidade |
| 56 | 14 | poder_elemental, poder_mental | Cálculo orbital e rajadas de longa distância |
| 57 | 19 | potencia | Força de rua e sobrevivência movidas a instinto |
| 58 | 15 | agilidade, poder_elemental | Coreografia veloz e gelo de leque |
| 59 | 2 | potencia, poder_elemental | Explosão elétrica por volume e pouca estratégia |
| 60 | 13 | poder_mental, protecao | Controle de campo magnético e disciplina de caçador |
| 61 | 20 | nivel_xama, poder_mental | Antecipação psíquica e visão ancestral |
| 62 | 27 | protecao, resistencia | Fortaleza imóvel que absorve ataques |
| 63 | 8 | poder_mental | Condução xamânica e confusão psíquica |
| 64 | 21 | agilidade | Corte furtivo que atravessa defesas |
| 65 | 10 | poder_elemental, poder_mental | Projeções de luz e domínio do sistema |
| 66 | 28 | resistencia, fator_caos, energia | Fôlego de triatleta e lama que prende |
| 67 | 3 | poder_elemental, potencia, poder_mental | Explosão e absorção solar com exposição defensiva |
| 68 | 15 | poder_elemental, poder_mental | Congelamento passivo e autocontrole |
| 69 | 9 | agilidade, potencia, poder_mental | Reposicionamento instantâneo e luta curta |
| 70 | 14 | poder_elemental, energia | Vinha e arena que ganham força com o tempo |
| 71 | 4 | poder_elemental, resistencia, potencia | Corpo vulcânico resistente e ofensiva de magma |
| 72 | 21 | fator_caos | Multiplicação ilusória e identidade variável |
| 73 | 25 | potencia, resistencia, energia | Força represada, reação tardia e vigor |
| 74 | 7 | poder_elemental, agilidade | Nevasca de leque, baixa visibilidade e movimento |
| 75 | 1 | poder_elemental, energia | Bastão improvisado e corrente persistente |
| 76 | 13 | poder_mental, protecao | Engenharia de precisão e contenção por espiral |
| 77 | 5 | poder_mental | Profecia e ataque à confiança do oponente |
| 78 | 6 | agilidade, poder_elemental | Mobilidade da ginga e integração com fogo |
| 79 | 18 | poder_mental, fator_caos | Acesso a dados e exposição que quebra estratégias |
| 80 | 10 | agilidade, potencia | Cortes rápidos e descargas conduzidas pela lâmina |
| 81 | 8 | poder_elemental | Flauta, vibração e efeito psicológico |
| 82 | 3 | protecao, resistencia, energia | Corpo protegido pela liga metálica em simbiose |
| 83 | 14 | fator_caos, poder_mental | Um retrocesso decisivo por batalha |
| 84 | 15 | poder_mental, resistencia | Persistência e planejamento com veneno gradual |
| 85 | 13 | protecao, resistencia | Bastião de aliados com ofensiva limitada |
| 86 | 26 | agilidade, energia | Velocidade e fôlego de maratonista |
| 87 | 22 | fator_caos, poder_elemental | Apagamento e ofensiva de fogo negro |
| 88 | 18 | potencia, agilidade | Rival dominante com arma e modo desconhecidos |

## Métricas antes e depois

A soma por carta e o ponto médio por atributo são médias do grupo. O total agrega os pontos médios de todos os atributos do tier.

| Recorte | Tier | Cartas | Total dos pontos médios | Soma média por carta | Ponto médio por atributo | Largura média |
|---|---|---:|---:|---:|---:|---:|
| Base | free | 15 | 7143,5 | 476,23 | 52,91 | 22,35 |
| Base | elite | 10 | 4929 | 492,90 | 54,77 | 23,18 |
| Base | evento | 5 | 2590 | 518,00 | 57,56 | 23,24 |
| Expansão | free | 19 | 9135 | 480,79 | 53,42 | 23,75 |
| Expansão | elite | 28 | 13983,5 | 499,41 | 55,49 | 20,79 |
| Expansão | evento | 11 | 5657,5 | 514,32 | 57,15 | 22,23 |
| Base + expansão | free | 34 | 16278,5 | 478,78 | 53,20 | 23,13 |
| Base + expansão | elite | 38 | 18912,5 | 497,70 | 55,30 | 21,42 |
| Base + expansão | evento | 16 | 8247,5 | 515,47 | 57,27 | 22,55 |

## Saída do validador do catálogo anual (IDs 31–88)

O bloco abaixo é a execução registrada antes da inclusão do RETCON. O comando atual também valida as cartas do livro.

```sh
nice -n 19 node scripts/supertrunfo-balanco.mjs
```

As linhas de limites mostram o menor `min` e o maior `max` de cada atributo. As linhas de fortes mostram a contagem por ID. O processo devolve código 1 se uma carta violar o formato ou o orçamento.

```text
Atributo forte: ponto médio ≥ 70. Largura: max − min.

Base (30 cartas)
free | n=15 | Σ médios=7143.5 | soma/carta=476.23 [437–517.5] | ponto médio/atributo=52.91 | largura média=22.35
  Limites por atributo: potencia=2–98 · agilidade=28–99 · resistencia=19–96 · protecao=3–91 · poder_elemental=6–94 · poder_mental=15–94 · nivel_xama=3–54 · fator_caos=17–99 · energia=13–95
  Fortes por ID: 1=2 2=2 6=2 7=2 11=2 12=2 16=1 17=1 19=1 23=2 24=2 25=3 26=2 27=2 28=3
elite | n=10 | Σ médios=4929 | soma/carta=492.90 [467.5–520.5] | ponto médio/atributo=54.77 | largura média=23.18
  Limites por atributo: potencia=47–84 · agilidade=5–99 · resistencia=3–98 · protecao=5–86 · poder_elemental=45–99 · poder_mental=7–87 · nivel_xama=21–57 · fator_caos=17–96 · energia=10–97
  Fortes por ID: 3=3 4=3 5=1 8=1 9=3 10=2 13=2 14=2 15=2 21=1
evento | n=5 | Σ médios=2590 | soma/carta=518.00 [477.5–556.5] | ponto médio/atributo=57.56 | largura média=23.24
  Limites por atributo: potencia=15–96 · agilidade=4–81 · resistencia=42–78 · protecao=25–77 · poder_elemental=46–93 · poder_mental=43–87 · nivel_xama=34–98 · fator_caos=20–98 · energia=5–90
  Fortes por ID: 18=2 20=2 22=2 29=2 30=4

Expansão (58 cartas)
free | n=19 | Σ médios=9135 | soma/carta=480.79 [450–517.5] | ponto médio/atributo=53.42 | largura média=23.75
  Limites por atributo: potencia=3–99 · agilidade=15–99 · resistencia=24–92 · protecao=3–95 · poder_elemental=23–98 · poder_mental=7–94 · nivel_xama=2–66 · fator_caos=15–96 · energia=23–96
  Fortes por ID: 34=2 35=3 36=2 38=2 39=2 40=1 42=2 43=2 51=2 54=2 57=1 59=2 62=2 66=3 73=3 74=2 75=2 78=2 86=2
elite | n=28 | Σ médios=13983.5 | soma/carta=499.41 [467.5–520.5] | ponto médio/atributo=55.49 | largura média=20.79
  Limites por atributo: potencia=33–96 · agilidade=6–99 · resistencia=5–92 · protecao=3–87 · poder_elemental=41–99 · poder_mental=24–97 · nivel_xama=17–73 · fator_caos=5–98 · energia=31–90
  Fortes por ID: 37=2 41=2 48=2 49=3 50=1 52=2 53=1 55=1 56=2 58=2 60=2 63=1 64=1 65=2 67=3 68=2 69=3 70=2 71=3 72=1 76=2 77=1 80=2 81=1 82=3 83=2 84=2 85=2
evento | n=11 | Σ médios=5657.5 | soma/carta=514.32 [477.5–556.5] | ponto médio/atributo=57.15 | largura média=22.23
  Limites por atributo: potencia=11–93 · agilidade=5–86 · resistencia=40–81 · protecao=4–82 · poder_elemental=34–96 · poder_mental=33–90 · nivel_xama=21–98 · fator_caos=4–98 · energia=21–82
  Fortes por ID: 31=2 32=2 33=4 44=2 45=2 46=2 47=4 61=2 79=2 87=2 88=2

Base + expansão (88 cartas)
free | n=34 | Σ médios=16278.5 | soma/carta=478.78 [437–517.5] | ponto médio/atributo=53.20 | largura média=23.13
  Limites por atributo: potencia=2–99 · agilidade=15–99 · resistencia=19–96 · protecao=3–95 · poder_elemental=6–98 · poder_mental=7–94 · nivel_xama=2–66 · fator_caos=15–99 · energia=13–96
  Fortes por ID: 1=2 2=2 6=2 7=2 11=2 12=2 16=1 17=1 19=1 23=2 24=2 25=3 26=2 27=2 28=3 34=2 35=3 36=2 38=2 39=2 40=1 42=2 43=2 51=2 54=2 57=1 59=2 62=2 66=3 73=3 74=2 75=2 78=2 86=2
elite | n=38 | Σ médios=18912.5 | soma/carta=497.70 [467.5–520.5] | ponto médio/atributo=55.30 | largura média=21.42
  Limites por atributo: potencia=33–96 · agilidade=5–99 · resistencia=3–98 · protecao=3–87 · poder_elemental=41–99 · poder_mental=7–97 · nivel_xama=17–73 · fator_caos=5–98 · energia=10–97
  Fortes por ID: 3=3 4=3 5=1 8=1 9=3 10=2 13=2 14=2 15=2 21=1 37=2 41=2 48=2 49=3 50=1 52=2 53=1 55=1 56=2 58=2 60=2 63=1 64=1 65=2 67=3 68=2 69=3 70=2 71=3 72=1 76=2 77=1 80=2 81=1 82=3 83=2 84=2 85=2
evento | n=16 | Σ médios=8247.5 | soma/carta=515.47 [477.5–556.5] | ponto médio/atributo=57.27 | largura média=22.55
  Limites por atributo: potencia=11–96 · agilidade=4–86 · resistencia=40–81 · protecao=4–82 · poder_elemental=34–96 · poder_mental=33–90 · nivel_xama=21–98 · fator_caos=4–98 · energia=5–90
  Fortes por ID: 18=2 20=2 22=2 29=2 30=4 31=2 32=2 33=4 44=2 45=2 46=2 47=4 61=2 79=2 87=2 88=2

APROVADO: 58 cartas dentro do orçamento do tier.
```


## Do livro RETCON

Fonte: `../DOCS/Lutas de Ilusão - A ilusão (RETCON).txt`, capítulos 1–14. A saga “O Início!” aparece dentro do capítulo 14. O ID de origem aponta para o capítulo e pode se repetir. O ID numérico identifica a carta.

Selecionei personagens com ação própria, figuras com função narrativa e variantes com comportamento de jogo reconhecível. Os três avatares de treino representam poderes específicos, separados das roupas da banda. Shuntaro ganha a variação defensiva com serra. O Pajé do rito representa o momento do selamento, anterior ao guardião da carta #20. O grupo de Brock ocupa uma carta coletiva distinta do líder. Elementos como neutro, digital e o par luz/trevas são escolhas de adaptação visual onde o texto descreve função, tecnologia ou manifestação. Nos perfis de civis e animais, as faixas altas representam aptidões relativas de jogo.

Mantive em reserva Jaqueline e Naturista (passagens breves no cap. 5) e Kalo, Koda e Teresa (cotidiano tribal no cap. 14), com pouca ação individual para definir um perfil. A tela de comando e o terno branco de David Kronos (cap. 4) ficaram como referência de cena para o personagem #22. O retorno ancestral de Kim já está coberto pelas cartas #29 e #30. As vestimentas da escola e do palco continuam representadas nas cartas da banda.

Os caminhos desta tabela partem de `../Artes/Personagens/`. O [inventário revisado de fichas](#fichas-o-que-existe-e-o-que-falta) indica o que falta para completar cada referência.

| ID | Nome | Quem é, cena e citação | Tier | Elementos | Molde | Ficha | Orçamento base e pontos fortes |
|---:|---|---|---|---|---|---|---|
| 89 | Capangas de Brock — Os Quatro | Randy, Tony, Mike e Rock, em carta de grupo para o cerco na escola e no complexo abandonado — cap. 2, “Randy, Tony, Mike e Rock” | free | neutro | viloes | Arte contextual em Inimigos/Brock/CapangasBrockSheet.png, com nomes diferentes | #1 · fator_caos, potencia |
| 90 | Chen Liu — Monitores Neurais | A supervisora acompanha a atividade neural durante a manifestação primordial — cap. 4, “Todos os monitores neurais estão em sobrecarga” | elite | digital | digitais | Nova ficha individual. Há referência coletiva em Secundarios/EquipeYohu.png | #10 · poder_mental, protecao |
| 91 | Martinez — Comando de Marelia | O gerente de operações coordena o isolamento de códigos na central de Marelia — cap. 4, “Equipe Beta, isolem os códigos suspeitos” | elite | digital | digitais | Nova ficha individual. Há referência coletiva em Secundarios/EquipeYohu.png | #13 · poder_mental, protecao |
| 92 | Professora Romancista | A professora reúne o trio no trabalho sobre Bravara e dá espaço para Nina se integrar — cap. 5, “trabalho sobre o Iluminismo no país de Bravara” | free | neutro | aliados | Secundarios/ProfessoraRomancistaSheet.png | #2 · poder_mental, protecao |
| 93 | Kim — Xakixi Xamã | O avatar estreante manifesta a machadinha personalizada e converte a arma em machado duplo — cap. 9, “Xakixi, Xamã!” | elite | fogo | banda | Kim/KimAvatarLDISheet.png e Kim/XakaxiMachadoDuploSheet.png | #3 · potencia, agilidade, nivel_xama |
| 94 | Jack — Vitória Finals | O avatar de Jack levita e fragmenta pedras em três etapas. A preparação expõe sua guarda — cap. 9, “Third move, Vitória Finals!” | elite | terra | banda | Jack/JackAvatarLDISheet.png | #4 · potencia, poder_elemental, nivel_xama |
| 95 | Nina — Angel Luminus Blade | Nina energiza os segmentos da Angel em pleno salto e amplia o alcance do golpe — cap. 9, “Angel Luminus Blade!” | elite | luz | banda | Nina/NinaAvatarLDISheet.png | #9 · poder_elemental, agilidade, potencia |
| 96 | Nina — Cerco no Parque | Nina improvisa no primeiro confronto de rua do trio. A leitura do terreno e a mobilidade definem este perfil físico — cap. 12, “Ela observou bem o terreno” | free | neutro | banda | Nova ficha da cena. Há base em Nina/NinaCasualSheet.png | #25 · agilidade, poder_mental, fator_caos |
| 97 | Shuntaro — Rei Xamã | A serra no braço intercepta Xakixi e volta após ser lançada. A arma consome muita energia — cap. 14, “Rei Xamã!” | elite | agua | aliados | Nova ficha da forma com serra. Há base em Inimigos/Shuntaro/ShuntaroSheet.png | #14 · protecao, potencia |
| 98 | Kiara — Líder da Caçada | A guerreira coordena a caça a animais grandes e perigosos com precisão coletiva — cap. 14, “uma jovem guerreira, liderava o grupo de caça” | elite | neutro | lendas | Ficha nova | #15 · poder_mental, agilidade |
| 99 | Rudá — Visão e Audição Ampliadas | A caçadora usa tecnologia Xakaxi para ampliar a percepção em campo — cap. 14, “óculos que ampliaram seus sentidos de visão e audição” | elite | neutro | lendas | Ficha nova | #10 · poder_mental, agilidade |
| 100 | Juma — Coleta Robotizada | O ancião lidera a coleta e usa aparelhos para colher na floresta — cap. 14, “aparelhos robotizados para obter mais desempenho” | free | neutro | lendas | Ficha nova | #6 · poder_mental, energia |
| 101 | Guará — Vigia do Cacique | O lobo acompanha Xakaxi na vigília do alto da montanha — cap. 14, “seu lobo Guará, fiel companheiro” | free | neutro | lendas | Ficha nova | #7 · poder_mental, agilidade |
| 102 | Nhan — Cavalo de Nara | A montaria de Nara cruza as planícies e a leva de volta ao templo após o rito de Powa — cap. 14, “seu majestoso cavalo, Nhan” | free | neutro | lendas | Ficha nova | #11 · agilidade, energia |
| 103 | Deuses Elementais — Voz do Templo | As divindades respondem juntas ao Pajé no templo. Luz e escuridão marcam a manifestação — cap. 14, “em uma voz unificada e imponente” | evento | luz, trevas | lendas | Ficha nova | #18 · poder_elemental, nivel_xama |
| 104 | Pajé Yawanari — Rito do Selamento | O Pajé de 1450 sustenta o canto do selo até cair. É o momento que antecede sua existência como guardião intangível — cap. 14, “círculo de pedras sagradas” | evento | luz, trevas | lendas | PajeYwari/PajeYwariSheetTribal.png como ficha base | #20 · nivel_xama, protecao |
| 105 | Arkani — Voz ao Pé do Ouvido | O interlocutor imaginário do Pajé ganha voz no fim da saga. Sua aparência e sua natureza ficam em aberto — cap. 14, “Arkani, seu amigo imaginário” | evento | neutro | lendas | Ficha nova | #22 · fator_caos, poder_mental |

Foram adicionadas **17 cartas** (6 free, 8 elite e 3 evento). A expansão completa tem 75 cartas e o conjunto com a base tem 105. Cada carta do livro redistribui as nove faixas completas de uma carta original do mesmo tier. A coluna de orçamento indica a referência verificável.

### Validação com as cartas do RETCON

```text
Atributo forte: ponto médio ≥ 70. Largura: max − min.

Base (30 cartas)
free | n=15 | Σ médios=7143.5 | soma/carta=476.23 [437–517.5] | ponto médio/atributo=52.91 | largura média=22.35
  Limites por atributo: potencia=2–98 · agilidade=28–99 · resistencia=19–96 · protecao=3–91 · poder_elemental=6–94 · poder_mental=15–94 · nivel_xama=3–54 · fator_caos=17–99 · energia=13–95
  Fortes por ID: 1=2 2=2 6=2 7=2 11=2 12=2 16=1 17=1 19=1 23=2 24=2 25=3 26=2 27=2 28=3
elite | n=10 | Σ médios=4929 | soma/carta=492.90 [467.5–520.5] | ponto médio/atributo=54.77 | largura média=23.18
  Limites por atributo: potencia=47–84 · agilidade=5–99 · resistencia=3–98 · protecao=5–86 · poder_elemental=45–99 · poder_mental=7–87 · nivel_xama=21–57 · fator_caos=17–96 · energia=10–97
  Fortes por ID: 3=3 4=3 5=1 8=1 9=3 10=2 13=2 14=2 15=2 21=1
evento | n=5 | Σ médios=2590 | soma/carta=518.00 [477.5–556.5] | ponto médio/atributo=57.56 | largura média=23.24
  Limites por atributo: potencia=15–96 · agilidade=4–81 · resistencia=42–78 · protecao=25–77 · poder_elemental=46–93 · poder_mental=43–87 · nivel_xama=34–98 · fator_caos=20–98 · energia=5–90
  Fortes por ID: 18=2 20=2 22=2 29=2 30=4

Expansão (75 cartas)
free | n=25 | Σ médios=12039.5 | soma/carta=481.58 [450–517.5] | ponto médio/atributo=53.51 | largura média=24.13
  Limites por atributo: potencia=3–99 · agilidade=15–99 · resistencia=24–92 · protecao=3–95 · poder_elemental=15–98 · poder_mental=7–99 · nivel_xama=2–66 · fator_caos=3–98 · energia=15–96
  Fortes por ID: 34=2 35=3 36=2 38=2 39=2 40=1 42=2 43=2 51=2 54=2 57=1 59=2 62=2 66=3 73=3 74=2 75=2 78=2 86=2 89=2 92=2 96=3 100=2 101=2 102=2
elite | n=36 | Σ médios=17934 | soma/carta=498.17 [467.5–520.5] | ponto médio/atributo=55.35 | largura média=21.20
  Limites por atributo: potencia=17–99 · agilidade=6–99 · resistencia=5–92 · protecao=3–92 · poder_elemental=21–99 · poder_mental=24–97 · nivel_xama=7–90 · fator_caos=5–98 · energia=10–90
  Fortes por ID: 37=2 41=2 48=2 49=3 50=1 52=2 53=1 55=1 56=2 58=2 60=2 63=1 64=1 65=2 67=3 68=2 69=3 70=2 71=3 72=1 76=2 77=1 80=2 81=1 82=3 83=2 84=2 85=2 90=2 91=2 93=3 94=3 95=3 97=2 98=2 99=2
evento | n=14 | Σ médios=7188 | soma/carta=513.43 [477.5–556.5] | ponto médio/atributo=57.05 | largura média=21.73
  Limites por atributo: potencia=4–93 · agilidade=5–86 · resistencia=34–81 · protecao=4–90 · poder_elemental=34–96 · poder_mental=33–90 · nivel_xama=21–98 · fator_caos=4–98 · energia=21–82
  Fortes por ID: 31=2 32=2 33=4 44=2 45=2 46=2 47=4 61=2 79=2 87=2 88=2 103=2 104=2 105=2

Base + expansão (105 cartas)
free | n=40 | Σ médios=19183 | soma/carta=479.57 [437–517.5] | ponto médio/atributo=53.29 | largura média=23.46
  Limites por atributo: potencia=2–99 · agilidade=15–99 · resistencia=19–96 · protecao=3–95 · poder_elemental=6–98 · poder_mental=7–99 · nivel_xama=2–66 · fator_caos=3–99 · energia=13–96
  Fortes por ID: 1=2 2=2 6=2 7=2 11=2 12=2 16=1 17=1 19=1 23=2 24=2 25=3 26=2 27=2 28=3 34=2 35=3 36=2 38=2 39=2 40=1 42=2 43=2 51=2 54=2 57=1 59=2 62=2 66=3 73=3 74=2 75=2 78=2 86=2 89=2 92=2 96=3 100=2 101=2 102=2
elite | n=46 | Σ médios=22863 | soma/carta=497.02 [467.5–520.5] | ponto médio/atributo=55.22 | largura média=21.63
  Limites por atributo: potencia=17–99 · agilidade=5–99 · resistencia=3–98 · protecao=3–92 · poder_elemental=21–99 · poder_mental=7–97 · nivel_xama=7–90 · fator_caos=5–98 · energia=10–97
  Fortes por ID: 3=3 4=3 5=1 8=1 9=3 10=2 13=2 14=2 15=2 21=1 37=2 41=2 48=2 49=3 50=1 52=2 53=1 55=1 56=2 58=2 60=2 63=1 64=1 65=2 67=3 68=2 69=3 70=2 71=3 72=1 76=2 77=1 80=2 81=1 82=3 83=2 84=2 85=2 90=2 91=2 93=3 94=3 95=3 97=2 98=2 99=2
evento | n=19 | Σ médios=9778 | soma/carta=514.63 [477.5–556.5] | ponto médio/atributo=57.18 | largura média=22.13
  Limites por atributo: potencia=4–96 · agilidade=4–86 · resistencia=34–81 · protecao=4–90 · poder_elemental=34–96 · poder_mental=33–90 · nivel_xama=21–98 · fator_caos=4–98 · energia=5–90
  Fortes por ID: 18=2 20=2 22=2 29=2 30=4 31=2 32=2 33=4 44=2 45=2 46=2 47=4 61=2 79=2 87=2 88=2 103=2 104=2 105=2

APROVADO: 75 cartas dentro do orçamento do tier.
```

## Canônico × Legends

**Canônico (`canon`)** é a linha principal do RETCON, dos capítulos principais e dos contos que o catálogo do Farol marca com `canon: true` e exibe como “Canônico”. **Legends (`legends`)** cobre personagens e versões sem aparição comprovada nessas fontes. A marca se aplica à identidade ou à versão mostrada pela carta. Os números de jogo e as habilidades do catálogo podem ser adaptações. [Contos do Farol](../../../src/data/historias/contos.json) · [Selo no site](../../../src/components/Farol/Farol.jsx) · [Guia do WEB SHARD](../../WEBSHARD/LDI_GUIA_DE_PRODUCAO.md).

O Superconcerto entra pelo **visual** da sequência musical no capítulo 08 do WEB SHARD principal. O show de boteco usa um figurino de produção distinto, sem cena equivalente identificada. Void fica em Legends pelo status explícito no guia do WEB SHARD.

**59 Canônicas e 46 Legends**. A classificação das 30 cartas iniciais está registrada nesta tabela. As 75 cartas da expansão também têm o campo `linha`.

| ID | Carta | Linha | Evidência narrativa |
|---:|---|---|---|
| 1 | Kim Escola | canon | RETCON cap. 1, Kim veste o uniforme adaptado antes de sair. |
| 2 | Kim Casual | canon | RETCON cap. 2, Kim troca o uniforme pela roupa que leva na mochila. |
| 3 | Kim Ensaio | canon | [linha principal, cap. 10](../../../src/data/historias/lutas-de-ilusao/pt/capitulo-10.md), Kim toca a guitarra na garagem. |
| 4 | Kim Show | legends | Show de boteco do figurino do jogo, sem cena correspondente nas fontes narrativas consultadas. |
| 5 | Kim Superconcerto | canon | WEBSHARD MAIN 08, pp. 11–31, “A banda de ilusão”, Kim aparece com guitarra azul e figurino escuro. Visualização da música no ensaio de garagem do [linha principal, cap. 10](../../../src/data/historias/lutas-de-ilusao/pt/capitulo-10.md). |
| 6 | Jack Escola | canon | RETCON cap. 1, Jack acompanha Kim à escola. |
| 7 | Jack Casual | canon | RETCON cap. 1, Jack espera Kim de jaqueta verde militar e jeans. |
| 8 | Jack Ensaio | canon | [linha principal, cap. 10](../../../src/data/historias/lutas-de-ilusao/pt/capitulo-10.md), Jack toca bateria e conduz o ensaio. |
| 9 | Jack Show | legends | Show de boteco do figurino do jogo, sem cena correspondente. O palco narrativo do conto 05 tem outra função. |
| 10 | Jack Superconcerto | canon | WEBSHARD MAIN 08, pp. 11–31, “A banda de ilusão”, Jack aparece de vermelho na bateria. Visualização da música no ensaio de garagem do [linha principal, cap. 10](../../../src/data/historias/lutas-de-ilusao/pt/capitulo-10.md). |
| 11 | Nina Escola | canon | RETCON cap. 1–2, Nina se apresenta como aluna nova e participa da aula. |
| 12 | Nina Casual | canon | RETCON cap. 11–12, Nina sai com o trio fora da escola e enfrenta o grupo de Roxy. |
| 13 | Nina Ensaio | canon | [linha principal, cap. 10](../../../src/data/historias/lutas-de-ilusao/pt/capitulo-10.md), Nina toca baixo na primeira sessão com o trio. |
| 14 | Nina Show | legends | Show de boteco do figurino do jogo, sem cena correspondente nas fontes narrativas consultadas. |
| 15 | Nina Superconcerto | canon | WEBSHARD MAIN 08, pp. 11–31, “A banda de ilusão”, Nina aparece de rosa com o baixo. Visualização da música no ensaio de garagem do [linha principal, cap. 10](../../../src/data/historias/lutas-de-ilusao/pt/capitulo-10.md). |
| 16 | Thunderbolt | canon | RETCON cap. 3, o Narrador anuncia o Raio Celeste como Thunderbolt. |
| 17 | Shuntaro | canon | RETCON cap. 13–14, desafia Kim e luta com os ioiôs. |
| 18 | Lenna | legends | Identidade Lenna do catálogo e arte de Lenna Brown. Aparição narrativa sem confirmação nas fontes consultadas. |
| 19 | Nexus Phantasm | canon | RETCON cap. 3, o Narrador apresenta a luta com microfone-osso. O glossário identifica o narrador mestre como Nexus Phantasm. |
| 20 | Pajé Yawanari | canon | RETCON cap. 4, o guardião se apresenta como Pajé Yawanari e desperta o poder de Kim. |
| 21 | VoidHunter_X | legends | O Sonho de Ilusão, WEB SHARD 01, é introdução fora da linha principal. O guia de produção marca Void fora do cânone oficial. O adversário do sonho no RETCON cap. 1 tem a armadura elétrica associada a Thunderbolt. |
| 22 | David Kronos | canon | RETCON cap. 4, na ilha privada, acompanha a descoberta do Sangue Primordial. |
| 23 | Helena | canon | RETCON cap. 7, relata a Kim como se tornou sua mãe. |
| 24 | Osvaldo | canon | RETCON cap. 1, o porteiro espera o duo no portão da escola. |
| 25 | Brock | canon | RETCON cap. 2, Brock se apresenta com seus quatro capangas. |
| 26 | Walter | canon | RETCON cap. 8, Walter confronta Kim pelo incidente com Samuel. |
| 27 | A Máquina | canon | RETCON cap. 1–2, o professor A Máquina ministra a aula de matemática. |
| 28 | IA NeoGuide | canon | RETCON cap. 3, a IA NeoGuide cadastra e cria o avatar de Kim. |
| 29 | Kim Ancestral | canon | RETCON cap. 4, depois do encontro com o Pajé, Kim volta à arena com cabelos branco-prateados, antes da forma final. |
| 30 | Kim Primordial | canon | RETCON cap. 4, das ruínas da arena emerge a manifestação Kim Primordial. |
| 31 | Xakaxi — O Grande Cacique | canon | RETCON cap. 14, o cacique propõe proteger e esconder o poder sagrado. |
| 32 | Nara — A Guerreira | canon | RETCON cap. 14, Nara organiza as defesas e cavalga em Nhan. |
| 33 | Powa — O Corrompido | canon | RETCON cap. 14, Powa executa o rito proibido e suga a energia dos seguidores. |
| 34 | Ryan — O Grato | canon | [Sonata de uma Briga, cap. 1](../../../src/data/historias/contos/01/pt/01.md), Ryan narra a rotina em casa. No RETCON cap. 8, ele entrega o SBI. |
| 35 | Samuel — O Valentão | canon | RETCON cap. 6, Samuel intimida Ryan. No cap. 8, Walter o identifica pelo nome. |
| 36 | Roxy — A Mercenária | canon | RETCON cap. 11–12, Roxy é contratada para fotografar a surra e enfrenta Kim no parque. |
| 37 | Sarah — Estrategista de Arenia | canon | RETCON cap. 4, Sarah pausa o vídeo da luta em Arenia e pensa em estratégias. |
| 38 | Alex — Precisão de Draymoor | canon | RETCON cap. 4, Alex assiste ao vídeo no flat de Draymoor. |
| 39 | Mia — Amazona de Thessor | canon | RETCON cap. 4, Mia desenha Kim em papiro e se imagina como amazona. A carta adapta essa aspiração. |
| 40 | Jaret — Veterano de Wendor | canon | RETCON cap. 4, Jaret assiste à luta em Wendor e reconsidera a aposentadoria. |
| 41 | Mikael — Calculista de Zylvaron | canon | RETCON cap. 4, Mikael interrompe a apresentação em Zylvaron para ver o vídeo. |
| 42 | Isabella — Furor de Erendale | canon | RETCON cap. 4, Isabella vê a luta em Erendale e visualiza a revanche. |
| 43 | Tira — Estrategista de Valetis | canon | RETCON cap. 4, Tira avalia os movimentos de Kim na cozinha em Valetis. |
| 44 | Kawa — O Guerreiro Traído | canon | RETCON cap. 14, Kawa suplica que Powa pare o rito. |
| 45 | Tawira — O Herdeiro | canon | RETCON cap. 14, Tawira acompanha Nara na cavalaria. |
| 46 | Iara — A Curandeira | canon | RETCON cap. 14, Iara aparece como mulher respeitada por seus conhecimentos em medicina. |
| 47 | Garra Negra — Entidade | legends | Catálogo anual. A frase sobre a escuridão, na linha principal cap. 6, é dita por Kim Primordial. Ela não identifica uma aparição de Garra Negra. |
| 48 | Ferro Vivo — Construto | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 49 | Kimura — O Espelho | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 50 | Doru — Trovão do Continente | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 51 | Sena — Vento Livre | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 52 | Mako — Das Profundezas | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 53 | Kei — Sombra Dupla | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 54 | Brenda — Furacão | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 55 | Tairo — Mestre do Solo | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 56 | Luna — Estrelas Cadentes | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 57 | Rex — Fera Urbana | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 58 | Elara — Dragão Branco | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 59 | Ozzy — Trovão da Rua | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 60 | Zeph — Caçador de Bounty | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 61 | Ora — A Vidente | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 62 | Tank — A Fortaleza | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 63 | Asha — Feiticeira do Vento | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 64 | Gu — Fantasma de Ferro | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 65 | Neon — Hacker de Luz | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 66 | Vera — Lama de Guerra | legends | Catálogo anual. A Vera de Lendas é homônima de vínculo não confirmado com Lama de Guerra. |
| 67 | Sol Dourado — Ardente | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 68 | Frio Eterno — Glacial | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 69 | Ryu — Relâmpago Oriental | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 70 | Ana — Terra-Mãe | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 71 | Vulcão — Pele de Rocha | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 72 | Ghost — Camaleão | legends | Catálogo anual. O Ghost de Lendas é GhostPulse. Vínculo com Camaleão sem confirmação. |
| 73 | Berto — O Monstro Calmo | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 74 | Yuki — Vento Frio | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 75 | Cris — Trovão Urbano | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 76 | Ferro Espiral — Engenheiro | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 77 | Dom — O Profeta da Arena | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 78 | Mari — Capoeira de Fogo | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 79 | Sam — Oráculo de Dados | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 80 | Toru — Samurai Digital | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 81 | Bea — Sussurro da Arena | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 82 | Kal — Armadura Viva | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 83 | Pip — Ladrão de Tempo | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 84 | Zara — Mestre do Veneno | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 85 | Hiro — Escudo Sagrado | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 86 | São — Corredor do Vento | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 87 | Vale das Cinzas — Destruição | legends | Catálogo anual. Sem aparição inequívoca da identidade ou variante no RETCON, na linha principal ou nos contos canônicos consultados. |
| 88 | Alan — O Campeão | canon | [Alan, o Campeão, cap. 1](../../../src/data/historias/contos/02/pt/01.md), Alan se apresenta como o Campeão. O RETCON cap. 12 também o identifica como o rival do duo. |
| 89 | Capangas de Brock — Os Quatro | canon | RETCON cap. 2, “Randy, Tony, Mike e Rock”. |
| 90 | Chen Liu — Monitores Neurais | canon | RETCON cap. 4, “Todos os monitores neurais estão em sobrecarga”. |
| 91 | Martinez — Comando de Marelia | canon | RETCON cap. 4, “Equipe Beta, isolem os códigos suspeitos”. |
| 92 | Professora Romancista | canon | RETCON cap. 5, “trabalho sobre o Iluminismo no país de Bravara”. |
| 93 | Kim — Xakixi Xamã | canon | RETCON cap. 9, “Xakixi, Xamã!”. |
| 94 | Jack — Vitória Finals | canon | RETCON cap. 9, “Third move, Vitória Finals!”. |
| 95 | Nina — Angel Luminus Blade | canon | RETCON cap. 9, “Angel Luminus Blade!”. |
| 96 | Nina — Cerco no Parque | canon | RETCON cap. 12, “Ela observou bem o terreno”. |
| 97 | Shuntaro — Rei Xamã | canon | RETCON cap. 14, “Rei Xamã!”. |
| 98 | Kiara — Líder da Caçada | canon | RETCON cap. 14, “uma jovem guerreira, liderava o grupo de caça”. |
| 99 | Rudá — Visão e Audição Ampliadas | canon | RETCON cap. 14, “óculos que ampliaram seus sentidos de visão e audição”. |
| 100 | Juma — Coleta Robotizada | canon | RETCON cap. 14, “aparelhos robotizados para obter mais desempenho”. |
| 101 | Guará — Vigia do Cacique | canon | RETCON cap. 14, “seu lobo Guará, fiel companheiro”. |
| 102 | Nhan — Cavalo de Nara | canon | RETCON cap. 14, “seu majestoso cavalo, Nhan”. |
| 103 | Deuses Elementais — Voz do Templo | canon | RETCON cap. 14, “em uma voz unificada e imponente”. |
| 104 | Pajé Yawanari — Rito do Selamento | canon | RETCON cap. 14, “círculo de pedras sagradas”. |
| 105 | Arkani — Voz ao Pé do Ouvido | canon | RETCON cap. 14, “Arkani, seu amigo imaginário”. |

## Fichas: o que existe e o que falta

**Ficha padrão completa** reúne frente, costas, perfil e pelo menos três expressões distinguíveis numa única folha. **Parcial** inclui retrato, vistas sem expressões, material em folhas separadas ou arte de grupo atribuível. **Nada confirmado** indica ausência de arte atribuível com segurança. Quando há arte contextual, a coluna registra o caminho e a dúvida de identificação. Os prefixos `P/` e `D/` apontam para `../Artes/Personagens/` e `../Drive_2026-12-10/Lutas de Ilusão/`, respectivamente, a partir da raiz do repositório. A inspeção visual incluiu as folhas locais e as imagens numeradas do Drive em `REFERENCIAS SHEETS` e nas seis pastas de conteúdo indicadas. Os retratos de jogo em `../Artes/Games/` servem como arte de carta e não entram como ficha padrão.

**88 entradas de produção** cobrem os 105 IDs. São **4 completas, 21 parciais e 63 sem arte confirmada**. Faltam **84 fichas padrão**. Figurinos e poderes do mesmo personagem compartilham uma entrada. Powa e o corpo moderno de David têm visuais próprios, os quatro capangas nomeados contam individualmente e os Deuses Elementais contam como a manifestação coletiva da carta. A contagem é por identidade visual representada, com complementos de variante indicados à parte.

| IDs | Personagem ou figura | Ficha padrão | Referência conferida | O que existe ou falta |
|---|---|---|---|---|
| 1, 2, 3, 4, 5, 29, 30, 93 | Kim | Completa | `P/Kim/KimEscolarUniformeSheet.png` · `P/Kim/KimCasualBoneSheet.png` · `P/Kim/KimAvatarLDISheet.png` · `P/Kim/Show/KimShowSheet.png` · `P/Kim/Primordial/KimAncestralSheet.png` · `P/Kim/Primordial/KimPrimordialSheet.png` · `D/REFERENCIAS SHEETS/Generated Image May 29, 2026 - 12_31AM.png` | Escola, casual de boné, avatar e show grande têm folha completa. As duas formas primordiais têm vistas e precisam de expressões próprias se forem padronizadas por versão. |
| 6, 7, 8, 9, 10, 94 | Jack | Completa | `P/Jack/JackEscolarUniformeSheet.png` · `P/Jack/JackCasualNovaSheet.png` · `P/Jack/JackAvatarLDISheet.png` · `P/Jack/Show/JackShowSheet.png` · `D/CONTEUDO/No BG/Jack_Batera_01.png` | Escola, casual, avatar e show grande têm folha completa. Ensaio e show pequeno usam referências de roupa e bateria. |
| 11, 12, 13, 14, 15, 95, 96 | Nina | Completa | `P/Nina/NinaCasualNovaSheet.png` · `P/Nina/NinaAvatarLDISheet.png` · `P/Nina/Show/NinaShowSheet.png` · `P/Nina/NinaEscolarBaseSheet.png` · `P/Nina/NinaExpressionSheet.png` · `P/Nina/Show/NinaBaixoSheet_ShowPequeno.png` · `D/CONTEUDO/No BG/Nina_no_bg_rock.png` | Casual, avatar e show grande têm folha completa. Escola tem vistas e expressões em folhas separadas. Ensaio, show pequeno e cerco usam arte parcial ou a base casual. |
| 16 | Thunderbolt | Parcial | `P/Inimigos/ThunderBolt/ThunderBoltSheet_Azul.png` · `D/CONTEUDO/Inimigos/Thunder Bolt.png` · `D/CONTEUDO/Inimigos/Bruno - Thunderbolt.png` | Vistas da armadura e retrato civil. |
| 17, 97 | Shuntaro | Parcial | `P/Inimigos/Shuntaro/ShuntaroSheet.png` · `D/CONTEUDO/Inimigos/Shuntaro.png` | Giros do avatar e retrato. A serra do Rei Xamã ainda precisa de referência própria. |
| 18 | Lenna | Parcial | `P/Lenna/LennaSheet_4Vistas.png` · `D/CONTEUDO/Personagens Base/Lenna Brown Final Color.jpg` | Vistas da roupa de rua e retrato. Os arquivos de referência de palco têm nomes de artistas. |
| 19 | Nexus Phantasm | Parcial | `P/NexusPhaton/NexusPhatonSheet.png` · `D/CONTEUDO/Secundarios/Narrador FInal.png` | Vistas do narrador e ilustração. |
| 20, 104 | Pajé Yawanari | Parcial | `P/PajeYwari/PajeYwariSheetAtual.png` · `P/PajeYwari/PajeYwariSheetTribal.png` · `P/Tribo_Xakaxi_1450/Yawari.png` · `D/CONTEUDO/XAKAXI/Yawari-02.png` · `D/CONTEUDO/No BG/Yawari-Modern.png` | Vistas e retratos de épocas diferentes, sem as três expressões na mesma folha. |
| 21 | VoidHunter_X | Parcial | `P/Inimigos/Void/VoidBaseSheet.png` · `P/Inimigos/Void/VoidV2CromadoSheet.png` · `D/REFERENCIAS SHEETS/Inimigos Sheets/Generated Image May 29, 2026 - 9_03PM.png` | Vistas da armadura. A presença de arte não altera a linha narrativa. |
| 22 | David Kronos | Parcial | `P/Inimigos/DavidKronos/DavidKronosSheet.png` · `D/CONTEUDO/Inimigos/David-02.png` | Vistas do corpo moderno e retrato. |
| 23 | Helena | Parcial | `P/Helena/HelenaDeCasaSheet.png` · `P/Helena/HelenaArrumadaSheet.png` · `D/REFERENCIAS SHEETS/Generated Image May 29, 2026 - 7_22PM (1).png` | Vistas e expressões em folhas separadas. |
| 24 | Osvaldo | Parcial | `P/Osvaldo/OsvaldoSheet.png` · `D/CONTEUDO/Secundarios/Oswaldo.png` · `D/REFERENCIAS SHEETS/Generated Image May 29, 2026 - 11_06PM.png` | Vistas, retrato e expressões em arquivos separados. |
| 25 | Brock | Parcial | `P/Inimigos/Brock/BrockSheet.png` · `D/REFERENCIAS SHEETS/Generated Image May 29, 2026 - 11_23PM.png` | Vistas e expressões em arquivos separados. |
| 26 | Walter | Parcial | `P/Inimigos/Walter/WalterSheet.png` | Vistas sem expressões. |
| 27 | A Máquina | Parcial | `P/Inimigos/AMaquina/AMaquinaSheet_Terno.png` · `D/CONTEUDO/Secundarios/Pedro - A Maquina.png` | Vistas e ilustração na sala de aula. |
| 28 | IA NeoGuide | Parcial | `P/NeoGuide/NeoGuideSheet.png` · `P/NeoGuide/NeoGuideSheet_Var_B.png` | Vistas sem três expressões na mesma folha. |
| 31 | Xakaxi | Parcial | `P/Tribo_Xakaxi_1450/Xakaxi.png` · `D/CONTEUDO/XAKAXI/Xakaxi.png` | Retrato oficial de 1450, confirmado no inventário da tribo. |
| 32 | Nara | Parcial | `P/Tribo_Xakaxi_1450/Nara.png` · `D/CONTEUDO/XAKAXI/Nara.png` | Retrato oficial de 1450, confirmado no inventário da tribo. |
| 33 | Powa | Parcial | `P/Tribo_Xakaxi_1450/Powa.png` · `D/CONTEUDO/XAKAXI/Powa.png` | Retrato oficial de 1450, confirmado no inventário da tribo. |
| 34 | Ryan | Parcial | `P/Ryan/ryan.png` | Retrato. |
| 35 | Samuel | Parcial | `P/Secundarios/TurmaSamuelSheet.png` | Arte do grupo escolar, sem ficha individual rotulada. |
| 36 | Roxy | Nada confirmado | — | — |
| 37 | Sarah | Nada confirmado | — | — |
| 38 | Alex | Nada confirmado | — | — |
| 39 | Mia | Nada confirmado | — | — |
| 40 | Jaret | Nada confirmado | — | — |
| 41 | Mikael | Nada confirmado | — | — |
| 42 | Isabella | Nada confirmado | — | — |
| 43 | Tira | Nada confirmado | — | — |
| 44 | Kawa | Parcial | `P/Tribo_Xakaxi_1450/Kawa.png` · `D/CONTEUDO/XAKAXI/Kawa.png` | Retrato oficial de 1450, confirmado no inventário da tribo. |
| 45 | Tawira | Parcial | `P/Tribo_Xakaxi_1450/Tawira.png` · `D/CONTEUDO/XAKAXI/Tawira.png` | Retrato oficial de 1450, confirmado no inventário da tribo. |
| 46 | Iara | Nada confirmado | — | — |
| 47 | Garra Negra | Nada confirmado | — | — |
| 48 | Ferro Vivo | Nada confirmado | — | — |
| 49 | Kimura | Nada confirmado | — | — |
| 50 | Doru | Nada confirmado | — | — |
| 51 | Sena | Nada confirmado | — | — |
| 52 | Mako | Nada confirmado | — | — |
| 53 | Kei | Nada confirmado | — | — |
| 54 | Brenda | Nada confirmado | — | — |
| 55 | Tairo | Nada confirmado | — | — |
| 56 | Luna | Nada confirmado | — | — |
| 57 | Rex | Nada confirmado | — | — |
| 58 | Elara | Nada confirmado | — | — |
| 59 | Ozzy | Nada confirmado | — | — |
| 60 | Zeph | Nada confirmado | — | — |
| 61 | Ora | Nada confirmado | — | — |
| 62 | Tank | Nada confirmado | — | — |
| 63 | Asha | Nada confirmado | — | — |
| 64 | Gu | Nada confirmado | — | — |
| 65 | Neon | Nada confirmado | — | — |
| 66 | Vera — Lama de Guerra | Nada confirmado | — | Vera de Lendas é referência homônima sem vínculo confirmado. |
| 67 | Sol Dourado | Nada confirmado | — | — |
| 68 | Frio Eterno | Nada confirmado | — | — |
| 69 | Ryu | Nada confirmado | — | — |
| 70 | Ana | Nada confirmado | — | — |
| 71 | Vulcão | Nada confirmado | — | — |
| 72 | Ghost — Camaleão | Nada confirmado | — | O material de Lendas é de GhostPulse. |
| 73 | Berto | Nada confirmado | — | — |
| 74 | Yuki | Nada confirmado | — | — |
| 75 | Cris | Nada confirmado | — | — |
| 76 | Ferro Espiral | Nada confirmado | — | — |
| 77 | Dom | Nada confirmado | — | — |
| 78 | Mari | Nada confirmado | — | — |
| 79 | Sam | Nada confirmado | — | — |
| 80 | Toru | Nada confirmado | — | — |
| 81 | Bea | Nada confirmado | — | — |
| 82 | Kal | Nada confirmado | — | — |
| 83 | Pip | Nada confirmado | — | — |
| 84 | Zara | Nada confirmado | — | — |
| 85 | Hiro | Nada confirmado | — | — |
| 86 | São | Nada confirmado | — | — |
| 87 | Vale das Cinzas | Nada confirmado | — | — |
| 88 | Alan | Parcial | `P/Alan/Alan17.png` · `P/Alan/Alan17SpriteSheet.png` | Retrato e folha de poses sem três expressões. |
| 89 | Randy | Nada confirmado | `P/Inimigos/Brock/CapangasBrockSheet.png` | Referência contextual. A folha rotula Jason, Michael, Anderson e André. A equivalência individual está em aberto. |
| 89 | Tony | Nada confirmado | `P/Inimigos/Brock/CapangasBrockSheet.png` | Referência contextual. A folha rotula Jason, Michael, Anderson e André. A equivalência individual está em aberto. |
| 89 | Mike | Nada confirmado | `P/Inimigos/Brock/CapangasBrockSheet.png` | Referência contextual. A folha rotula Jason, Michael, Anderson e André. A equivalência individual está em aberto. |
| 89 | Rock | Nada confirmado | `P/Inimigos/Brock/CapangasBrockSheet.png` | Referência contextual. A folha rotula Jason, Michael, Anderson e André. A equivalência individual está em aberto. |
| 90 | Chen Liu | Nada confirmado | `P/Secundarios/EquipeYohu.png` | Referência coletiva sem identificação individual. |
| 91 | Martinez | Nada confirmado | `P/Secundarios/EquipeYohu.png` | Referência coletiva sem identificação individual. |
| 92 | Professora Romancista | Completa | `P/Secundarios/ProfessoraRomancistaSheet.png` | Frente, costas, perfil e três expressões na mesma folha. |
| 98 | Kiara | Nada confirmado | — | — |
| 99 | Rudá | Nada confirmado | — | — |
| 100 | Juma | Nada confirmado | — | — |
| 101 | Guará | Nada confirmado | — | — |
| 102 | Nhan | Nada confirmado | — | — |
| 103 | Deuses Elementais | Nada confirmado | — | — |
| 105 | Arkani | Nada confirmado | — | — |
