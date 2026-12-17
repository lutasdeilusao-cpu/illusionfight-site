# LDI Gangues — Cutscenes (plano + lições do final)

> Documento único das cutscenes do Gangues. Parte 1 = o que aprendemos montando
> o final (é a receita). Parte 2 = o formato novo (quadrinho com motion, em
> camadas). Parte 3 = o plano de cada cutscene. Parte 4 = ordem de produção.
> Lore: o jogo é **10 anos antes de o Alan nascer** — ninguém cita o Alan (§3 do GDD).

---

## Parte 1 — O que aprendemos com o final

Referência viva: `screens/GanguesCutsceneFinal.jsx` + `.css`, rota de teste
`http://localhost:5173/games/ldi-gangues/final` (só em DEV).

### 1.1 Estrutura
- **Página = molde + painéis.** Cada página escolhe um molde (`a`, `b`, `c`, `d`)
  que define posição e corte diagonal (`clip-path`) de cada painel. Os painéis
  entram um a um, e as falas entram depois do painel, uma por toque.
- **Dados separados do componente.** `PAGINAS` lista páginas → painéis → falas
  (`chave`, `tipo`, `pos`). Os textos ficam no i18n (`story.cutscene.<chave>`),
  nunca no JSX.
- **Avanço:** toque, Enter ou Espaço. **Pular** sai na hora. A tela de fim só
  aceita toque depois que tudo entrou (`fimPronto`, 6 s). Antes disso, o toque
  durante o fade fechava a cena (bug do "reinicia antes do end of season").
- **Esconder navbar/rodapé** com `setReaderMode(true)` quando a cena é rota própria.

### 1.2 Arte
- **Tudo é arte do ChatGPT.** Painéis, balões, legenda, onomatopeias e retalhos
  vêm do ChatGPT. O CSS só posiciona.
- **Fundo transparente sempre** pra UI (balão, legenda, onomatopeia, VFX).
  O balão vem com o miolo transparente: `~/ldi_tools/limpa_balao.py` pinta o
  miolo de branco (flood de borda em numpy) e corta o brilho ralo de fora.
- **Uma onomatopeia por idioma** quando ela é palavra (TREC/SNAP…). Nome do
  arquivo: `som-<palavra>.webp`.
- **Balões por voz:** retalho = roxo, morador/véio = âmbar, narração = legenda.
  Balão em cima com cauda pra baixo e balão embaixo com cauda pra cima são **duas
  artes** (`-baixo` / `-cima`), não espelhamento vertical. Espelhar na horizontal
  pode (`-dir`).
- **Geração sequencial** (`gera_chatgpt_cdp.py <saída> <arquivo-de-prompt> <anexos>`):
  o prompt vai em **arquivo**, nunca uma geração por vez e sempre com uma
  referência anexada (painel anterior ou ficha) pra manter o estilo.
- **Ficha de personagem antes de gerar cena:** frente, costas, perfil e 3
  expressões, em fundo branco (ex.: `Artes/Personagens/LDI_Gangues/NPCS/NegoVeioSheet.png`).
  O ChatGPT copia bem o rosto quando recebe a ficha.
- Assets do jogo em `.webp`, carregados por `import.meta.glob` eager.
  **Imagem no JSX (`<img>`), não `background-image` no CSS:** o Vite em dev
  guarda o `url()` quebrado se a imagem ainda não existia.

### 1.3 Texto
- **Fonte oficial:** Barlow Condensed ExtraBold, caixa alta (`'Barlow Condensed LDI'`).
  Não é mais a Anime Ace.
- **Posição por fala.** Cada fala tem ajuste próprio (`.gang-cut__fala--pXX`):
  a cauda aponta pra boca de quem fala e o balão nunca cobre rosto. Conferir
  **com print do celular** (390×844), página por página.
- ES é neutro latino-americano (nada de "chamaco"); "muchacho" serve.

### 1.4 Som e efeito
- **Música do momento** (o final usa "Pior de mim"): volume ~0.55 e fade
  quando a cena sai. Se o navegador bloquear o som, o primeiro toque liga.
- **SFX por fala:** pop do balão por padrão, ou um SFX próprio da fala
  (`SFX = { chave: som }`).
- **VFX como componente sobre a página** (`Tempestade`, modos `tempestade` e
  `chuva`): sprites transparentes animados por framer-motion, com clarão
  (`mix-blend-mode: screen`) e tremida da página. Vale do painel que liga o
  efeito em diante. `prefers-reduced-motion` desliga tudo.
- SFX sintetizados (ffmpeg, `nice`) são só provisórios. Os definitivos vêm do
  ElevenLabs, com a chave dada pelo Isaias.

### 1.5 Tela de fim
- O fundo esmaece. Entram, em sequência, o BG épico (zoom lento), a logo do
  jogo **por idioma**, o texto e a logo do LDI **por idioma**.
- Véu escuro radial atrás das logos, pra leitura.

### 1.6 Bot e testes
- O bot do QA precisa **assistir** a cutscene: clica em `.gang-cut__pagina` até
  ela sair. Toda cutscene nova usa a mesma classe raiz `.gang-cut` pra o bot
  não travar.
- Editar arquivos com o bot rodando dispara HMR e pode deixar a tela preta.
  Nesse caso, reiniciar o bot.
- Antes de dizer "pronto": teste em Playwright 390×844, do começo ao fim.

---

## Parte 2 — O formato novo: quadrinho com motion, em camadas

Continua sendo **quadrinho**: páginas, painéis com corte diagonal, balões,
legendas, onomatopeias. A diferença é que **o painel deixa de ser uma imagem
pronta** e vira uma pilha de camadas:

```
painel
 ├─ fundo      (cenário sem gente)  OU  fundo-recurso de HQ (ver abaixo)
 ├─ personagem(s) PNG transparente, posicionado/escalado/animado
 ├─ efeito     (linhas, retalhos, poeira, chuva, sirene…)
 └─ falas      (balão/legenda/onomatopeia — como no final)
```

**Por que fazer assim:**
- o mesmo personagem entra, sai e muda de pose dentro da mesma cena;
- o mesmo fundo serve pra vários painéis (dois enquadramentos do mesmo beco);
- parallax leve: fundo anda pouco, personagem anda mais. É "câmera" de
  quadrinho, não animação de desenho;
- trocar expressão = trocar só a camada do rosto/busto.

**Fundos-recurso de HQ (sem cenário, gerados uma vez e reaproveitados):**
- linhas de ação/velocidade (horizontais, pra moto);
- linhas de foco/impacto (radiais, pra apresentação de chefe);
- retícula/meio-tom colorido (pra momento emocional);
- fundo chapado com cor da facção + textura (pra close de reação);
- explosão/estrela de impacto (pra golpe);
- quadro preto com legenda (pra tempo/silêncio).

**Movimentos permitidos (framer-motion, só transform/opacity):**
- entra deslizando (de lado/de baixo), com leve overshoot;
- zoom lento no painel (Ken Burns), 1.0 → 1.06;
- parallax em 2–3 profundidades;
- tremida na pancada (a mesma do final);
- troca de pose por corte seco (como trocar de quadro, não tweening).

**O que gerar por personagem:**
1. ficha (3 vistas + 3 expressões), em fundo branco: é a referência;
2. poses de cena em **PNG transparente**, de corpo ou busto, uma por arquivo,
   no ângulo que a página pede;
3. bustos de expressão transparentes pra os closes.

**Pasta:** `assets/arte/cutscenes/<cena>/` com `bg-*.webp`, `char-<quem>-<pose>.webp`,
`fx-*.webp`. Os recursos de HQ reaproveitáveis ficam em `assets/arte/cutscenes/_hq/`.

**Motor:** generalizar o `GanguesCutsceneFinal` num `GanguesCutscene` que recebe
um roteiro em dados (`data/cutscenes/<id>.js`): páginas → painéis → camadas →
falas → sfx/efeito/música. O final vira só mais um roteiro.

---

## Parte 3 — As cutscenes planejadas

Formato de cada uma: **quando dispara · duração · páginas · camadas · som ·
o que gerar**. Todas são puláveis e todas aparecem **uma vez por save**
(revisitáveis no Álbum, se der).

### Padrão de qualidade (vale pra TODAS)
- **Toda cutscene tem um "momento uau":** um splash, um VFX ou uma virada que o
  jogador vai lembrar. Se não tem, não está pronta.
- **Todo painel tem arte própria** (fundo + personagem em camada). Recurso de HQ
  (linhas, retícula) acompanha a arte, nunca substitui.
- **Ritmo:** painel calmo → painel rápido → splash. Alternar plano geral e close.
- **Som em tudo:** música do momento, SFX em cada fala/ação, silêncio de 1 s antes
  do golpe.
- **Personaliza:** usar o nome da gangue do jogador (`{suaGangue}`) e o líder
  dele em camada quando der: o jogador tem que se ver na história.
- **Recompensa:** fechar a cena dando algo (dica, item, entrada no Álbum ou
  carta) quando fizer sentido.
- Curta o bastante pra não cansar (30–90 s), pulável e revisitável no Álbum.

### C1 — Intro: "Marélia, ano 10"
- **Quando:** novo jogo, antes de nomear a gangue. **Momento uau:** o mapa de
  Marélia sendo costurado de roxo na frente do jogador.
- **P1:** ① Plano geral de Marélia à noite (o BG do fim sem a silhueta), zoom lento.
  Legenda: "Marélia. Sete bairros." ② Close de mãos costurando um retalho roxo,
  agulha brilhando. Legenda: "Um dono."
- **P2 (splash):** o mapa dos 7 bairros como um pano; linhas roxas vão sendo
  costuradas uma a uma (VFX linha animada + **SHHK** a cada ponto), e os nomes
  dos bairros acendem em sequência. Na Laje, a silhueta do Retalho, de costas.
- **P3:** três painéis rápidos da vida em cada bairro, todos com um pano roxo
  amarrado: o salve sendo pago, um moleque olhando, um vigia no farol.
  Legenda: "Quem não paga, some."
- **P4:** a Pista de dia. A gangue do jogador (silhuetas) chega com uma mochila.
  O Nego Véio na birosca, close com o sorriso (ficha pronta): "Quer subir, cria?
  Começa por baixo." → corta pra tela de nomear a gangue.
- **Som:** tema do jogo baixo, vento, trovão longe na silhueta.

### C2 — Dois numa moto (1º encontro aleatório)
- **Quando:** 1º encontro (sempre a moto), só na 1ª vez. **Momento uau:** a moto
  atravessando o painel e rasgando a borda.
- **P1:** ① A gangue andando tranquila na Pista (BG rua de dia, camadas).
  ② Close de um retrovisor refletindo a moto ao longe. Som de motor crescendo.
- **P2 (splash):** a moto **sai da borda do painel** (camada por cima da moldura),
  linhas de velocidade, poeira (VFX), **VRUUUM!** (arte por idioma).
- **P3:** ① Freada, a moto atravessada na frente (**SKRRR**). ② Close do Garupa
  com o capacete aberto: "Perdeu, perdeu! Passa a bolsa!" ③ Close do líder do
  jogador, sério. Corte seco pra luta.
- **Gerar (~8):** fichas Piloto e Garupa, moto em 2 poses, BG rua, retrovisor,
  onomatopeias VRUUUM/SKRRR.

### C3 — A Ronda (2º encontro)
- **Quando:** 2º encontro (sempre a polícia), só na 1ª vez. **Momento uau:** a
  tela inteira pulsando vermelho/azul e o PARADO! estourando.
- **P1:** a gangue num beco à noite, um olhando pra trás. Silêncio. Uma luz
  vermelha pinta a parede (VFX sirene começando).
- **P2 (splash):** a viatura entra de frente, faróis estourando, a tela
  pulsando, **PARADO!** gigante.
- **P3:** ① Contra-plongée: Soldado e Cabo, lanterna na cara (feixe animado).
  "Mão na parede! Documento de todo mundo!" ② Close de uma mão do líder
  fechando o punho. Corte pra luta.
- **Gerar (~8):** fichas Soldado e Cabo, viatura, BG beco, lanterna (VFX),
  PARADO! por idioma. **Som:** sirene curta, porta de viatura, rádio chiando.

### C4 — Apresentação de chefe: a origem contada em quadrinho

**Regra:** a origem de cada chefe (GDD §6) é **contada com imagens**, painel por
painel, como uma HQ de verdade. Nada de legenda em cima de fundo genérico: todo
painel tem arte própria, personagem em camada, efeito e som. A legenda só
costura o tempo ("Ano 4.", "Naquela noite…"). Quem conta é a ação.

**Estrutura (4 páginas por chefe, ~60–90 s):**
1. **Hoje:** a gangue do jogador chega ao covil. O chefe ainda não aparece direito.
2. **Flashback I, o começo:** quem ele era antes. O flashback tem tratamento
   próprio: borda de painel serrilhada, paleta dessaturada com uma cor só
   acesa (a cor do bairro) e grão por cima. Música cai pra um tema tenso.
3. **Flashback II, a virada:** o momento em que tomou o bairro. É a página mais
   épica: splash ou painel grande, VFX e onomatopeia.
4. **Volta pro hoje, a entrada:** linhas de foco, o chefe entra em camada com
   zoom, a **placa do nome** (arte por idioma) estoura, close com a fala, tremida
   e corte pra luta.

**Por chefe, gerar:** ficha (3 vistas + 3 expressões) → versão jovem/passado se
o flashback pedir → poses transparentes → BGs (hoje + passado) → objetos-chave
transparentes → placa do nome por idioma → onomatopeias por idioma.

---

#### C4.1 — Carvão (Pista) · "Fumaça"
- **P1 (hoje):** ① BG do galpão escuro, a gangue em silhueta na porta, fumaça
  saindo do chão (VFX fumaça lenta). ② Close de um olho brilhando no escuro, no
  fundo. Fala sem balão-cauda, só voz no escuro: "Demorou."
- **P2 (começo):** ① O galpão no passado, dia: um moleque magro coberto de fuligem
  empilhando carvão, o pai no forno (camadas separadas: pai, moleque, forno com
  brasa animada). ② Detalhe: o moleque andando de olho fechado no meio da fumaça,
  mão na parede. Legenda: "Ele aprendeu a andar no escuro antes de aprender a ler."
- **P3 (virada, Ano 4):** ① Cinco homens do Retalho entrando no galpão, lanterna
  na mão (camadas; lanternas com feixe animado). ② **Splash:** o Carvão puxa a
  alavanca, tudo apaga, só a brasa do forno e cinco feixes de lanterna caindo no
  chão. Onomatopeia **CLAC!** e depois **TUM-TUM-TUM** em sequência (uma por
  toque). Tela preta 1 s. ③ Um homem só sai pela porta, de joelho, sujo de
  fuligem. Legenda: "Saiu um. Pra contar."
- **P4 (entrada):** a fumaça se abre (VFX), o Carvão em camada surge colado na
  câmera com o facão, linhas de foco, placa **CARVÃO**. Fala: "Seis anos que
  ninguém me acha se eu não quiser. Cê me achou porque eu deixei."
- **Som:** brasa crepitando, alavanca, lanterna caindo; tema cai pra só o grave.
- **Gerar (~12):** ficha Carvão, Carvão jovem (moleque), pai carvoeiro, 2 BGs
  galpão (dia/noite), capangas do Retalho (pose com lanterna), homem de joelho,
  Carvão entrada, placa, onomatopeias CLAC/TUM.

#### C4.2 — O Cobrador (Feira) · "O caderno"
- **P1:** a barraca-escritório no meio da feira, à noite, luz de lampião;
  o Cobrador de costas escrevendo. Som da caneta.
- **P2 (começo):** ① A feira de dia, cobradores do Acerto gritando e virando
  barraca. ② Contraste: ele sentado com o caderno aberto, falando baixo com uma
  feirante que chora. Close do caderno: nome, data, juro, **"mãe: Dona Lurdes"**.
- **P3 (virada):** ① Um moleque magro e atento ao lado dele, aprendendo, o
  **jovem Damião** (rosto na sombra, só o pano roxo no pulso). ② Anos depois, o
  mesmo moleque já homem, roxo nas costas, chega com proposta. ③ **Splash:** o
  Cobrador abre o caderno e as páginas voam pela feira inteira (VFX de folhas
  como os retalhos), cada barraca com um nome. Legenda: "A Feira inteira já devia
  a ele. Até quem veio comprar."
- **P4:** fecha o caderno com estrondo (**PÁ!**), entrada com o porrete, placa.
  Fala: "Eu ensinei o Retalho a cobrar. Acha mesmo que cê tá fora do meu caderno?"
- **Gerar (~12):** ficha Cobrador, Damião jovem (sem rosto), Damião adulto (sombra),
  feirante, cobradores, BG feira dia/noite, caderno aberto (objeto), folhas (VFX).

#### C4.3 — Fura-Bucho (Baixada) · "A folga"
- **P1:** a entrada da Baixada, o velho grogue dormindo no caixote, garrafa no
  chão. O café da Dona Cida fumegando (o gatilho da cena jogável).
- **P2 (começo, Ano 1):** ① O Velho do Valão em pé, imponente, e atrás dele o
  Fura-Bucho jovem e forte de guarda-costas. ② Noite de chuva: o valão cheio, um
  chinelo boiando. Legenda: "Na única noite de folga em vinte anos."
- **P3 (virada):** ① Os três tenentes (Sangria, Gelo, Sobra) apontando arma uns
  pros outros, uma criança no meio. ② **Splash:** ele chega por trás, molhado,
  e o espeto atravessa a cena (linhas de impacto, **FSHK!**). ③ Os três abaixando
  a arma. Legenda: "Ninguém mais levantou arma perto de criança na Baixada."
- **P4:** ele abre um olho (close), se levanta pesado (camada sobe com tremida),
  placa. Fala: "Tô de vigia desde que o Velho caiu. Cê é o primeiro que me acorda
  com cara de quem empurraria."
- **Som:** chuva, valão correndo, sino de bicicleta distante.
- **Gerar (~12):** ficha Fura-Bucho (velho) + jovem, Velho do Valão, 3 tenentes,
  criança, BG valão chuva, BG entrada Baixada, chinelo (objeto), chuva (VFX).

#### C4.4 — Ferrugem (Vila) · "O último andar"
- **P1:** contra-plongée dos dez prédios. Lá em cima, uma janela acesa e uma
  silhueta olhando pra baixo. Barulho de chave.
- **P2 (começo):** ① O zelador de macacão abrindo caixa de luz, o cinto cheio de
  chaves (**objeto em destaque**). ② Ele mostra uma planta dos prédios pros
  homens do Bonde: "Por aqui eles não sobem."
- **P3 (virada, Ano 6, a guerra):** ① Escada em diagonal, ele cortando um cano
  e a água descendo em cascata nos invasores. ② **Splash vertical:** a escada
  desabando, poeira (VFX), **KRAAASH!** ③ Um ano depois: ele sentado no último
  degrau, sem munição, o Retalho (silhueta roxa) subindo com a mão aberta.
  Legenda: "A munição acabou. A vontade, não."
- **P4:** as chaves balançando em close (**CLINK**), entrada no corredor do 10º
  andar com o taco, placa. Fala: "Dez andar. Eu subo isso todo dia desde a
  guerra. Cê subiu uma vez e já tá sem ar."
- **Gerar (~12):** ficha Ferrugem (+ versão zelador), Bonde, BG prédios, BG
  escada, cinto de chaves (objeto), água/poeira (VFX), silhueta Retalho.

#### C4.5 — Zefa / A Fera (Morro) · "A merendeira"
- **P1:** a creche no alto do Morro, a criançada brincando, ela sentada na porta
  descascando laranja. Ninguém tem medo de ninguém, e é isso que assusta.
- **P2 (começo):** ① Ela de avental servindo merenda pra uma fila de crianças,
  luz quente. ② Os Fogueteiro dando rádio pra um moleque de 10 anos.
- **P3 (virada):** ① **Splash:** ela descendo a escada do Morro, avental ainda
  no corpo, puxando três moleques pela orelha, o morro inteiro olhando das
  janelas (multidão em camada, parallax). ② Homens armados abaixando a cabeça,
  um deles com um flash de memória dele criança comendo da mão dela (painel
  dentro do painel). ③ Ela servindo café pro Retalho na mesinha da creche.
  Legenda: "Nenhuma criança trabalha pra Laje. Ele aceitou."
- **P4:** ela larga a faca da laranja na mesa (**TOC**), levanta, a vara na mão,
  placa **A FERA**. Fala: "Eu criei metade desse morro. A outra metade eu
  enterrei. Senta."
- **Gerar (~12):** ficha Zefa (+ jovem merendeira), crianças, Fogueteiros,
  multidão nas janelas, BG creche/escada, mesinha + café, Retalho sentado.

#### C4.6 — O Contador (Alto do Morro) · "A planilha"
- **P1:** escritório improvisado, luz de monitor velho, a calculadora fazendo
  barulho de fita. Ele de óculos, sem olhar pra cima.
- **P2 (começo, Ano 8):** ① Mesa redonda com **Os Cinco** (cinco silhuetas
  distintas) e ele de pé com um quadro: "1 CAIXA". ② Close das mãos dele
  contando dinheiro em cinco pilhas iguais.
- **P3 (virada):** ① À noite, ele entrega uma pasta pro Retalho num carro
  parado. ② **Splash:** a pasta aberta e cinco fotos voando, cada uma com uma
  marca vermelha (VFX papel). ③ A mesa redonda vazia, cinco cadeiras caídas.
  Legenda: "Os Cinco quiseram ser rei."
- **P4:** a fita da calculadora sai e ele arranca (**TRRRK**), tira os óculos,
  bengala, placa. Fala: "Os Cinco quiseram ser rei. Eu só quis o caixa.
  Adivinha quem ainda tá aqui."
- **Gerar (~12):** ficha Contador, Os Cinco (5 silhuetas), Retalho no carro,
  BG escritório/mesa, pasta + fotos (objetos), fita (VFX).

#### C4.7 — O Retalho (Laje) · "A costura"
O mais épico: prepara o final e **amarra todos os anteriores**.
- **P1:** a Laje sob a tempestade roxa, retalhos voando (o VFX do final), ele
  de costas, costurando um pano.
- **P2 (o mapa):** **Splash de página dupla**: o mapa de Marélia vira um pano
  e cada chefe aparece costurado num pedaço (as camadas dos 6 chefes já
  geradas, reaproveitadas), com linhas roxas ligando todos.
- **P3 (a descostura):** painéis rápidos, um por chefe que o jogador derrubou: a
  linha roxa de cada um **arrebenta** (**SNAP** em cadeia, uma por toque), e o
  pano vai se abrindo.
- **P4:** ele larga a agulha, vira, o facão, placa **O RETALHO**, trovão. Fala:
  "Cada um que cê derrubou fui eu que botei lá. Cê não subiu, cria. Cê veio
  descosturando."
- **Gerar (~10):** ficha Damião/Retalho, pano-mapa (BG), agulha/linha (objetos),
  linhas arrebentando (VFX); o resto é reaproveitado.

### C5 — Artes/Personagens importantes (curtas, 1–2 páginas)
Cada uma com seu momento uau, pequeno mas marcante:
- **Nego Véio / Seu Nato** (1º contato na birosca): ① ele servindo café, a
  fumaça da xícara virando a silhueta do Carvão (VFX fumaça). ② Close, olhar
  sério: conta onde o Carvão se enfia. Recompensa: a dica + a Soqueira de Lata.
  Ficha **já gerada**.
- **Dona Cida:** a xícara de café em close dourado, como item lendário
  (brilho + **TCHAN**). É ela que acorda o Fura-Bucho.
- **Recrutável novo:** quando entra o 1º de cada caminho, um painel de
  "chegada" estilo carta: pose de entrada em camada, linhas de foco, nome em
  placa e a bio curta (§7.1). A carta entra no Álbum.

### C6 — Conquista de bairro
- **Momento uau:** o pano roxo do Retalho daquele bairro **rasga** e a cor da
  gangue do jogador sobe no lugar.
- **P1 (splash):** o bairro visto de cima; o retalho roxo amarrado no poste
  arrebenta (**RAAASH**) e voa; a tag da gangue do jogador é pichada no muro
  (VFX spray).
- Legenda: "A {Bairro} é da {suaGangue}." Recompensa na tela: o que o bairro
  abriu (loja, descanso, rinha).
- No mapa, a linha roxa que ligava aquele bairro à Laje some: prepara a
  descostura do Retalho (C4.7).

---

## Parte 4 — Ordem de produção

1. **Motor:** extrair o `GanguesCutscene` genérico com camadas a partir do
   final, com o final migrado e funcionando igual. Rota de teste
   `/games/ldi-gangues/cutscene/:id` só em DEV.
2. **Pacote `_hq/`:** linhas de velocidade, foco radial, retícula, impacto e
   quadro preto.
3. **C1 Intro**, usando o Nego Véio já pronto.
4. **C4 Carvão** (valida o molde de chefe).
5. **C2 Moto** e **C3 Ronda**.
6. Os outros chefes, depois as C5.

**Por cutscene:** roteiro aprovado pelo Isaias → fichas → poses/BG → falas
i18n (pt/en/es) → montagem → print do celular página por página → ajuste de
balão → bot assistindo sem travar.

**Custo:** cada geração do ChatGPT leva ~1–2 min. A conta de imagens fica numa
tabela por cena antes de começar (C1 ≈ 8, C2 ≈ 8, C3 ≈ 8, cada chefe ≈ 12, Retalho ≈ 10 → chefes ≈ 82,
`_hq` ≈ 5).
