import numpy as np,cv2,glob,re,sys
def mask(im,s,v): h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);return ((h[...,1]>s*255)|(h[...,2]<v*255))
def run(I,boxes,s,v):
    G=[cv2.cvtColor(i,cv2.COLOR_BGR2GRAY) for i in I];O={k:[] for k in boxes};sh={k:[] for k in boxes}
    for a in range(len(I)-1):
        for k,(x0,y0,x1,y1) in boxes.items():
            A,B=G[a][y0:y1,x0:x1],G[a+1][y0:y1,x0:x1];f=cv2.calcOpticalFlowFarneback(A,B,None,.5,4,21,4,7,1.5,0);m=mask(I[a][y0:y1,x0:x1],s,v);O[k].append(np.median(np.hypot(f[...,0],f[...,1])[m]) if m.sum()>200 else np.nan)
    return {k:np.array(q) for k,q in O.items()}
F=np.load('../bird/F.npy',mmap_mode='r')
# the jay: only drawings that differ from the last one count as new
J=[np.array(F[i]) for i in range(0,840,5)];d=run(J,dict(head=(190,105,430,270),body=(235,270,490,470)),.45,.35)
def fr(n): return float(re.search(r'_([\d.]+)\.jpg',n)[1])
fs=sorted(glob.glob('shots/z*_*.jpg'),key=fr);I=[cv2.imread(f) for f in fs];h,w=I[0].shape[:2];t=np.array([fr(f) for f in fs]);bx=lambda a,b,c,e:(int(a*w),int(b*h),int(c*w),int(e*h))
c=run(I,dict(head=bx(.44,.30,.63,.47),body=bx(.43,.47,.68,.71)),.16,.5)
np.save('mj.npy',np.array([d['head'],d['body']]));np.save('mc.npy',np.array([c['head'],c['body']]))
print('jay   head',np.round(d['head'],1).tolist());print('jay body',np.round(d['body'],1).tolist())
print('cub t',t[0],t[-1],len(t));print('cub head',np.round(c['head'],1).tolist());print('cub body',np.round(c['body'],1).tolist())
print('---- as a share of the animal\'s own height, perched only')
from collections import OrderedDict
for nm,q,H,n in(('jay',d,345,86),('cub',c,.41*h,83)):
    for k in('head','body'):
        v=q[k][:n]/H*100;print(nm,k,'still(<0.15%%): %.0f%%'%(np.mean(v<.15)*100),'median %.2f'%np.median(v),'90th %.2f'%np.percentile(v,90),'max %.1f'%v.max())
