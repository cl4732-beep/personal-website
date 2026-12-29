# The cub: a body made of soft shapes, each tied to a bone; then thousands of strokes laid along its fur.
import numpy as np, json, struct
from skimage import measure
rng=np.random.default_rng(7)

A=lambda *a:np.array(a,float)
# ---- bones: name, parent, joint (rest pose, facing +x, y up, metres)
B=[('pelvis',-1,(-.150,.285,0)),('spine',0,(-.070,.292,0)),('chest',1,(.030,.288,0)),('neck',2,(.120,.318,0)),('head',3,(.180,.385,0)),('jaw',4,(.225,.378,0)),
 ('earL',4,(.190,.462,-.046)),('tipL',6,(.182,.484,-.052)),('earR',4,(.190,.462,.046)),('tipR',8,(.182,.484,.052)),
 ('tail1',0,(-.200,.290,0)),('tail2',10,(-.262,.262,0)),('tail3',11,(-.318,.222,0))]
for s,z in(('L',-1),('R',1)):
    i=len(B);B+=[('arm'+s,2,(.085,.225,.052*z)),('fore'+s,i,(.062,.150,.054*z)),('hand'+s,i+1,(.074,.052,.052*z))]
for s,z in(('L',-1),('R',1)):
    i=len(B);B+=[('thigh'+s,0,(-.150,.245,.050*z)),('shin'+s,i,(-.105,.160,.060*z)),('hock'+s,i+1,(-.172,.092,.054*z)),('foot'+s,i+2,(-.158,.040,.054*z))]
N=[b[0] for b in B];ix={n:i for i,n in enumerate(N)};J=np.array([b[2] for b in B])
# ---- shapes: round cones a->b
S=[]
def cone(b,a,c,r1,r2,sq=(1,1,1)): S.append((ix[b],A(*a),A(*c),r1,r2,A(*sq)))
def two(b,a,c,r1,r2):
    for s,z in(('L',-1),('R',1)): cone(b+s,(a[0],a[1],a[2]*z),(c[0],c[1],c[2]*z),r1,r2)
cone('pelvis',(-.158,.268,0),(-.10,.272,0),.066,.070);cone('spine',(-.10,.265,0),(-.01,.262,0),.071,.076);cone('chest',(-.01,.262,0),(.085,.262,0),.077,.078)
cone('chest',(.09,.245,0),(.115,.262,0),.066,.060);cone('neck',(.095,.285,0),(.165,.365,0),.066,.056)
cone('head',(.192,.412,0),(.212,.417,0),.069,.064) # skull
cone('head',(.207,.388,-.034),(.207,.388,.034),.046,.046) # cheeks
cone('head',(.244,.430,-.021),(.244,.430,.021),.030,.030) # brow
cone('head',(.245,.394,0),(.288,.384,0),.037,.0255) # muzzle
cone('head',(.288,.381,-.009),(.288,.381,.009),.0205,.0205)
cone('jaw',(.232,.368,0),(.282,.3615,0),.024,.0140)
cone('tail1',(-.200,.285,0),(-.262,.258,0),.030,.032);cone('tail2',(-.262,.258,0),(-.318,.220,0),.032,.029);cone('tail3',(-.318,.220,0),(-.362,.180,0),.028,.010)
two('arm',(.080,.228,.048),(.062,.158,.054),.043,.032);two('fore',(.062,.150,.054),(.074,.055,.052),.029,.0215);two('hand',(.074,.045,.052),(.092,.024,.052),.0235,.0245)
two('hand',(.100,.021,.044),(.108,.019,.043),.0165,.0145);two('hand',(.100,.021,.060),(.108,.019,.061),.0165,.0145)
two('thigh',(-.150,.240,.044),(-.112,.170,.056),.056,.038);two('shin',(-.108,.162,.058),(-.168,.098,.054),.032,.0205);two('hock',(-.172,.092,.054),(-.160,.045,.054),.0200,.0205)
two('foot',(-.156,.036,.054),(-.134,.023,.054),.0225,.0235);two('foot',(-.126,.020,.046),(-.118,.018,.045),.0158,.0142);two('foot',(-.126,.020,.062),(-.118,.018,.063),.0158,.0142)
def rcone(P,a,b,r1,r2):
    ab=b-a;t=np.clip(((P-a)@ab)/max(ab@ab,1e-9),0,1);return np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
EAR={}
for s,z in(('L',-1),('R',1)):
    a,b=A(.184,.450,.040*z),A(.178,.516,.064*z);u=(b-a)/np.linalg.norm(b-a);n=A(.80,.06,.60*z);n-=u*(n@u);n/=np.linalg.norm(n);v=np.cross(u,n);EAR[s]=(a,u,v,n,np.linalg.norm(b-a))
def ear(P,s):
    a,u,v,n,L=EAR[s];q=P-a;h=q@u;x=q@v;y=q@n;t=np.clip(h/L,0,1);w=.0275*np.sqrt(np.clip(1-t**1.9,0,1))+.002;cup=(x/.028)**2*.011 # a cupped leaf
    d2=np.hypot(np.maximum(np.abs(x)-w,0),np.abs(y+.004-cup)*1.0);return np.hypot(d2,np.maximum(np.maximum(h-L,-.012-h),0))-.0062
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def field(P,each=False):
    D=np.full((len(B),)+P.shape[:-1],9.);d=None
    for b,a,c,r1,r2,_ in S:
        e=rcone(P,a,c,r1,r2);D[b]=np.minimum(D[b],e);k=.020 if N[b][:4] in('pelv','spin','ches','neck') else .013 if N[b]!='head' else .015
        d=e if d is None else smin(d,e,k)
    for s in'LR':
        e=ear(P,s);D[ix['ear'+s]]=np.minimum(D[ix['ear'+s]],e);d=smin(d,e,.008)
    return (d,D) if each else d
# the eyes sit where a line from the front meets the face
def meet(y,z,d=(-1,0,0),x0=.36):
    p=A(x0,y,z);
    for _ in range(200):
        e=field(p[None])[0]
        if e<.0004: break
        p=p+A(*d)*max(e*.7,.0003)
    return p
EYE=meet(.4190,.0325);EX,EY,EZ=EYE
g=.0062;lo,hi=A(-.40,-.005,-.125),A(.345,.55,.125);n=np.ceil((hi-lo)/g).astype(int)+1
G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*g for i in range(3)],indexing='ij'),-1)
V,F,_,_=measure.marching_cubes(field(G),0);V=V*g+lo
def grad(P,e=.002): return np.stack([field(P+A(*(e*(i==j) for j in range(3))))-field(P-A(*(e*(i==j) for j in range(3)))) for i in range(3)],-1)
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def skin(P):
    _,D=field(P,1);D=D.T.copy();d=D-D.min(1,keepdims=True)
    # ear tips take over along the ear
    w=np.exp(-d/.0105)
    for s in'LR':
        a,u,*_ ,L=EAR[s];h=np.clip(((P-a)@u)/L,0,1);t=np.clip((h-.42)/.35,0,1);w[:,ix['tip'+s]]=w[:,ix['ear'+s]]*t;w[:,ix['ear'+s]]*=1-t
    # legs and ears of one side never pull on the other
    for i,nm in enumerate(N):
        if nm[-1] in'LR': w[:,i]*=np.clip(.5+P[:,2]*(1 if nm[-1]=='R' else -1)/.012,0,1)
    k=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,k,1);return k,q/q.sum(1,keepdims=True)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
bump=lambda P,c,r:np.exp(-(((P-A(*c))/r)**2).sum(-1))
def both(P,c,r): return bump(np.c_[P[:,:2],np.abs(P[:,2])],c,r)
def look(P,Nn,K,W):
    """tone (0 bare tile, 1 darkest), ochre, violet for every point"""
    on=lambda *q:sum((W*(K==ix[m])).sum(1) for m in q);x,y,z=P.T;az=np.abs(z);up=Nn[:,1]
    head=on('head','jaw');ear=on('earL','earR','tipL','tipR');tail=on('tail1','tail2','tail3');legs=sum(on(*[q+s for s in'LR']) for q in('fore','hand','shin','hock','foot'));body=on('pelvis','spine','chest','neck');th=on('armL','armR','thighL','thighR')
    t=np.zeros(len(P))
    t+=body*(.10+1.02*sm(-.15,.85,up)*sm(.24,.31,y)) # the saddle
    t+=body*.30*bump(P,(.10,.335,0),A(.045,.04,.07)) # a yoke over the shoulders
    t+=th*(.10+.46*sm(.17,.27,y));t+=legs*(.08+.22*sm(.1,-.8,Nn[:,0]))
    t+=tail*(.26+.50*sm(-.2,.8,up)+.75*sm(-.305,-.345,x))
    # face
    f=.66*sm(.412,.468,y)*(1-.35*sm(.03,.06,az))+.09;f+=.40*bump(P,(.262,.425,0),A(.030,.026,.011)) # dark line between the eyes
    f+=.62*both(P,(EX-.004,EY+.001,EZ+.003),A(.022,.0175,.017));f+=.34*both(P,(EX-.03,EY+.004,EZ+.022),A(.026,.010,.014))
    f-=.62*both(P,(EX-.010,EY+.027,EZ-.010),A(.016,.0085,.010)) # pale brows
    f-=.34*both(P,(.235,.375,.050),A(.034,.026,.03)) # pale cheeks
    f+=.24*both(P,(.190,.400,.062),A(.020,.035,.03))
    f+=.30*bump(P,(.290,.405,0),A(.016,.010,.014));f-=.25*both(P,(.292,.380,.022),A(.030,.012,.014)) # muzzle
    t+=head*np.clip(f,0,1)
    back=np.zeros(len(P));
    for s in'LR':
        n=EAR[s][3];back+=sm(.1,-.3,Nn@n)*(np.sign(z)==(1 if s=='R' else -1))
    t+=ear*(.10+.52*back+.34*sm(.498,.516,y))
    o=.10*legs*sm(.02,.12,y)+.55*ear*back*sm(.52,.46,y)+.34*head*bump(P,(.285,.402,0),A(.04,.018,.03))+.20*head*both(P,(.215,.385,.06),A(.03,.03,.03))+.15*th*sm(.26,.18,y)+.07*body*sm(.31,.25,y)*sm(.20,.24,y)
    v=.42*ear*(1-back)+.10*head*bump(P,(.30,.38,0),A(.03,.02,.03))+.30*body*sm(-.3,-.9,up)+.22*th*sm(.24,.19,y)
    return np.clip(t,.0,1.3),o,v
def flow(P,Nn,K,W):
    x,y,z=P.T;d=np.zeros_like(P);on=lambda m:(W*(K==ix[m])).sum(1)
    dirs=dict(pelvis=(-1,-.25,0),spine=(-1,-.22,0),chest=(-1,-.35,0),neck=(-.8,-.75,0),jaw=(-.9,-.45,0),tail1=(-.9,-.4,0),tail2=(-.83,-.56,0),tail3=(-.74,-.67,0))
    for m in N:
        b=m[:-1] if m[-1] in'LR' else m
        if m=='head':
            # from the nose outwards: back over the brow, down and out over the cheeks
            c=P-A(.318,.392,0);v=norm(c*A(1,1.2,1.3));v=v+A(-.35,0,0)+np.c_[0*x,-1.1*sm(.42,.37,y)*sm(.27,.22,x),np.sign(z)*.5*sm(.27,.22,x)];
        elif b in('ear','tip'): v=np.tile(EAR[m[-1]][1],(len(P),1))
        elif b in dirs: v=np.tile(A(*dirs[b]),(len(P),1))
        else: v=np.tile(A(-.22,-1,0),(len(P),1)) if b!='foot' and b!='hand' else np.tile(A(.8,-.5,0),(len(P),1))
        d+=on(m)[:,None]*norm(v)
    # belly fur hangs, chest fur falls
    d+=np.c_[0*x,-1.0*sm(-.2,-.9,Nn[:,1]),0*x]+np.c_[0*x,-.9*sm(.05,.12,x)*sm(.33,.27,y)*sm(.2,.8,Nn[:,0]),0*x]
    d-=Nn*(d*Nn).sum(1,keepdims=True);return norm(d+1e-6)
def long(P,K,W):
    L=dict(pelvis=.040,spine=.038,chest=.040,neck=.046,head=.020,jaw=.014,ear=.017,tip=.013,tail1=.050,tail2=.056,tail3=.052,arm=.028,fore=.015,hand=.010,thigh=.034,shin=.018,hock=.013,foot=.010)
    l=sum((W*(K==i)).sum(1)*L[n[:-1] if n[-1] in'LR' else n] for i,n in enumerate(N));hd=(W*(K==ix['head'])).sum(1)
    x,y,z=P.T;return l*(1-hd*.62*sm(.245,.285,x))*(1+hd*.9*both(P,(.200,.385,.058),A(.03,.04,.03)))
# lines drawn with one brush: mouth, the corner of the eye, the toes
def drawn():
    L=[];m=lambda q,z:[(x,y,w*z) for x,y,w in q]
    for z in(-1,1):
        L.append((m([(.312,.3725,.0),(.309,.3690,.009),(.300,.3660,.0165),(.287,.3640,.0215),(.275,.3630,.0260),(.266,.3630,.0300)],z),.0010,.85,'head'))
        L.append((m([(EX-.006,EY+.001,EZ+.012),(EX-.016,EY+.004,EZ+.020),(EX-.026,EY+.006,EZ+.025)],z),.0019,.9,'head'))
        L.append((m([(EX+.006,EY-.004,EZ-.013),(EX+.013,EY-.010,EZ-.018),(EX+.020,EY-.017,EZ-.020)],z),.0013,.85,'head'))
        for b,x0 in(('hand',.112),('foot',-.112)):
            for dz in(0,-.0155,.0155):
                L.append((m([(x0+.010,.010,.052+dz+(.002 if b=='foot' else 0)),(x0+.008,.022,.052+dz),(x0-.002,.034,.052+dz),(x0-.014,.040,.052+dz)] if dz==0 else [(x0+.004,.006,.052+dz),(x0+.003,.016,.052+dz),(x0-.008,.028,.052+dz*.9)],z),.0010,.8,b+('R' if z>0 else 'L')))
    L.append(([(.316,.3800,0),(.3155,.3765,0),(.3125,.3725,0)],.0011,1.05,'head'))
    P,D,l,r,t,b=[],[],[],[],[],[]
    for q,w,tone,bn in L:
        q=np.array(q);seg=np.linalg.norm(np.diff(q,axis=0),axis=1);s0=np.r_[0,np.cumsum(seg)];n=max(3,int(s0[-1]/.0042));u=np.linspace(0,s0[-1],n+1);Z=np.stack([np.interp(u,s0,q[:,i]) for i in range(3)],1)
        for _ in range(6): Z=Z-norm(grad(Z))*field(Z)[:,None]
        for i in range(n):
            for rep in range(1 if rng.random()<.35 else 2):
                d=Z[i+1]-Z[i];k=np.linalg.norm(d)+1e-9;P.append(Z[i]);D.append(d/k);l.append(k*rng.uniform(1.5,2.0));r.append(w*(1.15-.65*abs(2*(i+.5)/n-.9)**1.6)*rng.uniform(.8,1.15));t.append(tone*rng.uniform(.8,1.1));b.append(ix[bn])
    return [np.array(q) for q in(P,D,l,r,t,b)]
def snout():
    def f(P):
        q=P*A(1,1,1);z=np.abs(q[...,2]);d=rcone(q,A(.3090,.3905,-.0050),A(.3090,.3905,.0050),.0088,.0088);d=smin(d,rcone(q,A(.3125,.3850,0),A(.3130,.3860,0),.0072,.0072),.006)
        nos=np.hypot(np.hypot(q[...,0]-.3185,(q[...,1]-.3870)*1.2),z-.0074)-.0034;return -smin(-d,nos,.002)
    h=.0011;lo=A(.295,.372,-.018);n=np.array([28,28,34]);G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1);v,F,_,_=measure.marching_cubes(f(G),0);v=v*h+lo
    e=.0006;N=norm(np.stack([f(v+A(*(e*(i==j) for j in range(3))))-f(v-A(*(e*(i==j) for j in range(3)))) for i in range(3)],-1));z=np.abs(v[:,2])
    hole=np.exp(-(((v[:,0]-.3175)/.004)**2+((v[:,1]-.387)/.0035)**2+((z-.0074)/.0038)**2));hi=sm(.35,.95,N[:,1])*sm(.302,.309,v[:,0])
    return v,N,F,np.clip(1.12-.62*hi*np.exp(-((z-.004)/.004)**2)+.4*hole,.3,1.3)
if __name__=='__main__':
    Nn=norm(grad(V));K,W=skin(V);t,o,v=look(V,Nn,K,W)
    # ambient shade: how much room there is around each point
    def shade(P,Nn): return np.clip(sum(np.clip(field(P+Nn*h)/h,0,1)*w for h,w in((.02,.35),(.05,.4),(.10,.25))),0,1)
    ao=shade(V,Nn);print('mesh',len(V),len(F))
    tri=V[F];ar=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2;cen=tri.mean(1)
    # how closely to work: the face is where we look
    dens=1+5.0*sm(.17,.24,cen[:,0])*(cen[:,1]>.34)+2.0*(cen[:,1]>.47)+.8*(cen[:,1]<.06)
    def scatter(n,p=1.):
        w=ar*dens**p;f=rng.choice(len(F),n,p=w/w.sum());u=np.sqrt(rng.random(n));q=rng.random(n);a,b,c=tri[f,0],tri[f,1],tri[f,2];P=a*(1-u)[:,None]+b*(u*(1-q))[:,None]+c*(u*q)[:,None]
        for _ in range(2): d=field(P);P=P-norm(grad(P))*d[:,None]
        return P
    out=[]
    for lay,(n,ls,wd,jit,p) in enumerate(((1500,1.15,.0062,.10,.7),(5200,1.0,.0030,.17,.9),(6800,1.08,.00135,.30,1.))):
        P=scatter(n,p);M=norm(grad(P));k,w=skin(P);D=flow(P,M,k,w);tt,oo,vv=look(P,M,k,w);l=long(P,k,w)*ls*rng.uniform(.65,1.3,n);fine=np.clip(l/.030,.36,1.25)
        D=norm(D+np.cross(M,D)*rng.normal(0,jit,n)[:,None])
        r=wd*fine**.8*rng.uniform(.7,1.35,n)
        if lay==0: tt=tt*rng.uniform(.80,1.12,n)
        elif lay==1: tt=tt*rng.uniform(.62,1.32,n)+rng.uniform(-.05,.05,n)
        else: # single hairs: dark ones and bare ones
            c=rng.random(n);tt=np.where(c<.46,np.minimum(1.15,tt*1.45+.12),np.where(c<.80,tt*.35,tt));
        tt=np.clip(tt,0,1.2);nose=np.linalg.norm(P-A(.309,.388,0),axis=1)<.0125;l=np.where(nose,.0,l)
        lift=np.where(l>.03,.34,.22)*rng.uniform(.6,1.5,n)*np.where(nose,0,1)
        # leave the eyes free
        sole=(M[:,1]<-.45)&(P[:,1]<.016)&(np.abs(P[:,0]-.0)<.14)&(P[:,0]>.05);l=np.where(sole&(lay>0),0,l);e=np.minimum(np.linalg.norm(P-A(EX,EY,EZ),axis=1),np.linalg.norm(P-A(EX,EY,-EZ),axis=1));keep=(e>.0145)&(l>0)
        warm=rng.random(n);oo=oo*rng.uniform(.4,1.9,n)+np.where(warm<.10,.16*(1-np.clip(tt,0,1)),0);vv=vv*rng.uniform(.4,1.8,n)+np.where(warm>.86,.22,0)
        q=np.c_[P,M,D,l,r,lift,np.clip(tt,0,1.3),oo,vv,shade(P,M),np.full(n,lay),rng.random(n),k,w];out.append(q[keep])
    Q=np.concatenate(out);print('strokes',len(Q))
    P,D,l,rr,tt,bn=drawn();M=norm(grad(P));o1=np.ones(len(P));kk=np.zeros((len(P),4));kk[:,0]=bn;ww=np.zeros((len(P),4));ww[:,0]=1
    ks,ws=skin(P);dl=np.where(np.isin(bn,[ix['head']]),1,0)[:,None];kk=np.where(dl,kk,ks);ww=np.where(dl,ww,ws)
    Q=np.r_[Q,np.c_[P,M,D,l,rr,o1*.03,tt,o1*0,o1*.12,o1,o1*2.4,rng.random(len(P)),kk,ww]]
    pp=[]
    for z in(-1,1):
        for cx,cz,w,L,n in((.076,0,.0085,.024,16),(.097,-.0165,.0050,.0125,7),(.106,-.0060,.0052,.0130,7),(.106,.0068,.0052,.0130,7),(.097,.0175,.0050,.0125,7)):
            for i in range(n): pp.append((cx-L/2+rng.normal(0,L*.10),.004,z*(.052+cz+rng.normal(0,w*.55)),L*rng.uniform(.8,1.15),w*rng.uniform(.38,.62),rng.uniform(.62,1.05),rng.uniform(.25,.6)))
    pp=np.array(pp);P=pp[:,:3]
    for _ in range(4): P=P-norm(grad(P))*field(P)[:,None]
    M=norm(grad(P));D=np.tile(A(1,0,0),(len(P),1));D=norm(D-M*(D*M).sum(1,keepdims=True));k1,w1=skin(P);o1=np.ones(len(P));Q=np.r_[Q,np.c_[P+M*.0008,M,D,pp[:,3],pp[:,4],o1*.02,pp[:,5],o1*0,pp[:,6],o1,o1*2.3,rng.random(len(P)),k1,w1]]
    v2,n2,f2,t2=snout();z=np.zeros(len(v2));kn=np.zeros((len(v2),4));kn[:,0]=ix['head'];wn=np.zeros((len(v2),4));wn[:,0]=1
    F=np.r_[F,f2+len(V)];V=np.r_[V,v2];Nn=np.r_[Nn,n2];t=np.r_[t,t2];o=np.r_[o,z];v=np.r_[v,z+.25];ao=np.r_[ao,z+1];K=np.r_[K,kn];W=np.r_[W,wn]
    en=norm(grad(EYE[None]))[0];print('eye',EYE,en)
    oc=o;b=lambda a,t:np.asarray(a).astype(t).tobytes();sh=lambda a:b(np.round(np.clip(a,-1,1)*32000),'<i2');by=lambda a,k=1.:b(np.clip(np.round(np.asarray(a)*255/k),0,255),'u1');nb=lambda a:b(np.round(np.clip(a,-1,1)*127),'i1')
    o=b''.join([struct.pack('<4I',len(V),len(F),len(Q),0),sh(V),b(F,'<u2'),sh(Q[:,:3]),b(np.round(Q[:,9:12]*A(1e6,8e6,3e4)),'<u2'),nb(Nn),by(np.c_[t,oc,v,ao],1.3),b(K,'u1'),by(W),nb(Q[:,3:9]),by(Q[:,12:16],1.3),by(Q[:,16:17],2.4),by(Q[:,17:18]),b(Q[:,18:22],'u1'),by(Q[:,22:26])])
    open('cub.bin','wb').write(o);import zlib;print('bytes',len(o),'compressed',len(zlib.compress(o,9)))
    json.dump(dict(names=N,parent=[b[1] for b in B],joint=J.tolist(),eye=[EX,EY,EZ],eyen=en.tolist()),open('cub.json','w'))
