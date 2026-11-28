#!/bin/bash
# Para o bot (node bot.mjs) e o Chrome dele, pelo PID — sem casar com o shell que chamou.
for p in $(ps -eo pid,args | awk '$2=="node" && $3 ~ /bot-gangues\/bot\.mjs$/ {print $1}'); do kill $p; done
sleep 4
for p in $(ps -eo pid,args | awk '/playwright_chromiumdev_profile/ && !/awk/ {print $1}'); do kill $p 2>/dev/null; done
echo parado
