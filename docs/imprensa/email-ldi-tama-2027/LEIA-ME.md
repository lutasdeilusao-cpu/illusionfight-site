# E-mail de imprensa: LDI TAMA + portal Lutas de Ilusão

Preparado em 19/12/2026 e aprovado pelo Isaias. Os prints da prévia ficam fora do repositório.

## O que tem aqui

| Arquivo | Para quê |
|---|---|
| `email-pt.html` … `email-zh.html` | HTML de cada idioma, pronto para colar no Brevo (imagens por URL pública) |
| `texto-pt.txt` … `texto-zh.txt` | Versão em texto puro de cada idioma |
| `assuntos.tsv` | Assunto e pré-cabeçalho de cada idioma |
| `imagens/` | As 19 imagens usadas (inclui as capas `hq-*.jpg`) (JPG e PNG, sem WebP, que o Outlook não mostra) |
| `previa/previa-*.html` | Mesmo e-mail com as imagens locais, para abrir no computador |
| `fonte/textos.py` | Todos os textos por idioma (edite aqui) |
| `fonte/gerar.py` | Gera tudo de novo: `python3 -I fonte/gerar.py` |

Idiomas: pt (Brasil), en, es, fr, ja, ko, zh (chinês simplificado). Chinês tradicional (Taiwan e Hong Kong) ficou de fora por ora; a loja já tem o texto `zh-Hant` no repositório LDI-Tama, então dá para fazer depois.

## Antes do disparo: o que falta preencher

Tudo que está entre colchetes no e-mail:

- **[DATA DO ENVIO]** no primeiro parágrafo.
- **[DIA] de fevereiro de 2027** na ficha técnica. O e-mail só diz "fevereiro de 2027" no texto.
- **[PREÇO A CONFIRMAR]**.
- **[CLASSIFICAÇÃO A CONFIRMAR]** (ClassInd, ESRB, PEGI, CERO, GRAC etc.).
- Contato de imprensa: **Isaias Leal**, com lutasdeilusao@gmail.com (o e-mail que o portal já mostra no press kit e na área de creators).
- **[LINK_DO_PRESS_KIT]** no botão "Baixar o press kit" (em `fonte/gerar.py`, variável `PRESSKIT`).
- **[ENDEREÇO POSTAL DO REMETENTE]** no rodapé (exigido pela lei americana CAN-SPAM e boa prática geral).

## Estrutura do e-mail (uma comunicação só)

1. Chamada forte do LDI TAMA: Switch em fevereiro de 2027 e depois as outras plataformas, trailer, ficha técnica, press kit e código de review.
2. Universo Lutas de Ilusão: Kim, Jack e Nina e a origem da história.
3. Convite VIP para criadores de conteúdo (área illusionfight.com/creators): até 6 meses de conteúdo de 2027 antes do público, jogos exclusivos em produção, as quatro histórias exclusivas em quadrinhos com capa e uma linha cada (Mar de Cinzas, O Mundo das Sombras, Heróis da Cidade e O Deus, o Mortal e o Nada), press kit pronto, NeoGuide e contato com o criador. Liberdade total, só sem republicar conteúdo completo e segurando os spoilers grandes. O botão "Quero meu acesso VIP" abre um e-mail para lutasdeilusao@gmail.com, porque a área só abre com convite.
4. Portal gratuito e sem anúncios, com os jogos grátis.

## Imagens: onde hospedar

O HTML aponta para `https://illusionfight.com/imprensa/ldi-tama/<arquivo>`. Esse endereço ainda não existe. Duas opções:

1. Copiar a pasta `imagens/` para `public/imprensa/ldi-tama/` no repositório do portal e publicar.
2. Ou subir as imagens na biblioteca de imagens do Brevo e trocar `IMG_BASE` em `fonte/gerar.py` pelo endereço que o Brevo der, e gerar de novo.

Artes usadas: hero e pets do LDI TAMA, os 7 ícones de emprego, Kim, Jack e Nina (`public/assets/images/characters`), e o logo de Lutas de Ilusão em pt, en e es (fr, ja, ko e zh usam o logo em inglês, "Illusion Fight"). 

## Brevo: como montar

1. **Contatos:** importe a lista com um atributo de idioma (ex.: `IDIOMA` = pt, en, es, fr, ja, ko, zh) e crie uma lista ou segmento por idioma.
2. **Campanha por idioma:** Campanhas > Criar campanha de e-mail > no editor, escolha "Colar seu código" (HTML personalizado) e cole o conteúdo de `email-XX.html`.
3. Assunto e pré-cabeçalho: copie de `assuntos.tsv`.
4. O HTML já usa os marcadores do Brevo: `{{ unsubscribe }}` no descadastro e `{{ mirror }}` no "ver no navegador".
5. Envie um teste para você mesmo no Gmail, no Outlook e no celular antes de cada idioma.
6. Com o plano grátis (300 por dia), comece pelos contatos mais importantes de cada idioma.

## Para não cair em spam

- Enviar de um domínio próprio autenticado (ex.: imprensa@illusionfight.com com SPF, DKIM e DMARC configurados no Brevo). Um remetente @gmail.com num disparo em massa tende a ir para spam ou ser bloqueado.
- Começar com volumes menores e subir aos poucos, e limpar e-mails inválidos da lista antes.
- O descadastro já está no rodapé; respeite os pedidos de saída.

## Outros pontos para conferir

- **Nintendo:** confira no Developer Portal as regras de marketing para citar "Nintendo Switch" e usar marcas antes do disparo. O e-mail cita o nome em texto e não usa o logo da Nintendo.
- **Idiomas do jogo:** a ficha diz "inglês e português do Brasil", como no `.nmeta` e nos textos da loja. Isso aparece também nas versões fr, ja, ko e zh.
- **"Gratuito":** o portal é grátis, mas o press kit público fala em "assinatura opcional". O e-mail diz que o portal é gratuito e tem jogos grátis, sem dizer que tudo é grátis.
- **Área VIP no site:** as regras de lá dizem que spoiler é liberado; o e-mail pede para segurar os spoilers grandes, como você pediu. O site também diz que o acesso dura de 1 a 6 meses, conforme o tamanho do canal, e ainda cita o Steam Next Fest de outubro. Vale alinhar o site antes do disparo.
- **O Deus, o Mortal e o Nada:** no catálogo do WEB SHARD essa série está como `so_admin`, que só o administrador vê. Para os creators verem, ela precisa ficar como `admin` (admin e creator) em `src/data/webshard-titulos.json`.
- **Nome Kroniki:** os textos da loja e do portal usam Kroniki; o briefing de arte usa Kronik.
- **Traduções:** feitas por IA a partir dos textos da loja já revisados. Uma leitura rápida de alguém nativo em japonês, coreano e chinês é recomendada.
