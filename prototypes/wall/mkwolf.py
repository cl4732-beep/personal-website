# mkwolf.py: the adult is the cub's recipe with an adult's measures, two coats at once
s=open('cub.py').read()
def r(a,b):
    global s
    assert a in s,a[:90];s=s.replace(a,b,1)
def cut(a,b,t):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+t+s[j:]
s=s.replace("# The cub:","# (made by mkwolf.py from cub.py) The grown wolves:")
cut("B=[('pelvis'","N=[b[0] for b in B]","""B=[('pelvis',-1,(-.300,.560,0)),('spine',0,(-.140,.575,0)),('chest',1,(.050,.570,0)),('neck',2,(.200,.600,0)),('head',3,(.335,.735,0)),('jaw',4,(.392,.712,0)),
 ('earL',4,(.338,.808,-.046)),('tipL',6,(.331,.836,-.054)),('earR',4,(.338,.808,.046)),('tipR',8,(.331,.836,.054)),
 ('tail1',0,(-.395,.560,0)),('tail2',10,(-.452,.445,0)),('tail3',11,(-.470,.325,0))]
for s_,z in(('L',-1),('R',1)):
    i=len(B);B+=[('arm'+s_,2,(.150,.470,.066*z)),('fore'+s_,i,(.108,.335,.070*z)),('hand'+s_,i+1,(.132,.082,.066*z))]
for s_,z in(('L',-1),('R',1)):
    i=len(B);B+=[('thigh'+s_,0,(-.300,.500,.062*z)),('shin'+s_,i,(-.215,.345,.072*z)),('hock'+s_,i+1,(-.352,.190,.066*z)),('foot'+s_,i+2,(-.330,.056,.066*z))]
""")
cut("cone('pelvis',(-.152","def rcone(","""cone('pelvis',(-.325,.535,0),(-.22,.540,0),.078,.086);cone('spine',(-.22,.530,0),(-.05,.512,0),.088,.108);cone('chest',(-.05,.505,0),(.10,.500,0),.118,.122)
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
""")
r("a,b=A(.180,.450,.0435*z),A(.172,.5035,.0655*z)","a,b=A(.334,.798,.0430*z),A(.328,.8640,.0610*z)")
r("w=.0265*np.sqrt(np.clip(1-t**2.3,0,1))+.002;cup=(x/.027)**2*.012","w=.0315*np.sqrt(np.clip(1-t**1.55,0,1))+.002;cup=(x/.030)**2*.014")
r("-.012-h),0))-.0072","-.014-h),0))-.0072")
r("EYE=meet(.4135,.0315)","EYE=meet(.7520,.0290,x0=.60)")
r("g=.0056;lo,hi=A(-.40,-.005,-.125),A(.345,.55,.125)","g=.0098;lo,hi=A(-.56,-.012,-.19),A(.56,.92,.19)")
r("w=np.exp(-d/.0105)","w=np.exp(-d/.0170)")
# ---------- two coats
i=s.index("def look(P,Nn,K,W):");j=s.index("def patches(t")
s=s[:i]+'''def look(P,Nn,K,W):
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
'''+s[j:]
# ---------- how the coat lies
r("c=P-A(.318,.392,0)","c=P-A(.520,.720,0)");r("np.c_[0*x,-1.1*sm(.42,.37,y)*sm(.27,.22,x),np.sign(z)*.5*sm(.27,.22,x)]","np.c_[0*x,-1.1*sm(.760,.700,y)*sm(.42,.36,x),np.sign(z)*.5*sm(.42,.36,x)]")
r("tail1=(-.9,-.4,0),tail2=(-.83,-.56,0),tail3=(-.74,-.67,0)","tail1=(-.6,-.8,0),tail2=(-.35,-.93,0),tail3=(-.05,-1,0)")
r("-.9*sm(.05,.12,x)*sm(.33,.27,y)*sm(.2,.8,Nn[:,0])","-.9*sm(.10,.20,x)*sm(.60,.52,y)*sm(.2,.8,Nn[:,0])")
r("L=dict(pelvis=.040,spine=.038,chest=.040,neck=.046,head=.020,jaw=.014,ear=.017,tip=.013,tail1=.050,tail2=.056,tail3=.052,arm=.028,fore=.015,hand=.010,thigh=.034,shin=.018,hock=.013,foot=.010)","L=dict(pelvis=.066,spine=.066,chest=.070,neck=.084,head=.028,jaw=.024,ear=.022,tip=.018,tail1=.078,tail2=.086,tail3=.084,arm=.050,fore=.028,hand=.018,thigh=.058,shin=.034,hock=.024,foot=.018)")
r("(1-hd*.62*sm(.245,.285,x))*(1+hd*.9*both(P,(.200,.385,.058),A(.03,.04,.03)))","(1-hd*.62*sm(.405,.460,x))*(1+hd*1.3*both(P,(.340,.712,.062),A(.035,.05,.035)))")
# ---------- lines
cut("        L.append((m([(.3085","        for b,x0 in(","""        L.append((m([(.5085,.6985,.0),(.5050,.6955,.006),(.4940,.6935,.0140),(.4740,.6920,.0205),(.4500,.6935,.0265),(.4280,.6985,.0320)],z),.00115,1.05,'head'))
""")
r("(('hand',.112),('foot',-.112))","(('hand',.180),('foot',-.272))");s=s.replace(".052+dz",".066+dz");r("for dz in(0,-.0155,.0155)","for dz in(0,-.0200,.0200)")
r("L.append(([(.3135,.3800,0),(.3120,.3765,0),(.3085,.3725,0)],.0010,.85,'head'))","L.append(([(.5145,.7060,0),(.5120,.7020,0),(.5085,.6985,0)],.0012,1.05,'head'))")
r("A(.88,.90,.94)+A(.3118,.3890,0)","A(1.02,1.00,1.02)+A(.5125,.7155,0)")
# ---------- density and brush
r("dens=1+5.0*sm(.17,.24,cen[:,0])*(cen[:,1]>.34)+2.0*(cen[:,1]>.47)+.8*(cen[:,1]<.06)","dens=1+6.5*sm(.32,.40,cen[:,0])*(cen[:,1]>.66)+3.0*(cen[:,1]>.80)+.8*(cen[:,1]<.10)")
r("((2600,1.00,.0140,.12,.55),(6600,.86,.0074,.13,.85),(2900,.95,.0016,.16,.9))","((2800,1.00,.0165,.12,.55),(7200,.86,.0088,.13,.85),(3200,.95,.0021,.16,.9))")
r("l=np.clip(l,.011,.044)*ls","l=np.clip(l,.013,.080)*ls");r("fine=np.clip(l/.034,.30,1.15)","fine=np.clip(l/.058,.26,1.15)")
i=s.index("tt,oo,vv=look(mid,Mm,km,wm)");j=s.index("        tt=np.clip(tt,0,1.3);nose=")
s=s[:i]+"""C1=look(mid,Mm,km,wm);C0=look(P,M,k,w)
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
"""+s[j:]
r("A(.3115,.389,0),axis=1)<.0125","A(.5135,.716,0),axis=1)<.0150")
r("tuft=both(P,(.180,.385,.066),A(.030,.040,.026))+np.isin(k[:,0],[ix['tail2'],ix['tail3']])*.8+bump(P,(.13,.27,0),A(.05,.05,.06))*.6","tuft=both(P,(.325,.705,.070),A(.045,.055,.040))+np.isin(k[:,0],[ix['tail2'],ix['tail3']])*.7+((k[:,0]==ix['neck'])|(k[:,0]==ix['chest']))*.55")
r("sole=(M[:,1]<-.45)&(P[:,1]<.016)&(np.abs(P[:,0]-.0)<.14)&(P[:,0]>.05)","sole=(M[:,1]<-.45)&(P[:,1]<.016)")
for a,b in(("(e>.0112)","(e>.0098)"),("(e2>.0105)","(e2>.0092)"),("(e<.030)|(e2<.030)","(e<.026)|(e2<.026)"),("np.where(e<.024,np.minimum(l,.0095),l)","np.where(e<.022,np.minimum(l,.0100),l)")): r(a,b)
i=s.index("        warm=(hue[tj]");j=s.index("        er=((k==ix['earL'])")
s=s[:i]+"""        warm=(hue[tj]+rng.random(n)*.6)/1.6;u1,u2,u3,u4,u5=(rng.uniform(.4,1.6,n),rng.uniform(.05,.17,n),rng.uniform(.4,1.6,n),rng.uniform(.12,.40,n),rng.uniform(.10,.30,n));CC=[]
        for tt,oo,vv,blue in coats:
            pale=1-sm(.12,.34,tt);oo=oo*u1+np.where(warm<.36,u2*pale,0);vv=vv*u3+np.where(warm>.62,u4*(pale+.35*blue),0)+np.where(warm<.36,u5*pale,0);tt=tt+np.where((warm>.45)&(warm<.62),.07*pale,0);CC.append(np.c_[np.clip(tt,0,1.3),oo,vv])
        tt,oo,vv=CC[0].T
"""+s[j:]
r("np.minimum(l,.019),l)","np.minimum(l,.026),l)")
r("np.full(n,lay),rng.random(n),k,w];out.append(q[keep])","np.full(n,lay),rng.random(n),k,w,CC[1]];out.append(q[keep])")
r("t,o,v=look(V,Nn,K,W)\n    t=patches(t,1.2)","(t,o,v),(tb,ob,vb)=look(V,Nn,K,W)\n    t=patches(t,1.2);tb=patches(tb,1.2)")
r("kk,ww]]\n    pp=[]","kk,ww,tt,o1*0,o1*.12]]\n    pp=[]")
# no pads: nobody sees the soles of a wolf that stands; nose; head as modelled
i=s.index("    pp=[]");j=s.index("    v2,n2,f2,t2=snout()");s=s[:i]+s[j:]
r("t=np.r_[t,t2];o=np.r_[o,z];v=np.r_[v,z+.25];","t=np.r_[t,t2];o=np.r_[o,z];v=np.r_[v,z+.25];tb=np.r_[tb,t2];ob=np.r_[ob,z];vb=np.r_[vb,z+.25];")
i=s.index("    HC=A(.160");j=s.index("    oc=o;b=lambda");s=s[:i]+"    E0=A(EX,EY,EZ)\n"+s[j:]
r("Q[:,9:12]*A(1e6,8e6,3e4)","Q[:,9:12]*A(1e6,8e6,3e4)/A(3,3,1)")
r("b(Q[:,18:22],'u1'),by(Q[:,22:26])])","b(Q[:,18:22],'u1'),by(Q[:,22:26]),by(np.c_[tb,ob,vb,ao],1.3),by(np.c_[Q[:,26:29],Q[:,15]],1.3)])")
s=s.replace("cub.bin","wolf.bin").replace("cub.json","wolf.json")
r("eyen=en.tolist())","eyen=en.tolist(),k=3,eyeS=[.0128,.0098,.0056],slant=.34)")
open('wolf.py','w').write(s)
