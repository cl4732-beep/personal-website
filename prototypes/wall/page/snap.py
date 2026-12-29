# snap.py out.jpg cols scale 'js to run first' t1 t2 ...   the drawings shared between the open browsers
import sys,subprocess,json,base64,io,concurrent.futures as F
from PIL import Image,ImageDraw
o,c,s,js,*ts=sys.argv[1:];c=int(c);s=float(s);ts=[float(t) for t in ts];N=3
def go(i):
    r=subprocess.run(['node','snap.cjs',str(i+1),js,*map(str,ts[i::N])],capture_output=True,text=True,timeout=57);
    if r.stderr.strip(): print(r.stderr[:400])
    return [l for l in r.stdout.split('\n') if l]
with F.ThreadPoolExecutor(N) as e: R=list(e.map(go,range(N)))
I=[None]*len(ts)
for i,l in enumerate(R):
    for j,d in enumerate(l): I[i+N*j]=Image.open(d).convert('RGB')
import os
if os.environ.get('CROP'):
    b=[float(v) for v in os.environ['CROP'].split(',')];I=[m.crop((int(b[0]*m.width),int(b[1]*m.height),int(b[2]*m.width),int(b[3]*m.height))) for m in I]
w,h=[int(v*s) for v in I[0].size];S=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for i,m in enumerate(I): m=m.resize((w,h),1);ImageDraw.Draw(m).text((6,4),'%.2f s'%ts[i],fill='red');S.paste(m,(i%c*w,i//c*h))
S.save(o,quality=92)
