#!/bin/bash
# sheet.sh name crop cols t... (three browsers share the work)
n=$1;c=$2;k=$3;shift 3;CROP=$c timeout 58 python3 snap.py ../$n.jpg $k ${Z:-1} '' "$@"
