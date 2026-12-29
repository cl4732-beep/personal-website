#!/bin/bash
# bx.sh box : where all three browsers look
for p in 9331 9332 9333; do node q.cjs $p "(window.__box=[$1],1)" >/dev/null & done; wait
