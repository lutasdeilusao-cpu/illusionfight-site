#!/bin/bash
# QA: 5 partidas SEGUIDAS da Pista do zero, nas condições da gravação.
# Cada uma: apaga o save, Chrome novo, joga até o Carvão. Guarda o vídeo só
# da 1ª partida limpa (chefe vencido e 0 bugs); os outros são apagados.
cd "$(dirname "$0")/.."
RES=bot-gangues/out/QA5_RESUMO.md
echo "# QA 5 seguidas — $(date '+%d/%m/%Y %H:%M')" > $RES
guardado=""
for i in 1 2 3 4 5; do
  node bot-gangues/resetar-save.cjs
  GRAVAR=1 ESPERA=500 FIM=3000 LIMITE=21600000 node bot-gangues/bot.mjs > bot-gangues/out/qa_tentativa_$i.txt 2>&1
  d=$(ls -td bot-gangues/out/*/ | head -1)
  ok=$(grep -c "chefe Carvão derrotado" $d/RELATORIO.md)
  nb=$(grep -m1 -o "## Bugs / problemas ([0-9]*)" $d/RELATORIO.md | grep -o "[0-9]*")
  dur=$(grep -m1 "Duração" $d/RELATORIO.md)
  echo "- Tentativa $i: $([ "$ok" = 1 ] && echo '✅ chefe' || echo '❌ não terminou') · bugs: $nb · $dur · $d" >> $RES
  if [ "$ok" = 1 ] && [ "$nb" = 0 ] && [ -z "$guardado" ]; then guardado=$d; else rm -f $d/gameplay.mp4; fi
done
echo "" >> $RES; echo "Vídeo guardado: ${guardado:-nenhum (nenhuma partida limpa)}" >> $RES
