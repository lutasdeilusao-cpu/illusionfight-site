# LENDAS DO LDI — GDD (Game Design Document)

> **Base única do jogo "Lendas do LDI"** (rota `/games/ldi`, código em
> `src/pages/games/LDI/`, versão em `LDI_VERSION` de `src/config/version.js`).
> Descreve o jogo como ele é hoje e, na §10, a direção aprovada. O que ainda
> não existe no código aparece marcado como **planejado**.
> Histórico de mudanças não entra aqui — mora no `git log`.

---

## 1. O que é

Livro-jogo de texto, single-player, numa coluna de celular. O jogador entra no
LDI com um SBI de terceira mão, cai por um erro do sistema e atravessa a
**Temporada 1 — Descobrimento** lendo cenas e escolhendo o que fazer.

- **Sem ficha, sem dado e sem nível.** Não existe atributo, ponto, nível,
  vantagem nem poder. O que muda o jogo é a **Veia** que o jogador escolhe e as
  **habilidades** que ele aprende dentro dela (§3).
- **Lutas narradas.** Por enquanto toda luta é uma cena de texto (§5). A luta
  jogável é a batalha rítmica, **planejada** (§10).
- **Rejogável.** Cada Veia vê a mesma cena de outro jeito, destrava escolhas
  próprias e (**planejado**) leva a um final próprio.
- **Duração:** 66 cenas em 4 atos, ~8.500 palavras em português.
- **Acesso:** gratuito; o progresso só fica salvo com conta (§8).

---

## 2. Telas e rotas

| Rota | Tela | Arquivo |
|---|---|---|
| `/games/ldi` | Lobby: nova jornada (só pede o nome), jornadas salvas da conta (continuar, apagar), as 5 Veias, aviso pra quem não tem conta | `Lobby.jsx` |
| `/games/ldi/game` | A história: barra de cima (sair · ato · Veia), cena, escolhas, diário, minijogo por cima e tela de fim | `Game.jsx` |

---

## 3. As Veias

**Veia** (a sua linha de conhecimento). Na cena **A Encruzilhada** (logo depois
da queda, Ato I) cinco luzes acendem e o jogador segue uma. A escolha é uma
decisão grande (confirmação em tela cheia) e vale até o fim da jornada.

| id | Nome | Área | O que a pessoa enxerga |
|---|---|---|---|
| 1 | Fio Solto | Código | a costura do MDI: tranca, senha, terminal |
| 2 | Lona | Arena | a luta pelo corpo: ritmo, peso, o golpe antes do golpe |
| 3 | Faro | Investigação | o detalhe que ninguém viu, o horário que não bate |
| 4 | Caô | Crime e lábia | quem deve, quem vende, o que cada um quer |
| 5 | Estática | Sintonia | o chiado por trás do sistema: ecos, vozes antigas |

O código só usa o id (`data/veias.js`: id, slug, cor, ícone). Nome, área e
descrição moram em `games.ldi.veias.<id>`.

### 3.1 Habilidades

Cada Veia tem 3 habilidades, do básico ao avançado (`data/habilidades.js`, id =
veia × 10 + ordem; nome, o que faz e onde se aprende em
`games.ldi.habilidades.<id>`). **Cada jogador só aprende as da própria Veia** —
a porta de outra Veia fica trancada pra sempre naquela jornada, e é isso que
faz rejogar mostrar coisa nova.

| Veia | Básica | Média | Avançada |
|---|---|---|---|
| Fio Solto | 11 Ver a Costura | 12 Puxar o Fio | 13 Andar Sem Rastro |
| Lona | 21 Contar o Ritmo | 22 Cair Certo | 23 Ler o Golpe |
| Faro | 31 Reparar | 32 Ler Log | 33 Seguir o Dinheiro |
| Caô | 41 Ouvir a Praça | 42 Molhar a Mão | 43 Ler a Mentira |
| Estática | 51 Ouvir o Chiado | 52 Sintonizar | 53 Falar com o Eco |

**Onde se aprende:** a básica vem com a Veia (a primeira cena depois da
Encruzilhada). A média no **Treino** do Dia 2 (`1.4t`) e a avançada com **Quem
Ensina**, no Dia 3 (`1.5t`). Quem passou reto pode buscar as duas no **Treino no
Abrigo** da Kaeda (`3.treino`), que fica no Dia 10, do lado das portas que
pedem habilidade: tranca, vai treinar e volta. A escolha de treino some quando
o jogador já aprendeu o que ela ensina (`someQuandoSabe`). A tela anuncia cada
habilidade nova ("Você aprendeu").

### 3.2 Como a Veia muda o jogo

- **Porta trancada:** `requer: { hab: id }` (lista = qualquer uma serve).
  Aparece trancada com o nome da habilidade e, embaixo, onde se aprende — ou
  "Só quem segue <Veia> sabe isso", quando é de outra Veia.
- **Texto da cena:** linha com `{veia:N}` só pra quem segue a Veia N; linha com
  `{hab:ID}` só pra quem já sabe aquela habilidade.
- **Batalha (planejado):** a batalha rítmica vai depender da mão do jogador, não
  de número. A Veia e as habilidades podem dar poderes nela — a definir.

---

## 4. Motor da história

`engine/historia.js` (sem React e sem Supabase) carrega as cenas, avalia as
escolhas, aplica a escolha no save e ensina habilidades. `store/useLendasStore.js`
guarda o estado e salva.

**Cena:** `{ id, title, text[], choices[], capitulo?, destaque?, luta?, ensina? }` —
`ensina` é uma lista de ids: o jogador aprende a primeira da sua Veia que ainda
não sabe (uma por visita).
— o ato sai do número do id (`3.2_dia8` → Ato III). `capitulo` abre o cartão de
capítulo na primeira vez; `luta` troca o cabeçalho pela faixa "LUTA · nome".

**Escolha:** `{ id, label, next_scene, requer?: { hab }, veia?, someQuandoSabe?, decisao?,
flags_required?, flags_set?, jogo?, luta?, next_falha? }`

- `flags_required` não cumprido = a escolha nem aparece (é evento da história,
  não caminho).
- `decisao` = confirmação em tela cheia antes de valer.
- `next_scene: "fim:vitoria" | "fim:derrota" | "fim:fork"` encerra a jornada.
- Escolha de uma opção só não vai pro diário.

### 4.1 Como o texto é escrito (a voz)

A narração segue o jeito de contar dos contos do site (`src/data/historias/contos/`):

- **Um narrador com dono**, em segunda pessoa, que conta a lenda *do jogador*
  pra ele, comenta e avisa ("Guarda esse nome. Ele volta."; "Vou te contar uma
  coisa que eu aprendi tarde").
- **Parágrafo curto**, frase seca, linha sozinha pra dar soco ("Nada.", "O beco
  fica quieto."). `---` separa dois momentos da cena.
- **Regra de rua virando frase** ("Dó estraga", "Quem toma conta é quem mais
  conhece o buraco da cerca").
- **Luta com física**: peso, quadril, giro, tempo. Nunca "você ataca".
- **Humor no meio da dor**, gíria de Marelia e palavrão sem pudor.
- **Mundo real do LDI**: MDR/MDI, SBI (Immersor, óculos, luva), NeoGuide, SDR
  (rank de 1 milhão pra baixo), PowWow, DIX, Yohualticit, Marelia.

Marcação no texto (`components/Narrativa.jsx`):

| Marcação | Vira |
|---|---|
| texto corrido | narração |
| `[NOME] "fala"` | fala com o nome de quem fala |
| `[SISTEMA] "mensagem"` | linha de terminal do LDI |
| `---` | respiro entre momentos |
| `{hab:ID} linha` | só pra quem já sabe a habilidade ID |
| `*trecho*` | pensamento (itálico na cor da Veia) |
| `{nome}` | o nome do jogador |
| `{veia:N} linha` | só pra quem segue a Veia N |

O texto aparece um bloco de cada vez; tocar mostra tudo. As escolhas só
aparecem depois do texto inteiro.

---

## 4.2 Graphic novel interativa

O Lendas é uma graphic novel interativa: cada trecho de cena (o texto entre dois `---`) é um **quadro**, com uma arte e as falas daquele momento embaixo. O jogador lê quadro a quadro (o próximo entra sozinho no tempo de leitura, ou com um toque) e escolhe no fim da cena.

- **Arte:** `src/pages/games/LDI/arte/<id da cena>-<n>.webp` (n a partir de 1), 768 px de largura, formato 4:5. Trecho sem arte vira quadro só de texto, então dá pra subir a arte aos poucos.
- **Estilo:** feito no ChatGPT, pelo robô do navegador (`C:\webshard_refs\site_imgs\`, `fila_lendas.sh` + `prompts/lendas/_estilo.txt`), não no estilo do WEB SHARD. O Lendas é uma lenda, fora da linha principal, então a arte é própria do jogo:
  - Marelia com luz de poste laranja e o LDI em ciano holográfico com roxo.
  - O protagonista ("você") nunca mostra o rosto: aparece de costas, por cima do ombro, com o rosto na sombra do capuz ou só as mãos.
  - Ninguém olha pra câmera.
  - Nenhum texto dentro da imagem.
- **Personagens:** a NeoGuide é oficial (folha em `Personagens/NeoGuide`). O elenco do jogo tem folha em `Personagens/Games/Lendas/Personagens/`: protagonista, Kaeda, StormByte_91, GhostPulse, IronVeil, Sombra Digital, NULL_ENTITY, o Engenheiro, o mascate do chapéu e a lutadora sem nome. A folha de quem aparece entra de referência em todo quadro dele.
- **Como gerar:** cada linha de `jobs_lendas.txt` é `<quadro>|<letras do elenco>`; o robô anexa a arte atual do quadro (só como o momento a ilustrar) e as folhas, e salva em `saida/lendas/`. Ele pula o que já existe: pra refazer um quadro, é só apagar o arquivo. Depois a imagem é reduzida pra 768×953 em webp.

## 5. A Temporada 1

Personagens: NeoGuide · Kaeda (a guia, da Organização) · StormByte_91 ·
GhostPulse · IronVeil · Sombra Digital · NULL_ENTITY / o Engenheiro de
Integridade (o vilão) · e, no fim, a sombra de Kronos.

- **Ato I — Chegada (1.1–1.5a):** o quarto de três por três em Marelia, o SBI de
  terceira mão, a NeoGuide, a queda, **A Encruzilhada** (as Veias), a praça
  morta e três dias até o primeiro ranked kill.
- **Ato II — O Contato (2.1–2.fim):** Kaeda, o que é um Eco, o abrigo, a
  Organização. Recusar leva ao fim "fora" (`fim:fork`).
- **Ato III — A Coleta (dias 8–12):** cada luta é cobertura pra puxar arquivo;
  o usuário 47, o vigia que é o ladrão, a captura da assinatura.
- **Ato IV — 72 Horas:** quatro saídas — pela porta da frente (Ler o Golpe), na
  cara do mundo (precisa da prova financeira), o café com o Engenheiro (precisa
  do cargo e do relato da praça) ou entrar sem plano (só sobrevive quem tem a
  habilidade avançada da própria Veia).

**Lutas narradas:** StormByte_91 (beco e revanche), a lutadora sem nome,
GhostPulse (ranked kill e coleta), IronVeil, Sombra Digital, NULL_ENTITY (dois
jeitos). Cada luta tem uma linha por Veia.

**Finais:** vitória (`4.2_vitoria` / `4.2_vitoria_desperado`), derrota
(`4.2_derrota`) e fora (`2.4fim`). A tela de fim mostra a Veia, quantas
habilidades o jogador aprendeu e quantas decisões tomou.

---

## 6. Diário

Botão da Veia na barra de cima (mostra Veia e `n/3` habilidades). O diário
mostra as 3 habilidades da Veia (as que faltam aparecem como `???`), as pistas
dos minijogos e cada escolha feita, separada por ato.

---

## 7. Jogos das Veias

Os 5 minijogos antigos (deslizantes, decodificador, câmeras, Simon, cabos) e o
`PuzzleRouter` foram apagados. Cada Veia tem os seus jogos, em `jogos/`
(registro em `jogos/index.js`, laboratório `/games/ldi/jogos`). Escolha com
`jogo` abre o jogo por cima da cena; perdeu, segue `next_falha`. Desenho por
Veia em `VEIAS_PERSONALIDADE.md`.

---

## 8. Salvamento

Tabela `lendas_saves` (migrations `050_lendas_saves.sql` e `051_lendas_habilidades.sql`): uma linha por
jornada — `nome`, `veia` (1–5), `habilidades` (lista de ids), `cena`, `ato`, `flags`,
`pistas`, `diario`, `status` (`ativo`, `vitoria`, `derrota`, `fork`). Só o dono
lê e escreve (RLS). Salva a cada escolha, em fila (o primeiro insert devolve o
id antes do próximo virar update). Sem conta, a jornada vive só na memória.

---

## 9. Idiomas

O **texto da história só existe em português** (`data/scenes/pt/`). Inglês e
espanhol entram depois que o texto for aprovado; até lá o motor usa o pt pra
qualquer idioma (`IDIOMAS_PRONTOS` em `engine/historia.js`). Os arquivos em
`data/scenes/en|es/` são da versão antiga e serão refeitos a partir do pt.

A interface (`games.ldi.*`) está nos três idiomas, com o vocabulário adaptado:
Veia/Vein/Vena; Fio Solto/Loose Wire/Cable Suelto; Lona/Canvas/Lona;
Faro/Nose/Olfato; Caô/Hustle/Labia; Estática/Static/Estática. As 15
habilidades também têm nome adaptado em cada idioma.



---

## 10. Direção aprovada (**planejado**)

1. **Ato I reescrito em volta das Veias:** trecho linear até a Encruzilhada e,
   depois dela, cenas próprias de cada Veia, com as habilidades aprendidas em
   lugares e jeitos diferentes por Veia. Habilidades novas nos Atos 2–4.
2. **Um final por Veia.**
3. **Duelo de ritmo** no lugar das lutas narradas — ver §11.
4. **Inglês e espanhol** do texto aprovado.

---

## 11. Duelo de ritmo

O pentagrama e a luta 3D (arena three.js, robô animado, partículas) foram
apagados. A luta da história é o duelo de pistas (`batalha/PistasLab.jsx`,
regras em `batalha/pistas.js`, fichas em `DUELOS`, músicas em
`batalha/campanha.js`). Elenco, balanceamento, inventário das lutas e batalha
facilitada: `PROGRESSAO_DUELO.md`. Laboratórios: `/games/ldi/luta` (escolhe o
oponente) e `/games/ldi/luta/pistas` (campanha em sequência).

---

## 12. Arquivos

```
src/pages/games/LDI/
├── Lobby.jsx · Game.jsx · Lendas.css · styles/
├── components/                 # Narrativa · Escolhas · Diario · MenuPausa · Opcoes
├── controle/                   # toque, teclado, mouse e controle
├── jogos/                      # os jogos de cada Veia + JogosLab
├── data/                       # veias · habilidades · emblemas · scenes/<idioma>/*.json
├── batalha/                    # duelo de pistas: PistasLab · pistas · campanha · som · bolso · BatalhaLab
├── engine/historia.js          # cenas, escolhas, habilidades
└── store/useLendasStore.js     # estado + save em lendas_saves
```
