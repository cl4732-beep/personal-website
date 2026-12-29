# Her limb: a branch that can spring, with the long veined leaves of the manacá. Rest pose along x, tip to the left.
import numpy as np, json, struct, zlib
rng=np.random.default_rng(5);A=lambda *a:np.array(a,float)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
norm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
NB=7;X0,X1=.62,-.62 # root (right) and tip (left)
def path(u): # u 0 root, 1 tip
    x=X0+(X1-X0)*u;y=.055*np.sin(u*3.0+.2)-.085*(1-u)**2+.05*u**2*1.6+.008*np.sin(u*17);z=.03*np.sin(u*5+1);return np.stack([x,y,z],-1)
rad=lambda u:.0225*(1-u)**.75+.0042+.0022*np.exp(-((u-.36)/.03)**2)+.0025*np.exp(-((u-.70)/.02)**2)
B=[('limb%d'%i,i-1,path(np.array(i/NB))) for i in range(NB)];LEAF=[]
V=[];Nn=[];F=[];K=[];W=[];T=[];Q=[]
def bk(u): f=np.clip(u*NB,0,NB-1e-3);i=np.floor(f).astype(int);j=np.minimum(i+1,NB-1);t=sm(.25,1.,f-i)*.5*(j>i);p=np.maximum(i-1,0);s=sm(.5,0,f-i)*.5*(i>0);k=np.stack([i,j,p,i*0],-1);w=np.stack([1-t-s,t,s,i*0.],-1);return k,w
def tube(pf,rf,n,m,kw):
    base=sum(len(v) for v in V);u=np.repeat(np.linspace(0,1,n),m);a=np.tile(np.linspace(0,2*np.pi,m,endpoint=False),n);c=pf(u);d=norm(pf(np.minimum(u+.01,1.01))-pf(u-.01));s=norm(np.cross(d,A(0,1,0)));t=np.cross(s,d);N=s*np.cos(a)[:,None]+t*np.sin(a)[:,None];V.append(c+N*rf(u)[:,None]);Nn.append(N);k,w=kw(u);K.append(k);W.append(w)
    T.append(np.c_[.62+.34*sm(.3,-.5,N[:,1])-.34*sm(.3,.9,N[:,1]),0*u+.05,0*u+.5,0*u+.9])
    for i in range(n-1):
        for j in range(m): a0=base+i*m+j;b0=base+i*m+(j+1)%m;F.extend([(a0,b0,b0+m),(a0,b0+m,a0+m)])
    return c,N,d,u
def bark(pf,rf,n,kw,L=.05):
    u=rng.uniform(0,.985,n);a=rng.uniform(0,2*np.pi,n);c=pf(u);d=norm(pf(np.minimum(u+.01,1.01))-pf(u-.01));s=norm(np.cross(d,A(0,1,0)));t=np.cross(s,d);N=s*np.cos(a)[:,None]+t*np.sin(a)[:,None];k,w=kw(u);r=rng.random(n);tt=.60+.42*sm(.2,-.6,N[:,1])-.46*sm(.35,.95,N[:,1])+rng.normal(0,.10,n);tt=np.where(r<.18,1.18,tt)
    Q.append(np.c_[c+N*rf(u)[:,None],N,norm(d+N*0+s*rng.normal(0,.06,n)[:,None]),L*rng.uniform(.5,1.3,n),rf(u)*rng.uniform(.18,.42,n)*np.where(r<.18,.4,1),0*u+.01,np.clip(tt,.05,1.3),rng.uniform(0,.22,n),rng.uniform(.2,.9,n),0*u+.9,0*u+1,rng.random(n),k,w])
tube(path,rad,46,9,bk);bark(path,rad,620,bk)
# the root end runs out of paint: no body there, fewer and longer strokes
F[:]=[f for f in F if V[0][f[0]][0]<.36];q=Q[0];x=q[:,0];keep=rng.random(len(q))<.10+.90*sm(.60,.34,x);q=q[keep];x=q[:,0];d=sm(.36,.58,x);q[:,9]*=1+1.3*d;q[:,10]*=1-.45*d;q[:,12]=np.clip(q[:,12]*(1-.35*d),.05,1.3);Q[0]=q
TW=[(.30,(-.10,.13,.05),.0060),(.52,(-.09,-.115,.04),.0050),(.60,(-.13,.095,-.02),.0050),(.80,(-.10,-.07,.03),.0036),(.16,(-.06,.12,-.03),.0060),(.995,(-.09,.05,.01),.0036)]
SP=[]
for u0,e,r0 in TW:
    p0=path(np.array(u0));e=A(*e);pf=(lambda p0,e:lambda u:p0+e*np.asarray(u)[...,None]+A(0,.02,0)*(np.sin(np.asarray(u)*3))[...,None])(p0,e);i=min(int(u0*NB),NB-1);kw=(lambda i:lambda u:(np.tile(A(i,0,0,0),(len(u),1)),np.tile(A(1.,0,0,0),(len(u),1))))(i);rf=(lambda r0:lambda u:r0*(1-.6*u))(r0);tube(pf,rf,8,6,kw);bark(pf,rf,34,kw,.03)
    for t in(.30,.62,.92):
        for sg in(-1,1):
            if t==1. or rng.random()<.8: SP.append((i,pf(np.array(t)),norm(e),sg,.115+.045*rng.random()))
    SP.append((i,pf(np.array(1.)),norm(e),0,.135))
def leaf(i,p,e,sg,L):
    pr=norm(np.cross(A(0,0,1),e));d=norm(e*(.70 if sg else 1.2)+pr*sg*rng.uniform(.65,1.05)+A(0,-.38,.30*rng.normal()));nr=norm(A(.0,.35,1.)+rng.normal(0,.25,3));nr=norm(nr-d*(d@nr));s=np.cross(nr,d);b=len(B);B.append(('leaf%d'%len(LEAF),i,p));LEAF.append((d.tolist(),L));hw=L*.21
    U=np.linspace(0,1,8);wd=lambda u:hw*np.clip(np.sin(np.pi*np.clip(u,0,1)**.80),0,1)**.8;sag=lambda u:-nr*(.16*L*u**2)[:,None]+A(0,-.10*L,0)*(u**2)[:,None]
    for sd in(1,-1):
        base=sum(len(v) for v in V);u=np.repeat(U,3);w=np.tile(A(-1,0,1),8);q=p+d*(u*L)[:,None]+s*(w*wd(u))[:,None]+sag(u)+nr*(.004*np.abs(w)+.0005*sd)[:,None];V.append(q);Nn.append(np.tile(nr*sd,(24,1)));K.append(np.tile(A(b,0,0,0),(24,1)));W.append(np.tile(A(1.,0,0,0),(24,1)));T.append(np.c_[(.52 if sd>0 else .8)+0*u,0*u+.30,0*u,0*u+1])
        for a in range(7):
            for c in range(2):
                o=base+a*3+c;t1,t2=(o,o+1,o+4),(o,o+4,o+3);g=np.cross(q[o+1-base]-q[o-base],q[o+4-base]-q[o-base])@(nr*sd);F.extend([t1,t2] if g>0 else [t1[::-1],t2[::-1]])
        n=30 if sd>0 else 10;u=rng.uniform(0,.8,n);w=rng.uniform(-.8,.8,n);q=p+d*(u*L)[:,None]+s*(w*wd(u+.05))[:,None]+sag(u)+nr*(.004*np.abs(w)+.0011*sd)[:,None];dr=norm(d-s*(w*u*.55)[:,None]+s*(w*(1-u)*.35)[:,None]);lit=w*(s[1])>0;tn=np.where(lit,.40,.72)+rng.normal(0,.08,n)
        Q.append(np.c_[q,np.tile(nr*sd,(n,1)),dr,L*rng.uniform(.18,.36,n),hw*rng.uniform(.16,.34,n),0*u,tn,rng.uniform(.25,.62,n),0*u+.05,0*u+1,0*u+1,rng.random(n),np.tile(A(b,0,0,0),(n,1)),np.tile(A(1.,0,0,0),(n,1))])
        if sd>0:
            for w0 in(-.5,0,.5): # three veins that run the whole length, as this tree has
                u=np.linspace(.02,.80,7);q=p+d*(u*L)[:,None]+s*(w0*wd(u))[:,None]+sag(u)+nr*.0016;u2=u+.13;q2=p+d*(u2*L)[:,None]+s*(w0*wd(u2))[:,None]+sag(u2)+nr*.0016;D=q2-q;l=np.linalg.norm(D,axis=1);Q.append(np.c_[q,np.tile(nr,(7,1)),D/l[:,None],l*1.25,0*u+(.0011 if w0==0 else .0008),0*u,0*u+(1.05 if w0==0 else .86),0*u+.1,0*u+.2,0*u+1,0*u+1.5,rng.random(7),np.tile(A(b,0,0,0),(7,1)),np.tile(A(1.,0,0,0),(7,1))])
for q in SP: leaf(*q)
# ---- the flowering wood, added after everything else so that the old leaves stay exactly as they were
SITE=[];SP2=[]
def twig(u0,e,r0,bend=.02,n=34,leaves=((.34,-1),(.34,1),(.66,1))):
    p0=path(np.array(u0));e=A(*e);L=np.linalg.norm(e);side=norm(np.cross(e,A(0,0,1)));pf=lambda u:p0+e*np.asarray(u)[...,None]+side*bend*(np.sin(np.asarray(u)*3))[...,None];i=min(int(u0*NB),NB-1);kw=lambda u:(np.tile(A(i,0,0,0),(len(u),1)),np.tile(A(1.,0,0,0),(len(u),1)));rf=lambda u:r0*(1-.6*u);tube(pf,rf,10,6,kw);bark(pf,rf,n,kw,.03)
    for t,sg in leaves: SP2.append((i,pf(np.array(t)),norm(pf(np.array(t+.05))-pf(np.array(t))),sg,.105+.04*rng.random()))
    return i,pf,e
def stalk(i,p,d,L,n,big,kind,lag=0.): # a short green stem, and the place where the flower sits
    d=norm(A(*d));q=p+d*L;kw=lambda u:(np.tile(A(i,0,0,0),(len(u),1)),np.tile(A(1.,0,0,0),(len(u),1)));pf=lambda u:p+d*L*np.asarray(u)[...,None]+A(0,0,.006)*np.sin(np.asarray(u)*np.pi)[...,None];tube(pf,lambda u:.0022+0*u,4,5,kw);bark(pf,lambda u:.0022+0*u,8,kw,.018);n=norm(A(*n));SITE.append([i]+[round(float(v),5) for v in(*q,*n)]+[big,kind])
old=lambda k:(lambda u0,e,r0:(min(int(u0*NB),NB-1),lambda u:path(np.array(u0))+A(*e)*np.asarray(u)[...,None]+A(0,.02,0)*(np.sin(np.asarray(u)*3))[...,None],e))(*TW[k])
up=twig(.235,(.035,.165,.05),.0058,.015);down=twig(.262,(-.012,-.235,.075),.0052,-.022,46,((.25,-1),(.25,1),(.52,-1),(.60,1),(.84,-1)));low=twig(.175,(.055,-.120,.06),.0046,.012,30,((.5,-1),(.55,1)))
T_=lambda b,t:b[1](np.array(t))
# kind 0 opens, 1 stays a bud until its turn comes, 2 becomes the butterfly
for b,t,d,L,n,big,kind in[(down,1.,(-.2,-1,.6),.022,(-.22,-.10,1),1.06,2),(down,.80,(.9,-.1,.5),.030,(.55,.10,.9),.92,0),(down,.56,(-1,-.2,.6),.034,(-.75,.15,.8),.90,0),(down,.95,(1,-.7,.3),.036,(.5,-.5,.7),.8,1),(down,.40,(1,.1,.5),.030,(.6,.3,.7),.84,1),
 (up,1.,(.1,1,.4),.016,(.10,.35,1),1.04,0),(up,.72,(1,.2,.5),.034,(.75,.25,.75),.92,0),(up,.80,(-1,.5,.3),.034,(-.65,.45,.7),.95,0),(up,1.,(-.6,1,-.1),.050,(-.4,.8,.4),.8,1),(up,.45,(-1,.1,.6),.026,(-.5,.0,.9),.86,1),
 (low,1.,(.5,-1,.5),.016,(.35,-.20,1),.98,0),(low,.62,(-.9,-.6,.6),.024,(-.45,-.35,.9),.88,2),(low,1.,(1,-.1,.1),.034,(.8,.1,.5),.8,1),
 (old(0),1.,(-.2,1,.5),.018,(-.20,.35,1),1.02,0),(old(0),.72,(1,.3,.5),.032,(.60,.30,.8),.94,0),(old(0),1.,(-1,.3,.1),.036,(-.7,.4,.5),.8,1),
 (old(4),1.,(.3,1,.5),.016,(.25,.40,1),.96,0),(old(4),.70,(-1,.2,.6),.028,(-.4,.2,.9),.9,2),
 (old(1),1.,(-.5,-1,.6),.016,(-.30,-.20,1),1.04,0),(old(1),.66,(1,-.7,.5),.026,(.3,-.45,.9),.86,1),(old(1),.78,(-1,.35,.5),.028,(-.7,.25,.8),.84,1),
 (old(2),1.,(-.2,1,.4),.014,(-.1,.3,1),.96,0),(old(5),1.,(-1,.3,.5),.016,(-.35,.15,1),1.,0),(old(5),.7,(.1,1,.3),.026,(.1,.7,.7),.84,1),(old(3),1.,(-.5,-1,.5),.016,(-.2,-.3,1),.92,0)]: stalk(b[0],T_(b,t),d,L,n,big,kind)
for q in SP2: leaf(*q)
V,Nn,K,W,T,Q=[np.concatenate(q) for q in(V,Nn,K,W,T,Q)];F=np.array(F);N=[b[0] for b in B];J=np.array([b[2] for b in B]);print('bones',len(B),'leaves',len(LEAF),'verts',len(V),'strokes',len(Q))
b=lambda a,t:np.asarray(a).astype(t).tobytes();sh=lambda a:b(np.round(np.clip(a,-1,1)*32000),'<i2');by=lambda a,k=1.:b(np.clip(np.round(np.asarray(a)*255/k),0,255),'u1');nb=lambda a:b(np.round(np.clip(a,-1,1)*127),'i1')
out=b''.join([struct.pack('<4I',len(V),len(F),len(Q),0),sh(V),b(F,'<u2'),sh(Q[:,:3]),b(np.clip(np.round(Q[:,9:12]*A(1e6,8e6,3e4)/A(5,5,1)),0,65535),'<u2'),nb(Nn),by(T,1.3),b(K,'u1'),by(W),nb(Q[:,3:9]),by(Q[:,12:16],1.3),by(Q[:,16:17],2.4),by(Q[:,17:18]),b(Q[:,18:22],'u1'),by(Q[:,22:26])])
out+=b'\0'*(-len(out)%4);open('limb.bin','wb').write(out);json.dump(dict(names=N,parent=[int(q[1]) for q in B],joint=J.tolist(),eye=[0,0,0],eyen=[0,0,1],k=5,limb=NB,leaf=LEAF,site=SITE,bird=1),open('limb.json','w'));print(len(out),len(zlib.compress(out,9)))
