#!/bin/bash
L=(); for i in 1 2 3; do timeout 70 node load.cjs $i $1 $2 & L+=($!); done; wait ${L[@]}
