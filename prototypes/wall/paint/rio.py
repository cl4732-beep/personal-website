from brush import *
def swirl(h,w,centres,base=0.):
    """A sky that turns: a slow drift with whirlpools in it."""
    y,x=np.mgrid[0:h,0:w].astype(np.float32);u=np.ones((h,w),np.float32)*np.cos(base);v=np.ones((h,w),np.float32)*np.sin(base)+.35*np.sin(x/w*7.)
    for cx,cy,R,s in centres:
        dx,dy=x-cx,y-cy;d=np.sqrt(dx*dx+dy*dy)+1e-3;g=s*np.exp(-(d/R)**2)*2.6;u+=-dy/d*g;v+=dx/d*g
    return np.arctan2(v,u).astype(np.float32)
def along(A,n,L):
    """Smear noise along the directions: the light and dark threads of a painted sky."""
    h,w=A.shape;y,x=np.mgrid[0:h,0:w].astype(np.float32);acc=n.copy();c,s=np.cos(A),np.sin(A)
    for sg in (1,-1):
        px,py=x.copy(),y.copy()
        for i in range(L):
            a=cv2.remap(c,px,py,1,borderMode=1);b=cv2.remap(s,px,py,1,borderMode=1);px+=sg*a*1.5;py+=sg*b*1.5;acc+=cv2.remap(n,px,py,1,borderMode=1)
    acc/=2*L+1;acc-=blur(acc,30);return np.clip(acc/(acc.std()*3)+.5,0,1)
def edge(h,w,dx,dy,amp,seed,top=1.,bottom=1.):
    """Where the painting stops: strokes thin out one by one, as if the brush had gone elsewhere."""
    y,x=np.mgrid[0:h,0:w].astype(np.float32);n=(noise(h,w,h*.24,seed)-.5)*amp*.55+(noise(h,w,h*.09,seed+1)-.5)*amp*.25
    lo=lambda s,k:np.interp(np.linspace(0,1,k),np.linspace(0,1,9),np.random.default_rng(seed+s).uniform(.35,1.75,9)).astype(np.float32)
    X=np.clip(np.where(x<w/2,x/(dx*blur(lo(1,h)[:,None],h*.03)),(w-x)/(dx*blur(lo(2,h)[:,None],h*.03))),0,1);Y=np.clip(np.where(y<h/2,y/(dy*top*blur(lo(3,w)[None],w*.03)),(h-y)/(dy*bottom*blur(lo(4,w)[None],w*.03))),0,1);e=1-np.sqrt(np.clip((1-X)**2+(1-Y)**2,0,2));f=np.clip(np.minimum(np.minimum(x,w-x),np.minimum(y,h-y))/60.,0,1);e=np.clip(e,0,1);return np.clip(e*1.3+n*np.clip(e*5,0,1),0,1)*f
def poly(h,w,P,s=1.5):
    m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.round(np.array(P,np.float32)*8).astype(np.int32)],255,cv2.LINE_AA,3);return blur(m.astype(np.float32)/255,s)
def local(l,s=26,k=1.7): c=blur(l,.8);m=blur(l,s);return np.clip((c-m)*k+m,0,1)
def fit(D,M,A,W):
    h,w=M.shape;H=round(h*W/w);f=lambda z:cv2.resize(z,(W,H),interpolation=cv2.INTER_AREA if W<w else cv2.INTER_LINEAR);return f(D),f(M),(.5*np.arctan2(f(np.sin(2*A)),f(np.cos(2*A)))).astype(np.float32)
B=[.0068,.0042,.0027,.0018]
def sizes(k=1.,cov=1.,tol=1.,keep=1.):
    return [dict(r=B[0]*k,long=34,gap=1.35,tol=.5*tol,keep=.06*keep,cover=.34*cov,vary=.16,load=.7),dict(r=B[1]*k,long=30,gap=1.3,tol=.38*tol,keep=.06*keep,cover=.4*cov,vary=.2,load=.85),dict(r=B[2]*k,long=26,gap=1.3,tol=.32*tol,keep=.075*keep,cover=.44*cov,vary=.2,load=.95),dict(r=B[3]*k,long=24,gap=1.5,tol=.32*tol,keep=.1*keep,cover=.5*cov,vary=.16,load=1.05)]

def cut(m,grow=0.): return np.clip(blur(m.astype(np.float32),1.2)*1.5-.25+grow,0,1)
def photo(rgb,sat=1.25,colour=.8,k=1.4,s=30,lo=.02,hi=.95,g=1.):
    """The picture's colours in the four pigments, its local contrast raised first."""
    l=lum(rgb);n=lift(local(l,s,k),lo,hi,g);return mix(np.clip(rgb*((n+.02)/(l+.02))[...,None],0,1),sat,colour)
def bg(st,D,M,A,ppm,sz,seed=1,**k): D=D*(.42+.58*np.clip(M*1.25,0,1))[...,None];a,C=paint(D,M,A,ppm,sz,seed,**k);st+=a;return C
def family(D,gold=1.,deep=1.):
    """One hand, one box of paints: shadows go to cobalt, orange to gold, black never appears."""
    D=D.copy();c,y,g,m=[D[...,i] for i in range(4)];dark=np.clip(c*1.1+g*.4+m*.5,0,1.4)
    q=np.clip((dark-.55)/.6,0,1)
    D[...,1]=np.minimum(y,.95)*(1-.75*q)*gold;D[...,3]=m*(1-.72*np.clip(y,0,1))*(1-.55*q);D[...,2]=np.minimum(g*(1-.35*q),.8);D[...,0]=np.minimum(c*(.86+.1*deep)+.12*q,1.02*deep);return D
def dabs(st,P,r,d,rng,n=1,layer=4):
    for x,y in P: 
        for _ in range(n): ink(st,[(x-r*rng.uniform(1.2,2.4),y+rng.normal(0,r*.3)),(x+r*rng.uniform(1.2,2.4),y+rng.normal(0,r*.3))],r*rng.uniform(.7,1.1),np.array(d)*rng.uniform(.75,1.15),layer)
