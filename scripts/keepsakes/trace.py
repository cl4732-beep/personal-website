# trace.py: the trophy's face, straightened from the photo and turned into clean outlines
import cv2,numpy as np,json
I='/tmp/claude-0/-home-user-personal-website/732a17a1-f78f-5177-8c83-c628c5ad6ddd/images/9.jpg'
im=cv2.imread(I);W,H=2000,1130
src=np.float32([[28,655],[543,681],[570,380],[28,352]]);dst=np.float32([[0,H],[W,H],[W,0],[0,0]])+np.float32([0,340])
M=cv2.getPerspectiveTransform(src,dst);w=cv2.warpPerspective(im,M,(W,H+340),flags=cv2.INTER_CUBIC)
G=cv2.cvtColor(w,cv2.COLOR_BGR2GRAY);g=cv2.GaussianBlur(G,(0,0),4);g[850:1230]=cv2.GaussianBlur(G,(0,0),1.6)[850:1230]
pts=[(28,352),(52,341),(100,361),(176,317),(181,292),(241,260),(318,336),(346,331),(379,314),(433,368),(470,351),(511,379),(569,373)]
top=cv2.perspectiveTransform(np.float32([pts]),M)[0]
poly=np.vstack([top,[[W,H+340],[0,H+340]]]).astype(np.int32)
mask=np.zeros(g.shape,np.uint8);cv2.fillPoly(mask,[poly],255);mask=cv2.erode(mask,np.ones((25,25)))
b=((g>150)&(mask>0)).astype(np.uint8)*255
b[:, :]=np.where(np.arange(b.shape[0])[:,None]>1300,0,b)
cs,h=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
out={'peaks':[],'words':[]}
def smooth(c,eps,k=9):
    c=c[:,0,:].astype(float);n=len(c)
    s=np.stack([np.convolve(np.r_[c[-k:,i],c[:,i],c[:k,i]],np.ones(2*k+1)/(2*k+1),'same')[k:-k] for i in(0,1)],1)
    a=cv2.approxPolyDP(s.astype(np.float32)[:,None],eps,True)[:,0];return [[round(float(x)/W,4),round(1-(float(y))/W,4)] for x,y in a]
ys=[]
for c,hh in zip(cs,h[0]):
    if cv2.contourArea(c)<350:continue
    x,y,ww,hhh=cv2.boundingRect(c)
    if x>1980 or (x<600 and y<100):continue
    kind='peaks' if y+hhh<930 else 'words';ys.append((kind,x,y,ww,hhh,int(cv2.contourArea(c))))
    out[kind].append(smooth(c,2.2,9) if kind=='peaks' else smooth(c,3.4,2))
# measured from the foot of the plate: y up, width 1
base=1-(H+340)/W
out={k:[[[x,round(y-base,4)] for x,y in p] for p in v] for k,v in out.items()}
out['edge']=[[round(float(x)/W,4),round(1-float(y)/W-base,4)] for x,y in top]
print(sorted(ys));json.dump(out,open('trophy.json','w'),separators=(',',':'));print(len(open('trophy.json').read()))
C=np.full((1480,W,3),90,np.uint8)
f=lambda ps:np.array([[x*W,(1-(y+base))*W] for x,y in ps],np.int32)
cv2.fillPoly(C,[f(out['edge']+[[1,0],[0,0]])],(20,20,20));cv2.fillPoly(C,[f(p) for p in out['peaks']+out['words']],(240,240,240))
cv2.imwrite('trace.png',np.hstack([cv2.resize(w,(800,592)),cv2.resize(C,(800,592))]))
