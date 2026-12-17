#!/usr/bin/env bash
# Passa o comando pra outra IA quando a atual fica sem cota.
# Uso: scripts/assumir.sh neon|codex|opencode
cd "$(dirname "$0")/.." || exit 1
P="Você assume o comando agora: a IA anterior ficou sem cota. Leia AGENTS.md, docs/agentes/PASSAGEM.md e docs/agentes/ESTADO.md e continue do 'Próximo passo exato'. Atualize PASSAGEM.md enquanto trabalha. Fale português com o Isaias."
case "$1" in
  neon)     exec nice -n 19 agy -i "$P" ;;
  codex)    exec codex "$P" ;;
  opencode) exec opencode -m opencode/big-pickle --prompt "$P" ;;
  *) echo "Uso: $0 neon|codex|opencode"; exit 1 ;;
esac
