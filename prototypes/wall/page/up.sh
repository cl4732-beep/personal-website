#!/bin/bash
# up.sh w h : three browsers stay open with the page loaded (ports 9331-9333)
for i in 1 2 3; do [ -f .c$i ] && kill $(cat .c$i) 2>/dev/null; done; sleep 1
for i in 1 2 3; do setsid nohup /opt/pw-browsers/chromium --headless --no-sandbox --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --remote-debugging-port=933$i --user-data-dir=/tmp/claude-0/s/415817493586/scratchpad/wolf/.u$i --window-size=$1,$2 about:blank >/dev/null 2>&1 < /dev/null & echo $! > .c$i; disown; done; sleep 2
./load.sh $1 $2
