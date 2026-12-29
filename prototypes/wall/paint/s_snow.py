# A winter clearing. The snow is bare tile: only its shadows are painted.
from rio import *
def painting():
    W,H=2.6,1.9;ppm=560;w,h=int(W*ppm),int(H*ppm);y,x=np.mgrid[0:h,0:w].astype(np.float32);X=x/ppm;Y=H-y/ppm+.1 # metres on the wall
    D=np.zeros((h,w,4),np.float32);A=np.zeros((h,w),np.float32);r=np.random.default_rng(4)
    def put(m,d,a=None):
        nonlocal D,A
        m=np.clip(m,0,1)[...,None];D=D*(1-m)+np.array(d,np.float32)*m
        if a is not None: A=np.where(m[...,0]>.5,a,A)
    hz=.98+.05*np.sin(X*2.1+.5)+.03*np.sin(X*5.3)
    # sky: thin, turning, a little warm near the ground
    n=noise(h,w,150,2);t=np.clip((Y-hz)/.9,0,1);F=swirl(h,w,[(w*.30,h*.16,190,1.3),(w*.70,h*.26,150,-1.2)],.05);sky=np.zeros_like(D);sky[...,0]=(.02+.19*np.clip(n*1.8-.62,0,1))*(.55+.5*t);sky[...,1]=.16*np.exp(-((Y-hz-.10)/.10)**2);sky[...,3]=.05*n
    D=np.where((Y>hz)[...,None],sky,D);A=np.where(Y>hz,F,0)
    def pine(cx,base,tall,wide,dark,seed):
        q=np.random.default_rng(seed);k=(Y-base)/tall;n0=q.integers(6,9);ph=(k**1.25*n0+.35*np.abs(X-cx)/wide+.12*np.sin((X-cx)*55+seed))%1;half=wide*np.clip(1-k,0,1)**.92*(.40+.60*(1-ph)**.8)*(1+.22*np.sin(np.floor(k**1.25*n0)*2.4+(X>cx)*1.9+seed));edge=half+.010*(noise(h,w,5,seed)-.5)*2
        m=((np.abs(X-cx)<edge)&(k>.06)&(k<1)).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),1.1);lit=np.clip(.5-(X-cx)/wide*.9,0,1)
        for c,v in enumerate((dark*(1.12-.45*0),.05,.10,dark*.30)): D[...,c]=D[...,c]*(1-m)+m*v*(1.15-.55*lit*(noise(h,w,9,seed+3)>.45))
        a=np.where(X>cx,.62,np.pi-.62)+0*X;A[:]=np.where(m>.4,a,A)
        tr=((np.abs(X-cx)<.010)&(k<=.08)&(k>-.015)).astype(np.float32);put(tr,(dark*1.1,.08,0,dark*.6),np.pi/2)
        s=np.exp(-((X-cx-(base-Y)*1.5)/(.05+wide*.30))**2)*(Y<base)*np.clip(1-(base-Y)/(tall*.42),0,1);D[...,0]+=s*.30*dark;D[...,3]+=s*.07 # its shadow on the snow
    far=.03+.10*np.abs(noise(h,w,16,8)-.5)*2+.05*np.sin(X*23)*np.sin(X*9.7)+.05;band=((Y>hz-.005)&(Y<hz+far+.05)).astype(np.float32);put(cv2.GaussianBlur(band,(0,0),1.4)*.9,(.17,.02,.02,.03),np.pi/2)
    # hollows in the snow
    g=np.clip((hz-Y)/.9,0,1);roll=noise(h,w,(70),5);lines=np.sin((Y+.06*np.sin(X*3.1+1))*60/(.35+g*1.6)+roll*5);snow=np.clip(lines*.5+roll*.9-.72,0,1)*(Y<hz)
    D[...,0]+=snow*(.12+.22*g);D[...,3]+=snow*.07;D[...,1]+=(Y<hz)*np.clip(.30-snow,0,1)*.035*np.exp(-g*3);A=np.where(Y<hz,.10*np.cos(X*3.1+1),A)
    for i in range(11): c=.05+i*.255+r.uniform(-.09,.09);pine(c,hz.mean()-.01+r.uniform(-.02,.02),r.uniform(.17,.34),r.uniform(.045,.075),r.uniform(.24,.36),20+i)
    pine(.62,.92,.50,.115,.44,4);pine(.34,.82,.86,.185,.60,3);pine(2.08,.87,.70,.150,.52,5);pine(2.34,.94,.46,.105,.40,6)
    # one birch, close
    cx=1.86+.012*np.sin(Y*3.2);hw=.034-.007*(Y-.4);m=((np.abs(X-cx)<hw)&(Y>.55)).astype(np.float32);side=np.clip((X-cx)/hw*.5+.5,0,1);nb=noise(h,w,7,31);tick=(np.sin(Y*37+3*np.sin(Y*11))>.80)&(np.abs(X-cx+.012*np.sign(np.sin(Y*19)))<hw*.62)
    for c,v in enumerate((.10+.42*side**2,.05*(1-side),0,.03+.10*side)): D[...,c]=D[...,c]*(1-m)+m*v
    A=np.where(m>.4,np.pi/2,A);put(m*tick*(nb>.3),(1.15,.05,0,.6),0);s=np.exp(-((X-1.86-(.55-Y)*1.5)/.035)**2)*(Y<.55)*(Y>.18);D[...,0]+=.34*s;D[...,3]+=.09*s
    ex=np.minimum(X,W-X);M=np.clip((ex-.10)/.55+(noise(h,w,40,9)-.5)*.9*np.clip(ex/.3,0,1),0,1)*np.clip((Y-.09)/.12+(noise(h,w,40,12)-.5),0,1)*np.clip((H+.1-Y)/.42+(noise(h,w,60,10)-.5)*1.3,0,1);bare=np.clip(D.sum(-1)/.10,0,1);M=(M*bare).astype(np.float32)
    st=[];P=cv2.GaussianBlur(D,(0,0),.8)
    bg(st,P,M,A.astype(np.float32),ppm,sizes(1.,1.,1.,.8));rg=np.random.default_rng(5)
    for i in range(9): # dry grass through the snow
        gx,gy=rg.uniform(.35,2.2),rg.uniform(.22,.62)
        for j in range(rg.integers(5,11)):
            l=rg.uniform(.03,.085);b=rg.normal(0,.35);p=np.array([(gx+rg.normal(0,.010),H+.1-gy),(gx+b*l*.3,H+.1-gy-l*.6),(gx+b*l,H+.1-gy-l)]);d=np.array([rg.uniform(.3,.9),rg.uniform(.1,.55),.05,.15]);ink(st,p,rg.uniform(.0007,.0016),d)
    return st,W,H
