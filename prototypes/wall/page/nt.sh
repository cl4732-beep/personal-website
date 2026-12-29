#!/bin/bash
# nt.sh name hour crop cols t...   : drawings at a given hour
n=$1;hr=$2;c=$3;k=$4;shift 4
for p in 9331 9332 9333; do node q.cjs $p "(async()=>{const e=document.querySelector('#hour');if(e.value!='$hr'){e.value=$hr;e.dispatchEvent(new Event('input'));__wake();await new Promise(r=>setTimeout(r,${L:-6000}));window.__asleep=true;}document.querySelector('#views input[value=${V:-room}]').click();return 1})()" >/dev/null & done; wait
CROP=$c timeout 45 python3 snap.py ../$n.jpg $k ${Z:-1} '' "$@"
