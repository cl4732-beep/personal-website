#!/bin/bash
# shot.sh name w h cols cell... : one browser per cell row, two at a time, joined
cd "$(dirname $0)"; n=$1;w=$2;h=$3;c=$4;shift 4
python3 - "$n" "$w" "$h" "$c" "$@" <<'P'
import sys,json,subprocess,concurrent.futures as F
from PIL import Image
n,w,h,c=sys.argv[1],*map(int,sys.argv[2:5]);cells=[json.loads(x) for x in sys.argv[5:]];k=max(1,-(-len(cells)//3))
parts=[cells[i::3] for i in range(3) if cells[i::3]]
def go(i): 
    r=subprocess.run(['node','look.cjs',f'/tmp/claude-0/s/415817493586/scratchpad/wolf/.p{n}{i}.png',json.dumps(dict(cols=len(parts[i]),w=w,h=h,cells=parts[i]))],capture_output=True,text=True,timeout=70);t='\n'.join(l for l in (r.stdout+r.stderr).split('\n') if l and 'GL Driver' not in l);return t[:700]
with F.ThreadPoolExecutor(3) as e: print(*e.map(go,range(len(parts))),sep=' | ')
o=Image.new('RGB',(c*w,-(-len(cells)//c)*h),'white')
for i,p in enumerate(parts):
    im=Image.open(f'.p{n}{i}.png')
    for j in range(len(p)): g=i+3*j;o.paste(im.crop((j*w,0,j*w+w,h)),(g%c*w,g//c*h))
o.save(n+'.png')
P
