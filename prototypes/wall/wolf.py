# (made by mkwolf.py from cub.py) The grown wolves: a body made of soft shapes, each tied to a bone; then thousands of strokes laid along its fur.
import numpy as np, json, struct
from skimage import measure
rng=np.random.default_rng(7)

A=lambda *a:np.array(a,float)
# ---- bones: name, parent, joint (rest pose, facing +x, y up, metres)
B=[('pelvis',-1,(-.300,.560,0)),('spine',0,(-.140,.575,0)),('chest',1,(.050,.570,0)),('neck',2,(.200,.600,0)),('head',3,(.335,.735,0)),('jaw',4,(.392,.712,0)),
 ('earL',4,(.338,.808,-.046)),('tipL',6,(.331,.836,-.054)),('earR',4,(.338,.808,.046)),('tipR',8,(.331,.836,.054)),
 ('tail1',0,(-.395,.560,0)),('tail2',10,(-.452,.445,0)),('tail3',11,(-.470,.325,0))]
for s_,z in(('L',-1),('R',1)):
    i=len(B);B+=[('arm'+s_,2,(.150,.470,.066*z)),('fore'+s_,i,(.108,.335,.070*z)),('hand'+s_,i+1,(.132,.082,.066*z))]
for s_,z in(('L',-1),('R',1)):
    i=len(B);B+=[('thigh'+s_,0,(-.300,.500,.062*z)),('shin'+s_,i,(-.215,.345,.072*z)),('hock'+s_,i+1,(-.352,.190,.066*z)),('foot'+s_,i+2,(-.330,.056,.066*z))]
N=[b[0] for b in B];ix={n:i for i,n in enumerate(N)};J=np.array([b[2] for b in B])
# ---- shapes: round cones a->b
S=[]
def cone(b,a,c,r1,r2,sq=(1,1,1)): S.append((ix[b],A(*a),A(*c),r1,r2,A(*sq)))
def two(b,a,c,r1,r2):
    for s,z in(('L',-1),('R',1)): cone(b+s,(a[0],a[1],a[2]*z),(c[0],c[1],c[2]*z),r1,r2)
cone('pelvis',(-.325,.535,0),(-.22,.540,0),.078,.086);cone('spine',(-.22,.530,0),(-.05,.512,0),.088,.108);cone('chest',(-.05,.505,0),(.10,.500,0),.118,.122)
cone('chest',(.13,.480,0),(.180,.515,0),.098,.086);cone('neck',(.150,.555,0),(.290,.690,0),.108,.080);cone('neck',(.215,.585,0),(.265,.640,0),.104,.092)
cone('head',(.340,.758,0),(.372,.766,0),.0640,.0560) # skull
cone('head',(.360,.733,-.034),(.360,.733,.034),.0470,.0470) # cheeks
cone('head',(.404,.7680,-.0215),(.404,.7680,.0215),.0265,.0265) # brow
cone('head',(.400,.7360,0),(.494,.7130,0),.0400,.0245) # the long muzzle
cone('head',(.474,.7010,-.0100),(.474,.7010,.0100),.0190,.0190)
cone('jaw',(.385,.7010,0),(.472,.6860,0),.0270,.0165)
cone('tail1',(-.385,.560,0),(-.450,.450,0),.032,.044);cone('tail2',(-.450,.450,0),(-.470,.330,0),.045,.043);cone('tail3',(-.470,.330,0),(-.462,.205,0),.042,.010)
two('arm',(.140,.480,.060),(.108,.345,.070),.062,.040);two('fore',(.108,.335,.070),(.128,.095,.066),.0345,.0235);two('hand',(.130,.085,.066),(.148,.036,.066),.0245,.0270)
two('hand',(.160,.026,.055),(.175,.023,.053),.0195,.0165);two('hand',(.160,.026,.077),(.175,.023,.079),.0195,.0165)
two('thigh',(-.300,.500,.050),(-.228,.360,.068),.082,.050);two('shin',(-.222,.350,.070),(-.345,.200,.066),.042,.0255);two('hock',(-.350,.188,.066),(-.332,.066,.066),.0240,.0225)
two('foot',(-.328,.046,.066),(-.298,.030,.066),.0235,.0250);two('foot',(-.290,.025,.055),(-.277,.022,.053),.0185,.0160);two('foot',(-.290,.025,.077),(-.277,.022,.079),.0185,.0160)
def rcone(P,a,b,r1,r2):
    ab=b-a;t=np.clip(((P-a)@ab)/max(ab@ab,1e-9),0,1);return np.linalg.norm(P-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
EAR={}
for s,z in(('L',-1),('R',1)):
    a,b=A(.334,.798,.0430*z),A(.328,.8640,.0610*z);u=(b-a)/np.linalg.norm(b-a);n=A(.78,.06,.62*z);n-=u*(n@u);n/=np.linalg.norm(n);v=np.cross(u,n);EAR[s]=(a,u,v,n,np.linalg.norm(b-a))
def ear(P,s):
    a,u,v,n,L=EAR[s];q=P-a;h=q@u;x=q@v;y=q@n;t=np.clip(h/L,0,1);w=.0315*np.sqrt(np.clip(1-t**1.55,0,1))+.002;cup=(x/.030)**2*.014 # a cupped leaf
    d2=np.hypot(np.maximum(np.abs(x)-w,0),np.abs(y+.004-cup)*1.0);return np.hypot(d2,np.maximum(np.maximum(h-L,-.014-h),0))-.0072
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
EYE=meet(.7520,.0290,x0=.60);EX,EY,EZ=EYE
g=.0098;lo,hi=A(-.56,-.012,-.19),A(.56,.92,.19);n=np.ceil((hi-lo)/g).astype(int)+1
G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*g for i in range(3)],indexing='ij'),-1)
V,F,_,_=measure.marching_cubes(field(G),0);V=V*g+lo
def grad(P,e=.002): return np.stack([field(P+A(*(e*(i==j) for j in range(3))))-field(P-A(*(e*(i==j) for j in range(3)))) for i in range(3)],-1)
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def skin(P):
    _,D=field(P,1);D=D.T.copy();d=D-D.min(1,keepdims=True)
    # ear tips take over along the ear
    w=np.exp(-d/.0170)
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
    """for both coats, tone (0 bare tile, 1.2 black), ochre, violet: [black father, grey mother]"""
    on=lambda *q:sum((W*(K==ix[m])).sum(1) for m in q);x,y,z=P.T;az=np.abs(z);up=Nn[:,1]
    head=on('head','jaw');ear=on('earL','earR','tipL','tipR');tail=on('tail1','tail2','tail3');legs=sum(on(*[q+s for s in'LR']) for q in('fore','hand','shin','hock','foot'));neck=on('neck');body=on('pelvis','spine','chest');th=on('armL','armR','thighL','thighR')
    wob=.016*np.sin(x*31+z*13)+.011*np.sin(x*67-z*27+y*17)+.010*np.sin(y*43+x*11);c0=lambda v:np.full(len(P),float(v))
    saddle=sm(.02,.22,up+wob*7)*sm(.50,.55,y);cape=sm(.10,.03,x)*sm(-.36,-.30,x);belly=sm(-.35,-.6,up+wob*5);ridge=sm(.036,.016,az+wob*.4)*sm(.5,.8,up)
    edge=sm(.55,.72,bump(P,(.115,.560,0),A(.055,.10,.16)))                       # where the ruff ends and the shoulder starts
    peak=sm(.770,.780,y+.52*np.clip(.026-az,0,1)+wob*.35)                        # the cap, down to a point between the eyes
    brow=both(P,(EX-.010,EY+.0215,EZ-.004),A(.018,.0075,.0110))>.50;rim=both(P,(EX-.002,EY,EZ),A(.0165,.0100,.0130))>.52
    inner=both(P,(EX+.013,EY-.0070,EZ-.0100),A(.0095,.0040,.0045))>.50
    line=(np.abs(y-(EY+.003+(EX-.012-x)*.42))/(.0062-.07*np.clip(EX-.010-x,0,.05))+np.where((x<EX-.004)&(x>EX-.050),0,9))<1.
    bridge=sm(.0150,.0110,az)*sm(.415,.430,x)*sm(.722,.730,y);ruff=both(P,(.322,.722,.074),A(.016,.052,.034))>.40;chin=(az<.03)&(y<.690)&(x>.40);cheek=both(P,(.372,.712,.052),A(.036,.030,.030))>.45;lip=both(P,(.470,.7030,.024),A(.030,.0065,.012))>.45
    back=np.zeros(len(P));mid=np.zeros(len(P));rm=np.zeros(len(P))
    for q in'LR':
        a_,u_,v_,n_,L_=EAR[q];side=(np.sign(z)==(1 if q=='R' else -1));h1=(P-a_)@u_;x1=(P-a_)@v_;back+=sm(.1,-.3,Nn@n_)*side;mid+=np.exp(-(((h1-.026)/.026)**2+(x1/.0140)**2))*side
        t_=np.clip(h1/L_,0,1);wd_=.0315*np.sqrt(np.clip(1-t_**1.55,0,1))+.002;rm+=np.maximum(sm(.80,.92,np.abs(x1)/wd_),sm(.84,.92,t_))*side
    out=[]
    # ---- the father: black, and never one black. Blue where the light slides off him, silver where he is getting old
    t=body*(1.22-.34*sm(.10,.55,up+wob*6)*(1-ridge)*sm(.15,.0,x)-.40*sm(-.05,.18,bump(P,(-.10,.47,0),A(.17,.055,.20))-.55)*(1-belly)+.0*belly)
    t+=neck*(1.20-.42*sm(.35,.60,Nn[:,0]*.5+up*.3+wob*5)*sm(.60,.66,y));t=t-body*.42*edge
    t+=neck*0-(neck+body)*.80*sm(.42,.55,bump(P,(.262,.500,0),A(.07,.070,.036)))  # a small white mark on the chest
    t+=th*(1.20-.36*sm(.40,.45,y+wob)*sm(.3,.7,np.abs(Nn[:,2])))+legs*(1.20-.30*sm(.3,.75,Nn[:,0])*sm(.06,.10,y))
    t+=tail*(1.22-.36*sm(.0,.4,Nn[:,0]*-1+wob*8)*sm(.26,.32,y))
    f=c0(1.10);f=np.where(peak>.5,1.22,f);f=np.where((peak>.5)&(az>.014)&(up>.35),.88,f);f=np.where(cheek,.62,f);f=np.where(ruff,1.22,f);f=np.maximum(np.where(bridge>.5,1.20,f),0);f=np.where((x>.418)&(bridge<.5)&(y<.704+.52*az+.10*(x-.42)+wob*.35),.58,f);f=np.where(lip,.34,f);f=np.where(chin,.30,f);f=np.where(brow,.56,f);f=np.where(line|inner|rim,1.26,f)
    t+=head*f;t+=ear*np.where(rm>.45,1.26,np.where(back>.5,1.15,np.where(mid>.42,1.15,.60)))
    out.append((t,.04*head*cheek+.10*ear*(1-back),.22*body+.20*neck+.2*tail+.3*ear*(1-back)))
    # ---- the mother: grey. A dark saddle, white cheeks and legs, a little ochre behind the ears
    t=body*(.32+.54*saddle*cape+.34*ridge*cape-.25*belly+.26*sm(.03,.10,x)*sm(-.05,.25,up))
    t+=neck*(.12+.44*sm(-.05,.25,up+wob*5)+.10*sm(.3,-.2,Nn[:,0]))+(neck+body)*.52*edge*sm(-.1,.2,up)
    t+=th*(.20+.36*sm(.41,.45,y+wob)*sm(.10,-.12,x)+.24*sm(.41,.45,y+wob)*sm(.0,.1,x))+legs*(.09+.24*sm(-.35,-.65,Nn[:,0])*sm(.06,.12,y)+.26*sm(.25,.31,y)*sm(-.05,-.15,x))
    t+=tail*(.40+.46*sm(.0,.4,-Nn[:,0]+wob*8)+.60*sm(.262,.238,y+wob*.4))
    f=c0(.08);f=f+.50*peak+.34*peak*np.maximum(sm(.0150,.0100,az),sm(.792,.804,y+wob*.6));f=np.where(bridge>.5,np.maximum(f,.36),f);f=np.where(brow,.05,f);f=np.where(ruff&(peak<.5),.62,f);f=np.where(lip,.30,f);f=np.where(line,.62,f);f=np.where(inner|rim,1.24,f)
    t+=head*f;t+=ear*np.where(rm>.45,1.16,np.where(back>.5,.60,np.where(mid>.42,.74,.10)))
    out.append((t,.30*ear*back+.24*head*both(P,(.420,.735,0),A(.03,.02,.05))+.20*th*sm(.44,.34,y)+.12*neck*sm(.2,.0,up)*sm(.70,.62,y),.30*ear*(1-back)+.16*body*belly))
    return [(np.clip(a,0,1.3),b,c) for a,b,c in out]
def patches(t,k=1.):
    # a painter mixes a few tones and keeps to them
    L=A(.07,.32,.58,.86,1.22);c=(L[1:]+L[:-1])/2;o=np.full(len(t),L[0]);
    for a,b,m in zip(L[:-1],L[1:],c): o+=(b-a)*sm(m-.045*k,m+.045*k,t)
    return o
def flow(P,Nn,K,W):
    x,y,z=P.T;d=np.zeros_like(P);on=lambda m:(W*(K==ix[m])).sum(1)
    dirs=dict(pelvis=(-1,-.25,0),spine=(-1,-.22,0),chest=(-1,-.35,0),neck=(-.8,-.75,0),jaw=(-.9,-.45,0),tail1=(-.6,-.8,0),tail2=(-.35,-.93,0),tail3=(-.05,-1,0))
    for m in N:
        b=m[:-1] if m[-1] in'LR' else m
        if m=='head':
            # from the nose outwards: back over the brow, down and out over the cheeks
            c=P-A(.520,.720,0);v=norm(c*A(1,1.2,1.3));v=v+A(-.35,0,0)+np.c_[0*x,-1.1*sm(.760,.700,y)*sm(.42,.36,x),np.sign(z)*.5*sm(.42,.36,x)];
        elif b in('ear','tip'): v=np.tile(EAR[m[-1]][1],(len(P),1))
        elif b in dirs: v=np.tile(A(*dirs[b]),(len(P),1))
        else: v=np.tile(A(-.22,-1,0),(len(P),1)) if b!='foot' and b!='hand' else np.tile(A(.8,-.5,0),(len(P),1))
        d+=on(m)[:,None]*norm(v)
    # belly fur hangs, chest fur falls
    d+=np.c_[0*x,-1.0*sm(-.2,-.9,Nn[:,1]),0*x]+np.c_[0*x,-.9*sm(.10,.20,x)*sm(.60,.52,y)*sm(.2,.8,Nn[:,0]),0*x]
    d-=Nn*(d*Nn).sum(1,keepdims=True);return norm(d+1e-6)
def long(P,K,W):
    L=dict(pelvis=.066,spine=.066,chest=.070,neck=.084,head=.028,jaw=.024,ear=.022,tip=.018,tail1=.078,tail2=.086,tail3=.084,arm=.050,fore=.028,hand=.018,thigh=.058,shin=.034,hock=.024,foot=.018)
    l=sum((W*(K==i)).sum(1)*L[n[:-1] if n[-1] in'LR' else n] for i,n in enumerate(N));hd=(W*(K==ix['head'])).sum(1)
    x,y,z=P.T;return l*(1-hd*.62*sm(.405,.460,x))*(1+hd*1.3*both(P,(.340,.712,.062),A(.035,.05,.035)))
# lines drawn with one brush: mouth, the corner of the eye, the toes
def drawn():
    L=[];m=lambda q,z:[(x,y,w*z) for x,y,w in q]
    for z in(-1,1):
        L.append((m([(.5085,.6985,.0),(.5050,.6955,.006),(.4940,.6935,.0140),(.4740,.6920,.0205),(.4500,.6935,.0265),(.4280,.6985,.0320)],z),.00115,1.05,'head'))
        for b,x0 in(('hand',.180),('foot',-.272)):
            for dz in(0,-.0200,.0200):
                L.append((m([(x0+.007,.012,.066+dz+(.002 if b=='foot' else 0)),(x0+.008,.022,.066+dz),(x0+.003,.028,.066+dz)] if dz==0 else [(x0+.004,.006,.066+dz),(x0+.002,.017,.066+dz),(x0-.004,.024,.066+dz*.95)],z),.0014,.42,b+('R' if z>0 else 'L')))
    L.append(([(.5145,.7060,0),(.5120,.7020,0),(.5085,.6985,0)],.0012,1.05,'head'))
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
    Nn=norm(grad(V));K,W=skin(V);(t,o,v),(tb,ob,vb)=look(V,Nn,K,W)
    t=patches(t,1.2);tb=patches(tb,1.2)
    # ambient shade: how much room there is around each point
    def shade(P,Nn): return np.clip(sum(np.clip(field(P+Nn*h)/h,0,1)*w for h,w in((.02,.35),(.05,.4),(.10,.25))),0,1)
    ao=shade(V,Nn);print('mesh',len(V),len(F))
    tri=V[F];ar=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2;cen=tri.mean(1)
    # how closely to work: the face is where we look
    dens=1+6.5*sm(.32,.40,cen[:,0])*(cen[:,1]>.66)+3.0*(cen[:,1]>.80)+.8*(cen[:,1]<.10)
    def scatter(n,p=1.):
        w=ar*dens**p;f=rng.choice(len(F),n,p=w/w.sum());u=np.sqrt(rng.random(n));q=rng.random(n);a,b,c=tri[f,0],tri[f,1],tri[f,2];P=a*(1-u)[:,None]+b*(u*(1-q))[:,None]+c*(u*q)[:,None]
        for _ in range(2): d=field(P);P=P-norm(grad(P))*d[:,None]
        return P
    from scipy.spatial import cKDTree
    out=[];TC=scatter(1100,.75);T2=scatter(260,.6);big=rng.normal(0,1,260);tree2=cKDTree(T2);hue=rng.random(260);tm=norm(grad(TC));tk,tw=skin(TC);td=flow(TC,tm,tk,tw);tl=long(TC,tk,tw);TT=TC+td*tl[:,None]*1.25+tm*tl[:,None]*.10;tone=rng.normal(0,1,len(TC));tree=cKDTree(TC)
    for lay,(n,ls,wd,jit,p) in enumerate(((2800,1.00,.0165,.12,.55),(7200,.86,.0088,.13,.85),(3200,.95,.0021,.16,.9))):
        P=scatter(n,p);M=norm(grad(P));k,w=skin(P);D=flow(P,M,k,w);l=long(P,k,w);l=np.clip(l,.013,.080)*ls*rng.uniform(.7,1.3,n);fine=np.clip(l/.058,.26,1.15)
        D=norm(D+np.cross(M,D)*rng.normal(0,jit,n)[:,None])
        _,ti=tree.query(P);pull=norm(TT[ti]-P);_,tj=tree2.query(P);face=((k==ix['head'])*w).sum(1);isear=np.isin(k[:,0],[ix[m] for m in('earL','earR','tipL','tipR')]);D=norm(D+pull*(.34-.24*face-.30*isear)[:,None]);D=norm(D-M*(D*M).sum(1,keepdims=True));TN=tone[ti];BG=big[tj]
        # a dab takes the tone of the middle of its own length, so patches keep a cut edge
        mid=P+D*(l*.42)[:,None];mid=mid-norm(grad(mid))*field(mid)[:,None];Mm=norm(grad(mid));km,wm=skin(mid);C1=look(mid,Mm,km,wm);C0=look(P,M,k,w)
        ab=[(patches(c0_[0]+.03*TN,.5),patches(c1_[0]+.03*TN,.5)) for c0_,c1_ in zip(C0,C1)];edge=np.maximum(np.abs(ab[0][0]-ab[0][1]),np.abs(ab[1][0]-ab[1][1]));pick=rng.random(n)<.5
        r=wd*fine**.9*rng.uniform(.62,1.35,n)*np.where(edge>.2,.66,1)*(1-.35*face);r3=rng.random(n);ju=rng.uniform(-.025,.025,n);sc3=rng.uniform(.9,1.1,n);coats=[]
        if lay==2:
            loose=both(P,(.330,.700,.066),A(.045,.05,.04))+((k[:,0]==ix['neck'])|(k[:,0]==ix['chest']))*.6+np.isin(k[:,0],[ix['tail1'],ix['tail2'],ix['tail3']])*.6;l=np.where((edge>.15)|(r3<.10+.35*loose),l,0)
        for coat,(a,b) in enumerate(ab):
            tt=np.where(pick,a,b);blue=sm(.25,.6,tt)*(1-sm(.95,1.1,tt));dark=sm(.95,1.1,tt)
            if lay==0: tt=tt*(1+(.10*BG+.07*TN)*(1-.6*dark))
            elif lay==1:
                tt=tt*(1+(.12*BG+.13*TN)*(1-.4*dark))+ju;tt=np.where((r3<.15)&(blue>.5),tt*.58,tt)
                if coat==0: tt=np.where((dark>.5)&(face<.5)&(((r3>.72)&(TN>.1))|(r3>.95)),.74+.10*TN,tt) # single dabs of blue: the light on a black coat
            else: tt=np.where(r3<.5,np.maximum(a,b),np.minimum(a,b))*sc3*(np.where(r3>.8,.55,1) if coat==0 else 1)
            coats.append((np.clip(tt,0,1.3),C1[coat][1],C1[coat][2],blue))
        tt=coats[0][0]
        tt=np.clip(tt,0,1.3);nose=np.linalg.norm(P-A(.5135,.716,0),axis=1)<.0150;l=np.where(nose,.0,l)
        tuft=both(P,(.325,.705,.070),A(.045,.055,.040))+np.isin(k[:,0],[ix['tail2'],ix['tail3']])*.7+((k[:,0]==ix['neck'])|(k[:,0]==ix['chest']))*.55;lift=(np.array([.07,.10,.24])[lay]+.22*np.clip(tuft,0,1)*(TN>.2))*rng.uniform(.6,1.4,n)*np.where(nose,0,1)
        # leave the eyes free
        sole=(M[:,1]<-.45)&(P[:,1]<.016);l=np.where(sole&(lay>0),0,l);e=np.minimum(np.linalg.norm(P-A(EX,EY,EZ),axis=1),np.linalg.norm(P-A(EX,EY,-EZ),axis=1));tipx=P+D*l[:,None]*.9;e2=np.minimum(np.linalg.norm(tipx-A(EX,EY,EZ),axis=1),np.linalg.norm(tipx-A(EX,EY,-EZ),axis=1));keep=(e>.0098)&(e2>.0092)&(l>0)&~((lay==2)&((e<.026)|(e2<.026)));l=np.where(e<.022,np.minimum(l,.0100),l);lim=np.isin(k[:,0],[ix[m+q_] for m in('hand','foot','hock','fore','shin') for q_ in'LR']);l=np.where(lim,l*1.35,l);r=np.where(lim,r*1.35,r)
        warm=(hue[tj]+rng.random(n)*.6)/1.6;u1,u2,u3,u4,u5=(rng.uniform(.4,1.6,n),rng.uniform(.05,.17,n),rng.uniform(.4,1.6,n),rng.uniform(.12,.40,n),rng.uniform(.10,.30,n));CC=[]
        for tt,oo,vv,blue in coats:
            pale=1-sm(.12,.34,tt);oo=oo*u1+np.where(warm<.36,u2*pale,0);vv=vv*u3+np.where(warm>.62,u4*(pale+.35*blue),0)+np.where(warm<.36,u5*pale,0);tt=tt+np.where((warm>.45)&(warm<.62),.07*pale,0);CC.append(np.c_[np.clip(tt,0,1.3),oo,vv])
        tt,oo,vv=CC[0].T
        er=((k==ix['earL'])|(k==ix['earR'])|(k==ix['tipL'])|(k==ix['tipR']))*w;l=np.where((er.sum(1)>.5),np.minimum(l,.026),l)
        q=np.c_[P,M,D,l,r,lift,np.clip(tt,0,1.3),oo,vv,shade(P,M),np.full(n,lay),rng.random(n),k,w,CC[1]];out.append(q[keep])
    Q=np.concatenate(out);print('strokes',len(Q))
    P,D,l,rr,tt,bn=drawn();M=norm(grad(P));o1=np.ones(len(P));kk=np.zeros((len(P),4));kk[:,0]=bn;ww=np.zeros((len(P),4));ww[:,0]=1
    ks,ws=skin(P);dl=np.where(np.isin(bn,[ix['head']]),1,0)[:,None];kk=np.where(dl,kk,ks);ww=np.where(dl,ww,ws)
    Q=np.r_[Q,np.c_[P,M,D,l,rr,o1*.03,tt,o1*0,o1*.12,o1,o1*2.4,rng.random(len(P)),kk,ww,tt,o1*0,o1*.12]]
    v2,n2,f2,t2=snout();v2=(v2-A(.309,.388,0))*A(1.02,1.00,1.02)+A(.5125,.7155,0);z=np.zeros(len(v2));kn=np.zeros((len(v2),4));kn[:,0]=ix['head'];wn=np.zeros((len(v2),4));wn[:,0]=1
    F=np.r_[F,f2+len(V)];V=np.r_[V,v2];Nn=np.r_[Nn,n2];t=np.r_[t,t2];o=np.r_[o,z];v=np.r_[v,z+.25];tb=np.r_[tb,t2];ob=np.r_[ob,z];vb=np.r_[vb,z+.25];ao=np.r_[ao,z+1];K=np.r_[K,kn];W=np.r_[W,wn]
    en=norm(grad(EYE[None]))[0];print('eye',EYE,en)
    E0=A(EX,EY,EZ)
    oc=o;b=lambda a,t:np.asarray(a).astype(t).tobytes();sh=lambda a:b(np.round(np.clip(a,-1,1)*32000),'<i2');by=lambda a,k=1.:b(np.clip(np.round(np.asarray(a)*255/k),0,255),'u1');nb=lambda a:b(np.round(np.clip(a,-1,1)*127),'i1')
    o=b''.join([struct.pack('<4I',len(V),len(F),len(Q),0),sh(V),b(F,'<u2'),sh(Q[:,:3]),b(np.round(Q[:,9:12]*A(1e6,8e6,3e4)/A(3,3,1)),'<u2'),nb(Nn),by(np.c_[t,oc,v,ao],1.3),b(K,'u1'),by(W),nb(Q[:,3:9]),by(Q[:,12:16],1.3),by(Q[:,16:17],2.4),by(Q[:,17:18]),b(Q[:,18:22],'u1'),by(Q[:,22:26]),by(np.c_[tb,ob,vb,ao],1.3),by(np.c_[Q[:,26:29],Q[:,15]],1.3)])
    open('wolf.bin','wb').write(o);import zlib;print('bytes',len(o),'compressed',len(zlib.compress(o,9)))
    json.dump(dict(names=N,parent=[b[1] for b in B],joint=J.tolist(),eye=E0.tolist(),eyen=en.tolist(),k=3,eyeS=[.0128,.0098,.0056],slant=.34),open('wolf.json','w'))
