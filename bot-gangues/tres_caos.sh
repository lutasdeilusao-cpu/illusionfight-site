#!/bin/bash
# QA de CAOS: Pista → Feira → Baixada do zero, tentando quebrar o jogo (caos.mjs).
# Uso: bash bot-gangues/tres_caos.sh   (CAOS=0.15 por padrão; SLOT="Bonde Caos")
# Zera o save do bot, joga os 3 mundos com ações inesperadas e checagem do save,
# guarda tempo/bugs de cada mundo em out/QA_CAOS.md e as métricas de balanceamento.
cd "$(dirname "$0")/.."
OUT=bot-gangues/out; R=$OUT/QA_CAOS.md; SLOT="${SLOT:-Bonde Caos}"; CAOS="${CAOS:-0.15}"
[ -z "$CONTINUAR" ] && node bot-gangues/resetar-save.cjs
mkdir -p $OUT/metricas_antigas; mv -n $OUT/metricas_*.jsonl $OUT/metricas_antigas/ 2>/dev/null
[ -z "$CONTINUAR" ] && echo "# QA de caos — 3 mundos do zero — $SLOT, CAOS=$CAOS ($(date '+%d/%m %H:%M'))" > $R
for M in ${MUNDOS:-pista feira baixada vila}; do
  for t in 1 2 3; do
    ini=$(date +%s)
    CAOS=$CAOS SLOT="$SLOT" MUNDO=$M HEADLESS=1 ESPERA=500 FIM=1000 LIMITE=28800000 node bot-gangues/bot.mjs > $OUT/caos_$M.txt 2>&1
    min=$(( ($(date +%s)-ini)/60 ))
    d=$(ls -td $OUT/*/ | head -1)
    nb=$(grep -m1 -o "## Bugs / problemas ([0-9]*)" $d/RELATORIO.md 2>/dev/null | grep -o "[0-9]*")
    if grep -q "CHEFE .* DERROTADO" $OUT/caos_$M.txt; then echo "- $M: chefe vencido em ${min} min · bugs: ${nb:-?} · $d" >> $R; node bot-gangues/snapshot-save.cjs salvar caos-pos-$M >/dev/null; break; fi
    echo "- $M: tentativa $t parou sem o chefe em ${min} min · bugs: ${nb:-?} · $d" >> $R
  done
done
node bot-gangues/metricas-resumo.mjs >/dev/null 2>&1
echo FIM >> $R
