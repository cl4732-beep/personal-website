# The macaw (arara-azul): a soft body, then feathers. Every flight feather has a bone of its own, so the wings really fold.
# Rest pose: flying flat, wings and tail spread, facing +x, y up, metres, life size.
import numpy as np, json, struct, zlib
from skimage import measure
rng=np.random.default_rng(11);A=lambda *a:np.array(a,float)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
NP,NS,NT=8,8,4
B=[('body',-1,(-.040,0,0)),('chest',0,(.045,.004,0)),('neck',1,(.105,.022,0)),('head',2,(.178,.050,0)),('jaw',3,(.212,.046,0)),('rump',0,(-.110,.010,0))]
def add(n,p,j): B.append((n,p,tuple(float(v) for v in j)));return len(B)-1
FE=[] # feathers: bone, base, direction, length, half width, kind, order, side
SH,EL,WR,TP=A(.060,.040,.050),A(.020,.046,.155),A(.066,.048,.285),A(.050,.048,.380)
for s,z in(('L',-1),('R',1)):
    m=A(1,1,z);a=add('arm'+s,1,SH*m);f=add('fore'+s,a,EL*m);h=add('hand'+s,f,WR*m)
    for i in range(NS): # from the body outwards
        u=i/(NS-1);p=(SH+(EL-SH)*(.35+.65*(i/2.)) if i<2 else EL+(WR-EL)*((i-1.6)/(NS-1.6)));p=p+A(-.006,-.0016*i,0);an=np.radians([-6,-2,1,3,5,6,7,8][i]);d=A(-np.cos(an),0,np.sin(an))
        b=add('S%d'%i+s,a if i<2 else f,p*m);FE.append((b,p*m,d*m,[.150,.172,.188,.196,.200,.203,.208,.214][i],.0265,'sec',i,z))
    for i in range(NP):
        u=i/(NP-1);p=WR+(TP-WR)*u+A(-.004,-.0128-.0016*i,0);an=np.radians(12+70*u**1.12);d=A(-np.cos(an),0,np.sin(an))
        b=add('P%d'%i+s,h,p*m);FE.append((b,p*m,d*m,[.226,.246,.268,.288,.302,.306,.296,.262][i],.0225-.0055*u,'pri',i,z))
for s,z in(('L',-1),('R',1)):
    m=A(1,1,z)
    for i in range(NT):
        an=np.radians([1.5,6,11,16][i]);p=A(-.135,.012-.0022*i,.006+.007*i);d=A(-np.cos(an),0,np.sin(an));b=add('T%d'%i+s,5,p*m);FE.append((b,p*m,d*m,[.500,.455,.385,.305][i],[.0190,.0185,.0180,.0165][i],'tail',i,z))
for s,z in(('L',-1),('R',1)):
    t=add('thigh'+s,0,(-.030,-.046,.036*z));k=add('shank'+s,t,(.012,-.098,.036*z));add('foot'+s,k,(-.006,-.130,.036*z))
N=[b[0] for b in B];ix={n:i for i,n in enumerate(N)};J=np.array([b[2] for b in B]);print('bones',len(B),'feathers',len(FE))
S=[]
def cone(b,a,c,r1,r2,sq=(1,1,1),k=.018): S.append((ix[b],A(*a),A(*c),r1,r2,A(*sq),k))
def two(b,a,c,r1,r2,k=.010):
    for s,z in(('L',-1),('R',1)): cone(b+s,(a[0],a[1],a[2]*z),(c[0],c[1],c[2]*z),r1,r2,k=k)
cone('rump',(-.165,.010,0),(-.105,.004,0),.020,.046);cone('body',(-.105,.002,0),(-.020,-.006,0),.050,.070);cone('chest',(-.010,-.006,0),(.070,-.002,0),.072,.066)
cone('neck',(.085,.010,0),(.150,.038,0),.060,.052);cone('head',(.172,.058,0),(.194,.064,0),.0500,.0480);cone('head',(.196,.044,-.014),(.196,.044,.014),.038,.038)
UB=[((.224,.060,0),(.246,.057,0),.0300,.0265),((.246,.057,0),(.266,.043,0),.0262,.0200),((.266,.043,0),(.276,.020,0),.0195,.0125),((.276,.020,0),(.276,-.003,0),.0120,.0060),((.276,-.003,0),(.269,-.020,0),.0058,.0012)]
for a,c,r1,r2 in UB: cone('head',a,c,r1,r2,(1,1,1.42),.007)
LB=[((.206,.020,0),(.226,.006,0),.0235,.0210),((.226,.006,0),(.246,.008,0),.0205,.0130),((.246,.008,0),(.254,.018,0),.0120,.0060)]
for a,c,r1,r2 in LB: cone('jaw',a,c,r1,r2,(1,1,1.12),.006)
two('thigh',(-.036,-.040,.034),(.006,-.086,.036),.034,.0190);two('shank',(.011,-.097,.036),(-.004,-.124,.036),.0105,.0095,.006)
RL=.0215 # the limb she holds
for s,z in(('L',-1),('R',1)):
    c0=A(-.006,-.130-RL-.004,.036*z)
    for dz,a0,sg,L in((-.0085,72,1,118),(.0085,72,1,132),(-.0070,108,-1,98),(.0080,108,-1,112)):
        q=[c0+A((RL+.0062)*np.cos(np.radians(a0-sg*L*t)),(RL+.0062)*np.sin(np.radians(a0-sg*L*t)),dz*(.5+.9*t)) for t in np.linspace(0,1,5)]
        for i in range(4): cone('foot'+s,q[i],q[i+1],.0082-.0012*i if i<3 else .0045,.0074-.0012*i if i<3 else .0010,k=.004)
    cone('foot'+s,(-.006,-.126,.036*z),(-.006,-.134,.036*z),.0100,.0110,k=.006)
two('arm',tuple(SH*A(1,1,1)-A(.004,.004,.016)),tuple(EL),.0270,.0160);two('fore',tuple(EL),tuple(WR),.0165,.0120);two('hand',tuple(WR),tuple(TP),.0120,.0050)
def rcone(P,a,b,r1,r2,sq):
    ab=b-a;t=np.clip(((P-a)*1@ab)/max(ab@ab,1e-9),0,1);d=(P-a-t[...,None]*ab)*sq;return np.linalg.norm(d,axis=-1)-(r1+(r2-r1)*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
GR={}
for i,q in enumerate(S): GR.setdefault('jaw' if N[q[0]]=='jaw' else 'main',[]).append(q)
def field(P,each=False,g='main'):
    D=np.full((len(B),)+P.shape[:-1],9.);d=None
    for b,a,c,r1,r2,sq,k in GR[g]:
        e=rcone(P,a,c,r1,r2,sq);D[b]=np.minimum(D[b],e);d=e if d is None else smin(d,e,k)
    return (d,D) if each else d
def grad(P,g='main',e=.0015): return np.stack([field(P+A(*(e*(i==j) for j in range(3))),g=g)-field(P-A(*(e*(i==j) for j in range(3))),g=g) for i in range(3)],-1)
def mesh(g,h,lo,hi):
    n=np.ceil((hi-lo)/h).astype(int)+1;G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1);V,F,_,_=measure.marching_cubes(field(G,g=g),0);return V*h+lo,F
def skin(P,g='main'):
    _,D=field(P,1,g);D=D.T.copy();d=D-D.min(1,keepdims=True);w=np.exp(-d/.0075)
    for i,nm in enumerate(N):
        if nm[-1] in'LR' and nm not in('L','R'): w[:,i]*=np.clip(.5+P[:,2]*(1 if nm[-1]=='R' else -1)/.010,0,1)
    k=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,k,1);return k,q/q.sum(1,keepdims=True)
def meet(y,z,x0=.40,g='main'): # from the side
    p=A(x0,y,z)
    for _ in range(300):
        e=field(p[None],g=g)[0]
        if e<.0003: break
        p=p+A(0,0,-1)*max(e*.7,.0003)
    return p
EYE=meet(.0745,.20,x0=.2030);EX,EY,EZ=EYE;print('eye',EYE)
bill=lambda x,y:x+.10*(y-.05)-.2215-.010*np.exp(-((y-.088)/.012)**2) # >0: horn, not feathers
def look(P,Nn,K,W,g='main'):
    """tone, ochre, violet"""
    on=lambda *q:sum((W*(K==ix[m])).sum(1) for m in q);x,y,z=P.T;az=np.abs(z);up=Nn[:,1];wob=.010*np.sin(x*71+z*33)+.007*np.sin(x*151-z*67+y*49)
    head=on('head','jaw');neck=on('neck');legs=on('shankL','shankR','footL','footR');th=on('thighL','thighR');wing=on(*[q+s for q in('arm','fore','hand') for s in'LR']);o=np.zeros(len(P));v=np.zeros(len(P))
    t=.62+.10*sm(-.1,.5,up)-.16*sm(-.2,-.8,up)*sm(-.05,.05,x)+.22*sm(-.2,-.75,up)*sm(-.05,-.12,x)+wob*3 # blue, deeper under the tail
    t=t*(1-head)+head*(.50+.16*sm(.075,.105,y)+wob*2.5)+neck*-.08*sm(.2,-.4,up);t+=.30*wing*sm(.4,-.4,up)+.10*th;v+=.16+.20*neck+.22*sm(0,-.8,up)
    if g=='main':
        horn=bill(x,y)>0;hl=1.10+.14*sm(.262,.275,x+.3*(.03-y))+.05*np.sin(x*400+y*260)-.50*np.exp(-((az-.0150)/.0030)**2)*sm(.028,.044,y)*sm(.275,.260,x)*sm(.232,.240,x);t=np.where(horn&(head>.5),hl,t);v=np.where(horn&(head>.5),.55,v)
        nare=bump(P,(.222,.0835,.020),A(.0045,.004,.012));t=np.where(nare>.5,1.2,t)
        r=np.hypot((x-EX),(y-EY)*1.02)/.0150;ang=np.arctan2(y-EY,x-EX);rr=r-.20*np.exp(-((ang-2.55)/.42)**2)-.12*np.exp(-((ang+.5)/.4)**2);edge=(rr<1.18)&(az>.02);t=np.where(edge,.90,t)
        t=np.where(legs>.5,.98-.42*sm(.1,.8,up)*sm(-.16,-.13,y),t);v=np.where(legs>.5,.75,v);claw=(legs>.5)&(y<-.158);t=np.where(claw,1.22,t)
        ye=(jd(P)<.0205-.010*sm(.030,.055,y))&(bill(x,y)<.012)&(y<.056)&(y>-.004)&(x>.176);sk=ye;t=np.where(sk,.02,t);o=np.where(sk,1.22,o);v=np.where(sk,.10,v)
    else:
        t=1.12-.22*sm(.2,.8,Nn[:,0]*.6+up*.4)*sm(.02,.028,az);v=v*0+.55;sk=(x<.2190+.25*(y-.02))|((y>.0320-.5*(x-.2145))&(x<.238));t=np.where(sk,.02,t);o=np.where(sk,1.22,0);v=np.where(sk,.10,v)
    return np.clip(t,.0,1.3),o,v
bump=lambda P,c,r:np.exp(-(((np.c_[P[:,:2],np.abs(P[:,2])]-A(*c))/r)**2).sum(-1))
def jd(P): return field(P,g='jaw')
def patches(t,k=1.):
    L=A(.07,.32,.58,.86,1.22);c=(L[1:]+L[:-1])/2;o=np.full(len(t),L[0])
    for a,b,m in zip(L[:-1],L[1:],c): o+=(b-a)*sm(m-.045*k,m+.045*k,t)
    return o
def flow(P,Nn,K,W):
    x,y,z=P.T;on=lambda *q:sum((W*(K==ix[m])).sum(1) for m in q);d=np.tile(A(-1,-.05,0),(len(P),1));h=on('head','jaw')[:,None];c=norm(P-A(.236,.050,0));d=d*(1-h)+h*(c+A(-.5,0,0));d+=on('neck')[:,None]*np.c_[0*x,-.45*sm(.2,-.5,Nn[:,1]),0*x]
    for s in'LR':
        for q in('thigh','shank','foot'): d=np.where(on(q+s)[:,None]>.5,A(-.25,-1,0) if q!='foot' else A(1,-.4,0),d)
    hz=(bill(x,y)>-.001)&(h[:,0]>.5) # horn grows along the curve of the bill
    if hz.any():
        q=P[hz]*A(1,1,0);best=np.full(len(q),9.);dd=np.zeros_like(q)
        for a,c,r1,r2 in UB:
            a,c=A(*a),A(*c);u=(c-a)/np.linalg.norm(c-a);t=np.clip((q-a)@u,0,np.linalg.norm(c-a));e=np.linalg.norm(q-a-t[:,None]*u,axis=1);dd=np.where((e<best)[:,None],u,dd);best=np.minimum(best,e)
        d[hz]=dd
    d=d-Nn*(d*Nn).sum(1,keepdims=True);return norm(d+1e-6)
# ---- feathers: a blade with a front and a back, bent a little like a real one
def wid(u,kind): # how the vane widens and closes
    return np.minimum(1,(u/.16+.18))**.8*np.clip(1-np.clip((u-.74)/.26,0,1)**(2.4 if kind!='pri' else 1.8),0,1)**.5
def at(f,u,w): # u along, w across (-1..1; +1 is the leading, outer side)
    b,p,d,L,hw,kind,i,z=f;lead=np.cross(A(0,1,0),d)*(1 if np.cross(A(0,1,0),d)[0]>=0 else -1)
    if kind=='tail': lead=np.cross(A(0,1,0),d);lead=lead*(1 if lead[2]*z>0 else -1)
    off={'pri':(.62,1.38),'sec':(.80,1.2),'tail':(.95,1.05)}[kind];ww=np.where(w>0,w*off[0],w*off[1])*hw*wid(u,kind);y=-.10*L*u**2*(.5 if kind=='tail' else 1)-.10*np.abs(ww)*np.abs(w)
    return p+d*(u*L)[:,None]+lead*ww[:,None]+A(0,1,0)*y[:,None],lead
def blades():
    V=[];Nn=[];F=[];K=[];T=[];n=0;U=A(0,.14,.34,.54,.72,.84,.92,.972,1.);X=A(-1,0,1)
    for f in FE:
        for sd in(1,-1):
            u=np.repeat(U,3);w=np.tile(X,9);p,lead=at(f,u,w);p=p+A(0,.0007*sd,0);V.append(p);Nn.append(np.tile(A(0,sd,0),(27,1)));K.append(np.full(27,f[0]));T.append(ftone(f,u,w,sd))
            for i in range(8):
                for j in range(2):
                    a=n+i*3+j;q=[(a,a+1,a+4),(a,a+4,a+3)];o=np.cross(p[1]-p[0],p[4]-p[0])[1]*sd
                    F+=[t if o>0 else t[::-1] for t in q]
            n+=27
    T=[np.concatenate(q) for q in zip(*T)];return np.concatenate(V),np.concatenate(Nn),np.array(F),np.concatenate(K),T
def ftone(f,u,w,sd):
    kind,i=f[5],f[6]
    if sd>0:
        t=.80+.0*u;t=np.where(w>.35,.60,t);t=np.where(w<-.45,1.02 if kind!='tail' else .92,t);t=t+.22*sm(.80,1,u)*(kind!='tail');t=np.where(np.abs(w)<.10,1.16,t);v=.18+.25*sm(.5,1,u)
    else: t=1.04-.16*sm(-.2,.8,w)+.12*sm(.7,1,u);t=np.where(np.abs(w)<.09,.70,t);v=.85+0*u # below they are almost black, and brown with it
    return t,np.zeros(len(u))+(.10 if sd<0 else 0),v
if __name__=='__main__':
    V,F=mesh('main',.0052,A(-.20,-.195,-.40),A(.30,.13,.40));Nn=norm(grad(V));K,W=skin(V);t,o,v=look(V,Nn,K,W);t=patches(t,1.2)
    VJ,FJ=mesh('jaw',.0030,A(.17,-.03,-.035),A(.27,.055,.035));NJ=norm(grad(VJ,'jaw'));kj=np.zeros((len(VJ),4));kj[:,0]=ix['jaw'];wj=np.zeros((len(VJ),4));wj[:,0]=1;tj,oj,vj=look(VJ,NJ,kj,wj,'jaw')
    def shade(P,M): return np.clip(sum(np.clip(np.minimum(field(P+M*h),field(P+M*h,g='jaw')+.004)/h,0,1)*w for h,w in((.012,.35),(.03,.4),(.06,.25))),0,1)
    ao=shade(V,Nn);print('body',len(V),len(F),'jaw',len(VJ))
    Q=[]
    def scatter(n,V,F,g,dens):
        tri=V[F];ar=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2;w=ar*dens(tri.mean(1));f=rng.choice(len(F),n,p=w/w.sum());u=np.sqrt(rng.random(n));q=rng.random(n);P=tri[f,0]*(1-u)[:,None]+tri[f,1]*(u*(1-q))[:,None]+tri[f,2]*(u*q)[:,None]
        for _ in range(2): P=P-norm(grad(P,g))*field(P,g=g)[:,None]
        return P
    dn=lambda c:(1+4.2*sm(.12,.18,c[:,0])+2.*(c[:,1]<-.10))*np.where(np.abs(c[:,2])>.085,.35,1)
    from scipy.spatial import cKDTree
    TC=scatter(420,V,F,'main',dn);tree=cKDTree(TC);tone=np.clip(rng.normal(0,1,420),-1.4,1.1)
    for lay,(n,ls,wd,jit) in enumerate(((1500,1.,.0085,.10),(4300,.9,.0052,.12),(1100,1.,.0011,.16))):
        P=scatter(n,V,F,'main',dn);M=norm(grad(P));k,w=skin(P);D=flow(P,M,k,w);D=norm(D+np.cross(M,D)*rng.normal(0,jit,n)[:,None]);x,y,z=P.T
        hd=((k==ix['head'])*w).sum(1);nk=((k==ix['neck'])*w).sum(1);lg=np.isin(k[:,0],[ix[q+s] for q in('shank','foot') for s in'LR']);horn=(bill(x,y)>-.001)&(hd>.4);l=(.032-.016*hd-.004*nk)*ls*rng.uniform(.7,1.3,n);l=np.where(lg,.009,l);l=np.where(horn,.017*ls*rng.uniform(.8,1.3,n),l)
        TN=tone[tree.query(P)[1]];mid=P+D*(l*.42)[:,None];mid=mid-norm(grad(mid))*field(mid)[:,None];Mm=norm(grad(mid));km,wm=skin(mid);t1,o1,v1=look(mid,Mm,km,wm);t0,o0,_=look(P,M,k,w)
        a=patches(t0+.035*TN,.5);b=patches(t1+.035*TN,.5);pick=rng.random(n)<.5;tt=np.where(pick,a,b);yel=(o0>.5)|(o1>.5);tt=np.where(yel,np.where(o1>.5,t1,t0),tt);oo=np.where(yel,np.where((o1>.5)&(o0>.5),o1*rng.uniform(.72,1.12,n),0),o1);oo=np.where(yel&(oo==0),0,oo);tt=np.where(yel&(oo==0),t0*0+.72,tt);edge=np.abs(a-b);c=rng.random(n)
        r=wd*np.clip(l/.030,.35,1.2)*rng.uniform(.65,1.35,n)*np.where(edge>.2,.65,1);blue=(~yel)&(~horn)&(~lg)
        if lay==1: tt=np.where(blue,tt*(1+.13*TN)+rng.uniform(-.03,.03,n),tt);tt=np.where(blue&(c<.10),tt*.52,tt);tt=np.where(blue&(c>.93),tt+.24,tt)
        elif lay==0: tt=tt*(1+.08*TN*blue)
        else: ok=((edge>.15)|(c<.22))&~lg&~yel;l=np.where(ok,l,0);tt=np.where(c<.11,tt+.3,np.where(c<.22,tt*.5,tt))
        l=np.where(yel,np.minimum(l,.0085),l);r=np.where(yel,np.minimum(r,.0019),r);l=np.where(lg,l,l);r=np.where(lg,np.minimum(r,.0030),r)
        e=np.hypot(x-EX,y-EY);e2=np.hypot(x+D[:,0]*l*.9-EX,y+D[:,1]*l*.9-EY);far=np.abs(z)<.02;ring=(e<.0175)
        keep=(l>0)&(far|((e>.0125)&(e2>.0120)))&~((lay==2)&ring&~far);lift=(A(.03,.05,.16)[lay])*rng.uniform(.5,1.5,n)*np.where(horn|lg|yel,.2,1)
        vv=v1*rng.uniform(.4,1.6,n)*np.where(yel,0,1);q=np.c_[P,M,D,l,r,lift,np.clip(tt,0,1.3),oo,vv,shade(P,M),np.full(n,lay),rng.random(n),k,w];Q.append(q[keep])
    n=420;P=scatter(n,VJ,FJ,'jaw',lambda c:1+0*c[:,0]);M=norm(grad(P,'jaw'));kq=np.zeros((n,4));kq[:,0]=ix['jaw'];wq=np.zeros((n,4));wq[:,0]=1;tt,oo,vv=look(P,M,kq,wq,'jaw');ye=oo>.5;D=np.where(ye[:,None],np.c_[.45+0*P[:,0],-1+0*P[:,0],0*P[:,0]],A(1,.1,0));D=norm(D-M*(D*M).sum(1,keepdims=True));l=np.where(ye,.0095,.013)*rng.uniform(.7,1.3,n)
    Q.append(np.c_[P,M,D,l,np.where(ye,.0017,.0030)*rng.uniform(.7,1.3,n),l*0+.02,np.clip(tt*rng.uniform(.8,1.12,n)+ye*(rng.random(n)<.18)*.22,0,1.3),oo*rng.uniform(.72,1.1,n),vv,shade(P,M)*.4+.6,l*0+1,rng.random(n),kq,wq])
    # the strokes of each feather: broad ones along the vane, a dark shaft, a light leading edge
    def blade(f,u,w,sd,L,r,t,o,v,lay,an=0.,base=0.):
        p,lead=at(f,u,w);d=norm(f[2]+lead*(np.sign(w)*np.tan(an))[:,None] if np.any(an) else np.tile(f[2],(len(u),1)));d=norm(d+A(0,-.2,0)*u[:,None]*(.5 if f[5]=='tail' else 1));m=np.tile(A(0,sd,0),(len(u),1));p=p+A(0,.0009*sd,0);k=np.zeros((len(u),4));k[:,0]=f[0];W=np.zeros((len(u),4));W[:,0]=1
        Q.append(np.c_[p,m,d,L,r,L*0+.0,np.clip(t,0,1.3),o,v,np.clip(.62+.6*u+base,0,1),L*0+lay,rng.random(len(u)),k,W])
    for f in FE:
        b,p,d,L,hw,kind,i,z=f
        for sd,n in((1,26 if kind!='tail' else 40),(-1,14)):
            u=rng.uniform(0,.86,n);w=rng.uniform(-.85,.85,n);l=np.minimum(L*rng.uniform(.16,.34,n),(1.0-u)*L);tt,oo,vv=ftone(f,np.minimum(u+.1,1),w,sd);tt=np.where(np.abs(w)<.1,.8 if sd>0 else 1.,tt);c=rng.random(n);tt=patches(tt,.5)*(1+rng.normal(0,.09,n));tt=np.where((c<.16)&(sd>0),tt*.58,tt)
            blade(f,u,w,sd,l,hw*rng.uniform(.22,.42,n)*np.clip(l/.05,.5,1),tt,oo,vv*rng.uniform(.5,1.5,n),1,np.radians(9))
            n2=9;u=np.linspace(.0,.86,n2);blade(f,u,u*0+.0,sd,L*.17+u*0,.0011*(1.5-u),(1.2 if sd>0 else .50)+u*0,u*0,u*0+.4,1.5)
            if sd>0:
                n3=7;u=np.linspace(.12,.80,n3);blade(f,u,u*0+.90,sd,L*.15+u*0,.0016+u*0,.34+.1*rng.random(n3),u*0,u*0+.1,1.6);blade(f,u,u*0-.94,sd,L*.15+u*0,.0013+u*0,1.2+u*0,u*0,u*0+.4,1.6)
    # ---- coverts: rows of small rounded feathers over the roots, each a dab with a dark lip
    CV=[]
    for f in FE:
        b,p,d,L,hw,kind,i,z=f
        if kind=='tail':
            for dx,l0,h in((-.030,.105,.0095),(.0,.085,.0085)): CV.append((b,p-d*dx*0+d*(.02+dx*-.8)+A(0,.004+h*.3,0),d,l0,.0165,1,.70));CV.append((b,p+d*(.02+dx*-.8)-A(0,.006+h*.3,0),d,l0*1.15,.0165,-1,1.00))
        else:
            P_=kind=='pri';
            for row,(back,l0,hh,yy) in enumerate(((.012,.098 if not P_ else .092,.0165,.0048),(.004,.064,.0150,.0076),(-.007,.042,.0135,.0104))):
                for dv in((0,) if row==0 else (-.5,.5)):
                    side=np.cross(A(0,1,0),d);CV.append((b,p+d*back+side*dv*.024*(1 if side[2]*z>0 else -1)+A(0,yy+.001*(7-i)*.4,0),d,l0*rng.uniform(.92,1.08),hh*(.86 if P_ else 1),1,(.88,.74,.62)[row]+rng.normal(0,.035)))
            for row,(back,l0,yy) in enumerate(((.010,.088,-.0045),(.0,.052,-.0080))): CV.append((b,p+d*back+A(0,yy,0),d,l0,.0165,-1,(1.05,.80)[row]))
    print('coverts',len(CV));cv=[]
    for b,p,d,L,hw,sd,tc in CV:
        side=np.cross(A(0,1,0),d);k=[b,0,0,0,1,0,0,0];R=rng.random
        def put(q,dd,l,r,tt,vv,lay): cv.append([*(q),0,sd,0,*norm(dd),l,r,.0,min(1.3,max(0,tt)),0,vv,.92,lay,R(),*k])
        put(p+A(0,-.0008*sd,0),d,L*1.10,hw*1.26,max(tc+.40,1.12),.45,.6)                      # the dark lip shows as a rim
        for j in(-1,0,1): put(p+side*j*hw*.52,d-side*j*.10,L*rng.uniform(.78,.86),hw*.54,tc*(1+rng.normal(0,.05)),.18 if sd>0 else .7,1.1)
        if sd>0 and R()<.18: put(p+side*rng.uniform(-.5,.5)*hw+d*L*.2,d,L*.55,hw*.24,tc*.50,.1,1.4)
    Q.append(np.array(cv));Q=np.concatenate(Q);print('strokes',len(Q))
    V2,N2,F2,K2,(t2,o2,v2)=blades();k2=np.zeros((len(V2),4));k2[:,0]=K2;w2=np.zeros((len(V2),4));w2[:,0]=1
    F=np.r_[F,FJ+len(V),F2+len(V)+len(VJ)];V=np.r_[V,VJ,V2];Nn=np.r_[Nn,NJ,N2];t=np.r_[t,tj,t2];o=np.r_[o,oj,o2];v=np.r_[v,vj,v2];ao=np.r_[ao,ao[:len(VJ)]*0+.9,t2*0+.85];K=np.r_[K,kj,k2];W=np.r_[W,wj,w2]
    en=norm(grad(EYE[None]))[0];b=lambda a,t:np.asarray(a).astype(t).tobytes();sh=lambda a:b(np.round(np.clip(a,-1,1)*32000),'<i2');by=lambda a,k=1.:b(np.clip(np.round(np.asarray(a)*255/k),0,255),'u1');nb=lambda a:b(np.round(np.clip(a,-1,1)*127),'i1')
    out=b''.join([struct.pack('<4I',len(V),len(F),len(Q),0),sh(V),b(F,'<u2'),sh(Q[:,:3]),b(np.clip(np.round(Q[:,9:12]*A(1e6,8e6,3e4)/A(5,5,1)),0,65535),'<u2'),nb(Nn),by(np.c_[t,o,v,ao],1.3),b(K,'u1'),by(W),nb(Q[:,3:9]),by(Q[:,12:16],1.3),by(Q[:,16:17],2.4),by(Q[:,17:18]),b(Q[:,18:22],'u1'),by(Q[:,22:26])])
    open('macaw.bin','wb').write(out);print('verts',len(V),'faces',len(F),'bytes',len(out),'compressed',len(zlib.compress(out,9)))
    json.dump(dict(names=N,parent=[b[1] for b in B],joint=J.tolist(),eye=EYE.tolist(),eyen=en.tolist(),k=5,eyeS=[.0158,.0150,.0066],slant=0,bird=1,feather=[[N[f[0]],f[1].tolist(),f[2].tolist(),f[3],f[5],f[6]] for f in FE]),open('macaw.json','w'))
