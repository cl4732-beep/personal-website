// An animal made of brushstrokes. Each stroke is fixed to the skeleton, so the paint never crawls over the body.
import * as T from 'three';
export const LIFT = { value: 0.85 };
export const PAINT = `uniform float lift;vec3 paintOf(vec3 c){c.rb*=1.-.16*lift;c.rb/=1.+.16*lift*c.rb;return exp(-(c.r*mix(vec3(4.2,2.35,.62),vec3(4.3,2.12,.42),lift)+c.g*vec3(.06,.62,3.3)+c.b*vec3(.75,2.7,1.)));}`;
const BONES = (
  n,
) => `uniform vec4 glass;float skinOf(vec2 p){if(glass.w<.5)return 9.;float d=glass.z-length((p-glass.xy)*vec2(1.,.85));return glass.z<=0.?0.:max(0.,d*3.2)+max(0.,d)*max(0.,d)*30.;}
float press(float z,float sk){float m=.011,o=z-(sk-m);return o>0.?sk-m*exp(-o/m)-.0004:z;} // squashed against the glass, but what was in front stays in front
uniform vec4 bone[${n * 3}];
mat4 at(float i){int k=int(i+.5)*3;vec4 a=bone[k],b=bone[k+1],c=bone[k+2];return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 skin(vec4 k,vec4 w){return at(k.x)*w.x+at(k.y)*w.y+at(k.z)*w.z+at(k.w)*w.w;}`;
// tone, ochre, violet and light become amounts of three pigments: cobalt, antimony yellow, manganese
const MIX = `uniform vec3 sun;uniform float ink,form,wine;
vec3 pig(float t,float o,float v,float ao,vec3 n,vec3 view,float r){
 float l=dot(n,sun)*.5+.5,edge=1.-abs(dot(n,view));
 float s=(1.-l)*.30+(1.-ao)*.34+pow(edge,3.)*.16;s*=form*.8;       // form: turned away, tucked in, drawn round the edge
 float d=t*(.60+.80*(1.-l))+s*(.30+1.0*t);
 d=min(d*ink,1.12);float bare=smoothstep(.98,1.12,o);d*=1.-.72*max(bare,smoothstep(.4,.7,o)*step(.3,wine));     // bare yellow skin stays clean
 float k=smoothstep(.98,1.20,t);                                   // the darkest patches: cobalt over manganese, almost black
 return vec3(d*1.04+o*.04*(1.-bare),bare*(.62+.35*(1.-l))+o*(.36+.3*(1.-l))+.026*(1.-t)*l*l*form+k*.34,v*wine+max(0.,d-.62)*.50+k*.95+(1.-l)*.04);}`;
export function createActor(buf, meta, look = {}) {
  // look: coat (0 or 1), iris, deep (the dark half of the iris), tone (gain, lift)
  const [nv, nf, ns] = new Uint32Array(buf, 0, 3),
    n = meta.names.length;
  let at0 = 16;
  const take = (C, k) => {
    const q = new C(buf.slice(at0, at0 + k * C.BYTES_PER_ELEMENT));
    at0 += k * C.BYTES_PER_ELEMENT;
    return q;
  };
  const vp = take(Int16Array, nv * 3),
    F = take(Uint16Array, nf * 3),
    sp = take(Int16Array, ns * 3),
    sz = take(Uint16Array, ns * 3),
    vn = take(Int8Array, nv * 3),
    vl = take(Uint8Array, nv * 4),
    vk = take(Uint8Array, nv * 4),
    vw = take(Uint8Array, nv * 4),
    sd = take(Int8Array, ns * 6),
    sc = take(Uint8Array, ns * 4),
    sl = take(Uint8Array, ns),
    sr = take(Uint8Array, ns),
    sk = take(Uint8Array, ns * 4),
    sw = take(Uint8Array, ns * 4),
    mk = meta.k || 1;
  let vc = vl,
    cc = sc;
  if (look.coat) {
    vc = take(Uint8Array, nv * 4);
    cc = take(Uint8Array, ns * 4);
  }
  const [gain, up] = Array.isArray(look.tone) ? look.tone : [1, 0],
    tone = (v, k, p, i) =>
      k || (i !== undefined && i < 0)
        ? v
        : typeof look.tone == 'function'
          ? look.tone(v, [
              p[i * 3] / 32000,
              p[i * 3 + 1] / 32000,
              p[i * 3 + 2] / 32000,
            ])
          : Math.min(1.3, v * gain + up);
  const V = new Float32Array(nv * 18),
    Q = new Float32Array(ns * 26);
  for (let i = 0; i < nv; i++) {
    const o = i * 18;
    for (let k = 0; k < 3; k++) {
      V[o + k] = vp[i * 3 + k] / 32000;
      V[o + 3 + k] = vn[i * 3 + k] / 127;
    }
    const w = vw[i * 4] + vw[i * 4 + 1] + vw[i * 4 + 2] + vw[i * 4 + 3];
    for (let k = 0; k < 4; k++) {
      V[o + 6 + k] = tone((vc[i * 4 + k] / 255) * 1.3, k, vp, i);
      V[o + 10 + k] = vk[i * 4 + k];
      V[o + 14 + k] = vw[i * 4 + k] / w;
    }
  }
  for (let i = 0; i < ns; i++) {
    const o = i * 26;
    for (let k = 0; k < 3; k++) Q[o + k] = sp[i * 3 + k] / 32000;
    for (let k = 0; k < 6; k++) Q[o + 3 + k] = sd[i * 6 + k] / 127;
    Q[o + 9] = (sz[i * 3] / 1e6) * mk;
    Q[o + 10] = (sz[i * 3 + 1] / 8e6) * mk;
    Q[o + 11] = sz[i * 3 + 2] / 3e4;
    Q[o + 16] = (sl[i] / 255) * 2.4;
    Q[o + 17] = sr[i] / 255;
    const w = sw[i * 4] + sw[i * 4 + 1] + sw[i * 4 + 2] + sw[i * 4 + 3];
    for (let k = 0; k < 4; k++) {
      Q[o + 12 + k] = tone((cc[i * 4 + k] / 255) * 1.3, k, sp, i);
      Q[o + 18 + k] = sk[i * 4 + k];
      Q[o + 22 + k] = sw[i * 4 + k] / w;
    }
  }
  const uni = {
    lift: LIFT,
    bone: {
      value: Array.from(
        { length: n * 3 },
        (_, i) =>
          new T.Vector4(
            i % 3 == 0 ? 1 : 0,
            i % 3 == 1 ? 1 : 0,
            i % 3 == 2 ? 1 : 0,
            0,
          ),
      ),
    },
    sun: { value: new T.Vector3(-0.35, 0.8, 0.5).normalize() },
    ink: { value: 1 },
    form: { value: 1 },
    wine: { value: look.wine || 0.17 },
    clip: { value: 0 },
    wind: { value: 0 },
    made: { value: 9 },
    speed: { value: new T.Vector3() },
    glass: { value: new T.Vector4() },
  };
  // clip: +1 keeps only what stands in front of the wall (z > 0), -1 only what is behind it
  const OUT = `uniform float clip;${PAINT}
vec4 got;void put(vec3 c,vec3 w,vec3 n,vec3 s,float a){if(clip!=0.&&w.z*clip<0.)discard;got=vec4(c,a);}`;
  const group = new T.Group(),
    body = new T.Group(),
    roomClip = { value: 1 };
  const inWall = (uniforms, vs, fs, o = {}) =>
    new T.ShaderMaterial({
      uniforms,
      side: o.side ?? 0,
      alphaToCoverage: !!o.alphaToCoverage,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.ZeroFactor,
      blendEquationAlpha: T.MaxEquation,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.OneFactor,
      vertexShader:
        vs +
        'void main(){vec3 q,n;where(q,n);gl_Position=lost?vec4(3.,3.,3.,1.):projectionMatrix*viewMatrix*vec4(q,1.);}',
      fragmentShader:
        fs + 'void main(){what();gl_FragColor=vec4(got.rgb*.5,got.a);}',
    });
  const inRoom = (uniforms, vs, fs, o = {}) => {
    const m = new T.MeshStandardMaterial({
      roughness: 0.82,
      envMapIntensity: 1,
      ...o,
    });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms, {
        clip: roomClip,
        form: { value: 0.5 },
      });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\n' +
            vs.replace('varying vec3 N,W,E;', 'varying vec3 N,W,E;'),
        )
        .replace(
          '#include <beginnormal_vertex>',
          'vec3 qW,nW;where(qW,nW);vec3 objectNormal=normal;',
        )
        .replace(
          '#include <defaultnormal_vertex>',
          'vec3 transformedNormal=normalize((viewMatrix*vec4(nW,0.)).xyz);',
        )
        .replace(
          '#include <project_vertex>',
          'vec4 mvPosition=viewMatrix*vec4(qW,1.);gl_Position=lost?vec4(3.,3.,3.,1.):projectionMatrix*mvPosition;',
        )
        .replace(
          '#include <worldpos_vertex>',
          'vec4 worldPosition=vec4(qW,1.);',
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + fs)
        .replace(
          '#include <map_fragment>',
          'what();diffuseColor=vec4(vec3(1.04,1.08,1.14)*paintOf(got.rgb),got.a);',
        )
        .replace(
          'float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;',
          'float faceDirection=1.;',
        )
        .replace(
          '#include <normal_fragment_begin>',
          'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
        );
    };
    m.customProgramCacheKey = () => vs.length + '-' + fs.length;
    return m;
  };
  const both = (geo, uniforms, vs, fs, o) => {
    const a = new T.Mesh(geo, inWall(uniforms, vs, fs, o)),
      b = new T.Mesh(geo, inRoom(uniforms, vs, fs, o));
    a.frustumCulled = b.frustumCulled = false;
    b.receiveShadow = true;
    group.add(a);
    body.add(b);
    return b;
  };
  // ---- the ground coat
  const g = new T.BufferGeometry(),
    ib = new T.InterleavedBuffer(V, 18),
    at = (c, o) => new T.InterleavedBufferAttribute(ib, c, o);
  g.setIndex(new T.BufferAttribute(F, 1));
  g.setAttribute('position', at(3, 0));
  g.setAttribute('normal', at(3, 3));
  g.setAttribute('look', at(4, 6));
  g.setAttribute('k', at(4, 10));
  g.setAttribute('w', at(4, 14));
  const V0 = `${BONES(n)}attribute vec4 look,k,w;varying vec4 L;varying vec3 N,W,E;varying vec3 P0;bool lost=false;void where(out vec3 q,out vec3 no){P0=position;mat4 m=skin(k,w);vec4 p=modelMatrix*(m*vec4(position,1.));p.z=press(p.z,skinOf(p.xy));N=normalize(mat3(modelMatrix)*(mat3(m)*normal));W=p.xyz;E=normalize(cameraPosition-p.xyz);L=look;q=p.xyz;no=N;}`;
  const base = both(
    g,
    uni,
    V0,
    `varying vec4 L;varying vec3 N,W,E;varying vec3 P0;uniform float made;${MIX}${OUT}void what(){if(made<2.){float q=fract(sin(dot(floor(P0*vec3(70.,240.,70.)),vec3(12.9,78.2,37.7)))*43758.5);if(made<.10+.55*smoothstep(-.36,.33,P0.x)+q*.24)discard;}vec3 n=normalize(N);put(pig(L.x*.92,L.y,L.z,L.w,n,normalize(E),0.),W,n,sun,1.);}`,
  );
  base.castShadow = true;
  base.customDepthMaterial = new T.ShaderMaterial({
    uniforms: { ...uni, clip: roomClip },
    side: 2,
    vertexShader:
      V0 +
      'void main(){vec3 q,n;where(q,n);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
    fragmentShader:
      '#include <packing>\nvarying vec3 W;uniform float clip;void main(){if(clip!=0.&&W.z*clip<0.)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',
  });
  // ---- the strokes
  const sb = new T.InstancedInterleavedBuffer(Q, 26),
    sa = (c, o) => new T.InterleavedBufferAttribute(sb, c, o);
  /** Every stroke, bent in `SEG` places. */
  const strokes = (SEG) => {
    const pos = [],
      idx = [];
    for (let i = 0; i <= SEG; i++) {
      pos.push(i / SEG, 1, 0, i / SEG, -1, 0);
      if (i) {
        const o = i * 2 - 2;
        idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
      }
    }
    const sg = new T.InstancedBufferGeometry();
    sg.instanceCount = ns;
    sg.setIndex(idx);
    sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    sg.setAttribute('P', sa(3, 0));
    sg.setAttribute('M', sa(3, 3));
    sg.setAttribute('D', sa(3, 6));
    sg.setAttribute('s', sa(3, 9));
    sg.setAttribute('c', sa(4, 12));
    sg.setAttribute('r', sa(2, 16));
    sg.setAttribute('k', sa(4, 18));
    sg.setAttribute('w', sa(4, 22));
    return sg;
  };
  const sg = strokes(5),
    few = strokes(2);
  const hair = both(
    sg,
    uni,
    `${BONES(n)}uniform vec3 speed;uniform float wind,made;attribute vec3 P,M,D;attribute vec3 s;attribute vec4 c,k,w;attribute vec2 r;varying vec4 C;varying vec4 U;varying vec3 N,W,E;bool lost=false;
void where(out vec3 qo,out vec3 no){mat4 m=skin(k,w),mm=modelMatrix;float turn=r.x/2.4*.20+r.y*.22+.55*smoothstep(-.36,.33,P.x)*step(r.x,2.2)+.80*step(2.2,r.x),grow=clamp((made-turn)/.09,0.,1.);if(grow<=0.){lost=true;qo=vec3(0.);no=vec3(0.,1.,0.);return;}
 vec3 p=(mm*(m*vec4(P,1.))).xyz,n=normalize(mat3(mm)*(mat3(m)*M)),d=normalize(mat3(mm)*(mat3(m)*D));if(dot(n,normalize(cameraPosition-p))<-.45){lost=true;qo=vec3(0.);no=vec3(0.,1.,0.);return;}if(r.x>2.2&&r.x<2.36&&n.z<.25){lost=true;qo=vec3(0.);no=vec3(0.,1.,0.);return;}float sc=length(mm[0].xyz),L=s.x*sc*mix(.25,1.,grow),R=s.y*sc,x=position.x,lay=r.x;
 E=normalize(cameraPosition-p);
 vec3 drag=(-speed+vec3(wind,0.,0.))*L*.45;                                  // fur trails behind a fast body
 vec3 q=p+n*(.0006+.0010*lay)*sc+d*L*(x-.12)+n*L*s.z*(x*x*.9)+vec3(0.,-.10*L*x*x,0.)+drag*x*x;
 vec3 side=normalize(cross(d+n*s.z*x,E)+1e-5);q+=side*R*position.y;
 q+=E*(.0012+.0008*lay)*sc;float sk=skinOf(p.xy);q.z=press(q.z,sk);
 N=n;W=q;C=c;U=vec4(x,position.y,r.y,s.y/s.x);qo=q;no=n;}`,
    `varying vec4 C;varying vec4 U;varying vec3 N,W,E;${MIX}${OUT}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void what(){float x=U.x,y=U.y,sd=U.z*71.;bool hair=U.w<.11;
 // bristles: fine tracks that run the whole length and give out one after another at the end
 float br=vn(vec2(x*1.3+sd,y*7.+sd*3.)),fi=vn(vec2(x*2.6+sd*2.,y*19.+sd)),b=br*.62+fi*.38;
 float wd,a;if(hair){wd=mix(smoothstep(0.,.16,x),1.,.35)*(1.-pow(x,2.4)*.92);a=1.-smoothstep(wd-.22,wd+.02,abs(y)+(b-.5)*.36);}
 else{wd=.90*smoothstep(-.03,.13,x)*(1.-.20*x*x);a=1.-smoothstep(wd-.10,wd+.02,abs(y)+(vn(vec2(x*5.+sd,sd))-.5)*.16);a*=1.-smoothstep(0.,.10,x-(.58+.44*b-.10*y*y));a*=smoothstep(-.02,.05,x-.09*fi);}
 if(a<.08)discard;vec3 n=normalize(N);float t=C.x*(hair?1.:.86+.28*b)+(hair?0.:(b-.5)*.05);put(pig(t,C.y,C.z,C.w,n,normalize(E),U.z),W,n,sun,a);}`,
    { side: 2, alphaToCoverage: true },
  );
  // ---- the inside of the mouth, which is only there when it opens
  const mo = look.mouth && {
    ...uni,
    M: { value: new T.Matrix4() },
    gape: { value: 0 },
    at_: { value: new T.Vector3(look.mouth[0], look.mouth[1], 0) },
    size: { value: new T.Vector3(...look.mouth.slice(2)) },
  };
  if (mo)
    both(
      new T.SphereGeometry(1, 20, 14),
      mo,
      `${BONES(1)}uniform mat4 M;uniform vec3 at_,size;uniform float gape;varying vec3 u,W,N;bool lost=false;void where(out vec3 qo,out vec3 no){u=position;lost=gape<.02;float f=.45+.55*smoothstep(-1.,.8,position.x);vec3 p=at_+vec3(position.x*size.x-.10*size.x*gape,(position.y-.55)*size.y*gape*f,position.z*size.z);vec4 w=modelMatrix*(M*vec4(p,1.));W=w.xyz;N=normalize(mat3(modelMatrix)*(mat3(M)*vec3(.5,-.8,0.)));W.z=press(W.z,skinOf(W.xy));qo=W;no=N;}`,
      `uniform float ink,gape;uniform vec3 sun;varying vec3 u,W,N;${OUT}void what(){float tongue=smoothstep(.62,.48,length(vec2((u.x-.25)*.9,u.z*1.5)))*step(u.y,-.25);vec3 c=mix(vec3(1.12,.30,1.15),vec3(.52,.10,.62),tongue);put(c*mix(1.,ink,.4),W,normalize(N),sun,1.);}`,
      { side: 2, roughness: 1, envMapIntensity: 0.12 },
    );
  // ---- the eyes: the last thing painted
  const eg = new T.PlaneGeometry(2, 2, 10, 10),
    eyes = [-1, 1].map((z) => {
      const u = {
        ...uni,
        open: { value: 1 },
        gaze: { value: new T.Vector2() },
        alive: { value: 1 },
        cross_: { value: 0 },
        flip: { value: z },
        wide: { value: 0.7 },
        shine: { value: 0 },
        iris: { value: new T.Vector3(...(look.iris || [0.5, 0, 0])) },
        deep: { value: new T.Vector3(...(look.deep || [0.98, 0.05, 0.6])) },
        size: {
          value: new T.Vector3(
            ...(meta.eyeS || [0.0158, 0.0146, 0.0068]),
          ).multiply(new T.Vector3(look.big || 1, look.big || 1, 1)),
        },
        slant: { value: meta.slant ?? 0.16 },
        bird: { value: meta.bird || 0 },
        lids: { value: new T.Vector4(...(look.lids || [0, 0, 0, 0])) },
        pin: { value: 0 },
        M: { value: new T.Matrix4() },
      };
      const m = both(
        eg,
        u,
        `${BONES(1)}uniform mat4 M;uniform vec3 size;varying vec2 u;varying vec3 W,N;bool lost=false;void where(out vec3 qo,out vec3 no){u=position.xy;vec3 p=position*vec3(size.xy,1.);p.z=size.z*(1.-dot(u,u)*.70);vec4 w=modelMatrix*(M*vec4(p,1.));W=w.xyz;N=normalize(mat3(modelMatrix)*(mat3(M)*vec3(u*.4,1.)));W+=normalize(cameraPosition-W)*.004;W.z=press(W.z,skinOf(W.xy));qo=W;no=N;}`,
        `uniform float shine,cross_,open,alive,flip,wide,ink;uniform vec2 gaze;uniform vec3 iris,deep,sun;uniform float slant,bird,pin;uniform vec4 lids;varying vec2 u;varying vec3 W,N;${OUT}
void what(){if(bird>1.5){vec2 p=u;p.x*=flip;float r=length(p),an=atan(p.y,-p.x);if(r>.98+.05*sin(an*5.+1.))discard;
  // the toucan's: wine-red skin in fine wrinkles, a sky-blue ring, a black pupil
  float e=.60;vec3 c=vec3(.06+.08*step(.72,sin(r*34.+sin(an*3.))),.42+.10*sin(an*9.),.60);if(r<e+.10)c=vec3(1.0,.3,1.1);
  if(r<e){c=mix(vec3(.66,.0,.08),vec3(.22,.0,.0),smoothstep(.28,-.44,p.y+p.x*.25));c.r+=.10*sin(an*15.);if(r<mix(.39,.26,pin))c=vec3(1.2,.36,1.5);if(length(u-vec2(-.15,.20))<.125)c=vec3(0.);if(length(u-vec2(.19,-.20))<.045)c=vec3(.12,0.,0.);}
  float lid=mix(-.05,.66,open),lo=mix(-.09,-.66,open);if(r<e+.06&&(p.y>lid||p.y<lo)){c=vec3(.10+.07*sin(p.y*40.),.44,.62);if(open<.3&&abs(p.y+.07)<.065)c=vec3(1.1,.3,1.1);}
  if(alive<1.&&r<e+.05&&r>alive*.7)c=vec3(0.);put(c*mix(1.,ink,.5),W,normalize(N),sun,1.);return;}
 if(bird>.5){vec2 p=u;p.x*=flip;float r=length(p),an=atan(p.y,-p.x),out_=.80+.20*exp(-pow((an-.55)/.38,2.))+.10*exp(-pow((an+2.6)/.4,2.));if(r>out_)discard;
  // bare yellow skin, wrinkled; a dark eye that can close its pupil at will
  vec3 c=vec3(.02+.13*smoothstep(out_-.10,out_,r)+.09*smoothstep(.55,1.,sin(an*13.+r*7.))*step(.60,r),1.30,.10);float e=.47;
  if(r<e+.055)c=vec3(1.1,.4,1.2);if(r<e){c=mix(vec3(.90,.50,1.1),vec3(.50,.80,.7),smoothstep(.05,-.42,p.y));if(r<mix(.33,.15,pin))c=vec3(1.2,.36,1.5);if(length(u-vec2(-.13,.17))<.092)c=vec3(0.);if(length(u-vec2(.17,-.19))<.04)c=vec3(.2,.1,.1);}
  float lid=mix(-.04,.52,open),lo=mix(-.07,-.52,open);if(r<e+.03&&(p.y>lid||p.y<lo)){c=vec3(.22,.75,.30);if(open<.3&&abs(p.y+.055)<.05)c=vec3(1.,.4,.9);}
  if(alive<1.&&r<e+.05&&r>alive*.55)c=vec3(0.);put(c*mix(1.,ink,.5),W,normalize(N),sun,1.);return;}
 vec2 p=u;p.y+=p.x*flip*slant;p.y-=.02;
 float k=1.-p.x*p.x*1.04;if(k<0.)discard;float up=.80*pow(k,.52),lo=-.72*pow(k,.60),lid=mix(lo+.05,up*(.66+.34*wide),open);
 float d=min(up+.16-p.y,p.y-lo+.14);if(d<0.)discard;
 vec3 c=vec3(1.18,.34,1.3);                                                       // the lids are black
 if(p.y<lo+.0&&p.y>lo-.075&&abs(p.x)<.72)c=vec3(.30,.02,.12);                     // a wet edge below
 if(p.y<up&&p.y>lo){
  if(p.y>lid)c=vec3(.86,.05,.35)+.12*sin(p.x*9.+p.y*14.)*vec3(1.,0.,.2);
  else{vec2 q=p-gaze*vec2(.20,.13)-vec2(cross_*flip*.26,-abs(cross_)*.12)-vec2(0.,.02);float r=length(q),an=atan(q.y,q.x);
   c=vec3(.95,.05,.7);                                                            // hardly any white, and that in shadow
   if(r<.82){float low=smoothstep(.42,-.45,q.y+.10*q.x);c=mix(deep,iris*.46,low*smoothstep(.36,.60,r));c+=.10*sin(an*17.+r*5.)*iris*low;c=mix(c,vec3(1.1,.12,.9),smoothstep(.70,.82,r));}
   if(r<.43)c=vec3(1.2,.36,1.5);
   if(shine>0.)c=mix(c,vec3(-.24,.50*iris.g*.4,-.10),shine*smoothstep(.86,.62,r)*(.45+.55*smoothstep(.5,-.3,q.y)));
   c=mix(c,vec3(1.15,.2,1.1),smoothstep(lid-.30,lid,p.y)*.8);                    // the lid's shadow
   vec2 g=(p-vec2(-.16,.30)-gaze*.04)*mat2(.94,.34,-.34,.94);if(length(g*vec2(.72,1.25))<.125&&p.y<lid-.02)c=vec3(0.);
   if(length(p-vec2(.26,-.34)-gaze*.05)<.05)c=vec3(.10,0.,.02);}
  if(open<.96&&abs(p.y-lid)<.08)c=vec3(1.2,.3,1.3);}
 if(lids.w>0.){float q=lids.w*(1.-smoothstep(.12,.5,open)),e=smoothstep(.13,.07,abs(p.y-lid+.02));c=mix(c,mix(lids.rgb+.07*sin(p.x*11.+p.y*17.)*vec3(1.,0.,.2),vec3(1.2,.3,1.3),e),q);} // shut, an eye is a line in the fur
 if(alive<1.){float r=length(p-vec2(0.,.05));if(p.y<up&&p.y>lo&&r>alive*1.1-.0)c=vec3(0.);}                                         // not painted yet
 put(c*mix(1.,ink,.5),W,normalize(N),sun,1.);}`,
        {
          side: 2,
          alphaToCoverage: true,
          roughness: 0.62,
          envMapIntensity: 0.5,
        },
      );
      return { m, u, z };
    });
  const ex = meta.eye,
    J = meta.joint.map((j) => new T.Vector3(...j)),
    bones = meta.names.map(() => ({
      q: new T.Quaternion(),
      p: new T.Vector3(),
      s: 1,
      m: new T.Matrix4(),
    }));
  const m1 = new T.Matrix4(),
    m2 = new T.Matrix4(),
    v = new T.Vector3(),
    one = new T.Vector3(1, 1, 1),
    ix = Object.fromEntries(meta.names.map((k, i) => [k, i]));
  const E0 = eyes.map((e) => {
    const N = meta.bird
        ? new T.Vector3(
            meta.eyen[0],
            meta.eyen[1],
            meta.eyen[2] * e.z,
          ).normalize()
        : new T.Vector3(
            meta.eyen[0] + 0.28,
            meta.eyen[1] * 0.5,
            (meta.eyen[2] + 0.12) * e.z,
          ).normalize(),
      up = new T.Vector3(0, 1, 0),
      X = up.clone().cross(N).normalize(),
      Y = N.clone().cross(X);
    return new T.Matrix4()
      .makeBasis(X, Y, N)
      .setPosition(
        ex[0] + N.x * 0.0004,
        ex[1] + N.y * 0.0004,
        ex[2] * e.z + N.z * 0.0004,
      );
  });
  return {
    group,
    body,
    roomClip,
    gape: mo ? mo.gape : { value: 0 },
    uni,
    eyes,
    OUT,
    geometry: g,
    bonesGLSL: BONES(n),
    bones,
    ix,
    J,
    base,
    hair,
    /** from across the room a stroke is a few pixels long and needs no curve */
    fine(on) {
      group.children[1].geometry = on ? sg : few;
    },
    parent: meta.parent,
    n: ns,
    /** Hand the bones to the graphics card. */
    upload() {
      bones.forEach((b, i) => {
        const e = b.m.elements,
          u = uni.bone.value;
        for (let r = 0; r < 3; r++)
          u[i * 3 + r].set(e[r], e[4 + r], e[8 + r], e[12 + r]);
      });
      if (mo) mo.M.value.copy(bones[ix.head].m);
      if (ix.head != null)
        eyes.forEach((e, i) =>
          e.u.M.value.multiplyMatrices(bones[ix.head].m, E0[i]),
        );
    },
  };
}
