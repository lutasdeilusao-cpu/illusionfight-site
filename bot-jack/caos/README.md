# Bot de Caos do Jack Dream Beer

Com o Vite rodando em `http://localhost:5173`, execute na raiz do SiteLDI:

```bash
SESSAO=marelia-qa SEMENTE=1951 node bot-jack/caos/caos.mjs
```

O Chrome headless usa `/usr/bin/google-chrome`. O login usa `BOT_QA_EMAIL` e `BOT_QA_PASSWORD` do ambiente ou de `.env.local`. Use uma conta de QA com o slot 3 reservado para testes. O cenário `jogador-novo` apaga esse slot pela tela de slots antes de criar a partida e o apaga novamente ao encerrar. O cenário `apagar-com-outra-aba` cria e apaga um save descartável em um slot vazio entre 1 e 2.

| Variável | Padrão | Efeito |
|---|---|---|
| `SESSAO` | Horário UTC | Nome da pasta em `saida/`. Reutilizar o nome preserva o histórico e a deduplicação dos bugs. |
| `SEMENTE` | Nome da sessão | Determina os sorteios. A sequência efetiva de ações também depende do save inicial e da resposta do navegador e da rede. |
| `DURACAO_MIN` | `50` | Prazo da sessão em minutos. |
| `MODO` | `misto` | `real` usa a jornada normal em 1×. `acelerado` usa o slot de QA em 600×. `misto` começa em 1× e alterna com blocos em 600× no mesmo slot de QA. |
| `PESOS_ENTRADA` | `toque=38,mouse=27,teclado=23,controle=12` | Ajusta a frequência da entrada por rodada. Exemplo `PESOS_ENTRADA=controle=25,toque=15`. |
| `PESOS_CAOS` | Veja `config.mjs` | Ajusta a frequência dos cenários por rodada. `jogador-novo` é sorteado uma vez por sessão, com peso 25 contra 75 da jornada habitual. Use `jogador-novo=0` para desativar. |
| `BASE` | `http://localhost:5173` | Endereço do Vite local. |

A política segue a trilha da campanha, farma as travessias, compra e equipa itens, faz melhorias e liga expedições automáticas. O sorteio alterna essa política com cenários de QA. O disparo de recarga e spam pode ficar armado até a campanha encontrar um controle de transação. Os blocos em 1× do modo misto exercitam o relógio, a recuperação de rede e a ausência. Para testar ausência, o bot fecha a aba por 65–140 s e reabre com 2–12 h de avanço no relógio local. O relógio do servidor continua medindo o tempo real.

A jornada nova passa pela introdução, pelo tutorial de cura, pela primeira compra de café e pelos Becos em 1×. Os cenários `multitoque`, `sair-no-meio-da-luta` e `cura` usam o estado ao vivo do slot acelerado e também rodam em 1×. Quando a condição depende do andamento do combate, o cenário continua por até 150 s. O oráculo de cervejas verifica os saldos, o rendimento de cada lote do barril e a exigência de Cerveja do Sonho para abrir a Festa.

Cada sessão escreve `log.txt`, `bugs.jsonl` e `resumo.md` em `bot-jack/caos/saida/<sessão>/`. As capturas têm o ID do bug no nome. Se o Chrome cair, o bot usa a captura mais recente que conseguiu obter da aba. Os oráculos usam o estado de QA quando exposto e o último save observado na rede como referência de persistência. Em `resumo.md`, uma escrita de save abortada durante recarga ou navegação entra em **Ruído provável** quando a retomada comprova que o progresso foi preservado. Falhas de transporte injetadas aparecem no log. O processo grava `FIM` ao atingir a duração ou ao receber Ctrl+C.

```bash
node --test bot-jack/caos/caos.test.mjs
```
