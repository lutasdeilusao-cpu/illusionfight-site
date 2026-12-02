#!/bin/bash
# Joga Pista → Feira → Baixada do zero num slot próprio (SLOT), guardando o save e o tempo de cada mundo.
cd "$(dirname "$0")/.."
SLOT="${SLOT:-Bonde Zero}"; OUT=bot-gangues/out; R=$OUT/TRES_MUNDOS.md
echo "# Três mundos do zero — $SLOT ($(date '+%d/%m %H:%M'))" > $R
for M in pista feira baixada; do
  for t in 1 2 3; do
    ini=$(date +%s)
    SLOT="$SLOT" MUNDO=$M HEADLESS=1 ESPERA=500 FIM=1000 LIMITE=28800000 node bot-gangues/bot.mjs > $OUT/tres_$M.txt 2>&1
    fim=$(date +%s); min=$(( (fim-ini)/60 ))
    if grep -q "CHEFE .* DERROTADO" $OUT/tres_$M.txt; then
      echo "- $M: chefe vencido em ${min} min ($(grep 'estado:' $OUT/tres_$M.txt | tail -1 | sed 's/.*estado: //'))" >> $R
      node bot-gangues/snapshot-save.cjs salvar zero-pos-$M > /dev/null; break
    fi
    echo "- $M: tentativa $t parou sem o chefe em ${min} min" >> $R
  done
done
echo FIM >> $R
