# Passagem: funil do portal + quadrinhos (sessão 3e11ae90, 11/12/2026)

## Feito
- v10.487.166 (commit d4796ab6b2b) no ar: quadrinhos WEB SHARD reabertos ao público, destaque na home; cap 01 grátis no beta.
- Funil 10/12: 2263 visitantes, 24 contas. Convites: home 0/87 cliques, fim_capitulo 4/167, meio_capitulo 2/118, Gangues 66/116.
- Cron de vigia de 1h APAGADO (AGENTS.md proíbe vigia via Claude). Vigia oficial = script + IA local (vigia_site/RELATORIO.md).
- agy/Neon trocado pra conta nova paga (funcionando).

## Pendente
1. Isaias escolhe o que liberar de graça nos quadrinhos: (1) mais caps públicos, (2) caps liberados na hora pra quem tem conta, (3) os dois (recomendado: 02 público, 03+ pra conta) + até qual cap. Execução: Neon; Opus revisa e publica.
   - Antes: `git pull` — origin/main está em v10.487.176 (outra sessão mexeu nos convites da home, ConviteSessao). Árvore local estava atrás.
   - Convites de leitura: ConviteConta.jsx (fim_capitulo, i18n convite_conta.*), LeitorCapitulo.jsx (meio_capitulo, pages.leitor.meio_*).
2. VNC aberto (x11vnc :99 porta 5998 + vncviewer) pro Isaias trocar a conta do ChatGPT. Ao terminar: conferir que a automação vê a conta nova e fechar (`pkill -x vncviewer; pkill -x x11vnc`).
