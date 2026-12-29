import bpy,math,random,sys,time,os
from mathutils import Vector,noise,Matrix
H=os.path.dirname(os.path.abspath(__file__))
def reset(seed=1):
    _C.clear()
    random.seed(seed);bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.max_bounces=10;c.transmission_bounces=10;c.sample_clamp_indirect=6;c.blur_glossy=.6
    s.view_settings.view_transform='AgX'
    try:s.view_settings.look='AgX - Medium High Contrast'
    except Exception as e:print(e)
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;return s
def world(col,k=1):
    b=bpy.context.scene.world.node_tree.nodes.get('Background')
    b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=k
def grad(stops,k=1):
    n=bpy.context.scene.world.node_tree;nd=n.nodes;b=nd.get('Background');t=nd.new('ShaderNodeTexCoord');m=nd.new('ShaderNodeSeparateXYZ');r=nd.new('ShaderNodeValToRGB');r.color_ramp.interpolation='EASE'
    n.links.new(t.outputs['Generated'],m.inputs[0]);n.links.new(m.outputs[2],r.inputs[0]);n.links.new(r.outputs[0],b.inputs[0]);b.inputs[1].default_value=k
    e=r.color_ramp.elements
    while len(e)<len(stops):e.new(.5)
    for x,(p,c) in zip(e,stops):x.position=p;x.color=(*c,1)
def hexc(h):
    h=h.lstrip('#');h=''.join(c*2 for c in h) if len(h)==3 else h;v=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in v)
def mat(c='#ffffff',r=.5,m=0,t=0,ior=1.45,em=None,es=0,bump=0,bs=60,coat=0,sss=0,sheen=0,var=0,vs=8,stretch=None,img=None,alpha=1):
    M=bpy.data.materials.new('m');M.use_nodes=True;n=M.node_tree;b=n.nodes['Principled BSDF'];col=hexc(c) if isinstance(c,str) else c
    I=b.inputs;I['Base Color'].default_value=(*col,1);I['Roughness'].default_value=r;I['Metallic'].default_value=m;I['Transmission Weight'].default_value=t;I['IOR'].default_value=ior;I['Coat Weight'].default_value=coat;I['Subsurface Weight'].default_value=sss;I['Sheen Weight'].default_value=sheen
    if em:I['Emission Color'].default_value=(*hexc(em),1);I['Emission Strength'].default_value=es
    tc=n.nodes.new('ShaderNodeTexCoord');mp=n.nodes.new('ShaderNodeMapping');n.links.new(tc.outputs['Object'],mp.inputs[0])
    if stretch:mp.inputs['Scale'].default_value=stretch
    if var:
        x=n.nodes.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=vs;x.inputs['Detail'].default_value=8;q=n.nodes.new('ShaderNodeMix');q.data_type='RGBA';n.links.new(mp.outputs[0],x.inputs['Vector']);n.links.new(x.outputs[0],q.inputs[0]);q.inputs[6].default_value=(*[v*(1-var) for v in col],1);q.inputs[7].default_value=(*[min(1,v*(1+var)) for v in col],1);n.links.new(q.outputs[2],I['Base Color'])
    if bump:
        x=n.nodes.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=bs;x.inputs['Detail'].default_value=6;y=n.nodes.new('ShaderNodeBump');y.inputs['Strength'].default_value=bump;y.inputs['Distance'].default_value=.002;n.links.new(mp.outputs[0],x.inputs['Vector']);n.links.new(x.outputs[0],y.inputs['Height']);n.links.new(y.outputs[0],I['Normal'])
    if img:
        x=n.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(img);n.links.new(x.outputs[0],I['Base Color'])
    return M
def ob(o,m,smooth=True):
    if m:o.data.materials.clear();o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def bev(o,w=.002,s=3):
    b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=s;b.limit_method='ANGLE';return o
def cube(size,loc,m,rot=(0,0,0),b=.002):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False);bev(o,b) if b else 0;return ob(o,m,False)
def cyl(r,d,loc,m,rot=(0,0,0),v=64,b=0,r2=None):
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=v,location=loc,rotation=rot)
    else:bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r2,depth=d,vertices=v,location=loc,rotation=rot)
    o=bpy.context.object;ob(o,m,False)
    if b:bev(o,b)
    bpy.ops.object.shade_auto_smooth(angle=.6) if v>12 else 0;return o
def sph(r,loc,m,s=(1,1,1),seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=seg,ring_count=seg//2);o=bpy.context.object;o.scale=s;return ob(o,m)
def tor(R,r,loc,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=96,minor_segments=20,location=loc,rotation=rot);return ob(bpy.context.object,m)
def inst(o,loc,rot=(0,0,0),s=1,m=None):
    d=o.copy();d.location=loc;d.rotation_euler=rot;d.scale=(s,)*3 if not isinstance(s,tuple) else s
    if m:d.data=o.data.copy();d.data.materials.clear();d.data.materials.append(m)
    bpy.context.collection.objects.link(d);return d
def mesh(v,f,m,smooth=True,uv=None):
    me=bpy.data.meshes.new('x');me.from_pydata(v,[],f);me.update()
    if uv:
        l=me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices:l.data[li].uv=uv[me.loops[li].vertex_index]
    o=bpy.data.objects.new('x',me);bpy.context.collection.objects.link(o);return ob(o,m,smooth)
def grid(nx,ny,fn,m,uv=False):
    v=[fn(i/(nx-1),j/(ny-1)) for j in range(ny) for i in range(nx)];f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    return mesh(v,f,m,True,[(i/(nx-1),j/(ny-1)) for j in range(ny) for i in range(nx)] if uv else None)
def look(o,t):o.rotation_euler=(Vector(t)-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
def area(loc,t,size,w,c='#ffffff',sy=None):
    d=bpy.data.lights.new('a','AREA');d.energy=w;d.size=size;d.color=hexc(c)
    if sy:d.shape='RECTANGLE';d.size_y=sy
    o=bpy.data.objects.new('a',d);bpy.context.collection.objects.link(o);o.location=loc;look(o,t);o.visible_camera=False;return o
def sun(rot,w,c='#fff0dc',ang=.01):
    d=bpy.data.lights.new('s','SUN');d.energy=w;d.color=hexc(c);d.angle=ang;o=bpy.data.objects.new('s',d);bpy.context.collection.objects.link(o);o.rotation_euler=rot;return o
def shoot(name,loc,t,lens,foci,f,res=(1350,900),exp=0,blades=7):
    s=bpy.context.scene;d=bpy.data.cameras.new('c');d.lens=lens;d.clip_start=.001;d.clip_end=1e5;o=bpy.data.objects.new('c',d);bpy.context.collection.objects.link(o);o.location=loc;look(o,t);s.camera=o;d.dof.use_dof=True;d.dof.aperture_blades=blades;s.view_settings.exposure=exp
    q=float(os.environ.get('Q','1'));s.render.resolution_x=int(res[0]*q);s.render.resolution_y=int(res[1]*q);s.cycles.samples=int(os.environ.get('S','96'));s.render.image_settings.file_format='PNG'
    fw=o.matrix_world if 0 else Matrix.Translation(o.location)@o.rotation_euler.to_matrix().to_4x4();ax=(fw.to_3x3()@Vector((0,0,-1))).normalized()
    for k,(p,fs) in enumerate(zip(foci,f if isinstance(f,(list,tuple)) else [f]*len(foci))):
        
        if q>=1 and os.path.exists(f'{H}/out/{name}-{"ab"[k]}.png'):continue
        d.dof.focus_distance=(Vector(p)-Vector(loc)).dot(ax);d.dof.aperture_fstop=fs;s.render.filepath=f'{H}/out{"" if q>=1 else "_s"}/{name}-{"ab"[k]}.png';a=time.time();bpy.ops.render.render(write_still=True);print('DONE',name,'ab'[k],round(time.time()-a,1),flush=True)

_C={}
def fsph(r,loc,m,s=(1,1,1),seg=24):
    k=(m.name,seg)
    if k not in _C:o=sph(1,(0,-1e4,0),m,seg=seg);_C[k]=o
    return inst(_C[k],loc,(0,0,0),(r*s[0],r*s[1],r*s[2]))
