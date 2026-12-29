#!/bin/bash
# rl.sh w h : build, and only then reload
node b.mjs 2>&1 | grep -m3 ERROR && exit 1; timeout 50 ./load.sh ${1:-1600} ${2:-900} | wc -l
