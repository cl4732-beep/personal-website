# His branch: a jacatirão, cousin of the manacá, with the same three-veined leaves and the dark berries toucans come for.
# It leaves the poster's left edge and runs over the covers. Rest pose along x, tip to the left.
import numpy as np, json, struct, zlib
rng=np.random.default_rng(8);A=lambda *a:np.array(a,float)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
norm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
NB=7;X0,X1=.70,-.66 # root (right) and tip (left)
def path(u): # u 0 root, 1 tip
    x=X0+(X1-X0)*u;y=.030*(1-u)**2-.022*np.sin(np.pi*u)+.105*np.abs(u)**2.6+.007*np.sin(u*15+1);z=.016*np.sin(u*5+1);return np.stack([x,y,z],-1)
rad=lambda u:.0180*np.maximum(1-u,0)**.75+.0040+.0022*np.exp(-((u-.24)/.02)**2)+.0025*np.exp(-((u-.70)/.02)**2)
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
TW=[(.235,(-.10,-.070,.05),.0042),(.455,(-.085,-.055,.045),.0040),(.90,(-.085,.085,-.02),.0036),(.80,(-.085,-.075,.03),.0036),(.995,(-.09,.05,.01),.0034)]
SP=[]
for u0,e,r0 in TW:
    p0=path(np.array(u0));e=A(*e);pf=(lambda p0,e:lambda u:p0+e*np.asarray(u)[...,None]+A(0,.02,0)*(np.sin(np.asarray(u)*3))[...,None])(p0,e);i=min(int(u0*NB),NB-1);kw=(lambda i:lambda u:(np.tile(A(i,0,0,0),(len(u),1)),np.tile(A(1.,0,0,0),(len(u),1))))(i);rf=(lambda r0:lambda u:r0*(1-.6*u))(r0);tube(pf,rf,8,6,kw);bark(pf,rf,34,kw,.03)
    for t in(.30,.62,.92):
        for sg in(-1,1):
            if t==1. or rng.random()<.8: SP.append((i,pf(np.array(t)),norm(e),sg,.088+.034*rng.random()))
    SP.append((i,pf(np.array(1.)),norm(e),0,.108))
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
# ---- the berries, each on a bone of its own so that it can be taken, and grow again
BERRY=[]
def twig(i,p0,e,r0,n):
    e=A(*e);kw=lambda u:(np.tile(A(i,0,0,0),(len(u),1)),np.tile(A(1.,0,0,0),(len(u),1)));pf=lambda u:p0+e*np.asarray(u)[...,None]+A(.004,0,.004)*np.sin(np.asarray(u)*np.pi)[...,None];rf=lambda u:r0*(1-.45*u);tube(pf,rf,6,5,kw);bark(pf,rf,n,kw,.018);return pf
def berry(i,p,r):
    b=len(B);B.append(('berry%d'%len(BERRY),i,tuple(p)));BERRY.append([b]+[round(float(v),5) for v in p]+[round(float(r),5)]);base=sum(len(v) for v in V);nu,nv=9,7;a,h=np.meshgrid(np.linspace(0,2*np.pi,nu,endpoint=False),np.linspace(-1,1,nv));a=a.ravel();h=h.ravel();c=np.sqrt(np.maximum(0,1-h*h));N=np.stack([c*np.cos(a),h,c*np.sin(a)],-1)
    V.append(p+N*r);Nn.append(N);K.append(np.tile(A(b,0,0,0),(len(a),1)));W.append(np.tile(A(1.,0,0,0),(len(a),1)));T.append(np.c_[.66-.40*sm(.3,.9,N[:,1]),0*a,.9*1.4+0*a,0*a+1])
    for v in range(nv-1):
        for u in range(nu): o=base+v*nu+u;q=base+v*nu+(u+1)%nu;F.extend([(o,q+nu,q),(o,o+nu,q+nu)])
    n=22;N=norm(rng.normal(0,1,(n,3)));d=norm(np.cross(N,A(.3,1,.2))+rng.normal(0,.2,(n,3)));d=norm(d-N*(d*N).sum(1,keepdims=True));t=.72-.50*sm(.35,.9,N@norm(A(-.45,.75,.5)));Q.append(np.c_[p+N*r,N,d,r*rng.uniform(.55,.95,n),r*rng.uniform(.22,.40,n),0*t,t*rng.uniform(.92,1.06,n),0*t,1.28+0*t,0*t+1,0*t+1.,rng.random(n),np.tile(A(b,0,0,0),(n,1)),np.tile(A(1.,0,0,0),(n,1))])
def bunch(u0,e,spots):
    i=min(int(u0*NB),NB-1);p0=path(np.array(u0));pf=twig(i,p0,e,.0034,30)
    for t,d,L in spots: p=pf(np.array(t));q=p+norm(A(*d))*L;twig(i,p,q-p,.0014,4);berry(i,q+norm(A(*d))*.0075,.0096*rng.uniform(.92,1.10))
bunch(.745,(-.012,.150,.045),[(.42,(1,.5,.5),.022),(.52,(-1,.5,.6),.024),(.68,(1,.75,.2),.022),(.76,(-1,.6,.1),.026),(.80,(.2,.4,1),.020),(.92,(1,.9,.4),.022),(.97,(-.8,1,.4),.020),(1.,(.1,1,.2),.014)])
bunch(.30,(-.030,.075,.03),[(.6,(1,.7,.4),.016),(.9,(-1,.8,.4),.018),(1.,(.2,1,.3),.012)])
bunch(.94,(-.035,.060,.03),[(.7,(1,.8,.4),.016),(1.,(-.2,1,.3),.012),(.8,(-1,.4,.5),.018)])
U_=np.linspace(0,1,35);PT=np.c_[path(U_),rad(U_)];pk,pw=bk(U_)
V,Nn,K,W,T,Q=[np.concatenate(q) for q in(V,Nn,K,W,T,Q)];T[:,2]*=np.where(K[:,0]>=len(LEAF)+NB,1,.34);Q[:,14]*=np.where(Q[:,18]>=len(LEAF)+NB,1,.34);F=np.array(F);N=[b[0] for b in B];J=np.array([b[2] for b in B]);print('bones',len(B),'leaves',len(LEAF),'verts',len(V),'strokes',len(Q))
b=lambda a,t:np.asarray(a).astype(t).tobytes();sh=lambda a:b(np.round(np.clip(a,-1,1)*32000),'<i2');by=lambda a,k=1.:b(np.clip(np.round(np.asarray(a)*255/k),0,255),'u1');nb=lambda a:b(np.round(np.clip(a,-1,1)*127),'i1')
out=b''.join([struct.pack('<4I',len(V),len(F),len(Q),0),sh(V),b(F,'<u2'),sh(Q[:,:3]),b(np.clip(np.round(Q[:,9:12]*A(1e6,8e6,3e4)/A(5,5,1)),0,65535),'<u2'),nb(Nn),by(T,1.3),b(K,'u1'),by(W),nb(Q[:,3:9]),by(Q[:,12:16],1.3),by(Q[:,16:17],2.4),by(Q[:,17:18]),b(Q[:,18:22],'u1'),by(Q[:,22:26])])
out+=b'\0'*(-len(out)%4);open('bough.bin','wb').write(out);json.dump(dict(path=np.round(PT,5).tolist(),pk=pk.astype(int).tolist(),pw=np.round(pw,4).tolist(),berry=BERRY,names=N,parent=[int(q[1]) for q in B],joint=J.tolist(),eye=[0,0,0],eyen=[0,0,1],k=5,limb=NB,leaf=LEAF,bird=1),open('bough.json','w'));print(len(out),len(zlib.compress(out,9)))
