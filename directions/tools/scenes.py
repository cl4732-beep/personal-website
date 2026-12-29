from lib import *
from PIL import Image,ImageDraw,ImageFont
import json,re
SER='/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
def legibility():
    reset(3);world((1,.95,.88),.25);wood=mat('#d9b07c',.45,var=.22,vs=30,stretch=(1,1,.12));red=mat('#c9301c',.35,coat=.4)
    def peg(m):
        pr=[(0,0),(.0118,0),(.0125,.001),(.0122,.012),(.0098,.028),(.0066,.036),(.006,.0385)];R=.0105
        pr+=[(math.sin(a)*R,.0475-math.cos(a)*R) for a in [.62+i*(math.pi-.62)/14 for i in range(15)]]
        n=40;v=[(r*math.cos(a*2*math.pi/n),r*math.sin(a*2*math.pi/n),z) for r,z in pr for a in range(n)];f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(pr)-1) for i in range(n)];return mesh(v,f,m)
    p=peg(wood);p.location=(0,-9,0);r=peg(red)
    for i in range(-24,25):
        for j in range(-8,40):
            if (i,j)==(1,6):continue
            x,y=i*.034+random.uniform(-.006,.006)+(j%2)*.017,j*.034+random.uniform(-.006,.006)
            if abs(x-(.034-.02))<.02 and -.3<y<.1 :continue
            inst(p,(x,y,0),(random.uniform(-.02,.02),random.uniform(-.02,.02),random.random()*6),random.uniform(.93,1.07))
    r.location=(.036,.204,0)
    bpy.ops.mesh.primitive_plane_add(size=9);ob(bpy.context.object,mat('#e9dccb',.8))
    area((-.9,.6,.42),(0,.3,0),.2,13,'#ffd9a8');area((.8,1.6,.7),(0,.5,0),.6,7,'#bcd3ff')
    shoot('legibility-at-scale',(-.05,-.2,.2),(.03,.27,.0),62,[(.036,.204,.045),(0,.62,.04)],[1.5,1.2],exp=.5)
def tail():
    reset(5);world((.04,.06,.09),1);gold=mat('#e0a446',.24,1,bump=.12,bs=400);v=[];
    bpy.ops.mesh.primitive_cylinder_add(radius=.012,depth=.0019,vertices=90,location=(0,-9,0));c=ob(bpy.context.object,gold,False);me=c.data
    for i,ve in enumerate(me.vertices):
        if i//2%2:ve.co.x*=.985;ve.co.y*=.985
    bev(c,.00022,2)
    H_=[max(1,round(30*math.exp(-((i-6)**2)/(7 if i<6 else 13)))) for i in range(25)];H_[24]=46
    for i,h in enumerate(H_):
        for k in range(h):inst(c,(i*.027+random.uniform(-.0007,.0007),random.uniform(-.0007,.0007),.001+k*.00192),(0,0,random.random()*6))
    bpy.ops.mesh.primitive_plane_add(size=6);ob(bpy.context.object,mat('#241a14',.28,var=.5,vs=9,stretch=(1,14,1),coat=.3))
    for k in range(60):sph(.012,(random.uniform(-.6,3),random.uniform(1.6,2.6),random.uniform(.05,1.1)),mat('#000',em=random.choice(['#ffb45e','#ffd9a0','#7fb0ff']),es=random.uniform(3,14)),seg=12)
    area((.2,-.5,.5),(.3,0,.03),.5,7,'#ffe0b8');area((.75,.5,.35),(.6,0,.05),.25,5,'#9fc0ff');area((-.4,.3,.3),(.2,0,.03),.3,3,'#ffdcb0')
    shoot('does-the-right-tail-require-a-different-lens',(-.02,-.52,.12),(.32,.0,.035),50,[(.17,-.01,.04),(.648,0,.05)],[.62,.62],exp=.7)
def two():
    reset(7);world((1,.96,.9),.55);
    def cl(u,v):
        x,y=(u-.5)*1.1,(v-.5)*1.1;h=0
        for a,f,s in((.3,16,1),(1.2,11,2),(2.2,21,3)):h+=(1-abs(math.sin((x*math.cos(a)+y*math.sin(a)+.05*noise.noise((x*7,y*7,s)))*f)))**3*.010
        return(x,y,h*.55*min(1,(x*x+y*y)*26+.12))
    grid(420,420,cl,mat('#efe6d8',.85,bump=.35,bs=1500,sheen=.3))
    A=mat('#ff7a1a',0,t=1,ior=1.46);B=mat('#1f63ff',0,t=1,ior=1.46);sph(.05,(-.047,.012,.051),A,seg=96);sph(.05,(.053,-.004,.051),B,seg=96)
    area((-.34,.62,.5),(0,0,.02),.09,17,'#fff2dd');area((.6,-.2,.7),(0,0,0),.8,3.5,'#dfe8ff')
    shoot('holding-two-ideas-in-tension',(.03,-.56,.25),(.0,-.02,.032),75,[(0,-.045,.05),(.1,.27,0)],[1.1,1.0],exp=-.1)
def drawing():
    reset(9);world((.95,.97,1),.35);im=Image.new('RGB',(2400,2400),'#f1eadc');d=ImageDraw.Draw(im,'RGBA')
    for k in range(34):
        R=520+random.gauss(0,26)*(1.6-k/30);ox,oy=random.gauss(0,22)*(1.6-k/30),random.gauss(0,22)*(1.6-k/30);a0=random.random()*6;pts=[(1200+ox+R*math.cos(a0+t*.03)*(1+.01*math.sin(t*.1+k)),1200+oy+R*math.sin(a0+t*.03)) for t in range(190+random.randrange(40))];d.line(pts,fill=(38,38,46,random.randrange(60,150)),width=random.choice([3,4,5]))
    for k in range(110):
        x=random.uniform(1220,1640);y=1200+random.uniform(-380,420);L=random.uniform(80,240);
        if (x-1200)**2+(y-1200)**2<470**2:d.line([(x,y),(x+L*.6,y-L)],fill=(38,38,46,random.randrange(40,110)),width=4)
    im.save(H+'/sketch.png');bpy.ops.mesh.primitive_plane_add(size=.24);p=bpy.context.object;ob(p,mat('#fff',.9,bump=.3,bs=1800,img=H+'/sketch.png'))
    cube((.255,.255,.006),(0,0,-.0032),mat('#ece4d4',.9),b=.001);bpy.ops.mesh.primitive_plane_add(size=4,location=(0,0,-.0063));ob(bpy.context.object,mat('#6b4a30',.45,var=.4,vs=12,stretch=(1,12,1)))
    e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);Y=mat('#ffa800',.3,coat=.5);parts=[]
    parts.append(cyl(.0036,.15,(0,0,.092),Y,v=6,b=.0004));parts.append(cyl(.0005,.0165,(0,0,.0088),mat('#dcb487',.7,var=.2,vs=60),v=40,r2=.0036));parts.append(cyl(.00018,.0042,(0,0,.0021),mat('#26262b',.35,.5),v=30,r2=.0009))
    parts.append(cyl(.0038,.012,(0,0,.172),mat('#c9c2b0',.22,1),v=48));[parts.append(tor(.0038,.0003,(0,0,.168+i*.0022),mat('#c9c2b0',.2,1))) for i in range(4)];parts.append(cyl(.0036,.009,(0,0,.182),mat('#d9897c',.8),v=48,b=.0008))
    for o in parts:o.parent=e
    e.location=(.052,-.005,.0003);e.rotation_euler=(-.62,.72,.0)
    for k in range(16):
        a0=random.random()*6;c=(random.uniform(-.09,.02),random.uniform(-.1,.1));w=random.uniform(.005,.009);n=26
        grid(n,3,lambda u,v,a0=a0,c=c,w=w:(c[0]+(w*(.45+.8*u))*math.cos(a0+u*5.2)*(1-.3*v),c[1]+(w*(.45+.8*u))*math.sin(a0+u*5.2)*(1-.3*v),.0006+v*.0045+u*.002),mat('#d9b081',.8))
    area((-.3,.28,.28),(0,0,0),.12,2.6,'#ffdfb4');area((.4,-.1,.4),(0,0,0),.5,1.6,'#cfe0ff')
    shoot('drawing-and-the-art-of-letting-go',(-.1,-.3,.15),(.045,.02,.04),58,[(.052,-.005,.002),(.128,.085,.1)],[1.3,1.1],exp=.35)
def johnny():
    reset(11);world((.02,.01,.02),1);ch=mat('#d8d4cc',.16,1);dk=mat('#0c0b0c',.6)
    grid(500,8,lambda u,v:((u-.5)*3.2,1.25+.07*math.sin(u*150+math.sin(u*31)*1.4)+.03*math.sin(u*61),v*2.4-.5),mat('#a00f14',.65,sheen=.8))
    R,L=.046,.055;sph(1,(0,0,.62),dk,(R*.93,R*.93,.074))
    for i in range(-15,16):
        z=i*.0047;r=R if abs(z)<L/2 else math.sqrt(max(1e-5,1-((abs(z)-L/2)/(R*1.02))**2))*R
        if r>.012:tor(r,.0015,(0,0,.62+z),ch)
    for a in range(10):
        a_=a/10*2*math.pi;pts=[]
        c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=.0017;s=c.splines.new('POLY');P=[]
        for i in range(33):
            z=-.073+i*.146/32;r=R*1.02 if abs(z)<L/2 else math.sqrt(max(0,1-((abs(z)-L/2)/(R*1.02))**2))*R*1.02
            P.append((r*math.cos(a_),r*math.sin(a_),.62+z,1))
        s.points.add(len(P)-1);[setattr(s.points[i],'co',p) for i,p in enumerate(P)];o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);c.materials.append(ch)
    cyl(R*1.07,.0115,(0,0,.62),ch,b=.002);cube((.011,.005,.146),(0,-R*1.03,.62),ch,b=.002);tor(.06,.0045,(0,0,.6),ch,(math.pi/2,0,math.pi/2)).scale=(1,1,.8);cyl(.0095,.6,(0,0,.25),ch);cyl(.016,.03,(0,0,.53),ch,b=.003)
    for k in range(17):
        x=(k-8)*.17;z=.86-.0028*(k-8)**2+.02*math.sin(k*3);sph(.0125,(x,1.0,z),mat('#000',em='#ffb055',es=42),seg=16);sph(.0125,(x+.08,1.05,z-.4+.004*(k-8)**2),mat('#000',em='#ff8a3c',es=20),seg=16)
    area((-.45,-.35,.95),(0,0,.62),.3,5,'#ffe0b8');area((.1,-1,.75),(0,0,.62),.7,9,'#ffe9d0');area((.4,.35,.75),(0,0,.62),.2,9,'#ffb27a');area((-.35,.4,.7),(0,0,.62),.15,6,'#ff5a4a');area((0,.5,2),(0,1.25,.6),.8,26,'#ff8a60')
    shoot('everyone-needs-a-johnny',(.13,-.52,.6),(.045,0,.612),70,[(0,-.04,.62),(0,1.02,.8)],[1.0,1.0],exp=.35)
def questions():
    reset(13);world((.02,.03,.035),1);wl=mat('#4f8a83',.6,bump=.2,bs=90);dr=mat('#e8dcc3',.4);dd=mat('#d98a4a',.42)
    fl=mat('#5a3821',.16,var=.45,vs=5,stretch=(9,.6,1),coat=.3);cube((3,30,.02),(0,11,-.01),fl,b=0);cube((3,30,.02),(0,11,2.61),mat('#cfd6cd',.8),b=0)
    for sx in(-1,1):
        for i in range(9):
            y=1.2+i*2.3;cube((.08,1.36,2.6),(sx*1.02,y+1.15,1.3),wl,b=0);cube((.08,.94,.55),(sx*1.02,y,2.33),wl,b=0);cube((.1,.05,2.08),(sx*1.0,y-.49,1.04),dr);cube((.1,.05,2.08),(sx*1.0,y+.49,1.04),dr);cube((.1,1.03,.06),(sx*1.0,y,2.09),dr)
            op=(sx==1 and i==2)
            if op:
                o=cube((.04,.92,2.04),(0,0,0),dd,b=.004);e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);o.parent=e;o.location=(0,-.46,0);e.location=(1.03,y+.46,1.03);e.rotation_euler=(0,0,.72);area((1.9,y-.2,1.5),(0,y-.1,.6),1.1,420,'#ffbf6a');cube((.02,3,3),(2.6,y,1.4),mat('#ffd9a0',.9),b=0)
            else:
                cube((.04,.92,2.04),(sx*1.03,y,1.03),dd,b=.004);[cube((.02,.62,h),(sx*1.0,y,z),dd,b=.012) for h,z in((.7,1.55),(.6,.6))]
            sph(.032,(sx*(.96 if not op else .7),y-.38,1.0),mat('#d8a24a',.2,1),seg=24) if not op else 0
        cube((.03,30,.16),(sx*.975,11,.08),dr,b=0) if 0 else 0
    cube((2.2,.05,2.7),(0,21.6,1.3),wl,b=0);area((0,20.5,2.3),(0,17,0),1,90,'#9fd0ff')
    for i in range(4):area((0,1.5+i*5,2.55),(0,1.5+i*5,0),.5,26,'#ffe2b8')
    shoot('questions',(-.5,-.2,1.25),(.3,5,1.08),32,[(1,5.6,1),(-1,2.2,1)],[.2,.2],exp=.5)
def costco():
    reset(17);world((.8,.9,1),.12);cb=[mat(c,.8,var=.18,vs=6,bump=.2,bs=200) for c in('#c0925c','#b58550','#cda06c','#a97a48')];tp=mat('#d9c39a',.25,coat=.5);st=mat('#2458b8',.4);orr=mat('#e8561c',.4);EM=mat('#000',em='#eaf4ff',es=26);W=mat('#a88456',.8,var=.3,vs=9)
    BX={}
    def bx(x,y,z,w,d,h,r=0):
        k=(round(w,2),round(d,2),round(h,2),random.randrange(4))
        if k not in BX:BX[k]=(cube((w*.97,d*.97,h*.97),(0,-999,0),cb[k[3]],b=.006),cube((.06,d*.972,h*.972),(0,-999,0),tp,b=0))
        a=r+random.uniform(-.03,.03);[inst(o,(x,y,z+h/2),(0,0,a)) for o in BX[k]]
    fl=mat('#8c8f90',.13,var=.2,vs=2,coat=.4);cube((14,60,.02),(0,20,-.01),fl,b=0)
    for sx in(-1,1):
        for i in range(8):
            y=1.5+i*3
            for yy in(y-1.45,):cube((.1,.1,7),(sx*1.75,yy,3.5),st,b=.004);cube((.1,.1,7),(sx*2.85,yy,3.5),st,b=.004)
            for lv in range(4):
                z=lv*1.75
                if lv:cube((.06,3,.13),(sx*1.72,y,z-.02),orr,b=.004);cube((1.1,2.9,.03),(sx*2.3,y,z+.03),W,b=0)
                for k in range(2):
                    for b in range(2 if i<5 else 1):
                        for c in range(random.choice([2,3])):bx(sx*(2.02+b*.55),y-.72+k*1.42,z+.06+c*.46,.54,random.choice([1.2,1.3]),.46)
        for i in range(9):cube((.22,1.5,.03),(sx*.55,1+i*3.4,7.2),EM,b=0)
    for i in range(5):cube((.16,1.25,.02),(-.45+i*.23,1.1,.13),W,b=.003)
    for x in(-.5,0,.5):cube((.1,1.2,.09),(x,1.1,.06),W,b=.003)
    for z in range(3):
        for x in range(2):
            for y in range(2):
                if z<2 or(x+y<2 and not(x==1)):bx(-.27+x*.54,.82+y*.56,.145+z*.42,.54,.56,.42)
    area((-1.2,-1.6,2.6),(0,1,.6),1.2,95,'#ffe6c4')
    shoot('costco-and-framing',(.62,-1.75,.98),(-.12,2.2,1.02),40,[(0,.6,.7),(.4,14,1.5)],[.2,.22],exp=.15)
def ramp():
    reset(19);world((.5,.55,.6),.3);cols=['#101312','#dfff3f','#f2efe6','#1f5a46','#101312','#dfff3f','#c9cbc6'];ch=mat('#e3b85a',.22,1)
    for i,c in enumerate(cols):
        x=i*.0125;e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);o=cube((.0856,.00085,.054),(0,0,0),mat(c,.32,.15 if i%4==0 else 0,coat=.5,bump=.05,bs=3000),b=0)
        bm=o.modifiers.new('v','BEVEL');bm.width=.0032;bm.segments=8;bm.affect='VERTICES';o.modifiers.clear()
        me=o.data;me.clear_geometry();P=[];r=.0032;w,h=.0428,.027
        for cx,cy,a in((w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180),(w-r,-h+r,270)):
            for k in range(9):t=math.radians(a+k*11.25);P.append((cx+r*math.cos(t),cy+r*math.sin(t)))
        n=len(P);me.from_pydata([(x_,-.0004,z) for x_,z in P]+[(x_,.0004,z) for x_,z in P],[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(k,k+n,(k+1)%n+n,(k+1)%n) for k in range(n)]);me.materials.append(mat(c,.3,.0,coat=.5));bev(o,.00012,2)
        g=cube((.0118,.0003,.0092),(-.0235,-.00045,.004),ch,b=.0012);kids=[o,g]+[cube((.0118,.00005,.00025),(-.0235,-.00062,.004+k*.0023),mat('#6d5220',.4,1),b=0) for k in(-1,0,1)]
        for q in kids:q.parent=e
        a=(i-3)*.2;e.location=(math.sin(a)*.075+.0,i*.0028,.0+math.cos(a)*.062-.03+.02);e.rotation_euler=(-.12,a,0)
    grid(4,80,lambda u,v:((u-.5)*3,-.8+v*2.2 if v<.75 else .85+.35*math.sin((v-.75)*4*math.pi/2),0 if v<.75 else .35*(1-math.cos((v-.75)*4*math.pi/2))),mat('#1d5e4a',.55))
    area((-.25,-.2,.3),(0,.03,.03),.14,1.5,'#fff0d8');area((.3,.25,.22),(.03,.04,.03),.2,1.9,'#d7ffe9');area((0,-.1,.5),(0,.1,0),.4,1.4)
    shoot('ramp-developing-the-ess-business-model',(-.15,-.24,.085),(.004,.01,.043),62,[(-.05,-.004,.05),(.09,.02,.05)],[1.0,1.0],exp=.55)
def paris():
    reset(23);grad([(0,(.05,.05,.1)),(.5,(.95,.42,.25)),(.56,(.5,.3,.45)),(.68,(.1,.13,.33)),(1,(.02,.03,.12))],.55);lm=mat('#3a2a1c',.5,.4,em='#ffb050',es=1.7)
    X=lambda y:.09+1.05*(1-y)**2.35;S=[];N=22;Z=5.6
    for s in range(N):
        y0,y1=s/N*.92,(s+1)/N*.92;a,b=X(y0),X(y1);w0,w1=max(.05,a*.33),max(.05,b*.33)
        for sx in(-1,1):
            for sz in(-1,1):
                for f,h in((0,0),(1,0),(0,1),(1,1)):
                    p=(sx*(a-f*w0),sz*(a-h*w0),y0*Z);S.append((p,(sx*(b-f*w1),sz*(b-h*w1),y1*Z),.016))
                    if s<16:S.append((p,(sx*(b-(1-f)*w1),sz*(b-h*w1),y1*Z),.008));S.append((p,(sx*(b-f*w1),sz*(b-(1-h)*w1),y1*Z),.008))
        if s>=13:
            for z in(-1,1):S+=[((-a,z*a,y0*Z),(b,z*b,y1*Z),.007),((a,z*a,y0*Z),(-b,z*b,y1*Z),.007),((z*a,-a,y0*Z),(z*b,b,y1*Z),.007),((z*a,a,y0*Z),(z*b,-b,y1*Z),.007)]
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=1
    for a,b,r in S:
        q=c.splines.new('POLY');q.points.add(1)
        for k,p in enumerate((a,b)):q.points[k].co=(*p,1);q.points[k].radius=r
    e=bpy.data.objects.new('t',c);c.materials.append(lm);bpy.context.collection.objects.link(e);O=(.55,16,-1.7);e.location=O;e.rotation_euler=(0,0,.35);mesh([(-60,8,-2.1),(60,8,-2.1),(60,26,-2.1),(-60,26,-2.1)],[(0,1,2,3)],mat('#0b1020',.07,bump=.6,bs=6),False)
    for y,ex,h in((.2,.13,.16),(.41,.09,.13),(.88,.06,.12)):
        r=X(y)+ex;cube((r*2,r*2,h),(O[0],O[1],O[2]+y*Z),lm,(0,0,.35),b=0)
    for k in range(4):
        a=.35+k*math.pi/2;t=tor(.52,.03,(O[0]+math.sin(a)*.8,O[1]-math.cos(a)*.8,O[2]+.42),lm,(math.pi/2,0,a))
    cube((80,.3,12),(0,26,-7.1),mat('#0b0d18',.9),b=0);sk=mat('#0c0e1a',.9)
    for k in range(60):w=random.uniform(.5,1.4);cube((w,.8,random.uniform(1.2,2.1)),(-13+k*.45,random.uniform(18,24),-1.7),sk,b=0)
    LM=[mat('#000',em=c,es=e) for c in('#ffb866','#ffd8a0','#ff7a48','#fff0d8','#9dc4ff') for e in(9,22,40)]
    for k in range(120):fsph(.045,(random.uniform(-9,9),random.uniform(12,22),random.uniform(-1.75,-.75)),random.choice(LM),seg=10)
    wtr=mat('#ffffff',0,t=1,ior=1.33);D=[]
    def drop(x,z,r,sz=1):fsph(r,(x,0,z),wtr,(1,.42,sz*random.uniform(1,1.2)),32)
    for k in range(620):
        x,z,r=random.uniform(-.17,.17),random.uniform(-.115,.115),random.choice([.0006,.0009,.0013,.0018,.0026,.0036])*random.uniform(.8,1.2)
        if all((x-a)**2+(z-b)**2>(r+q)**2*1.2 for a,b,q in D):D.append((x,z,r));drop(x,z,r)
    for k in range(9):
        x=random.uniform(-.15,.15);z=random.uniform(-.06,.11);drop(x,z,.0042,1.35)
        for j in range(14):drop(x+math.sin(j*.7)*.0012,z+.008+j*.0055,random.uniform(.0006,.0016))
    shoot('paris',(0,-.33,0),(.0,1,.0),42,[(0,-.002,0),O],[1.3,1.0],exp=.7)
def hero():
    reset(29);n=bpy.context.scene.world.node_tree;sk=n.nodes.new('ShaderNodeTexSky')
    try:sk.sky_type='MULTIPLE_SCATTERING'
    except Exception:pass
    sk.sun_elevation=math.radians(5);sk.sun_rotation=math.radians(58);sk.sun_disc=False;n.links.new(sk.outputs[0],n.nodes['Background'].inputs[0]);n.nodes['Background'].inputs[1].default_value=.16
    sun((math.radians(80),0,math.radians(-58)),2.6,'#ffb77a',.02)
    HZ=(.93,.56,.42)
    def hz(M,d,col=HZ,k=.75):
        t=M.node_tree;out=t.nodes['Material Output'];b=t.nodes['Principled BSDF'];cd=t.nodes.new('ShaderNodeCameraData');m=t.nodes.new('ShaderNodeMath');m.operation='DIVIDE';m.inputs[1].default_value=-d;x=t.nodes.new('ShaderNodeMath');x.operation='EXPONENT';y=t.nodes.new('ShaderNodeMath');y.operation='SUBTRACT';y.inputs[0].default_value=1;em=t.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=(*col,1);em.inputs[1].default_value=k;mx=t.nodes.new('ShaderNodeMixShader')
        l=t.links.new;l(cd.outputs['View Distance'],m.inputs[0]);l(m.outputs[0],x.inputs[0]);l(x.outputs[0],y.inputs[1]);l(y.outputs[0],mx.inputs[0]);l(b.outputs[0],mx.inputs[1]);l(em.outputs[0],mx.inputs[2]);l(mx.outputs[0],out.inputs[0]);return M
    rock=mat('#4a4334',.95,var=.6,vs=.03,bump=0);t=rock.node_tree;g=t.nodes.new('ShaderNodeNewGeometry');se=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.42;r.color_ramp.elements[0].color=(*hexc('#6d5a49'),1);r.color_ramp.elements[1].position=.62;r.color_ramp.elements[1].color=(*hexc('#24361f'),1);t.links.new(g.outputs['Normal'],se.inputs[0]);t.links.new(se.outputs[2],r.inputs[0]);t.links.new(r.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);hz(rock,2600)
    def dome(x,y,cx,cy,rx,ry,h,k):return h*math.exp(-((((x-cx)/rx)**2+((y-cy)/ry)**2)**k))
    def hill(u,v):
        x,y=(u-.5)*5200,700+v*3300;h=dome(x,y,170,1650,170,190,396,1.45)+dome(x,y,-240,1600,240,170,200,1.3)+dome(x,y,620,1900,330,200,130,1)+dome(x,y,-1150,2700,520,260,420,.9)+dome(x,y,-1750,3000,420,260,560,1)+dome(x,y,1500,3200,620,260,430,.95)+dome(x,y,820,3400,360,240,520,1.1)+dome(x,y,2200,2900,420,240,300,1)
        nz=noise.fractal((x/170,y/170,3),1,2,7);return(x,y,h+nz*26*min(1,h/70)-9)
    grid(520,330,hill,rock)
    wa=mat('#1b3038',.09);t=wa.node_tree;x=t.nodes.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=.09;x.inputs['Detail'].default_value=9;y=t.nodes.new('ShaderNodeBump');y.inputs['Strength'].default_value=.6;y.inputs['Distance'].default_value=1.6;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],x.inputs['Vector']);t.links.new(x.outputs[0],y.inputs['Height']);t.links.new(y.outputs[0],t.nodes['Principled BSDF'].inputs['Normal']);hz(wa,4200)
    mesh([(-9000,60,0),(9000,60,0),(9000,30000,0),(-9000,30000,0)],[(0,1,2,3)],wa,False)
    lt=mat('#000',em='#ffcf8a',es=30)
    for k in range(170):X_=random.uniform(-1200,900);fsph(3.2,(X_,1390+random.uniform(-30,120)+abs(X_)*.1,random.uniform(6,34)),lt,seg=8)
    Z=74;tb=mat('#8a5a36',.38,var=.4,vs=5,stretch=(1,10,10),coat=.25,bump=.2,bs=80);cube((3,.5,.05),(0,.12,Z-.026),tb,b=.006)
    txt=re.sub(r'<[^>]+>',' ',next(e for e in json.loads(open(H+'/essays.json').read()) if e['id']=='paris')['html']);txt=re.sub(r'\s+',' ',txt)
    def page(i,s):
        im=Image.new('RGB',(1100,1600),'#f6eddb');d=ImageDraw.Draw(im);f=ImageFont.truetype(SER,35);w=txt[s:].split(' ');y=170;l=''
        for q in w:
            if d.textlength(l+' '+q,f)>820:
                d.text((140,y),l,'#2a221c',f);y+=52;l=q
                if y>1420:break
            else:l=(l+' '+q).strip()
        im.save(f'{H}/pg{i}.png')
    page(0,0);page(1,1900);pw,ph=.135,.2;pm=mat('#efe3cb',.8);e=bpy.data.objects.new('bk',None);bpy.context.collection.objects.link(e)
    def leaf(sd,k,m,lift=0,uv=False):
        def f(u,v):
            h=.004+k*.018;x=u*(pw-.0015*(1-k)*3);z=h*(math.sin(min(1,u*1.25+.02)*math.pi*.5)**.55)*(1-.18*u)+lift*(math.sin(u*math.pi*.62))
            return(sd*(x*(1-.25*lift*9)+.0012),(v-.5)*ph+random.uniform(-.0002,.0002)*0,z)
        o=grid(40,3,f,m,uv);o.parent=e;return o
    for sd,i in((-1,0),(1,1)):
        for k in range(46):leaf(sd,k/46,pm)
        o=leaf(sd,1.01,mat('#fff',.8,img=f'{H}/pg{i}.png'),uv=True)
        if sd<0:
            for l in o.data.uv_layers[0].data:l.uv.x=1-l.uv.x
        c=cube((pw+.006,ph+.01,.0025),(sd*(pw/2+.004),0,-.0005),mat('#1c3f8f',.6),b=.0008);c.parent=e
    for k,l in((1,.03),(1,.055),(1,.085)):leaf(1,k,mat('#f6eddb',.75),l)
    e.location=(-.13,.0,Z+.002);e.rotation_euler=(0,0,.2)
    cup=mat('#f4efe6',.25,coat=.5);prof=[(.0,.004),(.024,.004),(.03,.012),(.036,.04),(.039,.07),(.0375,.07),(.034,.04),(.028,.014),(0,.012)];q=48
    cc=mesh([(r_*math.cos(a*2*math.pi/q),r_*math.sin(a*2*math.pi/q),z) for r_,z in prof for a in range(q)],[(j*q+i,j*q+(i+1)%q,(j+1)*q+(i+1)%q,(j+1)*q+i) for j in range(len(prof)-1) for i in range(q)],cup);cc.location=(.19,.06,Z);cyl(.0352,.001,(.19,.06,Z+.058),mat('#1d0d06',.08));tor(.016,.004,(.19+.045,.045,Z+.038),cup,(math.pi/2,0,-.3));cyl(.062,.006,(.19,.06,Z+.003),cup,b=.002)
    area((-1.2,-.6,Z+1.2),(0,0,Z),1.2,5,'#ffd9b0')
    shoot('hero',(.02,-.52,Z+.2),(.03,1.2,Z+.105),33,[(-.12,-.03,Z+.02),(0,1600,100)],[1.2,1.6],res=(1920,1200),exp=.6)
ALL=dict(hero=hero,legibility=legibility,tail=tail,two=two,drawing=drawing,johnny=johnny,questions=questions,costco=costco,ramp=ramp,paris=paris)
if __name__=='__main__':
    for a in sys.argv[1:]:
        try:ALL[a]()
        except Exception:
            import traceback;traceback.print_exc()
