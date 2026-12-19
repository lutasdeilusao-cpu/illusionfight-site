# ldi-jogos Worker

Serve as builds WebGL (Unity) do LDI Tama e do LDI Lendas, guardadas no bucket R2 `ldi-jogos`, para a página `/jogar/:jogo` do site. Fluxo completo e como publicar uma build: [docs/agentes/JOGOS_WEB.md](../../docs/agentes/JOGOS_WEB.md).

- `GET /<jogo>/<variante>/atual.json`: público, diz qual versão está no ar.
- `GET /<exp>/<assinatura>/<jogo>/<variante>/<versao>/<arquivo>`: arquivo da build, só com link assinado pela Edge Function `jogo-build` e antes de `<exp>`.
- `.br`/`.gz` saem com `Content-Encoding` e o `Content-Type` certo (`application/wasm`, `application/javascript`, `application/octet-stream`); pasta de versão com cache imutável; CORS só para `https://illusionfight.com` (e `http://localhost:5173` com `PERMITIR_LOCALHOST = "1"`).

URL depois do deploy: `https://ldi-jogos.lutasdeilusao.workers.dev/` (confirmar no dashboard; o subdomínio `workers.dev` é o da conta).

## Setup no dashboard (uma vez, só com aprovação do Isaias)

1. **R2 → Create bucket** → nome `ldi-jogos` (privado; não ligar acesso público nem domínio no bucket: quem serve é o Worker).
2. **Workers & Pages → Create → Worker** → nome `ldi-jogos` → **Deploy** (o código de exemplo; troca no passo 5).
3. **`ldi-jogos` → Settings → Bindings → Add → R2 bucket**
   - Variable name: `BUCKET`
   - R2 bucket: `ldi-jogos`
4. **Settings → Variables and Secrets → Add**
   - Type **Secret**, name `JOGOS_HMAC_SEGREDO`, value: um segredo longo e aleatório (ex.: saída de `openssl rand -base64 48`). Guardar: o mesmo valor vai no secret `JOGOS_HMAC_SEGREDO` do Supabase.
   - Type **Text**, name `PERMITIR_LOCALHOST`, value `0` (`1` só enquanto testa com `npm run dev`).
5. **Edit code** → colar o conteúdo de `worker.js` → **Deploy**.
6. No Supabase, secret `JOGOS_WORKER_URL` = a URL do Worker, sem barra no fim.

## Teste

- `GET https://ldi-jogos.lutasdeilusao.workers.dev/tama/gratis/atual.json` → o JSON da versão (404 enquanto não houver build publicada).
- `GET https://ldi-jogos.lutasdeilusao.workers.dev/1/x/tama/gratis/1.0.0/Build/a.wasm.br` → 403 "Link expirado" (prova que a trava funciona).
- Link de verdade: abrir `/jogar/tama` logado e olhar a aba Rede do navegador (o `.wasm.br` tem que vir com `content-encoding: br` e `content-type: application/wasm`).

## Deploy via CLI (alternativa)

```
cd workers/ldi-jogos
npx wrangler secret put JOGOS_HMAC_SEGREDO
npx wrangler deploy            # produção
npx wrangler deploy --env dev  # Worker ldi-jogos-dev, com CORS do localhost
```
