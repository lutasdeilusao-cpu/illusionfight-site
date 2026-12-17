#!/bin/bash
# QA de CAOS: Pista → Feira → Baixada do zero, tentando quebrar o jogo (caos.mjs).
# Uso: bash bot-gangues/tres_caos.sh   (CAOS=0.15 por padrão; SLOT="Bonde Caos")
# Zera o save do bot, joga os 3 mundos com ações inesperadas e checagem do save,
# guarda tempo/bugs de cada mundo em out/QA_CAOS.md e as métricas de balanceamento.
cd "$(dirname "$0")/.."
# Prioridade baixa (bot + Chrome herdam): não disputa a CPU com o trabalho do Isaias.
renice -n 19 -p $$ >/dev/null; ionice -c3 -p $$ 2>/dev/null
OUT=bot-gangues/out; R=$OUT/QA_CAOS.md; SLOT="${SLOT:-Bonde Caos}"; CAOS="${CAOS:-0.15}"
[ -z "$CONTINUAR" ] && node bot-gangues/resetar-save.cjs
mkdir -p $OUT/metricas_antigas; mv -n $OUT/metricas_*.jsonl $OUT/metricas_antigas/ 2>/dev/null
[ -z "$CONTINUAR" ] && echo "# QA de caos — 3 mundos do zero — $SLOT, CAOS=$CAOS ($(date '+%d/%m %H:%M'))" > $R
for M in ${MUNDOS:-pista feira baixada vila}; do
  # Morro: os portões da escadaria pedem o aval dos bairros de baixo (recado na Vila + pedágio/válvulas/poções).
  if [ "$M" = morro ]; then for P in vila:informante_morro pista:aval_morro_pista feira:aval_morro_feira baixada:aval_morro_baixada; do
    SLOT="$SLOT" MUNDO=${P%%:*} SO=${P#*:} HEADLESS=1 ESPERA=500 node bot-gangues/bot.mjs >> $OUT/caos_morro_avais.txt 2>&1
    echo "- morro: aval ${P#*:} → $(grep -o "SO ${P#*:}: .*" $OUT/caos_morro_avais.txt | tail -1)" >> $R
  done; fi
  if [ "$M" = alto ]; then SLOT="$SLOT" MUNDO=morro SO=informante_alto HEADLESS=1 ESPERA=500 node bot-gangues/bot.mjs >> $OUT/caos_alto_avais.txt 2>&1
    echo "- alto: recado → $(grep -o "SO informante_alto: .*" $OUT/caos_alto_avais.txt | tail -1)" >> $R; fi
  # Laje: recado no Alto e as 6 linhas do Retalho cortadas lá embaixo (como faria quem quer o chefe mais fraco).
  if [ "$M" = laje ]; then for P in alto:informante_laje pista:linha_pista feira:linha_feira baixada:linha_baixada vila:linha_vila morro:linha_morro alto:linha_alto; do
    SLOT="$SLOT" MUNDO=${P%%:*} SO=${P#*:} HEADLESS=1 ESPERA=500 node bot-gangues/bot.mjs >> $OUT/caos_laje_avais.txt 2>&1
    echo "- laje: ${P#*:} → $(grep -o "SO ${P#*:}: .*" $OUT/caos_laje_avais.txt | tail -1)" >> $R
  done; fi
  for t in 1 2 3; do
    ini=$(date +%s)
    CAOS=$CAOS SLOT="$SLOT" MUNDO=$M HEADLESS=1 ESPERA=500 FIM=1000 LIMITE=28800000 node bot-gangues/bot.mjs > $OUT/caos_$M.txt 2>&1
    min=$(( ($(date +%s)-ini)/60 ))
    d=$(ls -td $OUT/*/ | head -1); cp $OUT/caos_$M.txt $OUT/caos_${M}_t$t.txt
    rin=$(grep -o "saiu da rinha: .* em [0-9]* min" $OUT/caos_$M.txt | grep -o "[0-9]* min$" | grep -o "[0-9]*" | paste -sd+ | bc); rin=${rin:-0}; min="$min (sem rinha: $((min-rin)), rinha $rin)"
    nb=$(grep -m1 -o "## Bugs / problemas ([0-9]*)" $d/RELATORIO.md 2>/dev/null | grep -o "[0-9]*")
    if grep -q "CHEFE .* DERROTADO" $OUT/caos_$M.txt; then echo "- $M: chefe vencido em ${min} min · bugs: ${nb:-?} · $d" >> $R; node bot-gangues/snapshot-save.cjs salvar caos-pos-$M >/dev/null; break; fi
    echo "- $M: tentativa $t parou sem o chefe em ${min} min · bugs: ${nb:-?} · $d" >> $R
  done
done
node bot-gangues/metricas-resumo.mjs >/dev/null 2>&1
echo FIM >> $R
