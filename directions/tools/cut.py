from lib import *
W='#e9e6e0'
def st(s=1):
    reset(s);bpy.context.scene.render.film_transparent=True;world((1,1,1),.45);area((-3,-4,5),(0,0,0),1.6,420);area((4,-1,2),(0,0,0),1.2,170);area((0,4,4),(0,0,0),2,260)
def snap(n,res=(900,900),loc=(0,-9,1.4),t=(0,0,0),lens=70):
    s=bpy.context.scene;d=bpy.data.cameras.new('c');d.lens=lens;o=bpy.data.objects.new('c',d);bpy.context.collection.objects.link(o);o.location=loc;look(o,t);s.camera=o;s.render.resolution_x,s.render.resolution_y=res;s.cycles.samples=20;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=f'{H}/cut/{n}.png';bpy.ops.render.render(write_still=True);print('CUT',n,flush=True)
def curve(P,r,m,cyc=False,res=12):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=8;c.resolution_u=res;c.use_fill_caps=True;s=c.splines.new('NURBS');s.points.add(len(P)-1);[setattr(s.points[i],'co',(*p,1)) for i,p in enumerate(P)];s.use_endpoint_u=True;s.use_cyclic_u=cyc;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);c.materials.append(m);return o
ch=lambda:mat('#dcdcdc',.18,1)
def mic():
    st();c=ch();k=mat('#111',.6);R,L=.9,1.05;sph(1,(0,0,.9),k,(R*.93,R*.93,1.42))
    for i in range(-14,15):
        z=i*.1;r=R if abs(z)<L/2 else math.sqrt(max(1e-4,1-((abs(z)-L/2)/(R*1.02))**2))*R
        if r>.2:tor(r,.034,(0,0,.9+z),c)
    for a in range(10):
        a_=a/10*2*math.pi;P=[]
        for i in range(25):
            z=-1.4+i*2.8/24;r=R*1.02 if abs(z)<L/2 else math.sqrt(max(0,1-((abs(z)-L/2)/(R*1.02))**2))*R*1.02;P.append((r*math.cos(a_),r*math.sin(a_),.9+z))
        curve(P,.035,c)
    cyl(R*1.08,.24,(0,0,.9),c,b=.03);cube((.24,.12,2.8),(0,-R*1.03,.9),c,b=.03);cyl(.17,2.4,(0,0,-1.5),c);cyl(.34,.5,(0,0,-.75),c,b=.05);cyl(.8,.18,(0,0,-2.6),c,b=.05);snap('mic',(760,1100),(2.4,-9,1.2),(0,0,-.1),62)
def pencil():
    st();e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);P=[cyl(.36,5,(0,0,.3),mat('#d8d8d8',.3,coat=.6),v=6,b=.03),cyl(.05,1.1,(0,0,-2.75),mat('#f2ece2',.7),v=40,r2=.36),cyl(.012,.3,(0,0,-3.27),mat('#111',.4),v=30,r2=.075),cyl(.38,.7,(0,0,3.1),mat('#bbb',.2,1)),cyl(.35,.5,(0,0,3.65),mat('#8a8a8a',.8),b=.06)]+[tor(.385,.03,(0,0,2.85+i*.13),mat('#ddd',.2,1)) for i in range(5)]
    for o in P:o.parent=e
    e.rotation_euler=(0,.72,.4);snap('pencil',(1000,1000),(0,-13,.6),(0,0,0),62)
def boxes():
    st(4);M=[mat(c,.85,bump=.2,bs=9) for c in('#c9c9c9','#aaaaaa','#e2e2e2')];tp=mat('#f7f7f7',.3)
    for z in range(4):
        for x in range(3):
            for y in range(2):
                if z==3 and x!=1 or (z==2 and x==2):continue
                a=random.uniform(-.06,.06);p=((x-1)*1.06+random.uniform(-.04,.04),(y-.5)*1.06,-1.5+z*.9);cube((1,1,.86),p,random.choice(M),(0,0,a),b=.02);cube((.13,1.004,.864),p,tp,(0,0,a),b=0)
    for i in range(6):cube((.42,2.5,.06),(-1.4+i*.56,0,-1.98),M[1],b=.01)
    for i in range(3):cube((3.2,.22,.2),(0,-1.05+i*1.05,-2.1),M[1],b=.01)
    snap('boxes',(1000,1000),(4.4,-9,3.2),(0,0,-.35),62)
def cards():
    st()
    for i in range(6):
        a=(i-2.5)*.22;e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);c=mat(['#1a1a1a','#f0f0f0','#8d8d8d'][i%3],.3,coat=.5);P=[];r=.16;w,h=1.7,1.07
        for cx,cy,q in((w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180),(w-r,-h+r,270)):
            for k in range(9):t=math.radians(q+k*11.25);P.append((cx+r*math.cos(t),cy+r*math.sin(t)))
        n=len(P);o=mesh([(x,-.02,z) for x,z in P]+[(x,.02,z) for x,z in P],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(k,k+n,(k+1)%n+n,(k+1)%n) for k in range(n)],c,False);g=cube((.46,.02,.36),(-.95,-.025,.15),ch(),b=.01)
        l=[cube((.46,.022,.012),(-.95,-.027,.15+k*.09),mat('#444',.4),b=0) for k in(-1,0,1)]+[cube((.36,.02,.1),(-.95+j*.55,-.025,-.45),ch(),b=.01) for j in range(4)]
        for q in[o,g]+l:q.parent=e
        e.location=(math.sin(a)*2.7,-i*.07,math.cos(a)*2.4-2.3);e.rotation_euler=(0,a,0)
    snap('cards',(1100,900),(0,-9,.6),(0.1,0,.15),58)
def eiffel():
    st();X=lambda y:.09+1.05*(1-y)**2.35;m=mat('#8f8f8f',.5,.3);S=[];N=18;Z=5.4
    for s in range(N):
        y0,y1=s/N*.92,(s+1)/N*.92;a,b=X(y0),X(y1);w0,w1=max(.05,a*.33),max(.05,b*.33)
        for sx in(-1,1):
            for sz in(-1,1):
                for f,h in((0,0),(1,0),(0,1),(1,1)):
                    p=(sx*(a-f*w0),sz*(a-h*w0),y0*Z);S.append((p,(sx*(b-f*w1),sz*(b-h*w1),y1*Z),.024))
                    if s<13:S+=[(p,(sx*(b-(1-f)*w1),sz*(b-h*w1),y1*Z),.013),(p,(sx*(b-f*w1),sz*(b-(1-h)*w1),y1*Z),.013)]
        if s>=10:
            for z in(-1,1):S+=[((-a,z*a,y0*Z),(b,z*b,y1*Z),.013),((a,z*a,y0*Z),(-b,z*b,y1*Z),.013),((z*a,-a,y0*Z),(z*b,b,y1*Z),.013),((z*a,a,y0*Z),(z*b,-b,y1*Z),.013)]
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=1
    for a,b,r in S:
        q=c.splines.new('POLY');q.points.add(1)
        for k,p in enumerate((a,b)):q.points[k].co=(*p,1);q.points[k].radius=r
    e=bpy.data.objects.new('t',c);c.materials.append(m);bpy.context.collection.objects.link(e)
    for y,ex,h in((.2,.13,.16),(.41,.09,.13),(.88,.06,.12)):r=X(y)+ex;cube((r*2,r*2,h),(0,0,y*Z),m,b=0)
    for k in range(4):
        a=k*math.pi/2;tor(.52,.04,(math.sin(a)*.8,-math.cos(a)*.8,.42),m,(math.pi/2,0,a))
    cyl(.02,.7,(0,0,5.3),m);snap('eiffel',(700,1200),(2.6,-13,1.6),(0,0,2.75),66)
def question():
    st();c=ch();c=mat('#cfcfcf',.22,.7);P=[(-1.25,0,.95),(-1.2,0,1.9),(-.45,0,2.5),(.5,0,2.5),(1.3,0,1.85),(1.25,0,.95),(.6,0,.35),(0,0,-.1),(0,0,-1)];curve(P,.4,c);sph(.4,P[0],c);sph(.4,P[-1],c);sph(.5,(0,0,-2.1),c);snap('question',(800,1100),(2.2,-10,1),(0,0,.1),62)
def rings():
    st();c=mat('#d5d5d5',.16,.95);a=tor(1.25,.3,(-.82,0,0),c,(1.2,0,0));b=tor(1.25,.3,(.82,0,0),c,(-.42,0,0));snap('rings',(1150,800),(0,-9,1.6),(0,0,0),62)
def glass():
    st();c=ch();tor(1.4,.16,(0,0,.6),c,(math.pi/2,0,0));o=cyl(.17,2.4,(1.75,0,-1.55),mat('#222',.35,coat=.5),(0,-.8,0),b=.04);cyl(.11,.6,(1.1,0,-.65),c,(0,-.8,0));sph(1.32,(0,0,.6),mat('#ffffff',0,t=1,ior=1.15),(1,.12,1));snap('glass',(1000,1000),(0,-10,.3),(.55,0,-.35),60)
def coins():
    st(5);g=mat('#d8d8d8',.25,1);bpy.ops.mesh.primitive_cylinder_add(radius=.24,depth=.075,vertices=60,location=(0,-99,0));c=ob(bpy.context.object,g,False)
    for i,v in enumerate(c.data.vertices):
        if i//2%2:v.co.x*=.96;v.co.y*=.96
    bev(c,.01,2)
    for i in range(12):
        h=max(1,round(26*math.exp(-((i-3)**2)/(3.2 if i<3 else 7))));h=30 if i==11 else h
        for k in range(h):inst(c,((i-5.5)*.52+random.uniform(-.015,.015),0,-1.2+k*.078),(0,0,random.random()*6))
    snap('coins',(1300,760),(0,-10,2.0),(0,0,-.15),58)
def book():
    st();pm=mat('#f3f3f3',.8);tx=mat('#777',.8)
    for sd in(-1,1):
        for k in range(26):
            h=.05+k*.02;grid(24,2,lambda u,v:(sd*(u*(2-.01*k)+.01),(v-.5)*2.9,h*(math.sin(min(1,u*1.25+.02)*1.571)**.55)*(1-.2*u)),pm)
        h=.05+26*.02
        for l in range(13):
            for q in range(random.choice([4,5])):
                u0=.14+q*.155;y=1.15-l*.19
                f=lambda u:h*(math.sin(min(1,u*1.25+.02)*1.571)**.55)*(1-.2*u)+.006
                v=[];[v.extend([(sd*(u*2),y,f(u)),(sd*(u*2),y-.06,f(u))]) for u in(u0,u0+.05,u0+.1,u0+.13)];mesh(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(3)],tx,False)
        cube((2.12,3.05,.05),(sd*1.06,0,-.01),mat('#222',.6),b=.01)
    for l in(.35,.7,1.05):grid(24,2,lambda u,v:((u*1.95)*(1-l*.28),(v-.5)*2.9,.3+u*.2+l*math.sin(u*2)*1.0),pm)
    snap('book',(1200,900),(0,-8,6),(0,.05,.25),62)
def ball():
    st();w=mat('#f4f4f4',.35,coat=.4);k=mat('#161616',.4,coat=.4);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1.6);o=bpy.context.object;g=(1+5**.5)/2;V=[Vector(v).normalized() for a in(-1,1) for b in(-g,g) for v in((0,a,b),(a,b,0),(b,0,a))];ob(o,w);o.data.materials.append(k)
    for p in o.data.polygons:
        d=max(p.center.normalized().dot(v) for v in V);p.material_index=1 if d>.936 else 0
    o.rotation_euler=(.3,.2,.4);snap('ball',(800,800),(0,-9,1.4),(0,0,0),66)
def cup():
    st();c=mat('#f1f1f1',.25,coat=.5);q=64;pr=[(0,-1),(.75,-1),(.95,-.8),(1.15,0),(1.25,.95),(1.19,.95),(1.08,0),(.88,-.72),(0,-.8)];mesh([(r*math.cos(a*2*math.pi/q),r*math.sin(a*2*math.pi/q),z) for r,z in pr for a in range(q)],[(j*q+i,j*q+(i+1)%q,(j+1)*q+(i+1)%q,(j+1)*q+i) for j in range(len(pr)-1) for i in range(q)],c);cyl(1.17,.02,(0,0,.62),mat('#0c0c0c',.1));tor(.55,.12,(1.45,0,.05),c,(math.pi/2,0,0));cyl(1.9,.12,(0,0,-1.05),c,b=.04);snap('cup',(1000,800),(.8,-9,3.4),(.15,0,-.15),62)
if __name__=='__main__':
    os.makedirs(H+'/cut',exist_ok=True)
    for f in(mic,pencil,boxes,cards,eiffel,question,rings,glass,coins,book,ball,cup):
        if len(sys.argv)<2 or f.__name__ in sys.argv[1:]:
            try:f()
            except Exception:
                import traceback;traceback.print_exc()
