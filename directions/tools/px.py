import json,re,numpy as np
from PIL import Image
L=lambda a:(lambda v:v@np.array([.2126,.7152,.0722]))(np.where(a/255<=.04045,a/255/12.92,((a/255+.055)/1.055)**2.4))
for j in json.load(open('shots/px.json')):
    im=np.asarray(Image.open(j['f']).convert('RGB')).astype(float);o=[]
    for t in j['t']:
        x0,y0,x1,y1=[int(v) for v in t['b']];p=im[max(y0,0):y1,max(x0,0):x1].reshape(-1,3)
        if not len(p):continue
        c=[float(v) for v in re.findall(r'[\d.]+',t['c'])];a=c[3] if len(c)>3 else 1;f=np.array(c[:3])*a+p*(1-a);A,B=L(f),L(p);k=(np.maximum(A,B)+.05)/(np.minimum(A,B)+.05)
        o.append((round(float(np.percentile(k,5)),1),t['t'],3 if t['s']>=24 else 4.5))
    bad=[x for x in o if x[0]<x[2]];print(j['n'],'worst',min(o)[0] if o else '-', 'FAIL '+str(bad) if bad else 'ok',f'({len(o)} texts)')
