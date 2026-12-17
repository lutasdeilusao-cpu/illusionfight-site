# Vagas no LinkedIn (contratação)

> Quando ler: antes de criar, editar, pausar ou encerrar qualquer vaga, e antes de montar o formulário de candidatura.
> Atualizado: 2026-12-10

## Regra principal
**Toda vaga recebe candidaturas por Google Forms**: no LinkedIn, a opção "Receber candidaturas" fica em **"Por site externo"**, com o link do formulário. Nunca usar a Candidatura simplificada (Easy Apply) do próprio LinkedIn, que é a opção "Por e-mail". Decisão do Isaías, 10/12/2026.

**Por quê:** a vaga de Testador(a) foi aberta com a Candidatura simplificada em 09/12/2026 e pausou com 9 candidaturas em cerca de 2 horas, por causa do limite grátis. Depois disso não dava nem para editar sem pagar, e foi preciso encerrar e esperar 7 dias. Com o formulário, as respostas ficam com a gente e o LinkedIn só aponta para o link.

## Limites da vaga grátis (medido em 09–10/12/2026)
| Limite | O que acontece |
|---|---|
| 1 vaga grátis ativa por conta | Para publicar uma 2ª vaga, o LinkedIn pede promoção paga. |
| Candidatura simplificada tem limite de candidaturas | A vaga fica "Pausado: no limite" (a nossa pausou com 9). |
| Vaga pausada | Não pode ser editada (descrição, recebimento) sem promover. |
| Encerrar vaga grátis | Outra vaga grátis só pode ser publicada **7 dias depois do encerramento**. |
| Promoção | O mínimo é **R$ 53 por dia**, e o LinkedIn sugere R$ 101. A cobrança é automática no cartão até a vaga ser encerrada. A oferta de "R$ 50 de crédito" vira essa cobrança quando o crédito acaba. |

- **Nunca aceitar promoção, crédito de R$ 50 ou o botão "Comece com um crédito"** sem o Isaías pedir. Nessas telas, clicar em **"Agora não"**.
- **Antes de encerrar uma vaga, avisar dos 7 dias**, que contam a partir do encerramento.

## Passo a passo (Chrome da automação 9222, conta de games Isaias Leal)
1. **Formulário primeiro.** Montar o Google Forms no modelo da seção abaixo e pegar o link público, que termina em `/viewform`. Conferir em aba anônima que abre sem login.
2. Abrir `linkedin.com/job-posting/v2/`, digitar o cargo e clicar em **Redigir por conta própria**.
3. Preencher a etapa 1:
   - **Empresa:** **Illusion Fight | LDI**. A página não aparece pesquisando "Lutas de Ilusão"; digitar "Illusion Fight" e escolher a opção com o mouse.
   - **Tipo de local:** Remoto.
   - **Localidade:** Brasil.
   - **Tipo de vaga:** "Contrato" para freelance.
4. Colar a descrição em HTML no editor (`execCommand('insertHTML')`), terminando com o link do formulário.
5. Na etapa 2, em Receber candidaturas, escolher **Por site externo**, colar o link e não adicionar perguntas de triagem.
6. Publicar como **anúncio grátis** e recusar a promoção ("Agora não").
7. Divulgar:
   - **Post na página:** Criar → Começar publicação, postando como Illusion Fight | LDI.
   - **Post no perfil:** com a mesma imagem. Marcar a página pela opção **Marcar** do editor de imagem; a menção com "@" no texto não abre pela automação.
   - **Aba Vagas da página:** a vaga aparece sozinha quando a Empresa é a página.
8. **Usar uma aba própria.** O comentador automático (`comentar_links_webtoon.py`) também usa a aba do LinkedIn e as duas automações se atrapalham. Criar uma janela com `_nova_aba_fundo(url, janela=True)` e fechar ao terminar.

Os arquivos da vaga de Testador ficam em `MARKETING/Vagas/Testador/`: imagem, arte sem texto, prompt, descrição e textos dos posts.

## Modelo de formulário (o da vaga de Testador ficou bom; usar como base)
Link: https://docs.google.com/forms/d/e/1FAIpQLSe_9WrJZ8ISfa0qgcIHVtWp-Btz2XwLpNSV76glYu3gpNUT4g/viewform

**Por que funciona:**
- **A descrição do formulário traz a vaga inteira.** Quem chega pelo link entende tudo sem voltar ao LinkedIn: sobre nós, links para conhecer o projeto, aviso de versão de usuário × administrador, "não precisa de experiência", o dia a dia, remuneração, processo seletivo com datas e "uma vaga só".
- **Poucas perguntas obrigatórias, todas abertas:** nome, e-mail, interesse na vaga, jogos e livros/quadrinhos. As abertas mostram como a pessoa escreve, o que já é parte do teste para um testador.
- **Experiência é opcional**, combinando com "não precisa de experiência". Portfólio e LinkedIn também são opcionais.
- **Pergunta sobre o repertório (jogos, livros, quadrinhos, mangás, webtoons)**: avalia o que a vaga realmente pede.
- **Transparência:** desculpas pela mudança do LinkedIn e uma frase de uso dos dados ("Usaremos as informações para avaliar sua candidatura...").

**Ajustes sugeridos para os próximos:**
- **Tirar o aviso "Atualização sobre as candidaturas"** quando a vaga já nascer com o formulário; ele só fazia sentido na troca do Easy Apply.
- **Perguntar os equipamentos:** se a pessoa tem celular, controle (gamepad) e computador. A vaga exige testar com touch, mouse, controle e celular como controle.
- **Perguntar a disponibilidade** para entrevista entre as datas da seleção (por exemplo, de 20 a 30/01) e para começar.
- **Pedir telefone/WhatsApp como opcional**, porque o contato do dia a dia é rápido (Discord).
- **Uma pergunta curta de olho de testador**, opcional: "Conte um bug ou problema de usabilidade que você notou num app ou jogo". Ajuda a filtrar antes da entrevista.

## Estado da vaga de Testador (10/12/2026)
- **Vaga 4498341325 (com Easy Apply): ENCERRADA em 10/12.** As 9 candidaturas ficam guardadas nela.
- **Mailing dos candidatos:** `MARKETING/Vagas/Testador/MAILING_CANDIDATOS.csv` (nome, e-mail, telefone, link da candidatura) e `emails_bcc.txt`, pronto para colar no campo Cco. São dados pessoais: ficam só nessa pasta e nunca vão para repositório ou IA externa.
- **Como pegar o contato:** em `hiring/jobs/<id>/applicants/<n>/detail/`, clicar com o mouse em **"Mais…"**, o botão do candidato e não o "Mais" do menu de cima. O e-mail e o telefone aparecem ali.
- **Rascunho 4498350720:** já tem a descrição com o link do formulário e o recebimento "Por site externo". Publicar como grátis a partir de **cerca de 17/12/2026**.
- Até a vaga nova entrar, divulgar o link do formulário nos posts e responder quem chamar por mensagem.
