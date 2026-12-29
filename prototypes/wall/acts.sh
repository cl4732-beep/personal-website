#!/bin/bash
# acts.sh name from to step cols [w h]
c=(); for t in $(seq $2 $4 $3); do c+=("{\"act\":$t}"); done; ./shot.sh $1 ${6:-300} ${7:-300} $5 "${c[@]}"
