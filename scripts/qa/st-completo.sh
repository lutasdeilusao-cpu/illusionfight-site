#!/usr/bin/env bash
# Regressão completa do Super Trunfo Evolution (/games/toptrumps):
# toque, mouse, teclado e gamepad (web) + Switch, em PT/EN/ES.
# Cada passo audita erros de console, chaves i18n cruas, botões fora da tela e texto desalinhado.
# Prints em /tmp/st-qa/<idioma>/ e /tmp/st-qa/switch-<idioma>/. Sai com 1 se houver qualquer FALHA.
cd "$(dirname "$0")/../.."
PORTA=4795
LOG=/tmp/st-qa/logs; mkdir -p "$LOG"
falhas=0

subir() { # $1 = plataforma ('' ou switch)
  VITE_ST_PLATAFORMA=$1 nice -n 19 npx vite --config vite.qa-sem-watch.config.mjs --port $PORTA > "$LOG/vite-$1.log" 2>&1 &
  for _ in $(seq 60); do ss -ltn | grep -q ":$PORTA " && return; sleep 2; done
  echo "Vite não subiu"; exit 1
}
derrubar() {
  pid=$(ss -ltnp | grep ":$PORTA " | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2)
  [ -n "$pid" ] && kill "$pid"; sleep 2
}
rodar() { # $1 = rótulo, resto = env
  local rot=$1; shift
  env "$@" nice -n 19 node scripts/qa/st-cassino-qa.mjs > "$LOG/$rot.log" 2>&1
  local res; res=$(grep 'Resumo' "$LOG/$rot.log" | tail -1)
  echo "$rot: ${res:-SEM RESUMO (ver $LOG/$rot.log)}"
  [[ "$res" == *"· 0 FALHA"* ]] || falhas=$((falhas+1))
}

derrubar
subir ''
for idi in pt en es; do rodar "web-$idi" QA_IDIOMA=$idi; done
derrubar
subir switch
for idi in pt en es; do rodar "switch-$idi" QA_IDIOMA=$idi QA_MODOS=switch VITE_ST_PLATAFORMA=switch QA_PRINTS=/tmp/st-qa/switch-$idi; done
derrubar

echo "Conjuntos com falha: $falhas"
[ $falhas -eq 0 ]
