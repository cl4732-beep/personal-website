// A story is one place in three dimensions. Each stop on the way is a painting, laid over the geometry it was painted from, so the visitor can fly from one painting into the next.
export function mountStory(canvas, U, ST, opt) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!opt.keep,
  });
  if (!gl) return null;
  const NEAR = 0.0008,
    FAR = 6000,
    LF = Math.log(FAR / NEAR),
    KW = 1280,
    KH = 720,
    CROP = 0.88,
    clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    sm = (a, b, x) => {
      x = clamp((x - a) / (b - a), 0, 1);
      return x * x * (3 - 2 * x);
    };
  const V3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    len: (a) => Math.hypot(...a),
    nrm: (a) => {
      const l = Math.hypot(...a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    x: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
  };
  // a camera is a position, three axes and the size of the picture plane one unit away
  const cam = (c, f, lens, crop, asp) => {
    f = V3.nrm(f);
    const r = V3.nrm(V3.x(f, [0, 0, 1])),
      u = V3.x(r, f),
      sx = (18 / lens) * crop;
    return { c, r, u, f, sx, sy: sx / asp };
  };
  const HEAD = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  const float N0=${NEAR.toFixed(5)}, LF=${LF.toFixed(6)};
  float toD(float z){ return clamp(log(max(z,N0)/N0)/LF,0.,.99999); } float toZ(float d){ return N0*exp(d*LF); }
  float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  struct Cam{ vec3 c,r,u,f; vec2 s; };
  vec3 prj(Cam k,vec3 p){ vec3 d=p-k.c; float z=dot(d,k.f); return vec3(vec2(dot(d,k.r),dot(d,k.u))/k.s/z,z); }
  // the picture's edge: a ragged island on paper that opens until it fills the page
  uniform vec2 uOpen; float edge(vec2 p){ vec2 q=abs(p)/mix(vec2(.80,.86),vec2(1.9,1.9),uOpen.x); float r=pow(pow(q.x,2.6)+pow(q.y,2.6),1./2.6), n=vn(p*vec2(3.2*uOpen.y,3.2)+4.)*.26+vn(p*vec2(9.*uOpen.y,9.))*.13; return (1.-r+n-.2)*3.2; }
  float side(vec2 p){ float x=1./(.88*clamp(uOpen.y/2.15,1.,1.34)); return x>=1.?1.:x-abs(p.x)-.015-vn(p*vec2(5.*uOpen.y,7.)+2.)*.05-vn(p*vec2(16.*uOpen.y,24.))*.03; }
  `;
  const VG =
    HEAD +
    `layout(location=0) in vec3 aP; layout(location=1) in vec2 aM; layout(location=2) in vec3 aC; out vec3 vC; uniform Cam C; uniform vec4 uNow[26],uWas[26]; uniform vec2 uStep[26]; uniform float uLeg[26],uPs,uNr; out vec3 vW,vR; flat out int vM,vG;
  vec3 pl(vec3 p,vec4 q){ float c=cos(q.w),s=sin(q.w); return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z)*uPs+q.xyz; }
  void main(){ int g=int(aM.y+.5); vM=int(aM.x+.5); vC=aC; vG=g; vec3 w=aP,r=aP; if(g>1&&g<200){ int k=g-2; vec3 p=aP; vec2 st=uStep[k]; if(uLeg[vM]>.5){ p.y*=mix(1.,cos(st.x),smoothstep(.95,.7,p.z)); p.z+=max(0.,sin(st.x)*sign(p.x))*.05*st.y; } p.z+=abs(sin(st.x))*.022*st.y; p.x+=p.z*sin(st.x)*.022*st.y; w=pl(p,uNow[k]); r=pl(aP,uWas[k]); }
    vW=w; vR=r; vec3 d=w-C.c; float z=dot(d,C.f); gl_Position=vec4(vec2(dot(d,C.r),dot(d,C.u))/C.s,z-2.*uNr,z); }`;
  const FD =
    HEAD +
    `uniform Cam C; in vec3 vW,vR; out vec4 o; void main(){ gl_FragDepth=toD(dot(vW-C.c,C.f)); o=vec4(1.); }`;
  const FG =
    HEAD +
    `uniform Cam C; in vec3 vW,vR,vC; flat in int vM,vG; uniform sampler2D uT0,uT1,uT2,uTp,uD0,uD1,uD2,uDp; uniform Cam K0,K1,K2,Kp; uniform vec3 uW; uniform float uRest,uTime,uLive; uniform vec4 uMat[48]; uniform vec3 uTone[4]; uniform vec4 uFog; uniform vec3 uFogC; out vec4 o;
  vec2 one(sampler2D D,Cam k,vec3 n,vec3 p,float rest,out vec2 uv){ vec3 q=prj(k,p); uv=q.xy*.5+.5; vec2 e=min(uv,1.-uv); if(q.z<N0||min(e.x,e.y)<0.) return vec2(0.); float co=abs(dot(n,normalize(p-k.c))), b=1.012+.006/max(co,.06), m=0.,far=0.,edge_=0.; const vec2 t=vec2(1.3/${KW}.,1.3/${KH}.); for(int i=0;i<4;i++){ float d=toZ(textureLod(D,uv+t*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.),0.).r); m+=q.z<d*b?.25:0.; far+=d>q.z*1.35?.25:0.; float e2=toZ(textureLod(D,uv+t*4.*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.),0.).r); edge_+=e2<q.z*.9?.3:0.; } float v=smoothstep(.2,.8,m)*mix(.25,1.,1.-far)*max(.004,1.-edge_*1.4); v=max(v,rest); return vec2(v*smoothstep(0.,.02,min(e.x,e.y)),clamp(co*3.,.15,1.)); }
  void main(){ gl_FragDepth=toD(dot(vW-C.c,C.f)); vec3 n=normalize(cross(dFdx(vR),dFdy(vR))); if(dot(n,vW-C.c)>0.) n=-n; int mt=vM; vec4 M=uMat[mt];
    vec3 fb=vC;
    vec3 p=vR; vec2 uv; if(vG>1&&vG<200){ vec2 v=one(uDp,Kp,n,p,0.,uv); o=vec4(mix(fb,texture(uTp,uv).rgb,v.x),1.); return; }
    if(M.a>.5&&M.a<1.5){ float w=uTime*uLive, dd=length(p-C.c); p.xy+=vec2(sin(p.y*.35+w*.9)+sin(p.x*.21-w*.6),sin(p.x*.3+w*.7))*uFog.w*min(1.,dd/30.); }
    vec3 s=vec3(0.); float tw=0.; vec2 v; v=one(uD0,K0,n,p,uRest,uv); float w=v.x*mix(v.y,1.,uRest)*uW.x; s+=texture(uT0,uv).rgb*w; tw+=w; v=one(uD1,K1,n,p,0.,uv); w=v.x*v.y*uW.y; s+=texture(uT1,uv).rgb*w; tw+=w; v=one(uD2,K2,n,p,0.,uv); w=v.x*v.y*uW.z; s+=texture(uT2,uv).rgb*w; tw+=w;
    vec3 c=mix(fb,s/max(tw,1e-5),smoothstep(.0,.08,tw)); if(M.a>1.5) c*=1.+uLive*smoothstep(120.,30.,distance(p,C.c))*(.05*sin(uTime*9.+p.x*3.+sin(uTime*4.))+.04*sin(uTime*3.7+p.z*5.)); o=vec4(c,1.); }`;
  const VQ =
    HEAD +
    `out vec2 vP; void main(){ vP=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.; gl_Position=vec4(vP,.99999,1.); }`;
  const FS =
    HEAD +
    `in vec2 vP; uniform Cam C,K0,K1,K2; uniform sampler2D uT0,uT1,uT2,uD0,uD1,uD2; uniform vec3 uW,uSky0,uSky1; out vec4 o;
  void add(sampler2D T,sampler2D D,Cam k,vec3 d,float w,inout vec4 s){ vec3 q=prj(k,k.c+d); if(q.z<=0.) return; vec2 uv=q.xy*.5+.5,e=min(uv,1.-uv); float m=min(e.x,e.y); if(m<0.) return; float f=0.; for(int i=0;i<4;i++) f+=textureLod(D,uv+vec2(i<2?-.002:.002,(i&1)==0?-.0035:.0035),0.).r>.9998?.25:0.; w*=step(.99,f)*smoothstep(0.,.1,m); s+=vec4(textureLod(T,uv,0.).rgb*w,w); }
  void main(){ vec3 d=normalize(C.f+C.r*vP.x*C.s.x+C.u*vP.y*C.s.y); vec4 s=vec4(0.); add(uT0,uD0,K0,d,uW.x,s); add(uT1,uD1,K1,d,uW.y,s); add(uT2,uD2,K2,d,uW.z,s); vec3 fb=mix(uSky0,uSky1,clamp(d.z*1.5,0.,1.)); if(d.z<-.004&&uSky0.g>.25){ vec3 q=prj(K0,K0.c+d); vec2 uv=q.xy*.5+.5; if(q.z>0.&&min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))>0.){ s=vec4(0.); fb=textureLod(uT0,uv,0.).rgb; } } o=vec4(mix(fb,s.rgb/max(s.a,1e-5),smoothstep(0.,.03,s.a)),1.); }`;
  // paper in the air, embers, rain: small things that fall or rise through the scene
  const VL =
    HEAD +
    `uniform Cam C; uniform vec3 uBC,uBS; uniform vec4 uPt; uniform float uTime,uOn; uniform int uKind; uniform vec2 uYaw; uniform vec3 uC0,uC1; out vec4 vC; out vec2 vQ; out float vZ;
  void main(){ float i=float(gl_InstanceID),a=h1(i+.3),b=h1(i+5.1),c=h1(i+9.7),e=h1(i+3.3); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=q; vec3 P; vec3 col; float al=1.;
    if(uKind==1){ float y=fract(b-uTime*uPt.y*(.8+.5*c)); vec3 l=vec3(a-.5,e-.5,y-.5); l.xy+=vec2(sin(uTime*(.5+.5*c)+a*40.),cos(uTime*(.4+.5*a)+e*30.))*uPt.z; P=uBC+vec3(l.x*uBS.x*uYaw.x-l.y*uBS.y*uYaw.y,l.x*uBS.x*uYaw.y+l.y*uBS.y*uYaw.x,l.z*uBS.z); float t=uTime*(.7+1.3*c)+b*30.,g=uTime*(.4+.7*a)+e*20.; vec3 X=vec3(cos(t),sin(t)*sin(g),sin(t)*cos(g)),Y=vec3(0.,cos(g),-sin(g)); float s=uPt.x*(.8+.5*c); vec3 nn=cross(X,Y); P+=X*q.x*s*.72+Y*q.y*s; float lt=abs(dot(nn,normalize(vec3(-.8,.2,.5)))); col=mix(vec3(.55,.62,.79),vec3(1.,.95,.85),smoothstep(.1,.6,lt)); al*=smoothstep(0.,.06,y)*smoothstep(1.,.94,y); }
    else if(uKind==2){ float y=fract(b-uTime*uPt.y*(.85+.3*c)); P=uBC+vec3(a-.5,e-.5,y-.5)*uBS+C.r*q.x*uPt.x*.02+vec3(.12,.02,-1.)*q.y*uPt.x; col=vec3(.86,.89,.96); al=.34*(1.-abs(q.x)*.6); }
    else { float y=fract(b+uTime*uPt.y*(.6+.8*c)); vec3 l=vec3(a-.5,e-.5,y-.5); l.xy+=vec2(sin(uTime*(.9+c)+a*40.+y*6.),cos(uTime*(.7+a)+e*30.))*uPt.z*(.4+y); l.x+=y*.35; P=uBC+l*uBS+(C.r*q.x+C.u*q.y)*uPt.x*(.5+.9*c); col=mix(uC0,uC1,y*c+.1); al=(1.-y)*(.6+.4*sin(uTime*9.*(.5+c)+a*50.)); }
    vec3 d=P-C.c; float z=dot(d,C.f); vZ=z; al*=smoothstep(uPt.w*.5,uPt.w,z)*uOn; vC=vec4(col,al); gl_Position=al<.01?vec4(9.):vec4(vec2(dot(d,C.r),dot(d,C.u))/C.s,z-2.*N0*.5,z); }`;
  const FL =
    HEAD +
    `in vec4 vC; in vec2 vQ; in float vZ; uniform int uKind; out vec4 o; void main(){ float a=vC.a; if(uKind==3) a*=smoothstep(1.,.2,length(vQ)); gl_FragDepth=toD(vZ); o=vec4(vC.rgb*a,a); }`;
  // soft shadows under the people
  const VB =
    HEAD +
    `uniform Cam C; uniform vec4 uNow[26]; uniform vec3 uSun; uniform float uPs; out vec2 vQ; out float vZ; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=q; vec4 p=uNow[gl_InstanceID]; vec2 s=uSun.xy; vec3 P=p.xyz+uPs*vec3(s*(q.y*.5+.42)*uSun.z+vec2(-s.y,s.x)*q.x*.34,.045); vec3 d=P-C.c; float z=dot(d,C.f); vZ=z; gl_Position=vec4(vec2(dot(d,C.r),dot(d,C.u))/C.s,z-2.*N0*.5,z); }`;
  const FB =
    HEAD +
    `in vec2 vQ; in float vZ; uniform vec3 uCol; out vec4 o; void main(){ float a=smoothstep(1.,.35,length(vQ))*.5*(1.-.35*vQ.y); gl_FragDepth=toD(vZ*.999); o=vec4(uCol*a,a); }`;
  // one sheet that comes close enough to read
  const VH =
    HEAD +
    `uniform Cam C; uniform vec3 uO,uX,uY; out vec2 vU; out float vZ; void main(){ vec2 t=vec2(float(gl_VertexID/2)/12.,float(gl_VertexID&1)); vU=t; vec2 q=t-.5; vec3 P=uO+uX*q.x+uY*q.y+cross(uX,uY)*(.55*q.x*q.x+.28*sin(q.x*5.+1.)*q.y)*2.6; vec3 d=P-C.c; float z=dot(d,C.f); vZ=z; gl_Position=vec4(vec2(dot(d,C.r),dot(d,C.u))/C.s,z-2.*N0*.5,z); }`;
  const FH =
    HEAD +
    `in vec2 vU; in float vZ; uniform sampler2D uTx; uniform float uOn; out vec4 o; void main(){ vec4 c=texture(uTx,vec2(vU.x,1.-vU.y)); gl_FragDepth=toD(vZ); float a=uOn; o=vec4(c.rgb*(.93+.09*sin(vU.x*5.+.6))*a,a); }`;
  // the finished frame, then the brush strokes that carry it while you move
  const FF =
    HEAD +
    `in vec2 vP; uniform sampler2D uS; uniform float uFade; out vec4 o; void main(){ vec2 u=vP*.5+.5; float m=edge(vP), a=mix(smoothstep(.16,.34,m),1.,smoothstep(.9,1.,uOpen.x))*uFade*smoothstep(0.,.012,side(vP)); o=vec4(textureLod(uS,u,0.).rgb*a,a); }`;
  const LAY = [
      [64, 36, 2.5],
      [128, 72, 2.1],
      [256, 144, 1.75],
    ],
    NS = LAY.reduce((a, l) => a + l[0] * l[1], 0);
  const VS =
    HEAD +
    `uniform Cam C,K; uniform sampler2D uD,uS,uSD; uniform float uAmp,uTime; uniform vec2 uRes; uniform float uFade; out vec2 vUV; out vec4 vC; flat out float vZ; out vec2 vE;
  void main(){ int id=gl_InstanceID; ivec2 g; vec2 G; float k; int L=0; if(id<${LAY[0][0] * LAY[0][1]}){ G=vec2(${LAY[0][0]}.,${LAY[0][1]}.); k=${LAY[0][2]}; } else if(id<${LAY[0][0] * LAY[0][1] + LAY[1][0] * LAY[1][1]}){ L=1; id-=${LAY[0][0] * LAY[0][1]}; G=vec2(${LAY[1][0]}.,${LAY[1][1]}.); k=${LAY[1][2].toFixed(2)}; } else { L=2; id-=${LAY[0][0] * LAY[0][1] + LAY[1][0] * LAY[1][1]}; G=vec2(${LAY[2][0]}.,${LAY[2][1]}.); k=${LAY[2][2]}; }
    id=int(mod(float(id)*7919.,G.x*G.y)); g=ivec2(id%int(G.x),id/int(G.x)); float r=h2(vec2(g)+float(L)*31.),r2=h2(vec2(g)*1.7+9.+float(L)); vec2 uv=(vec2(g)+vec2(r,r2))/G; float d=textureLod(uD,uv,0.).r, z=toZ(d); bool sky=d>.9998; if(sky) z=2500.; vec2 q=uv*2.-1.; vec3 P=K.c+(K.f+K.r*q.x*K.s.x+K.u*q.y*K.s.y)*z;
    vec2 e=vec2(2.5/${KW}.,2.5/${KH}.); float zx=toZ(textureLod(uD,uv+vec2(e.x,0.),0.).r),zy=toZ(textureLod(uD,uv+vec2(0.,e.y),0.).r); vec3 X=K.c+(K.f+K.r*(q.x+e.x*2.)*K.s.x+K.u*q.y*K.s.y)*zx-P, Y=K.c+(K.f+K.r*q.x*K.s.x+K.u*(q.y+e.y*2.)*K.s.y)*zy-P; vec3 n=normalize(cross(X,Y)); if(sky||any(isnan(n))) n=-K.f; float an=(vn(uv*vec2(9.,6.)+float(L)*5.)-.5)*3.2+(r-.5)*.9; vec3 t0=cross(n,vec3(0.,0.,1.)); if(length(t0)<.2) t0=cross(n,vec3(.3,1.,0.)); t0=normalize(t0); vec3 t=t0*cos(an)+cross(n,t0)*sin(an);
    float w=K.s.x*2.*z/G.x*k*.36; vec3 a=prj(C,P),b=prj(C,P+t*w*.5); vC=vec4(0.); if(a.z<N0*2.||b.z<N0||abs(a.x)>1.15||abs(a.y)>1.2){ gl_Position=vec4(9.); return; }
    float sd=toZ(textureLod(uSD,a.xy*.5+.5,0.).r); vec2 asp=vec2(uRes.x/uRes.y,1.); float px=w/a.z/C.s.y*uRes.y*.5; vec2 dir=(b.xy-a.xy)*asp; float len=length(dir); dir=len>1e-6?dir/len:vec2(1.,0.); float half_=clamp(px,2.2,uRes.y*.045)/uRes.y*2.; float ln=clamp(len*4.2,half_*.8,half_*4.4), wi=half_*.62*clamp(len/(half_*.4),.55,1.);
    float m=edge(a.xy), sd2=side(a.xy), rim=max((1.-smoothstep(.45,.95,m))*(1.-smoothstep(.9,1.,uOpen.x)),1.-smoothstep(.01,.06,sd2)); float vis=sky?step(.99,sd/2500.):1.-smoothstep(1.03,1.09,a.z/sd); float al=max(uAmp*(L==0?.75:.92),rim*(L==2?.75:.9))*vis*max(step(.1+.16*r2,m),step(.99,uOpen.x))*step(-.004,sd2)*uFade; if(px<.7||al<.02){ gl_Position=vec4(9.); return; }
    float lod=log2(max(1.,px*.55)); vec3 c=textureLod(uS,a.xy*.5+.5,lod).rgb; c*=1.+(r2-.5)*.09; vC=vec4(c,al); vec2 cc=vec2(gl_VertexID&1,gl_VertexID>>1); vUV=vec2(cc.x,(floor(r*6.)*32.+2.+cc.y*28.)/192.); vec2 o=(cc*2.-1.)*vec2(ln,wi)*.5; vec2 pp=a.xy+vec2(dir.x*o.x-dir.y*o.y,dir.y*o.x+dir.x*o.y)/asp; vZ=a.z; vE=pp; gl_Position=vec4(pp,0.,1.); }`;
  const FT =
    HEAD +
    `in vec2 vUV,vE; in vec4 vC; flat in float vZ; uniform sampler2D uBr,uSD; out vec4 o; void main(){ vec2 b=texture(uBr,vUV).rg; float a=b.r*vC.a; if(a<.02) discard; float z=toZ(textureLod(uSD,vE*.5+.5,0.).r); if(vZ>z*1.05&&vZ<2000.) discard; o=vec4(min(vC.rgb*(1.+(b.g-.502)*.42),1.)*a,a); }`;
  // from one book to another: every stroke of one picture finds its place in the next
  const MG = [
      [80, 45, 2.6],
      [160, 90, 2.2],
      [288, 162, 1.8],
    ],
    NM = MG.reduce((a, l) => a + l[0] * l[1], 0);
  const VM =
    HEAD +
    `uniform sampler2D uA,uB; uniform float uT,uWind; uniform vec2 uRes,uOA,uOB; out vec2 vUV; out vec4 vC;
  float ed(vec2 p,float o){ vec2 q=abs(p)/mix(vec2(.80,.86),vec2(1.9),o); float r=pow(pow(q.x,2.6)+pow(q.y,2.6),1./2.6),n=vn(p*vec2(3.2*uOpen.y,3.2)+4.)*.26+vn(p*vec2(9.*uOpen.y,9.))*.13; return (1.-r+n-.2)*3.2; }
  float gr(sampler2D T,vec2 u,float l){ vec2 e=vec2(.006); const vec3 w=vec3(.35,.45,.2); float x=dot(textureLod(T,u+vec2(e.x,0.),l).rgb-textureLod(T,u-vec2(e.x,0.),l).rgb,w),y=dot(textureLod(T,u+vec2(0.,e.y),l).rgb-textureLod(T,u-vec2(0.,e.y),l).rgb,w); return length(vec2(x,y))<.012?.15+(vn(u*7.)-.5)*1.4:atan(x,-y); }
  void main(){ int id=gl_InstanceID,L=0; vec2 G=vec2(${MG[0][0]}.,${MG[0][1]}.); float k=${MG[0][2]}; if(id>=${MG[0][0] * MG[0][1]}){ id-=${MG[0][0] * MG[0][1]}; L=1; G=vec2(${MG[1][0]}.,${MG[1][1]}.); k=${MG[1][2]}; if(id>=${MG[1][0] * MG[1][1]}){ id-=${MG[1][0] * MG[1][1]}; L=2; G=vec2(${MG[2][0]}.,${MG[2][1]}.); k=${MG[2][2]}; } }
    id=int(mod(float(id)*7919.,G.x*G.y)); vec2 g=vec2(id%int(G.x),id/int(G.x)); float r=h2(g+float(L)*31.),r2=h2(g*1.7+9.); vec2 p=((g+vec2(r,r2))/G*2.-1.)*1.04, j=vec2(h2(g+77.),h2(g+13.))-.5, pb=clamp(p+j*.22,-1.04,1.04);
    float st=.5*(.5+.5*clamp(p.x*uWind,-1.,1.))*.62+.19*r, t=clamp(uT*1.5-st,0.,1.),e=t*t*t*(t*(t*6.-15.)+10.),li=sin(3.14159*e); vec2 m=mix(p,pb,e); m+=li*(vec2(uWind*(.12+.4*r),.12+.42*r2)*(.35+.3*float(L))+vec2(sin(m.y*3.1+r*2.+uT*3.),cos(m.x*2.7+r2*2.+uT*2.6))*(.05+.1*r2)); float l=L==0?4.:L==1?3.:1.8; vec3 ca=textureLod(uA,p*.5+.5,l).rgb,cb=textureLod(uB,pb*.5+.5,l).rgb; float aa=step(.1+.16*r2,ed(p,uOA.x)),ab=step(.1+.16*r2,ed(pb,uOB.x)); float a0=gr(uA,p*.5+.5,l),da=mod(gr(uB,pb*.5+.5,l)-a0+1.5708,3.14159)-1.5708,an=a0+da*e+li*.7*uWind*sin(m.x*2.+m.y*3.+uT*4.);
    float al=mix(aa,ab,smoothstep(.3,.7,e))*.95*(L==2&&r2>.5?1.-smoothstep(.1,.5,li):1.); if(al<.02){ gl_Position=vec4(9.); return; } vC=vec4(mix(ca,cb,smoothstep(.25,.75,e))*(1.+(r-.5)*.08),al); vec2 cc=vec2(gl_VertexID&1,gl_VertexID>>1); vUV=vec2(cc.x,(floor(r*6.)*32.+2.+cc.y*28.)/192.); vec2 asp=vec2(uRes.x/uRes.y,1.); float wi=2./G.y*k*.36*(1.-.35*li),ln=wi*mix(2.6,4.6,li); vec2 o=(cc*2.-1.)*vec2(ln,wi); gl_Position=vec4(m+vec2(o.x*cos(an)-o.y*sin(an),o.x*sin(an)+o.y*cos(an))/asp,0.,1.); }`;
  const FM =
    HEAD +
    `in vec2 vUV; in vec4 vC; uniform sampler2D uBr; out vec4 o; void main(){ vec2 b=texture(uBr,vUV).rg; float a=b.r*vC.a; if(a<.02) discard; o=vec4(min(vC.rgb*(1.+(b.g-.502)*.42),1.)*a,a); }`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ].forEach(([t, s]) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(x));
      gl.attachShader(p, x);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (
      let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      i < n;
      i++
    ) {
      const a = gl.getActiveUniform(p, i).name;
      u[a.replace('[0]', '')] = gl.getUniformLocation(p, a);
    }
    return { p, u };
  };
  const PG = prog(VG, FG),
    PD = prog(VG, FD),
    PK = prog(VQ, FS),
    PL = prog(VL, FL),
    PB = prog(VB, FB),
    PH = prog(VH, FH),
    PF = prog(VQ, FF),
    PS = prog(VS, FT),
    PM = prog(VM, FM),
    none = gl.createVertexArray();
  const setC = (P, n, k) => {
      const u = P.u;
      if (!u[n + '.c']) return;
      gl.uniform3fv(u[n + '.c'], k.c);
      gl.uniform3fv(u[n + '.r'], k.r);
      gl.uniform3fv(u[n + '.u'], k.u);
      gl.uniform3fv(u[n + '.f'], k.f);
      gl.uniform2f(u[n + '.s'], k.sx, k.sy);
    },
    bind = (P, L) =>
      L.forEach(([n, t], i) => {
        if (!P.u[n] || !t) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(P.u[n], i);
      }),
    F = (u, ...v) => u && gl['uniform' + v.length + 'f'](u, ...v);
  const par = (min, mag) => {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (img, mip, flip) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!flip);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    par(mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR);
    if (mip && aniso)
      gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  const get = async (u) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error('file ' + r.status);
      return r;
    },
    pic = async (u, flip, w) =>
      createImageBitmap(await (await get(u)).blob(), {
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none',
        imageOrientation: flip ? 'flipY' : 'from-image',
        ...(w ? { resizeWidth: w, resizeQuality: 'high' } : {}),
      });
  const target = (w, h, col) => {
      const o = { w, h, f: gl.createFramebuffer() };
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
      o.d = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, o.d);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
      par(gl.NEAREST, gl.NEAREST);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.TEXTURE_2D,
        o.d,
        0,
      );
      if (col) {
        o.t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, o.t);
        gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA8, w, h);
        par(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          o.t,
          0,
        );
      } else {
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
      }
      return o;
    },
    drop = (o) => {
      if (!o) return;
      gl.deleteFramebuffer(o.f);
      gl.deleteTexture(o.d);
      if (o.t) gl.deleteTexture(o.t);
    };
  // geometry travels as the bytes of a lossless picture
  async function bytes(u) {
    const b = new Uint8Array(await (await get(u)).arrayBuffer()),
      v = new DataView(b.buffer),
      w = v.getUint32(16),
      h = v.getUint32(20),
      parts = [];
    for (let i = 8; i < b.length;) {
      const n = v.getUint32(i),
        t = String.fromCharCode(...b.subarray(i + 4, i + 8));
      if (t === 'IDAT') parts.push(b.subarray(i + 8, i + 8 + n));
      i += 12 + n;
    }
    const raw = new Uint8Array(
        await new Response(
          new Blob(parts)
            .stream()
            .pipeThrough(new DecompressionStream('deflate')),
        ).arrayBuffer(),
      ),
      o = new Uint8Array(w * h * 3);
    for (let y = 0; y < h; y++)
      o.set(
        raw.subarray(y * (w * 3 + 1) + 1, (y + 1) * (w * 3 + 1)),
        y * w * 3,
      );
    return o;
  }
  const S = {};
  function load(n) {
    if (!S[n]) {
      const e = (S[n] = {});
      e.p = build(n).then(
        (o) => (e.o = o),
        (x) => {
          delete S[n];
          throw x;
        },
      );
    }
    return S[n].p;
  }
  async function build(n) {
    const M = ST[n],
      o = { n, M, key: {}, bufs: [] },
      [B] = await Promise.all([
        bytes(U[n + '-g']),
        key(
          o,
          M.keys.findIndex((k) => k.n === M.start),
        ),
      ]);
    const { nv, nf } = M,
      P = new Float32Array(nv * 3),
      A = new Uint8Array(nv * 4),
      I = new Uint32Array(nf * 3);
    let at = 0;
    const plane = (c) => {
        const s = B.subarray(at, at + c);
        at += c;
        return s;
      },
      q = [];
    for (let k = 0; k < 6; k++) q.push(plane(nv));
    const mt = plane(nv),
      gr = plane(nv),
      acc = [0, 0, 0];
    for (let i = 0; i < nv; i++) {
      const g = gr[i] === 200 ? M.micro : M.groups[gr[i]];
      for (let k = 0; k < 3; k++) {
        acc[k] = (acc[k] + (q[k * 2][i] << 8) + q[k * 2 + 1][i]) & 65535;
        P[i * 3 + k] = acc[k] * g.s + g.o[k];
      }
      A[i * 4] = mt[i];
      A[i * 4 + 1] = gr[i];
    }
    const z = [];
    for (let k = 0; k < 9; k++) z.push(plane(nf));
    const un = (x) => (x & 1 ? -(x + 1) / 2 : x / 2);
    let a = 0;
    for (let i = 0; i < nf; i++) {
      a += un(z[0][i] + z[1][i] * 256 + z[2][i] * 65536);
      I[i * 3] = a;
      I[i * 3 + 1] = a + un(z[3][i] + z[4][i] * 256 + z[5][i] * 65536);
      I[i * 3 + 2] = a + un(z[6][i] + z[7][i] * 256 + z[8][i] * 65536);
    }
    // the still world and the people are drawn apart, so the paintings underneath stay clean
    const still = [],
      folk = [];
    for (let i = 0; i < nf; i++)
      (gr[I[i * 3]] > 1 && gr[I[i * 3]] < 200 ? folk : still).push(i);
    const J = new Uint32Array(nf * 3);
    let w = 0;
    for (const L of [still, folk])
      for (const i of L) {
        J[w++] = I[i * 3];
        J[w++] = I[i * 3 + 1];
        J[w++] = I[i * 3 + 2];
      }
    o.n0 = still.length * 3;
    o.n1 = folk.length * 3;
    const CO = new Uint8Array(nv * 4);
    for (let k = 0; k < 3; k++) {
      const s = plane(nv);
      for (let i = 0; i < nv; i++) CO[i * 4 + k] = s[i];
    }
    const buf = () => {
      const b = gl.createBuffer();
      o.bufs.push(b);
      return b;
    };
    o.v = gl.createVertexArray();
    gl.bindVertexArray(o.v);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf());
    gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf());
    gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 4, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf());
    gl.bufferData(gl.ARRAY_BUFFER, CO, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 4, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, J, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    o.mat = new Float32Array(48 * 4);
    o.leg = new Float32Array(26);
    M.mats.forEach((m, i) => {
      o.mat.set(
        [
          ...m.c,
          /water|sea/.test(m.n) ? 1 : /flame|glow|fire/.test(m.n) ? 2 : 0,
        ],
        i * 4,
      );
      if (/^(tr|stk|shoe|leg)/.test(m.n) && i < 26) o.leg[i] = 1;
    });
    o.was = new Float32Array(26 * 4);
    o.now = new Float32Array(26 * 4);
    o.step = new Float32Array(26 * 2);
    M.people.forEach((p, i) => {
      o.was.set([...p.p, p.a], i * 4);
      o.now.set([...p.p, p.a], i * 4);
    });
    o.path = path(M.keys);
    o.ok = true;
    for (const i in o.key) if (o.key[i].t && !o.key[i].D) deep(o, +i);
    if (M.read) o.note = paper(M.read);
    return o;
  }
  // paintings are heavy: let go of the worlds you have left, and of the stops well behind you
  function free(o, i) {
    const k = o.key[i];
    if (!k || !k.D) return;
    gl.deleteTexture(k.t);
    drop(k.DT);
    delete o.key[i];
  }
  function tidy() {
    if (!cur || opt.keep) return;
    for (const n in S) {
      const o = S[n].o;
      if (!o || o === cur || o === next) continue;
      o.gone = true;
      for (const i in o.key) free(o, i);
      if (o.note) gl.deleteTexture(o.note);
      o.bufs.forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(o.v);
      delete S[n];
    }
    const q = stops(cur.M.keys),
      c = q.findIndex((x) => Math.abs(x[1] - at) < 1e-6);
    if (c < 0) return;
    const lo = q[Math.max(0, c - 1)][2],
      hi = q[Math.min(q.length - 1, c + 1)][2];
    for (const i in cur.key) if (i % 100 < lo || i % 100 > hi) free(cur, i);
  }
  const kcam = (k) => cam(k.c, V3.sub(k.t, k.c), k.lens, 1, 16 / 9);
  function deep(o, i) {
    const k = o.key[i],
      D = target(KW, KH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, D.f);
    gl.viewport(0, 0, KW, KH);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PD.p);
    setC(PD, 'C', k.cam);
    if (o.M.cast && i >= 100) k.was = rest0(o, starts(o.M.keys)[i - 100]);
    gl.uniform4fv(PD.u.uNow, k.was || o.was);
    gl.uniform4fv(PD.u.uWas, k.was || o.was);
    gl.uniform2fv(PD.u.uStep, new Float32Array(52));
    gl.uniform1fv(PD.u.uLeg, o.leg);
    F(PD.u.uPs, o.M.ps || 1);
    F(PD.u.uNr, o.M.near || 0.02);
    gl.bindVertexArray(o.v);
    gl.drawElements(
      gl.TRIANGLES,
      k.folk ? o.n0 + o.n1 : o.n0,
      gl.UNSIGNED_INT,
      0,
    );
    gl.bindVertexArray(none);
    k.D = D.d;
    k.DT = D;
  }
  function key(o, i, tag = '') {
    const id = tag ? i + 100 : i;
    if (o.key[id]) return o.key[id].p;
    const K = o.M.keys[i],
      k = (o.key[id] = { cam: kcam(K), folk: !!tag });
    k.p = pic(
      U[o.n + '-' + K.n + tag],
      true,
      canvas.clientWidth * Math.min(2, opt.dpr || devicePixelRatio || 1) < 1250
        ? 1440
        : 0,
    ).then((b) => {
      if (o.gone || o.key[id] !== k) {
        b.close();
        return;
      }
      k.t = tex(b, true);
      b.close();
      if (o.ok) deep(o, id);
      if (isFolk(o.M, K.n) && !tag) return key(o, i, 'p');
    });
    return k.p;
  }
  function paper(L) {
    const c = canvas.ownerDocument.createElement('canvas');
    c.width = 640;
    c.height = 860;
    const g = c.getContext('2d');
    g.fillStyle = '#f6ead2';
    g.fillRect(0, 0, 640, 860);
    g.fillStyle = '#1c2f6b';
    g.textAlign = 'center';
    L.forEach(([t, y, s, st]) => {
      g.font = (st || '') + ' ' + s + 'px "EB Garamond", Georgia, serif';
      g.fillText(t, 320, y);
    });
    g.globalAlpha = 0.06;
    for (let i = 0; i < 900; i++) {
      g.fillRect(
        Math.random() * 640,
        Math.random() * 860,
        1 + Math.random() * 14,
        1,
      );
    }
    return tex(c, true);
  }
  // the camera's path: still at each stop, one smooth line in between
  function path(K) {
    const n = K.length,
      c = K.map((k) => k.c),
      f = K.map((k) => V3.nrm(V3.sub(k.t, k.c))),
      vel = (p) =>
        p.map((x, i) => {
          if (!i || i === n - 1 || K[i].stop) return [0, 0, 0];
          const a = V3.sub(p[i], p[i - 1]).map((v) => v / K[i - 1].T),
            b = V3.sub(p[i + 1], p[i]).map((v) => v / K[i].T),
            la = V3.len(a),
            lb = V3.len(b);
          return V3.nrm(V3.add(V3.nrm(a), V3.nrm(b))).map(
            (v) => v * Math.min(la, lb) * 1.25,
          );
        }),
      vc = vel(c),
      vf = vel(f);
    return (i, t) => {
      if (i >= n - 1) {
        i = n - 2;
        t = 1;
      }
      const T = K[i].T,
        h = (p, v) =>
          [0, 1, 2].map(
            (k) =>
              (2 * t ** 3 - 3 * t * t + 1) * p[i][k] +
              (t ** 3 - 2 * t * t + t) * v[i][k] * T +
              (-2 * t ** 3 + 3 * t * t) * p[i + 1][k] +
              (t ** 3 - t * t) * v[i + 1][k] * T,
          ),
        e = t * t * (3 - 2 * t);
      return {
        c: h(c, vc),
        f: V3.nrm(h(f, vf)),
        lens: K[i].lens * (1 - e) + K[i + 1].lens * e,
      };
    };
  }
  let cur = null,
    at = 0,
    to = 0,
    from = 0,
    jump = null,
    next = null,
    mt = 0,
    wind = 1,
    res = null,
    time = 0,
    last = 0,
    raf = 0,
    dead = false,
    seen = true,
    ready = false,
    br,
    scale = 1,
    slow = 0.016,
    FA,
    FB2,
    asp = 2,
    hov = [0, 0],
    hx = 0,
    hy = 0,
    drag = [0, 0],
    walkT = 0,
    open = 0;
  const live = !opt.calm;
  // time along the whole path: at counts seconds from the first key
  const starts = (K) => {
      let s = 0;
      return K.map((k) => {
        const v = s;
        s += k.T;
        return v;
      });
    },
    seg = (K, t) => {
      const s = starts(K);
      let i = 0;
      while (i < K.length - 2 && t >= s[i + 1]) i++;
      return [i, clamp((t - s[i]) / K[i].T, 0, 1)];
    },
    stops = (K) => {
      const s = starts(K);
      return K.map((k, i) => [k.stop, s[i], i]).filter((x) => x[0]);
    };
  function size() {
    const r = Math.min(2, opt.dpr || devicePixelRatio || 1) * scale,
      cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    let w = Math.min(cw * r, 2000),
      h = (w * ch) / cw;
    w = Math.round(w);
    h = Math.round(h);
    if (!w || !h) return false;
    if (canvas.width !== w || canvas.height !== h || !FA) {
      canvas.width = w;
      canvas.height = h;
      drop(FA);
      drop(FB2);
      FA = target(w, h, true);
      FB2 = null;
    }
    asp = w / h;
    return true;
  }
  function view(o, t) {
    const [i, s] = seg(o.M.keys, t),
      v = o.path(i, s),
      K = o.M.keys,
      near = K[s > 0.5 ? i + 1 : i],
      R = (near.reach || 0.035) * Math.min(60, V3.len(V3.sub(near.t, near.c))),
      cr =
        asp < 16 / 9
          ? (CROP * asp) / (16 / 9)
          : CROP * clamp(asp / 2.15, 1, 1.34);
    let k = cam(v.c, v.f, v.lens, cr, asp);
    const mx = hx * R,
      my = hy * R * 0.6,
      L = V3.len(V3.sub(near.t, near.c));
    if (mx || my) {
      const c = V3.add(V3.add(k.c, k.r, mx), k.u, my);
      k = cam(c, V3.sub(V3.add(v.c, k.f, L), c), v.lens, cr, asp);
    }
    return { i, s, k };
  }
  // which three paintings to use here: the one behind, the one ahead, and one more to fill what neither saw
  function pick(o, i, s) {
    const K = o.M.keys,
      has = (j) => o.key[j] && o.key[j].D && o.key[j].t;
    let a = i,
      b = i + 1;
    while (a > 0 && !K[a].n) a--;
    while (b < K.length - 1 && !K[b].n) b++;
    const st = starts(K),
      t = st[i] + s * K[i].T,
      u = b > a ? clamp((t - st[a]) / (st[b] - st[a]), 0, 1) : 0;
    let A = has(a) ? a : null,
      B = has(b) ? b : null;
    if (A == null)
      for (let j = a; j >= 0; j--)
        if (has(j)) {
          A = j;
          break;
        }
    if (A == null)
      for (let j = 0; j < K.length; j++)
        if (has(j)) {
          A = j;
          break;
        }
    if (B == null) B = A;
    let c = u > 0.5 ? b + 1 : a - 1;
    const d = u > 0.5 ? 1 : -1;
    while (c >= 0 && c < K.length && !K[c].n) c += d;
    const C = has(c) ? c : A;
    return { a: A, b: B, c: C, u };
  }
  const isFolk = (M, n) =>
    Array.isArray(M.folk) ? M.folk.includes(n) : M.folk === n;
  // where one figure stands at a moment of the story: x, y, z, heading; far below when it is not there
  function pose(p, t, lv) {
    if (p.on && (t < p.on[0] || t > p.on[1])) return [0, 0, -90000, 0, 0];
    const T = p.tr;
    let i = 0;
    while (i < T.length - 1 && t >= T[i + 1][0]) i++;
    const a = T[i],
      b = T[Math.min(i + 1, T.length - 1)],
      f = b === a ? 0 : clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1),
      e = p.lin ? f : f * f * (3 - 2 * f),
      q = [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * e);
    let d = 0;
    for (let j = 0; j < i; j++)
      d += Math.hypot(T[j + 1][1] - T[j][1], T[j + 1][2] - T[j][2]);
    d += Math.hypot(q[0] - a[1], q[1] - a[2]);
    if (p.lv && lv) {
      const w = clamp(t - p.lv[2], 0, 1) * clamp(p.lv[3] - t, 0, 1),
        l = p.lv[1] * (1 - Math.exp((-lv * p.lv[0]) / p.lv[1])) * w;
      q[0] += Math.sin(q[3]) * l;
      q[1] -= Math.cos(q[3]) * l;
      d += l;
    }
    return [...q, d];
  }
  function cast(o, t) {
    const P = o.M.people;
    o.sh = o.sh || new Float32Array(104);
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = pose(p, t, live ? walkT : 0),
        id =
          live && p.idle ? Math.sin(time * p.idle[1] + i * 2.1) * p.idle[0] : 0;
      o.now.set(
        [
          q[0],
          q[1],
          q[2] + (p.idle && p.idle[2] ? id : 0),
          q[3] + (p.idle && !p.idle[2] ? id : 0),
        ],
        i * 4,
      );
      o.sh.set(p.sh ? [q[0], q[1], q[2], q[3]] : [0, 0, -90000, 0], i * 4);
      o.step.set(p.walk ? [q[4] / 0.36, clamp(q[4] * 3, 0, 1)] : [0, 0], i * 2);
    }
  }
  const rest0 = (o, t) => {
    const w = new Float32Array(104);
    o.M.people.forEach((p, i) => w.set(pose(p, t, 0).slice(0, 4), i * 4));
    return w;
  };
  function people(o, t) {
    if (o.M.cast) return cast(o, t);
    const M = o.M,
      W = M.walk;
    if (!W || !o.now) return;
    const n = M.people.length,
      len = W.line.length - 1;
    for (let i = 0; i < n; i++) {
      const p = M.people[i],
        d = live ? walkT * W.speed * (p.v || 1) : 0;
      let s = p.s - d;
      const lo = W.from,
        hi = W.to;
      s = lo + ((((s - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));
      const dc = s - W.cs;
      const off =
        p.off +
        (Math.abs(p.off) < 0.8
          ? (p.off < -0.1 ? -1 : 1) *
            (0.85 - Math.abs(p.off)) *
            sm(2.6, 0.9, dc) *
            sm(-3, -0.4, dc)
          : 0);
      const x = clamp(s, 0, len - 0.001),
        j = Math.floor(x),
        f = x - j,
        a = W.line[j],
        b = W.line[j + 1],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1,
        nx = -dy / l,
        ny = dx / l;
      o.now.set(
        [
          a[0] + dx * f + nx * off * (M.ps || 1),
          a[1] + dy * f + ny * off * (M.ps || 1),
          M.people[i].p[2],
          Math.atan2(-dy, -dx) + Math.PI / 2,
        ],
        i * 4,
      );
      o.step.set(
        [(d / 0.36) * (p.r || 1) * (p.still ? 0 : 1), p.still ? 0.25 : 1],
        i * 2,
      );
    }
  }
  function scene(o, t, T) {
    const { i, s, k } = view(o, t),
      M = o.M,
      p = pick(o, i, s),
      A = o.key[p.a],
      B = o.key[p.b],
      C = o.key[p.c],
      hv = Math.hypot(hx, hy),
      sp = sm(0.12, 0.88, p.u),
      W = [
        Math.max(1 - sp, 0.002),
        p.b === p.a ? 0 : Math.max(sp, 0.002),
        p.c === p.a || p.c === p.b ? 0 : 0.0015,
      ];
    let K0 = A,
      K1 = B,
      w = W,
      rest = p.u < 0.5 ? 1 - sm(0, 0.02, p.u) : 0;
    if (p.u > 0.5) {
      K0 = B;
      K1 = A;
      w = [W[1] || W[0], W[1] ? W[0] : 0, W[2]];
      rest = 1 - sm(0, 0.02, 1 - p.u);
    }
    if (p.a === p.b) rest = p.u < 0.5 ? rest : 0;
    rest *= 1 - sm(0.0, 0.05, hv);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f);
    gl.viewport(0, 0, T.w, T.h);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const tx = [
        ['uT0', K0.t],
        ['uT1', K1.t],
        ['uT2', C.t],
        ['uD0', K0.D],
        ['uD1', K1.D],
        ['uD2', C.D],
      ],
      cams = (P) => {
        setC(P, 'C', k);
        setC(P, 'K0', K0.cam);
        setC(P, 'K1', K1.cam);
        setC(P, 'K2', C.cam);
        F(P.u.uW, ...w);
      };
    gl.useProgram(PK.p);
    gl.bindVertexArray(none);
    gl.depthMask(false);
    cams(PK);
    bind(PK, tx);
    F(PK.u.uSky0, ...M.look.sky[0]);
    F(PK.u.uSky1, ...M.look.sky[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    people(o, t);
    gl.useProgram(PG.p);
    cams(PG);
    const st0 = starts(M.keys);
    let Q = null,
      qd = 1e9;
    M.keys.forEach((x, j) => {
      const z = isFolk(M, x.n) && o.key[j + 100];
      if (z && z.D && Math.abs(st0[j] - t) < qd) {
        qd = Math.abs(st0[j] - t);
        Q = z;
      }
    });
    const qq = Q || A;
    bind(PG, [...tx, ['uTp', qq.t], ['uDp', qq.D]]);
    setC(PG, 'Kp', qq.cam);
    const u = PG.u;
    gl.uniform4fv(u.uMat, o.mat);
    gl.uniform4fv(u.uNow, o.now);
    gl.uniform4fv(u.uWas, qq.was || o.was);
    gl.uniform2fv(u.uStep, o.step);
    gl.uniform1fv(u.uLeg, o.leg);
    F(u.uPs, M.ps || 1);
    F(u.uNr, M.near || 0.02);
    F(u.uFog, ...M.look.fog);
    F(u.uRest, rest);
    F(u.uTime, time);
    F(u.uLive, live ? 1 : 0);
    gl.bindVertexArray(o.v);
    gl.drawElements(gl.TRIANGLES, o.n0, gl.UNSIGNED_INT, 0);
    const showFolk = !M.folkSpan || (t >= M.folkSpan[0] && t <= M.folkSpan[1]);
    if (o.n1 && showFolk)
      gl.drawElements(gl.TRIANGLES, o.n1, gl.UNSIGNED_INT, o.n0 * 4);
    gl.bindVertexArray(none);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (o.n1 && showFolk && M.sun) {
      gl.useProgram(PB.p);
      setC(PB, 'C', k);
      gl.uniform4fv(PB.u.uNow, M.cast ? o.sh : o.now);
      F(PB.u.uSun, ...M.sun);
      F(PB.u.uPs, M.ps || 1);
      F(PB.u.uCol, 0.09, 0.16, 0.42);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, M.people.length);
    }
    gl.depthMask(true);
    for (const a of M.air || []) {
      const on =
        sm(a.t[0], a.t[0] + 0.8, t + (a.t[0] <= 0 ? 1 : 0)) *
        (1 - sm(a.t[1] - 0.8, a.t[1], t));
      if (on < 0.01) continue;
      gl.useProgram(PL.p);
      setC(PL, 'C', k);
      F(PL.u.uBC, ...a.c);
      F(PL.u.uBS, ...a.s);
      F(PL.u.uPt, a.size, a.speed, a.sway || 0, a.near || 0.3);
      F(PL.u.uC0, ...(a.col ? a.col[0] : [1, 0.86, 0.5]));
      F(PL.u.uC1, ...(a.col ? a.col[1] : [0.95, 0.45, 0.14]));
      F(PL.u.uYaw, Math.cos(a.yaw || 0), Math.sin(a.yaw || 0));
      F(PL.u.uTime, live ? time + 40 : 40);
      F(PL.u.uOn, on);
      gl.uniform1i(PL.u.uKind, a.kind);
      gl.depthMask(a.kind === 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.n);
    }
    if (o.note && M.sheet) {
      const q = M.sheet,
        st = starts(M.keys)[q.key],
        e = sm(st - 1.5, st, t),
        out = sm(st + 0.15, st + 1, t);
      if (e > 0 && out < 1) {
        const c = o.key[q.key] ? o.key[q.key].cam : kcam(M.keys[q.key]),
          w2 = live ? time : 0,
          dr = 1 - e,
          O = V3.add(
            V3.add(
              V3.add(c.c, c.f, q.at[2] + dr * 0.5),
              c.r,
              q.at[0] * Math.min(1, asp / 1.9) +
                Math.sin(w2 * 0.7) * 0.008 -
                dr * 0.5,
            ),
            c.u,
            q.at[1] +
              (asp < 1.4 ? 0.17 : 0) +
              Math.sin(w2 * 0.9) * 0.007 +
              dr * 0.75,
          ),
          a = 0.1 + Math.sin(w2 * 0.6) * 0.03 + dr * 2.2,
          b = 0.2 + Math.sin(w2 * 0.8 + 1) * 0.05 + dr * 3,
          X = V3.add(
            V3.add(
              V3.add([0, 0, 0], c.r, Math.cos(a) * Math.cos(b)),
              c.u,
              Math.sin(a),
            ),
            c.f,
            Math.sin(b),
          ),
          Y = V3.nrm(V3.x(V3.nrm(X), c.f)).map((v) => -v),
          sg = Y[0] * c.u[0] + Y[1] * c.u[1] + Y[2] * c.u[2] < 0 ? -1 : 1;
        gl.useProgram(PH.p);
        setC(PH, 'C', k);
        F(PH.u.uO, ...O);
        F(PH.u.uX, ...V3.nrm(X).map((v) => v * q.w * (asp < 1.4 ? 0.8 : 1)));
        F(
          PH.u.uY,
          ...Y.map((v) => v * q.w * (asp < 1.4 ? 0.8 : 1) * 1.34 * sg),
        );
        F(PH.u.uOn, 1 - out);
        bind(PH, [['uTx', o.note]]);
        gl.depthMask(true);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 26);
      }
    }
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.bindTexture(gl.TEXTURE_2D, T.t);
    gl.generateMipmap(gl.TEXTURE_2D);
    return { k, p, K0, K1, w, op: openAt(o, t), t };
  }
  const openAt = (o, t) => {
    const s = starts(o.M.keys),
      O = o.M.open;
    let v = O[0][1];
    for (let i = 0; i < O.length - 1; i++)
      if (t >= O[i][0])
        v = O[i][1] + (O[i + 1][1] - O[i][1]) * sm(O[i][0], O[i + 1][0], t);
    return v;
  };
  const begin = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(none);
  };
  function finish(R, T, amp, fade) {
    gl.useProgram(PF.p);
    F(PF.u.uOpen, R.op, asp);
    F(PF.u.uFade, fade);
    bind(PF, [['uS', T.t]]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (amp < 0.02 && R.op > 0.99 && asp < 2.44) return;
    gl.useProgram(PS.p);
    setC(PS, 'C', R.k);
    F(PS.u.uOpen, R.op, asp);
    F(PS.u.uRes, T.w, T.h);
    F(PS.u.uTime, time);
    F(PS.u.uFade, fade);
    for (const [K, w] of [
      [R.K1, R.w[1]],
      [R.K0, R.w[0]],
    ]) {
      if (w < 0.02) continue;
      F(PS.u.uAmp, amp * sm(0, 0.45, w));
      setC(PS, 'K', K.cam);
      bind(PS, [
        ['uD', K.D],
        ['uS', T.t],
        ['uSD', T.d],
        ['uBr', br],
      ]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NS);
    }
  }
  let moving = 0;
  function draw() {
    if (!cur || !size()) return;
    if (next) {
      if (!FB2) FB2 = target(FA.w, FA.h, true);
      const a = scene(cur, at, FA),
        hx0 = hx,
        hy0 = hy;
      hx = hy = 0;
      const b = scene(next, next.t0, FB2);
      hx = hx0;
      hy = hy0;
      begin();
      const f0 = 1 - sm(0, 0.1, mt),
        f1 = sm(0.9, 1, mt);
      if (f0 > 0) finish(a, FA, 0, 1);
      if (f1 < 1) {
        if (f0 > 0 || f1 > 0) gl.clearColor(0, 0, 0, 0);
        gl.useProgram(PM.p);
        F(PM.u.uOpen, 0, asp);
        F(PM.u.uT, mt);
        F(PM.u.uWind, wind);
        F(PM.u.uRes, FA.w, FA.h);
        F(PM.u.uOA, a.op, 0);
        F(PM.u.uOB, b.op, 0);
        bind(PM, [
          ['uA', FA.t],
          ['uB', FB2.t],
          ['uBr', br],
        ]);
        if (mt > 0.02) {
          if (f0 > 0 && mt > 0.05) {
            gl.clear(gl.COLOR_BUFFER_BIT);
          }
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NM);
        }
      }
      if (f1 > 0) finish(b, FB2, 0, f1);
      return;
    }
    const R = scene(cur, at, FA);
    begin();
    if (jump) {
      finish(R, FA, 0, 1);
      if (!FB2) FB2 = target(FA.w, FA.h, true);
      const q = scene(cur, jump.to, FB2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      finish(q, FB2, 0, sm(0, 1, jump.u));
      return;
    }
    finish(R, FA, moving, 1);
  }
  function tick(t) {
    raf = 0;
    if (dead) return;
    const raw = (t - last) / 1000,
      dt = Math.min(0.05, raw);
    last = t;
    time += dt;
    let go = false;
    if (raw < 0.5 && live) {
      slow = slow * 0.92 + raw * 0.08;
      if (slow > 0.032 && scale > 0.45) {
        scale = Math.max(0.45, scale * 0.84);
        slow = 0.016;
      }
    }
    if (next) {
      mt = Math.min(1, mt + dt / 3);
      go = true;
      if (mt >= 1) {
        cur = next;
        at = to = next.t0;
        next = null;
        mt = 0;
        walkT = 0;
        end();
      }
    } else if (jump) {
      jump.u += dt / 1.6;
      go = true;
      if (jump.u >= 1) {
        at = to = jump.to;
        jump = null;
        end();
      }
    } else if (at !== to) {
      go = true;
      const d = Math.sign(to - at);
      at += d * dt * (opt.pace || 1);
      if ((to - at) * d <= 0) {
        at = to;
        end();
      }
    }
    if (
      cur &&
      (cur.M.cast ||
        (cur.M.walk && at > cur.M.walk.t[0] && at < cur.M.walk.t[1]))
    )
      walkT += dt;
    const goal = cur && at !== to ? 1 : 0;
    const m0 =
      at === to
        ? 0
        : Math.min(1, Math.min(Math.abs(at - from), Math.abs(to - at)) * 1.6);
    moving += (goal * m0 - moving) * (1 - Math.exp(-dt * 9));
    if (moving < 0.004) moving = 0;
    else go = true;
    const gx = clamp(drag[0] + hov[0] * 0.5, -1, 1),
      gy = clamp(drag[1] + hov[1] * 0.4, -0.6, 1),
      e = 1 - Math.exp(-dt * 3);
    if (Math.abs(gx - hx) + Math.abs(gy - hy) > 0.0005) {
      hx += (gx - hx) * e;
      hy += (gy - hy) * e;
      go = true;
    }
    draw();
    if ((go || live) && seen) raf = requestAnimationFrame(tick);
  }
  const end = () => {
      tidy();
      const d = res;
      res = null;
      if (d) d(true);
    },
    kick = () => {
      if (!raf && ready && !dead) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
  const io = new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting;
    if (seen) kick();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(kick);
  ro.observe(canvas);
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = dead = true;
    if (opt.onLost) opt.onLost();
  });
  const need = (o, a, b) => {
    const K = o.M.keys,
      L = [];
    for (
      let i = Math.max(0, Math.min(a, b));
      i <= Math.min(K.length - 1, Math.max(a, b));
      i++
    )
      if (K[i].n) L.push(key(o, i));
    return Promise.all(L);
  };
  return {
    ready: pic(U.brush).then((b) => {
      br = tex(b);
      ready = true;
    }),
    load,
    stops: (n) => stops(ST[n].keys).length,
    async show(n, s = 0) {
      const o = await load(n),
        q = stops(o.M.keys)[s];
      await need(o, q[2], q[2]);
      cur = o;
      at = to = from = q[1];
      next = null;
      kick();
      const f = stops(o.M.keys)[s + 1];
      if (f) need(o, q[2], f[2]);
    },
    // fly to a stop in the same story
    async fly(s) {
      if (!cur || next || jump || at !== to) return false;
      const q = stops(cur.M.keys),
        T = q[s],
        c = q.findIndex((x) => Math.abs(x[1] - at) < 1e-6);
      await need(cur, Math.abs(s - c) > 1 ? T[2] : q[Math.max(0, c)][2], T[2]);
      drag = [0, 0];
      const f = q[s + 1];
      if (f)
        setTimeout(
          () => !dead && cur && need(cur, T[2], f[2]).catch(() => 0),
          900,
        );
      if (opt.calm || Math.abs(s - c) > 1) {
        jump = { to: T[1], u: 0 };
      } else {
        from = at;
        to = T[1];
      }
      kick();
      return new Promise((r) => (res = r));
    },
    async go(n, dir) {
      if (next || jump || at !== to || (cur && cur.n === n)) return false;
      const o = await load(n),
        q = stops(o.M.keys)[0];
      await need(o, q[2], q[2]);
      o.t0 = q[1];
      wind = dir || 1;
      drag = [0, 0];
      if (opt.calm) {
        cur = o;
        at = to = q[1];
        kick();
        return true;
      }
      next = o;
      mt = 0;
      kick();
      const f = stops(o.M.keys)[1];
      if (f)
        setTimeout(() => !dead && need(o, q[2], f[2]).catch(() => 0), 3200);
      return new Promise((r) => (res = r));
    },
    hover(x, y) {
      hov = [x, y];
      kick();
    },
    nudge(x, y) {
      drag = [clamp(drag[0] + x, -1, 1), clamp(drag[1] + y, -0.6, 1)];
      kick();
    },
    get busy() {
      return !!next || !!jump || at !== to;
    },
    get info() {
      return { scale, slow, at, w: canvas.width, moving };
    },
    async test(n, t, a = 0, h = [0, 0], tm = 3, n2 = null, m2 = 0) {
      cur = await load(n);
      await need(cur, 0, 99);
      at = to = t;
      hx = h[0];
      hy = h[1];
      time = tm;
      walkT = Math.max(0, tm - 3);
      moving = a;
      if (n2) {
        next = await load(n2);
        next.t0 = 0;
        await need(next, 0, 0);
        mt = m2;
      } else next = null;
      draw();
    },
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      const x = gl.getExtension('WEBGL_lose_context');
      if (x && !lost) x.loseContext();
    },
  };
}
