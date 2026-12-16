#!/usr/bin/env bash
# Sobe o site (se não estiver no ar) e tira prints de todos os minijogos do
# LDI Lendas num Chrome de verdade, desktop Full HD. Uso: ./lendas-minijogos-prints.sh [pasta]
set -euo pipefail
cd "$(dirname "$0")/../.."
PORTA="${PORTA:-5199}"
if ! curl -sf "http://localhost:$PORTA/" >/dev/null; then
  echo "subindo vite na porta $PORTA..."
  VITE_DEBUG=true nohup npx vite --port "$PORTA" --strictPort >/tmp/vite-lendas-prints.log 2>&1 &
  for _ in $(seq 60); do curl -sf "http://localhost:$PORTA/" >/dev/null && break; sleep 1; done
fi
LDI_WEB_URL="http://localhost:$PORTA" node scripts/qa/lendas-minijogos-prints.mjs "$@"
