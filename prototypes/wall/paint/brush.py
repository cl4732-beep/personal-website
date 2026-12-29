"""Paint a picture as fine strokes of four tile pigments. Densities add, as glaze does, so light goes down first."""
import numpy as np,cv2
from numba import njit
from PIL import Image
# what each pigment takes out of the light (r,g,b): cobalt, antimony yellow, copper green, manganese
K=np.array([[4.2,2.35,.62],[.06,.62,3.3],[2.7,.42,1.55],[.75,2.7,1.0]],np.float32)
def load(p,box=None,w=None):
    im=Image.open('../refs/src/%s.png'%p).convert('RGB')
    if box: im=im.crop(box)
    if w: im=im.resize((w,round(w*im.height/im.width)),Image.LANCZOS)
    return np.asarray(im).astype(np.float32)/255
def lum(a): return a@np.array([.3,.59,.11],np.float32)
def blur(a,s): return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def lift(l,lo,hi,g=1.): return np.clip((l-lo)/(hi-lo),0,1)**g
def noise(h,w,s,seed=0):
    r=np.random.default_rng(seed);a=r.random((max(2,int(h/s)+3),max(2,int(w/s)+3))).astype(np.float32);return np.clip(cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC),0,1)
def mix(rgb,sat=1.,colour=1.,n=60):
    """The pigments that give this colour. colour 0: cobalt alone at the same darkness."""
    g=lum(rgb)[...,None];x=np.clip(g+(rgb-g)*sat,.012,1);d=-np.log(x)
    M=K@K.T;b=np.maximum(d@K.T,1e-6);c=b/ np.trace(M)
    for _ in range(n): c=c*b/np.maximum(c@M,1e-6)
    one=np.zeros_like(c);one[...,0]=(-np.log(np.clip(g[...,0],.012,1)))/(K[0]@np.array([.3,.59,.11],np.float32))
    return (c*colour+one*(1-colour)).astype(np.float32)
def show(C): return (np.clip(np.array([1.,.995,.985])*np.exp(-C@K),0,1)*255).astype(np.uint8)
def flow(l,s=3.,big=5.):
    """Directions along the form, from the picture's own edges."""
    l=blur(l,s*.5);gx=cv2.Scharr(l,cv2.CV_32F,1,0);gy=cv2.Scharr(l,cv2.CV_32F,0,1);xx,yy,xy=blur(gx*gx,big),blur(gy*gy,big),blur(gx*gy,big)
    a=.5*np.arctan2(2*xy,xx-yy)+np.pi/2;co=np.sqrt((xx-yy)**2+4*xy*xy)/(xx+yy+1e-6);st=np.sqrt(xx+yy);return a.astype(np.float32),(co*np.clip(st/(np.percentile(st,85)+1e-6),0,1)).astype(np.float32)
def blend(a,wa,b,wb):
    c=np.cos(2*a)*wa+np.cos(2*b)*wb;s=np.sin(2*a)*wa+np.sin(2*b)*wb;return (.5*np.arctan2(s,c)).astype(np.float32)
@njit(cache=True)
def trace(A,D,M,x,y,ds,n,tol,dx0,dy0):
    H,W=A.shape;P=np.zeros((n,2),np.float32);k=0;d0=D[int(y),int(x)].copy();px,py=dx0,dy0
    for i in range(n):
        xi,yi=int(x),int(y)
        if xi<1 or yi<1 or xi>=W-1 or yi>=H-1 or M[yi,xi]<.04: break
        e=0.
        for c in range(4): e+=abs(D[yi,xi,c]-d0[c])
        if k>2 and e>tol: break
        P[k,0]=x;P[k,1]=y;k+=1;a=A[yi,xi];u,v=np.cos(a),np.sin(a)
        if u*px+v*py<0: u,v=-u,-v
        if k>1:
            u,v=.55*px+.45*u,.55*py+.45*v;q=np.sqrt(u*u+v*v)+1e-6;u/=q;v/=q
        px,py=u,v;x+=u*ds;y+=v*ds
    return P[:k]
@njit(cache=True)
def near(P,k,r,H,W):
    """Distance to the stroke and place along it, for the pixels the stroke can reach."""
    R=int(np.ceil(r))+1;x0=max(0,int(P[:k,0].min())-R);x1=min(W,int(P[:k,0].max())+R+1);y0=max(0,int(P[:k,1].min())-R);y1=min(H,int(P[:k,1].max())+R+1)
    B=np.full((max(0,y1-y0),max(0,x1-x0)),1e9,np.float32);J=np.zeros_like(B);G=np.zeros_like(B)
    for j in range(k-1):
        ax,ay=P[j,0],P[j,1];bx,by=P[j+1,0]-ax,P[j+1,1]-ay;L=bx*bx+by*by+1e-9
        for yy in range(max(y0,int(min(ay,ay+by))-R),min(y1,int(max(ay,ay+by))+R+1)):
            for xx in range(max(x0,int(min(ax,ax+bx))-R),min(x1,int(max(ax,ax+bx))+R+1)):
                t=min(1.,max(0.,((xx-ax)*bx+(yy-ay)*by)/L));ex,ey=xx-ax-bx*t,yy-ay-by*t;q=ex*ex+ey*ey
                if q<B[yy-y0,xx-x0]: B[yy-y0,xx-x0]=q;J[yy-y0,xx-x0]=j+t;G[yy-y0,xx-x0]=np.sign(bx*ey-by*ex)
    return B,J,G,x0,y0
@njit(cache=True)
def lay(P,k,r,O,C,D,put,den,over):
    H,W=O.shape;cov=0.;n=0;miss=np.zeros(4,np.float32);B,J,G,x0,y0=near(P,k,r,H,W)
    for a in range(B.shape[0]):
        for b in range(B.shape[1]):
            if B[a,b]>r*r: continue
            u=J[a,b]/max(1,k-1);w=r*(1.-.55*abs(2*u-.86)**2.4);d=np.sqrt(B[a,b])
            if d<w:
                yy,xx=y0+a,x0+b
                if put:
                    s=min(1.,w-d);O[yy,xx]=max(O[yy,xx],s)
                    for c in range(4): C[yy,xx,c]+=den[c]*s
                else:
                    cov+=O[yy,xx];n+=1
                    for c in range(4): miss[c]+=D[yy,xx,c]-C[yy,xx,c]
    if n:
        cov/=n
        for c in range(4): miss[c]/=n
    return cov,n,miss
def paint(D,M,A,ppm,sizes,seed=1,free=None,look=True):
    """D densities (h,w,4), M where paint may go, A directions, sizes: dicts r(m) long gap tol keep cover vary.
    Returns strokes [(layer, points in metres, r, density4)] and the finished canvas."""
    H,W=M.shape;C=np.zeros((H,W,4),np.float32);out=[];rng=np.random.default_rng(seed);D=np.ascontiguousarray(D,np.float32);M=np.ascontiguousarray(M,np.float32);A=np.ascontiguousarray(A,np.float32)
    lw=np.array([1.6,.55,1.,1.05],np.float32)
    for li,S in enumerate(sizes):
        r=S['r']*ppm;Db=blur(D,max(.6,r*.55));O=np.zeros((H,W),np.float32);g=max(1.6,r*S.get('gap',1.25));ys,xs=np.mgrid[g/2:H:g,g/2:W:g];q=np.c_[xs.ravel(),ys.ravel()]+rng.uniform(-g*.5,g*.5,(xs.size,2));q=q[(q[:,0]>1)&(q[:,1]>1)&(q[:,0]<W-2)&(q[:,1]<H-2)]
        lack=((Db-C)*lw).sum(2)[q[:,1].astype(int),q[:,0].astype(int)];q=q[np.argsort(-lack+rng.uniform(0,.25,len(q)))]
        det=S.get('where')
        for x,y in q:
            xi,yi=int(x),int(y)
            if M[yi,xi]**(1.15+.75*li)<rng.uniform(.03,.97)**1.5: continue
            if det is not None and det[yi,xi]<rng.random(): continue
            if ((Db[yi,xi]-C[yi,xi])*lw).sum()<S['keep']: continue
            n=int(S['long']*rng.uniform(.6,1.25));ds=max(1.,r*.55);a=A[yi,xi]+rng.normal(0,S.get('loose',.05))
            f=trace(A,Db,M,x,y,ds,n//2+2,S['tol'],np.cos(a),np.sin(a));b=trace(A,Db,M,x,y,ds,n//2+2,S['tol'],-np.cos(a),-np.sin(a));P=np.concatenate([b[::-1],f[1:]])
            k=len(P)
            if k<4: continue
            cov,m,miss=lay(P,k,r,O,C,D,False,miss0,0.)
            if cov>S['cover']: continue
            den=np.maximum(miss,0)*S.get('load',.92)
            if (den*lw).sum()<S['keep']*.8: continue
            den=den*(1+rng.normal(0,S['vary']));j=rng.normal(0,S['vary']*.5,4);den=np.clip(den*(1+j),0,1.6).astype(np.float32)
            rr=r*rng.uniform(.8,1.15);lay(P,k,rr,O,C,D,True,den,0.);out.append((li,P/ppm,rr/ppm,den))
    return out,C
miss0=np.zeros(4,np.float32)
def preview(st,w,h,ppm,seed=3):
    """The strokes as the wall will draw them: tapered, streaked, darker where the brush lifts."""
    H,W=int(h*ppm),int(w*ppm);C=np.zeros((H,W,4),np.float32);rng=np.random.default_rng(seed)
    for li,P,r,d in st: _strk(np.ascontiguousarray(P*ppm,np.float32),len(P),float(r*ppm),C,d,rng.random()*100)
    return C
@njit(cache=True)
def _strk(P,k,r,C,den,sd):
    H,W=C.shape[:2];B,J,G,x0,y0=near(P,k,r+.5,H,W)
    for a in range(B.shape[0]):
        for b in range(B.shape[1]):
            if B[a,b]>(r+.5)**2: continue
            u=J[a,b]/max(1,k-1);w=r*(1.-.55*abs(2*u-.86)**2.4);d=np.sqrt(B[a,b]);s=min(1.,max(0.,w-d+.5))
            if s>0:
                v=G[a,b]*d/max(w,.5);h=.5+.5*np.sin(v*7+sd+np.sin(u*3+sd)*.8)*np.cos(v*13+sd*3);e=.76+.3*h+.24*max(0.,abs(v)-.55)
                for c in range(4): C[y0+a,x0+b,c]+=den[c]*s*e
def ink(st,P,r,den,layer=4):
    """A line put down by hand."""
    P=np.asarray(P,np.float32);t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(5,int(t[-1]/.006));q=np.linspace(0,t[-1],n);st.append((layer,np.c_[np.interp(q,t,P[:,0]),np.interp(q,t,P[:,1])].astype(np.float32),r,np.asarray(den,np.float32)))
