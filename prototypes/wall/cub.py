# The cub: a body made of soft shapes, each tied to a bone; then thousands of strokes laid along its fur.
import numpy as np, json, struct
from skimage import measure
rng=np.random.default_rng(7)

A=lambda *a:np.array(a,float)
# ---- bones: name, parent, joint (rest pose, facing +x, y up, metres)
B=[('pelvis',-1,(-.150,.285,0)),('spine',0,(-.070,.292,0)),('chest',1,(.030,.288,0)),('neck',2,(.120,.318,0)),('head',3,(.180,.385,0)),('jaw',4,(.225,.378,0)),
 ('earL',4,(.186,.460,-.048)),('tipL',6,(.177,.480,-.056)),('earR',4,(.186,.460,.048)),('tipR',8,(.177,.480,.056)),
 ('tail1',0,(-.200,.290,0)),('tail2',10,(-.246,.266,0)),('tail3',11,(-.288,.236,0))]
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
cone('pelvis',(-.152,.264,0),(-.10,.266,0),.069,.075);cone('spine',(-.10,.258,0),(-.01,.252,0),.079,.084);cone('chest',(-.01,.255,0),(.078,.258,0),.083,.080)
cone('chest',(.09,.245,0),(.115,.262,0),.066,.060);cone('neck',(.095,.285,0),(.165,.365,0),.066,.056)
cone('head',(.192,.414,0),(.208,.424,0),.0690,.0625) # skull and the round forehead of the very young
cone('head',(.206,.391,-.029),(.206,.391,.029),.0430,.0430) # cheeks
cone('head',(.243,.4285,-.0235),(.243,.4285,.0235),.0265,.0265) # brow
cone('head',(.240,.3960,0),(.294,.3870,0),.0320,.0225) # muzzle
cone('head',(.283,.3790,-.0085),(.283,.3790,.0085),.0180,.0180) # lips
cone('jaw',(.232,.3680,0),(.279,.3600,0),.0230,.0150)
cone('tail1',(-.200,.285,0),(-.246,.264,0),.029,.029);cone('tail2',(-.246,.264,0),(-.288,.234,0),.029,.025);cone('tail3',(-.288,.234,0),(-.318,.206,0),.024,.009)
two('arm',(.080,.228,.048),(.062,.158,.054),.045,.035);two('fore',(.062,.150,.054),(.074,.055,.052),.0325,.0255);two('hand',(.074,.045,.052),(.092,.026,.052),.0265,.0265)
two('hand',(.100,.021,.044),(.108,.019,.043),.0165,.0145);two('hand',(.100,.021,.060),(.108,.019,.061),.0165,.0145)
two('thigh',(-.150,.240,.044),(-.112,.170,.056),.060,.043);two('shin',(-.108,.162,.058),(-.168,.098,.054),.035,.0240);two('hock',(-.172,.092,.054),(-.160,.045,.054),.0230,.0235)
two('foot',(-.156,.036,.054),(-.134,.023,.054),.0225,.0235);two('foot',(-.126,.020,.046),(-.118,.018,.045),.0158,.0142);two('foot',(-.126,.020,.062),(-.118,.018,.063),.0158,.0142)
def rcone(P,a,b,r1,r2):
    ab=b-a;t=np.clip(((P-a)@ab)/max(ab@ab,1e-9),0,1);return np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
EAR={}
for s,z in(('L',-1),('R',1)):
    a,b=A(.180,.450,.0435*z),A(.172,.5035,.0655*z);u=(b-a)/np.linalg.norm(b-a);n=A(.78,.06,.62*z);n-=u*(n@u);n/=np.linalg.norm(n);v=np.cross(u,n);EAR[s]=(a,u,v,n,np.linalg.norm(b-a))
def ear(P,s):
    a,u,v,n,L=EAR[s];q=P-a;h=q@u;x=q@v;y=q@n;t=np.clip(h/L,0,1);w=.0265*np.sqrt(np.clip(1-t**2.3,0,1))+.002;cup=(x/.027)**2*.012 # a cupped leaf
    d2=np.hypot(np.maximum(np.abs(x)-w,0),np.abs(y+.004-cup)*1.0);return np.hypot(d2,np.maximum(np.maximum(h-L,-.012-h),0))-.0072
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
EYE=meet(.4135,.0315);EX,EY,EZ=EYE
g=.0056;lo,hi=A(-.40,-.005,-.125),A(.345,.55,.125);n=np.ceil((hi-lo)/g).astype(int)+1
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
    t=np.zeros(len(P));wob=.010*np.sin(x*61+z*23)+.007*np.sin(x*131-z*47+y*29)
    ridge=sm(.030,.012,az+wob*.5) # the black line down the back
    side=sm(.18,.42,up+wob*9)*sm(.225,.250,y)
    t+=body*(.09+.50*side*(1-.55*sm(.06,.11,x)*sm(.29,.24,y))+.32*side*sm(.45,.62,up+wob*8)+.22*sm(-.50,-.30,up)*(1-side)*sm(.235,.250,y)*sm(.10,.04,x)+.48*ridge*sm(.45,.7,up)*sm(.20,.16,x))
    t+=body*.55*sm(.62,.80,bump(P,(.075,.325,0),A(.034,.055,.080)))*(1-side) # a yoke over the shoulders
    t+=th*(.16+.40*sm(.205,.235,y+wob));t+=legs*(.10+.34*sm(-.35,-.65,Nn[:,0])*sm(.03,.06,y))
    t+=tail*(.36+.50*sm(-.1,.3,up+wob*9)+.62*sm(-.281,-.291,x+wob*.4))
    # ---- the face
    peak=sm(.432,.440,y+.55*np.clip(.026-az,0,1)+wob*.8) # the cap, which comes to a point between the eyes
    f=.09+.50*peak+.32*peak*np.maximum(sm(.0150,.0100,az+wob*.4),sm(.452,.462,y+wob))
    f=np.where(az<9,f,f);bridge=sm(.0105,.0075,az)*sm(.244,.256,x)*sm(.386,.392,y)*(1-peak);f=np.maximum(f,.34*bridge)
    brow=both(P,(EX-.008,EY+.0235,EZ-.004),A(.017,.0082,.0110));f=np.where(brow>.52,.05,f)
    rim=both(P,(EX-.002,EY,EZ),A(.019,.0145,.0150));f=np.where(rim>.56,1.24,f) # black round the eye
    f=np.where(both(P,(EX+.011,EY-.0085,EZ-.0125),A(.0085,.0046,.0046))>.52,1.18,f) # to a point beside the nose
    line=np.abs(y-(EY+.003+(EX-.012-x)*.34))/(.0062-.09*np.clip(EX-.010-x,0,.05))+np.where((x<EX-.004)&(x>EX-.044),0,9);f=np.where(line<1.,.62,f) # and a line back towards the ear
    ruff=both(P,(.176,.395,.066),A(.013,.040,.030));f=np.where((ruff>.42)&(peak<.5),.62,f) # the edge of the cheek
    f=np.where((az<.026)&(y<.3655)&(x>.262)&(x<.284),.20,f) # shade under the lip
    f=np.where(both(P,(.286,.3800,.0225),A(.012,.0046,.010))>.5,.30,f) # whisker bed
    t+=head*f
    back=np.zeros(len(P));
    for s in'LR':
        n=EAR[s][3];back+=sm(.1,-.3,Nn@n)*(np.sign(z)==(1 if s=='R' else -1))
    mid=np.zeros(len(P))
    for q in'LR':
        a_,u_,v_,n_,L_=EAR[q];h_=(P-a_)@u_;x_=(P-a_)@v_;mid+=np.exp(-(((h_-.018)/.017)**2+(x_/.0125)**2))*(np.sign(z)==(1 if q=='R' else -1))
    rm=np.zeros(len(P))
    for q in'LR':
        a_,u_,v_,n_,L_=EAR[q];h_=np.clip((P-a_)@u_/L_,0,1);x_=np.abs((P-a_)@v_);wd_=.0265*np.sqrt(np.clip(1-h_**2.3,0,1))+.002;rm+=np.maximum(sm(.80,.92,x_/wd_),sm(.80,.88,h_))*(np.sign(z)==(1 if q=='R' else -1))
    t+=ear*np.maximum(np.where(back>.5,.66,np.where(mid>.42,.80,.12)),1.14*np.where(rm>.45,1,0))
    o=.10*legs*sm(.02,.12,y)+.26*ear*back*sm(.52,.46,y)+.34*head*bump(P,(.285,.402,0),A(.04,.018,.03))+.20*head*both(P,(.215,.385,.06),A(.03,.03,.03))+.15*th*sm(.26,.18,y)+.07*body*sm(.31,.25,y)*sm(.20,.24,y)
    v=.42*ear*(1-back)+.10*head*bump(P,(.30,.38,0),A(.03,.02,.03))+.30*body*sm(-.3,-.9,up)+.22*th*sm(.24,.19,y)
    return np.clip(t,.0,1.3),o,v
def patches(t,k=1.):
    # a painter mixes a few tones and keeps to them
    L=A(.07,.32,.58,.86,1.22);c=(L[1:]+L[:-1])/2;o=np.full(len(t),L[0]);
    for a,b,m in zip(L[:-1],L[1:],c): o+=(b-a)*sm(m-.045*k,m+.045*k,t)
    return o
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
        L.append((m([(.3085,.3725,.0),(.3055,.3700,.006),(.2985,.3688,.0135),(.2890,.3682,.0190),(.2810,.3698,.0235),(.2745,.3735,.0265)],z),.00100,.92,'head'))
        for b,x0 in(('hand',.112),('foot',-.112)):
            for dz in(0,-.0155,.0155):
                L.append((m([(x0+.007,.012,.052+dz+(.002 if b=='foot' else 0)),(x0+.008,.022,.052+dz),(x0+.003,.028,.052+dz)] if dz==0 else [(x0+.004,.006,.052+dz),(x0+.002,.017,.052+dz),(x0-.004,.024,.052+dz*.95)],z),.0014,.42,b+('R' if z>0 else 'L')))
    L.append(([(.3135,.3800,0),(.3120,.3765,0),(.3085,.3725,0)],.0010,.85,'head'))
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
    return v,N,F,np.clip(1.24-.60*sm(.55,.72,N[:,1])-.34*sm(.10,.28,N[:,1])*sm(.60,.45,N[:,1])*(z<.0065),.3,1.3)
if __name__=='__main__':
    Nn=norm(grad(V));K,W=skin(V);t,o,v=look(V,Nn,K,W)
    t=patches(t,1.2)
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
    from scipy.spatial import cKDTree
    out=[];TC=scatter(1100,.75);T2=scatter(260,.6);big=rng.normal(0,1,260);tree2=cKDTree(T2);hue=rng.random(260);tm=norm(grad(TC));tk,tw=skin(TC);td=flow(TC,tm,tk,tw);tl=long(TC,tk,tw);TT=TC+td*tl[:,None]*1.25+tm*tl[:,None]*.10;tone=rng.normal(0,1,len(TC));tree=cKDTree(TC)
    for lay,(n,ls,wd,jit,p) in enumerate(((2600,1.00,.0140,.12,.55),(6600,.86,.0074,.13,.85),(2900,.95,.0016,.16,.9))):
        P=scatter(n,p);M=norm(grad(P));k,w=skin(P);D=flow(P,M,k,w);l=long(P,k,w);l=np.clip(l,.011,.044)*ls*rng.uniform(.7,1.3,n);fine=np.clip(l/.034,.30,1.15)
        D=norm(D+np.cross(M,D)*rng.normal(0,jit,n)[:,None])
        _,ti=tree.query(P);pull=norm(TT[ti]-P);_,tj=tree2.query(P);face=((k==ix['head'])*w).sum(1);isear=np.isin(k[:,0],[ix[m] for m in('earL','earR','tipL','tipR')]);D=norm(D+pull*(.34-.24*face-.30*isear)[:,None]);D=norm(D-M*(D*M).sum(1,keepdims=True));TN=tone[ti];BG=big[tj]
        # a dab takes the tone of the middle of its own length, so patches keep a cut edge
        mid=P+D*(l*.42)[:,None];mid=mid-norm(grad(mid))*field(mid)[:,None];Mm=norm(grad(mid));km,wm=skin(mid);tt,oo,vv=look(mid,Mm,km,wm);t0,_,_=look(P,M,k,w)
        a=patches(t0+.03*TN,.5);b=patches(tt+.03*TN,.5);edge=np.abs(a-b);tt=np.where(rng.random(n)<.5,a,b)
        r=wd*fine**.9*rng.uniform(.62,1.35,n)*np.where(edge>.2,.62,1)*(1-.35*face)
        blue=sm(.25,.6,tt)*(1-sm(.95,1.1,tt))
        if lay==0: tt=tt*(1+.10*BG+.07*TN)
        elif lay==1:
            c=rng.random(n);tt=tt*(1+.12*BG+.13*TN)+rng.uniform(-.025,.025,n);tt=np.where((c<.15)&(blue>.5),tt*.58,tt);tt=np.where((c>.97)&(tt<.25)&(k[:,0]!=ix['head']),.20,tt) # a lighter dab here, a shadow there
        else: # hairs only where one patch meets the next, or where fur stands off the body
            c=rng.random(n);loose=both(P,(.190,.372,.060),A(.03,.03,.03))+((k[:,0]==ix['neck'])|(k[:,0]==ix['chest']))*.5+np.isin(k[:,0],[ix['tail1'],ix['tail2'],ix['tail3']])*.6;ok=(edge>.15)|(c<.10+.35*loose);l=np.where(ok,l,0);tt=np.where(c<.5,np.maximum(a,b),np.minimum(a,b))*rng.uniform(.9,1.1,n)
        tt=np.clip(tt,0,1.3);nose=np.linalg.norm(P-A(.3115,.389,0),axis=1)<.0125;l=np.where(nose,.0,l)
        tuft=both(P,(.180,.385,.066),A(.030,.040,.026))+np.isin(k[:,0],[ix['tail2'],ix['tail3']])*.8+bump(P,(.13,.27,0),A(.05,.05,.06))*.6;lift=(np.array([.07,.10,.24])[lay]+.22*np.clip(tuft,0,1)*(TN>.2))*rng.uniform(.6,1.4,n)*np.where(nose,0,1)
        # leave the eyes free
        sole=(M[:,1]<-.45)&(P[:,1]<.016)&(np.abs(P[:,0]-.0)<.14)&(P[:,0]>.05);l=np.where(sole&(lay>0),0,l);e=np.minimum(np.linalg.norm(P-A(EX,EY,EZ),axis=1),np.linalg.norm(P-A(EX,EY,-EZ),axis=1));tipx=P+D*l[:,None]*.9;e2=np.minimum(np.linalg.norm(tipx-A(EX,EY,EZ),axis=1),np.linalg.norm(tipx-A(EX,EY,-EZ),axis=1));keep=(e>.0112)&(e2>.0105)&(l>0)&~((lay==2)&((e<.030)|(e2<.030)));l=np.where(e<.024,np.minimum(l,.0095),l);lim=np.isin(k[:,0],[ix[m+q_] for m in('hand','foot','hock','fore','shin') for q_ in'LR']);l=np.where(lim,l*1.35,l);r=np.where(lim,r*1.35,r)
        warm=(hue[tj]+rng.random(n)*.6)/1.6;pale=1-sm(.12,.34,tt);oo=oo*rng.uniform(.4,1.6,n)+np.where(warm<.36,rng.uniform(.05,.17,n)*pale,0);vv=vv*rng.uniform(.4,1.6,n)+np.where(warm>.62,rng.uniform(.12,.40,n)*(pale+.35*blue),0)+np.where(warm<.36,rng.uniform(.10,.30,n)*pale,0);tt=tt+np.where((warm>.45)&(warm<.62),.07*pale,0)
        er=((k==ix['earL'])|(k==ix['earR'])|(k==ix['tipL'])|(k==ix['tipR']))*w;l=np.where((er.sum(1)>.5),np.minimum(l,.019),l)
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
    v2,n2,f2,t2=snout();v2=(v2-A(.309,.388,0))*A(.88,.90,.94)+A(.3118,.3890,0);z=np.zeros(len(v2));kn=np.zeros((len(v2),4));kn[:,0]=ix['head'];wn=np.zeros((len(v2),4));wn[:,0]=1
    F=np.r_[F,f2+len(V)];V=np.r_[V,v2];Nn=np.r_[Nn,n2];t=np.r_[t,t2];o=np.r_[o,z];v=np.r_[v,z+.25];ao=np.r_[ao,z+1];K=np.r_[K,kn];W=np.r_[W,wn]
    en=norm(grad(EYE[None]))[0];print('eye',EYE,en)
    HC=A(.160,.362,0);HS=1.17;HD=A(-.012,-.016,0);hd=[ix[m] for m in('head','jaw','earL','earR','tipL','tipR')];H=lambda p:HC+(p-HC)*HS+HD
    hw=lambda k,w:(w*np.isin(k,hd)).sum(1);wv=hw(K,W);V=V+wv[:,None]*(H(V)-V);wq=hw(Q[:,18:22],Q[:,22:26]);Q[:,:3]+=wq[:,None]*(H(Q[:,:3])-Q[:,:3]);Q[:,9:11]*=(1+(HS-1)*wq)[:,None]
    for m in hd: J[m]=H(J[m])
    E0=H(A(EX,EY,EZ))
    oc=o;b=lambda a,t:np.asarray(a).astype(t).tobytes();sh=lambda a:b(np.round(np.clip(a,-1,1)*32000),'<i2');by=lambda a,k=1.:b(np.clip(np.round(np.asarray(a)*255/k),0,255),'u1');nb=lambda a:b(np.round(np.clip(a,-1,1)*127),'i1')
    o=b''.join([struct.pack('<4I',len(V),len(F),len(Q),0),sh(V),b(F,'<u2'),sh(Q[:,:3]),b(np.round(Q[:,9:12]*A(1e6,8e6,3e4)),'<u2'),nb(Nn),by(np.c_[t,oc,v,ao],1.3),b(K,'u1'),by(W),nb(Q[:,3:9]),by(Q[:,12:16],1.3),by(Q[:,16:17],2.4),by(Q[:,17:18]),b(Q[:,18:22],'u1'),by(Q[:,22:26])])
    open('cub.bin','wb').write(o);import zlib;print('bytes',len(o),'compressed',len(zlib.compress(o,9)))
    json.dump(dict(names=N,parent=[b[1] for b in B],joint=J.tolist(),eye=E0.tolist(),eyen=en.tolist()),open('cub.json','w'))
