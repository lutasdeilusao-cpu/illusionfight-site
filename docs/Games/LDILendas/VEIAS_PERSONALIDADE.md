# Lendas do LDI — personalidade das Veias (proposta para aprovar)

Ponto de conferência 3 do `PLANO_REDESIGN.md`. Nada disto está no jogo ainda: é o desenho para você aprovar, cortar ou trocar antes de eu escrever cenas e gerar arte.

**Problema de hoje:** as 5 Veias saem da Encruzilhada e vão todas para a mesma cena (`1.3`). A Veia só muda 58 linhas de texto e abre 9 portas. Quem joga com o Faro e depois com o Caô vê praticamente o mesmo jogo.

**Decisão do Isaias (03/12/2026):** os 5 minigames antigos (peças deslizantes, decodificador, rota de câmeras, Simon, cabos) **saem do Lendas**. Eles foram feitos antes do jogo, como treino de React e CSS, e foram reaproveitados. No lugar entram **vários jogos por Veia**, todos novos, de alta qualidade e exclusivos do Lendas, com arte do ChatGPT de fundo transparente de verdade (cenário + objetos recortados) e recursos de jogo do React (arrastar, física simples, som, câmera, partículas). Onde este documento diz "refeito" (fios, Simon), leia **trocado por um jogo novo**.

**Ideia central:** cada Veia é um **jeito de jogar**, não só um jeito de ler. Ela tem:
1. um **lugar seu** em Marelia/LDI, que só ela frequenta e onde volta várias vezes;
2. **vários jogos próprios** (o primeiro listado é o principal, e cada ato traz pelo menos um), com o peso do point & click do Faro e mecânicas que só fazem sentido para ela;
3. **desafios menores** no mesmo espírito, também jogos novos, espalhados nos atos;
4. um **jeito próprio de resolver os desafios do tronco** (todo mundo passa pela invasão, mas cada Veia entra de um jeito);
5. uma **cadeia de itens e trocas** própria, ligada à economia;
6. **gente própria**: um mentor e um rival que só aparecem para ela;
7. um **final próprio** no Ato IV.

---

## 1. As cinco Veias

### Fio Solto — Código ("o LDI é feito de costura, e costura se desfaz")
- **Quem é:** enxerga o mundo como código; mexe no que os outros só usam. Ansioso, curioso, quebra antes de perguntar.
- **Lugar:** o **Ferro-Velho de Dados**, lixão de assets apagados embaixo da Praça Morta: avatares sem textura, prédios pela metade.
- **Mentor / rival:** Seu Byte, um NPC esquecido que nunca foi deletado / Patch, um garoto que vende exploit.
- **Jogo-assinatura — "Descosturar a página":** o Fio Solto vê a página do quadrinho como código. A página trava (porta fechada, vigia no caminho) e ele **mexe nos quadros**: troca a ordem, puxa um quadro para fora, cola o objeto de um quadro em outro, e a cena se reescreve. Exemplo: arrastar a chave do quadro 2 para o quadro 4, onde está a porta. Só existe no Lendas porque o jogo é um gibi.
- **Desafios menores:** religar a rede de um prédio arrastando conexões entre aparelhos desenhados, achar a linha corrompida num terminal, desviar de um rastreador que sobe pela página.
- **No tronco:** na **invasão** (3.4) apaga as câmeras por alguns segundos; no **portão** (1.3c) abre puxando o fio.
- **Itens:** cartão de acesso clonado, fragmento de código, chave mestra corrompida (funciona uma vez).
- **Final:** reescreve o próprio NULL_ENTITY por dentro, e paga com a própria conta do LDI.

### Lona — Arena ("o golpe começa no quadril de quem vai bater")
- **Quem é:** pensa com o corpo; respeita quem aguenta pancada; honra, ritmo, suor.
- **Lugar:** a **Academia do Mestre Pé-de-Cabra**, ringue de lona rasgada num galpão do Mercado de Baixo.
- **Mentor / rival:** o Mestre, ex-campeão que perdeu a conta no LDI / StormByte_91 (vira rival de verdade, com arco próprio).
- **Jogo-assinatura — "Perseguição nos telhados":** correr atrás de alguém (ou fugir) pelos telhados de Marelia em quadros que passam no ritmo da música: tocar no tempo para pular a laje, rolar no chão, esquivar do varal. Errar o tempo = cair um andar e perder terreno. É a mesma mão da luta rítmica, mas em movimento.
- **Desafios menores:** "ler o golpe" (câmera lenta, o adversário mostra três sinais e só um é verdade); aguentar o treino (segurar o tempo certo); quebrar uma porta no ombro, no ritmo.
- **No tronco:** na **invasão** apaga o vigia na mão (rápido e barulhento, ele vê mais depois); na **Kaeda** (2.1c) segura o braço dela.
- **Itens:** faixa do Mestre (protege uma vez), luva remendada, cinturão de bairro (abre respeito com gangues).
- **Final:** enfrenta o NULL_ENTITY no ringue, na frente de todo o LDI ao vivo.

### Faro — Investigação ("o detalhe que ninguém viu é o único que importa")
- **Quem é:** observador, desconfiado, paciente; anota tudo; fala pouco e pergunta certo.
- **Lugar:** o **Cartório Fantasma**, prédio do MDI onde ficam as contas apagadas, com corredores de gaveta.
- **Mentor / rival:** a Delegada Aposentada, que joga para esquecer / o Vigia (o usuário 47), que vira alvo pessoal.
- **Jogo-assinatura — "Investigar o cômodo" (o exemplo do Isaias):** a cena é uma ilustração grande, cheia de detalhe. Os objetos que importam são clicáveis: sapato molhado, quadro torto, gaveta riscada, horário na tela. Cada um dá uma pista. Depois vem o **quadro de pistas**: ligar duas pistas com um fio vermelho gera uma dedução, e a dedução vira escolha nova na história. Pista errada ligada = pista falsa, que leva a um caminho pior.
- **Desafios menores:** comparar dois quadros e achar a diferença (alguém mexeu na cena); seguir pegadas num mapa; ler um log e achar o horário que não bate.
- **No tronco:** na **invasão** já sabe a ronda dos vigias (o cone de visão aparece antes); no **dia 9** reconhece quem mente na praça.
- **Itens:** lupa, foto rasgada (a outra metade está com alguém), crachá do vigia.
- **Final:** prova tudo e entrega o Engenheiro na Justiça do MDR, que é lenta e talvez não baste.

### Caô — Crime e lábia ("todo mundo quer alguma coisa; descobre o quê")
- **Quem é:** malandro, simpático, sempre devendo um favor e cobrando outro; vive de rolo.
- **Lugar:** a **Feira do Rolo**, mercado clandestino atrás da Praça Morta que muda de lugar toda noite.
- **Mentor / rival:** Dona Celeste, agiota e rainha da feira / o Mascate do chapéu, que passa a perna em todo mundo, inclusive em você.
- **Jogo-assinatura — "O Rolo" (troca e lábia):** você tem uma noite na feira e começa com pouco. Compra barato numa barraca, leva e troca mais caro em outra, descobre quem precisa do quê e fecha o rolo que abre a próxima cena. Na hora de fechar vem o **duelo de lábia**: a pessoa reage a cada frase (a cara dela muda) e você tem pouco tempo para escolher a próxima. Errar sobe o preço ou queima o contato.
- **Desafios menores:** pechinchar, blefar num jogo de cartas de rua, convencer um porteiro, dever e pagar (a Dona Celeste cobra com juros).
- **No tronco:** na **invasão** entra pela porta da frente com uma conversa e um uniforme; no **dia 9** paga a rodada certa e sai com mais.
- **Itens:** quase todos os itens do jogo passam pelas mãos dele; carrega a caderneta de dívidas (quem te deve, quem você deve).
- **Final:** vende o Engenheiro para quem paga mais e sai rico; ou, se for leal à Kaeda, dá o golpe no próprio leilão.

### Estática — Sintonia ("por trás do sistema tem gente que ninguém escuta")
- **Quem é:** estranha, sensível, ouve demais; dorme pouco; conversa com o que ninguém vê.
- **Lugar:** a **Torre da Rádio Morta**, antena velha no alto do morro, onde os ecos do LDI chegam como chiado.
- **Mentor / rival:** a Voz da Madrugada, locutora que morreu e ficou no ar / NULL_ENTITY, que também escuta e sabe que você escuta.
- **Jogo-assinatura — "Sintonizar o eco" (jogo de som):** girar o dial (analógico, setas ou dedo) até o chiado virar voz. Duas antenas no mapa de Marelia permitem **triangular** de onde a voz vem, e é para lá que a história vai. Funciona de fone, com o som dizendo "mais perto" e "mais longe"; para quem joga sem som, o chiado também aparece em ondas na tela.
- **Desafios menores:** repetir a melodia de um eco tocando as válvulas da torre; separar duas vozes misturadas; ficar em silêncio para não ser ouvida.
- **No tronco:** na **invasão** ouve os passos e espera a hora (o tempo de câmera aparece em som); no **4.1** fala com quem está preso dentro do NULL_ENTITY.
- **Itens:** rádio de pilha, fita cassete com uma voz, válvula queimada (troca na feira por uma nova).
- **Final:** liberta os ecos presos no NULL_ENTITY; o LDI inteiro ouve, e o seu nome vira lenda de rádio.

---

## 2. Marcos comuns (e nada mais em comum)

**Regra (Isaias, 03/12/2026): cada Veia é praticamente um jogo à parte; o jogo não pode ser previsível para quem já zerou com outra Veia.** O começo (quarto, NeoGuide, queda, Encruzilhada) é igual para todos. Depois da Encruzilhada mudam até a **personalidade do protagonista** e os **objetivos**. Não existe tronco de cenas compartilhadas: só **marcos da história** são comuns (a queda, conhecer a Kaeda, descobrir o Engenheiro, o confronto com NULL_ENTITY), e cada Veia chega a eles por cenas, lugares, horários e jeitos próprios. A tabela abaixo mostra como o mesmo marco vira coisa diferente em cada Veia; não é a mesma cena com texto trocado.

### Marco → como cada Veia vive

| Momento | Desafio do tronco | Fio Solto | Lona | Faro | Caô | Estática |
|---|---|---|---|---|---|---|
| Ato I · Praça Morta | **Sair da praça** (portão) | puxa o fio | pula o muro (ritmo) | acha a fresta | convence o porteiro | ouve onde o muro é oco |
| Ato I · Prazo (3 dias) | **Juntar 300 de grana** para o ranked kill | crédito achado no sistema | luta de rua por prêmio | acha a carteira perdida e o dono paga | rolo na feira | conserta rádio por grana |
| Ato II · Kaeda | **Provar valor** para a Organização | mostra um furo do MDI | apanha e levanta | conta o que reparou nela | faz ela rir e devolve o que tirou dela | repete o que o eco disse dela |
| Ato III · dias 8–12 | **Coleta** (missão própria, §3) | | | | | |
| Ato III · O Vigia | **Invasão** (stealth com mapa de cima, igual para todos, com uma vantagem por Veia) | apaga câmeras | apaga vigia | vê a ronda | entra pela frente | ouve os passos |
| Ato IV · 72 horas | **O confronto** | final próprio (§1) | | | | |

**Entrega** (desafio novo do tronco, Ato III): levar a prova de moto pelas ruas de Marelia até a Kaeda antes de o sinal cair; atalhos e becos no mapa. Quem tem o item certo (moto emprestada pelo Caô, rota limpa do Faro...) ganha vantagem.

---

## 3. Missão própria de cada Veia no Ato III (cadeia de idas e voltas)

| Veia | Cadeia (comprar → levar → trocar → voltar) |
|---|---|
| Fio Solto | Patch vende um exploit pela metade → a outra metade está no Ferro-Velho → montar no Descosturar → Seu Byte só destrava se você trouxer o backup do avatar que ele perdeu (está com o Mascate) → exploit completo abre a porta do 4.1 por dentro |
| Lona | Recuperar o cinturão do Mestre, empenhado na Feira → juntar grana em 3 lutas de rua → StormByte quer revanche antes de deixar você passar → com o cinturão, a gangue do Mercado te dá passagem para a Arena Leste |
| Faro | A foto rasgada: a outra metade está com a Delegada → ela só troca pela fita que está na Torre (lugar da Estática; o Faro precisa do rádio da feira para achar) → foto inteira = o rosto do Engenheiro → abre o final da exposição sem a prova financeira |
| Caô | Dona Celeste cobra a dívida → você não tem → o Rolo: 3 trocas na feira até virar a peça que ela quer → ela paga com o nome de quem financia o Engenheiro → abre o "café" do 4.1c sem precisar das duas pistas |
| Estática | A Voz da Madrugada pede a válvula da torre → válvula nova só na feira, cara → troca a fita cassete (que você achou num quadro antes) → com a válvula a torre alcança o NULL_ENTITY → abre o final de libertar os ecos |

## 4. Economia (pedido do Isaias, 03/12)
- **Grana** já existe no bolso. Entra por luta, rolo, trabalho no MDR (3.2_trabalho vira trabalho de verdade, um minigame curto) e pelo jeito próprio de cada Veia (tabela do tronco).
- **Vendedores fixos** que se revisitam: o Mascate (Praça), a Feira do Rolo (muda o estoque a cada dia), a lanchonete do Mercado de Baixo (poção = marmita/energético), o contato da Kaeda no Abrigo.
- **Itens** no save (`flags.itens`), com arte no bolso. Uma escolha pode **pedir** (`requer.item`), **gastar** (`gasta`) ou **dar** (`da`). Item de outra Veia pode aparecer, mas só a dona da Veia sabe usar direito, e o resto pode trocar na feira.
- **Preço muda por Veia:** o Caô paga 30% menos na feira; a Lona ganha mais em luta; o Fio Solto acha crédito; o Faro acha coisa perdida; a Estática conserta.

## 5. Produção (custo e arte)
- **Por Veia:** ~5–7 cenas novas no Ato I (o lugar, o mentor e a habilidade), ~4–6 no Ato III (a cadeia) e 2–3 no final. Somando as 5 Veias: ~60–80 cenas novas, mais ~15 do tronco (entrega, invasão nova, prazo).
- **Arte:** quadros das cenas novas (~1–2 por cena) e, para os jogos-assinatura, uma ilustração grande mais os objetos recortados (point & click), as tiras de telhado (Lona), o mapa de som (Estática) e a feira com barracas (Caô). Estimativa: 150–220 imagens no ChatGPT pelo Chrome 9222, sempre com a ficha do personagem anexada. Artes/Personagens novos (Seu Byte, Patch, Mestre Pé-de-Cabra, Delegada, Dona Celeste, Voz da Madrugada) ganham **folha de personagem primeiro**, que você aprova, e depois entram nos quadros.
- **Custo:** zero em dinheiro; tempo de máquina ~4–6 h, em lotes, em segundo plano.
- **Ordem:** uma Veia inteira primeiro (sugiro o **Faro**, por causa do seu exemplo), jogável do começo ao fim, para você sentir. Depois as outras quatro no mesmo molde.

## 6. Perguntas para você
1. Os jogos principais de cada Veia (Descosturar, Telhados, Investigar o cômodo, Rolo, Sintonizar) estão no caminho? Algum você troca? Os menores viram jogos completos também.
2. Artes/Personagens novos (mentor e rival por Veia): pode criar, ou prefere usar só o elenco de hoje?
3. Começo pelo Faro inteiro e te mostro jogável?
