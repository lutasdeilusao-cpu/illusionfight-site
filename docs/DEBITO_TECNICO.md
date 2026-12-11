# Débito técnico

> Pendências técnicas conhecidas, em ordem de prioridade. Resolveu: apagar a linha (o histórico fica no git).
> Criado em 10/12/2026.

## 1. Envio pro R2 fora do PC do Isaias
- **O quê:** `scripts/site-r2.py` (e `scripts/webshard-r2.py`) leem as chaves do R2 do `.env.local`, que só existe no PC do Isaias. Deploy feito em outra máquina (sessão na nuvem) não consegue subir mídia nova pro R2.
- **Contornado em 10/12/2026 (v10.487.171):** o deploy foi feito sem o `site-r2.py`. Como nenhuma mídia mudou, `dist/presskit` e `dist/preview-privado/paginas` (já no R2) foram tirados do pacote à mão, que é o que o script faria depois de subir.
- **De novo em 11/12/2026 (v10.487.175 e .176, correções do relatório de QA da Fernanda):** mesmo contorno; nenhuma mídia nova.
- **Falta:** decidir como outra máquina acessa o R2 (chaves num cofre/secret de CI, ou deploy de mídia só pelo PC) e escrever isso no `docs/agentes/DEPLOY.md`.
- **Dono:** Isaias.

## 2. `npm ci` falha sem `--legacy-peer-deps`
- **O quê:** `@vitejs/plugin-react-oxc@0.4.3` pede `vite` 6 ou 7 e o projeto usa `vite` 8, então `npm ci` dá ERESOLVE. Instalação limpa só passa com `npm ci --legacy-peer-deps`.
- **Falta:** atualizar ou tirar o `@vitejs/plugin-react-oxc` (o `@vitejs/plugin-react` 6 já está no projeto) ou criar um `.npmrc` com `legacy-peer-deps=true`.
