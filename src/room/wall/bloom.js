// The manacá in flower. It opens white, and the colour floods out from the middle: lilac, then purple. Old tile painters had exactly
// that purple, manganese. One flower is a butterfly. When the wind takes the petals they turn to snow on the way down.
// Everything here is a function of the time, so the scene can be read in any order.
import * as T from 'three';
import { track } from './rig.js';
import { CUES as C } from './acts.js';
import { drowse } from './night.js';
const { sin, cos, PI, exp, max, min, floor } = Math,
  D = PI / 180,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k;
const h = (n) => {
  const q = sin(n * 127.1 + 5.3) * 43758.5453;
  return q - floor(q);
};
/** seconds from the start of the flowers */
export const F = C.flowers,
  L = {
    first: 0.9,
    tremble: 5.2,
    turn: 6.15,
    wings: 6.75,
    off: 7.75,
    gust: 8.55,
    snow: 10.4,
    nose: 13.55,
  };
const GUSTS = [
  [F + L.gust, 1],
  [C.her + 10.42, 0.45],
  [C.her + 18.7, 0.5],
];
export const blow = (list) => {
  GUSTS.splice(3, 9, ...list);
};
/** wind in the tree, 0 to 1: the big gust, her leaving and landing, and a breath every eleven seconds or so */
export const gust = (t) => {
  let g = 0;
  for (const [a, k] of GUSTS) {
    const u = t - a;
    if (u > 0 && u < 4)
      g = max(g, k * ss(0, 0.22, u) * exp(-max(0, u - 0.5) * 1.25));
  }
  const n = floor(t / 11.3),
    u = t - n * 11.3 - 5 * h(n);
  return max(
    g,
    t > F + 16 && u > 0 ? 0.2 * ss(0, 0.6, u) * (1 - ss(0.8, 2.6, u)) : 0,
  );
};

const COB = 0.0537,
  FREE = 110,
  FLAKES = 300; // a petal's length; how many petals and flakes can be in the air
const GROUND = [
  [-0.05, 0],
  [-0.62, 0],
  [-1.55, 0.1],
  [-2.2, 0.28],
  [-2.9, 0.62],
  [-3.4, 0.78],
];
export const ground = (z) => {
  let i = 1;
  while (i < GROUND.length - 1 && z < GROUND[i][0]) i++;
  const [a, b] = GROUND[i - 1],
    [c, d] = GROUND[i];
  return 0.075 + mix(b, d, clamp((z - a) / (c - a)));
};

/** how much it is snowing, 0 to 1 */
export const cold = (t) =>
  ss(F + 8.9, F + 11, t) * (1 - ss(F + 17.5, F + 23, t));

export function createBloom({ limb, group, meta, X0 }) {
  // limb: the actor whose bones carry the flowers
  const SITES = meta.site.map(([bone, x, y, z, a, b, c, big, kind], i) => ({
      i,
      bone,
      p: new T.Vector3(x, y, z),
      n: new T.Vector3(a, b, c),
      big,
      kind,
      r: kind == 2 ? -90 * D : h(i + 3) * 6.28,
      pos: new T.Vector3(),
      q: new T.Quaternion(),
      nw: new T.Vector3(),
    })),
    N = SITES.length;
  // ---- each flower's own years: opened, flooded with colour, let go, and a new bud
  const hero = SITES.findIndex((s) => s.kind == 2),
    others = SITES.filter((s) => s.kind == 2 && s.i != hero).map((s) => s.i),
    TURN = { [hero]: L.turn, [others[0]]: 7.75, [others[1]]: 8.15 };
  const wave = SITES.filter((s) => s.kind == 0).sort(
      (a, b) =>
        a.p.distanceTo(new T.Vector3(0.1, 0.12, 0)) -
        b.p.distanceTo(new T.Vector3(0.1, 0.12, 0)),
    ),
    AGE = [1, 0, 0.5, 1, 0.45, 0, 1, 0.5, 1, 0.4, 0, 1, 0.5]; // the oldest are purple
  const YEARS = SITES.map((s, i) => {
    const Y = [],
      j = wave.indexOf(s);
    let o, d, c, fo, fd;
    if (s.kind == 2) {
      o = F + (i == hero ? 1.75 : 2.6 + 0.7 * others.indexOf(i));
      d = F + TURN[i];
      c = 0;
      fo = 1e9;
      fd = 1;
    } else if (s.kind == 0) {
      o = F + L.first + 0.3 * j + 0.12 * h(i);
      c = AGE[j % AGE.length];
      fo = c ? o + 0.75 : o + 22 + 8 * h(i);
      fd = c ? 1.9 : 7;
      d = c == 1 ? F + L.gust + 0.1 + 0.35 * h(i + 9) : F + 34 + 40 * h(i + 2);
      if (!c) c = 0.5;
    } else {
      const early = h(i + 17) > 0.5;
      o = F + (early ? 4.0 + 2.2 * h(i) : 24 + 26 * h(i));
      c = 0.5;
      fo = o + 9 + 6 * h(i + 1);
      fd = 8;
      d = o + 45 + 25 * h(i + 4);
    }
    for (let n = 0; o < 3600; n++) {
      Y.push({ o, d, c, fo, fd, n });
      const back = d + 6.5 + 5 * h(i * 7 + n);
      o = back + 14 + 26 * h(i * 5 + n + 60);
      fo = o + 7 + 6 * h(n + i);
      fd = 9;
      c = 0.5;
      d = o + 42 + 34 * h(i * 3 + n + 20);
      Y.at(-1).back = back;
    }
    return Y;
  });
  // her weight on the limb shakes two more loose
  {
    let k = 0;
    for (const t of [C.her + 10.5, C.her + 18.8])
      for (let n = 0; n < 2; n++) {
        const Y = YEARS.map((y, i) => [
          y.findLast((q) => q.o < t - 6),
          i,
        ]).filter(([y]) => y && y.d > t + 2 && y.d < t + 70)[(n * 3 + k++) % 5];
        if (Y) {
          const y = Y[0],
            cut = y.d - (t + 0.1 * n);
          y.d -= cut;
          y.back -= cut;
        }
      }
  }
  const year = (i, t) => {
    const Y = YEARS[i];
    let n = Y.length - 1;
    while (n > 0 && t < Y[n - 1].back) n--;
    return Y[n];
  };
  const lets = (y, i, k) =>
    y.d +
    (y.n == 0 && y.d < F + 12
      ? 0.42 * h(i * 5 + k)
      : [0, 0.9, 1.5, 2.9, 4.2][(k + i) % 5] + 0.4 * h(i * 5 + k + y.n)); // when petal k lets go
  /** how open, how coloured, how far the colour has run */
  const state = (i, t) => {
    const y = year(i, t),
      u = t - y.o,
      Yn = YEARS[i],
      prev = Yn[y.n - 1],
      bud = prev ? ss(prev.back, prev.back + 5.5, t) : 1;
    return {
      y,
      u,
      bud,
      front: 1.45 * ss(y.fo, y.fo + y.fd, t),
      c: y.c + (1 - y.c) * ss(y.fo + y.fd + 4, y.fo + y.fd + 30, t),
      seed: h(i * 3.7 + y.n),
    };
  };

  // ---- one painted petal
  const P = N * 10 + FREE,
    g = new T.InstancedBufferGeometry(),
    pl = new T.PlaneGeometry(1, 2, 7, 4);
  pl.translate(0.5, 0, 0);
  g.index = pl.index;
  g.setAttribute('position', pl.attributes.position);
  g.instanceCount = P;
  const A = {};
  for (const [k, n] of [
    ['m0', 4],
    ['m1', 4],
    ['m2', 4],
    ['a', 4],
    ['b', 4],
    ['k', 4],
  ]) {
    const at = new T.InstancedBufferAttribute(new Float32Array(P * n), n);
    at.setUsage(T.DynamicDrawUsage);
    g.setAttribute(k, at);
    A[k] = at;
  }
  const NOISE =
    'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
  const uni = { sun: { value: new T.Vector3(-0.35, 0.8, 0.5).normalize() } },
    flat = (vs, fs) =>
      new T.ShaderMaterial({
        uniforms: uni,
        side: 2,
        alphaToCoverage: true,
        vertexShader: vs,
        fragmentShader: NOISE + fs,
      });
  // a: length, angle from the axis, curl, wrapped up in the bud. b: seed, colour, how far it has run, wing. k: kind, width, faint, -
  const petals = new T.Mesh(
    g,
    flat(
      `attribute vec4 m0,m1,m2,a,b,k;varying vec2 U;varying vec4 B;varying vec4 K;varying vec3 N;
void main(){U=position.xy;B=b;K=k;if(a.x<=0.){gl_Position=vec4(3.,3.,3.,1.);return;}float u=position.x,s=position.y,q=a.z,f=a.y+q*u,r,z;if(abs(q)<.02){r=u*sin(a.y);z=u*cos(a.y);}else{r=(cos(a.y)-cos(f))/q;z=(sin(f)-sin(a.y))/q;}
 float w=k.x<.5?.15+.85*smoothstep(0.,.64,u):k.x<1.5?pow(max(sin(3.1416*pow(u,.8)),0.),.8):1.-.55*u;w*=k.y*s;
 vec3 n=vec3(-cos(f),0.,sin(f)),o=vec3(r,w,z)+n*(.10*sin(s*2.6+b.x*40.)*u*u+.10*s*s*u)*(1.-b.w)*(k.x<.5?1.:.4);
 float az=clamp(w/max(r,.16),-1.25,1.25)+u*1.1;vec3 c=vec3((r+.02*s)*cos(az),(r+.02*s)*sin(az),z),nc=normalize(vec3(cos(az),sin(az),.1));
 vec3 p=mix(o,c,a.w)*a.x;n=normalize(mix(n,nc,a.w));vec4 l=vec4(p,1.);vec3 W=vec3(dot(m0,l),dot(m1,l),dot(m2,l));N=vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n));gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
      `varying vec2 U;varying vec4 B;varying vec4 K;varying vec3 N;uniform vec3 sun;
void main(){float u=U.x,s=U.y,sd=B.x*57.;vec3 n=normalize(N);if(n.z<0.)n=-n;float l=dot(n,sun)*.5+.5,br=vn(vec2(s*5.+sd,u*1.4+sd)),fi=vn(vec2(s*16.+sd*2.,u*2.6+sd)),b=br*.6+fi*.4,wob=vn(vec2(s*3.+sd,u*4.+sd*3.));vec3 c;float a;
 if(K.x<.5){ // a petal: broad, blunt, a little torn at the end
  float q=max(0.,(u-.70)/.30),lim=sqrt(max(0.,1.-pow(q,3.1)));a=1.-smoothstep(lim-.07,lim,abs(s)+(wob-.5)*.14);a*=1.-smoothstep(.93,.97,u+.07*wob-.03*abs(s));
  float rim=max(smoothstep(.62,.97,abs(s)/max(lim,.05)),smoothstep(.80,.97,u)),vein=smoothstep(.80,1.,sin(s*13.+sd)*.5+.5)*(1.-smoothstep(.30,.85,u));
  vec3 white=vec3(.05+.26*(1.-l)+.30*rim*(.35+.9*b)+.20*vein+.14*smoothstep(.35,.0,u),0.,.05+.10*vein);
  float d=u+(wob-.5)*.42+(b-.5)*.18,in_=1.-smoothstep(B.z-.14,B.z,d),edge=exp(-pow((d-B.z)/.07,2.))*step(.02,B.z);
  float t=.34+.62*b+.55*(1.-l)+.62*rim+.42*vein+.34*smoothstep(.62,.12,u);vec3 lilac=vec3(.17,0.,.40)*t,purple=vec3(.40,.01,.86)*t,ink=B.y<.5?lilac*B.y*2.:mix(lilac,purple,B.y*2.-1.);ink+=smoothstep(.16,.02,u)*vec3(-.02,.10,-.05);
  c=mix(white,max(white*.6,ink),in_)+edge*mix(vec3(.06,0.,.18),vec3(.16,0.,.34),B.y);
  if(B.w>0.){vec3 wing=mix(vec3(.62,0.,.04),vec3(1.25,.05,.7),smoothstep(.70,.90,max(u,abs(s)*.95)))+.10*(b-.5);c=mix(c,wing,smoothstep(0.,1.,B.w*1.5-u*.5));}
  c*=1.-K.z;}
 else if(K.x<1.5){float w=pow(max(sin(3.1416*pow(u,.8)),0.),.8);a=step(.04,w);float v=min(abs(s),abs(abs(s)-.5));c=vec3(.50+.42*(1.-l)+.35*(b-.5)+.45*smoothstep(.07,.0,v),.24,.06);}
 else{a=1.-smoothstep(.80,.98,u+.1*(b-.5));c=vec3(.66+.42*(1.-l)+.4*(b-.5),.16*(1.-u),.30);}
 if(a<.08)discard;gl_FragColor=vec4(max(c,0.)*.5,a);}`,
    ),
  );
  petals.frustumCulled = false;
  // ---- the long hooked stamens, painted in one go on top
  const cg = new T.InstancedBufferGeometry(),
    cp = new T.PlaneGeometry(2, 2);
  cg.index = cp.index;
  cg.setAttribute('position', cp.attributes.position);
  cg.instanceCount = N;
  const CA = {};
  for (const [k, n] of [
    ['m0', 4],
    ['m1', 4],
    ['m2', 4],
    ['b', 4],
  ]) {
    const at = new T.InstancedBufferAttribute(new Float32Array(N * n), n);
    at.setUsage(T.DynamicDrawUsage);
    cg.setAttribute(k, at);
    CA[k] = at;
  }
  const hearts = new T.Mesh(
    cg,
    flat(
      'attribute vec4 m0,m1,m2,b;varying vec2 U;varying vec4 B;void main(){U=position.xy;B=b;if(b.x<=0.){gl_Position=vec4(3.,3.,3.,1.);return;}vec4 l=vec4(position*b.x,1.);l.z+=dot(U,U)*b.x*.22;gl_Position=projectionMatrix*viewMatrix*vec4(dot(m0,l),dot(m1,l),dot(m2,l),1.);}',
      `varying vec2 U;varying vec4 B;void main(){float r=length(U),an=atan(U.y,U.x),a=0.,tip=0.;for(int i=0;i<9;i++){float f=float(i),q=h1(vec2(f,B.y*9.)),th=(f+.55*q)*.698,len=.62+.36*h1(vec2(f+7.,B.y*5.)),k=an-th-(q>.5?1.:-1.)*(.10+.95*smoothstep(.45,1.,r/len)*step(.2,q));k=mod(k+3.1416,6.2832)-3.1416;float d=abs(k)*r;if(r<len){float w=.030+.040*smoothstep(.72,.80,r/len);if(d<w){a=1.;if(r/len>.74)tip=1.;}}}if(r<.13)a=1.;if(a<.5)discard;
 vec3 c=mix(vec3(.55,.02,.62),vec3(.16,.02,.10),B.z);c=mix(c,vec3(.22,.75,.20),tip*.8);if(r<.13)c=mix(vec3(.30,.35,.2),vec3(.5,.1,.8),B.z*.6);gl_FragColor=vec4(c*.5,1.);}`,
    ),
  );
  hearts.frustumCulled = false;
  hearts.renderOrder = 1;
  // ---- snow: bare tile, with a little blue underneath each flake
  const sg = new T.InstancedBufferGeometry(),
    sp = new T.PlaneGeometry(2, 2);
  sg.index = sp.index;
  sg.setAttribute('position', sp.attributes.position);
  sg.instanceCount = FLAKES;
  const SA = new T.InstancedBufferAttribute(new Float32Array(FLAKES * 4), 4);
  SA.setUsage(T.DynamicDrawUsage);
  sg.setAttribute('f', SA);
  const snow = new T.Mesh(
    sg,
    flat(
      'attribute vec4 f;varying vec2 U;varying float S;void main(){U=position.xy;S=f.w;if(f.w<=0.){gl_Position=vec4(3.,3.,3.,1.);return;}S=h1_(f.w);gl_Position=projectionMatrix*viewMatrix*vec4(f.xyz+vec3(position.xy*f.w,0.),1.);}'.replace(
        'S=h1_(f.w)',
        'S=fract(f.w*9173.)',
      ),
      'varying vec2 U;varying float S;void main(){float n=vn(U*2.3+S*40.),r=length(U)+(n-.5)*.42;float a=1.-smoothstep(.72,.90,r);if(a<.1)discard;float low=smoothstep(-.1,-.9,U.y+U.x*.35)*smoothstep(.2,.75,r);gl_FragColor=vec4(vec3(.58*low+.015,0.,.07*low)*.5,a);}',
    ),
  );
  snow.frustumCulled = false;
  snow.renderOrder = 2;
  const mesh = new T.Scene(),
    cold_ = new T.Scene(),
    air_ = new T.Scene();
  mesh.add(petals, hearts);
  cold_.add(snow);
  // the sky turns cold first: one thin wash, laid wet, so that the bare flakes have something to be white against
  const sky = { k: { value: 0 }, x0: { value: X0 } },
    wash = new T.Mesh(
      new T.PlaneGeometry(2.6, 2.9),
      new T.ShaderMaterial({
        uniforms: sky,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        vertexShader:
          'varying vec2 U;uniform float x0;void main(){U=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position.x+x0+.06,position.y+1.25,-3.9,1.);}',
        fragmentShader: `varying vec2 U;uniform float k;${NOISE}void main(){vec2 p=U*vec2(1.,1.);float n=vn(p*vec2(2.2,3.1)+3.)*.6+vn(p*vec2(5.,14.)+9.)*.28+vn(p*vec2(11.,40.))*.12;float e=length(p*vec2(.86,.74)-vec2(.02,.10));float m=smoothstep(1.02,.40,e+(n-.5)*.75)*smoothstep(-1.15,-.45,p.y+(n-.5)*.6);float run=smoothstep(0.,.35,k*1.35-(1.2-p.y)*.32-(n-.5)*.4);gl_FragColor=vec4(vec3(.27*(.55+.9*n),0.,.045)*m*run*.5,0.);}`,
      }),
    );
  wash.frustumCulled = false;
  air_.add(wash);

  // ---- where a flower is now
  const v = new T.Vector3(),
    v2 = new T.Vector3(),
    X = new T.Vector3(),
    Y = new T.Vector3(),
    Z = new T.Vector3(),
    UP = new T.Vector3(0, 1, 0),
    m4 = new T.Matrix4(),
    m5 = new T.Matrix4(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    e1 = new T.Euler(),
    basis = (n, out) => {
      Z.copy(n).normalize();
      X.crossVectors(UP, Z).normalize();
      Y.crossVectors(Z, X);
      return out.setFromRotationMatrix(m5.makeBasis(X, Y, Z));
    };
  function sites(t) {
    for (const s of SITES) {
      const b = limb.bones[s.bone];
      s.pos.copy(s.p).applyMatrix4(b.m).applyMatrix4(group.matrixWorld);
      s.nw.copy(s.n).transformDirection(b.m);
      const w = gust(t - 0.05 * h(s.i)),
        j = t * (7 + 3 * h(s.i + 5)) + s.i;
      s.nw.x += w * 0.34 * sin(j) - 0.25 * w + 0.035 * sin(t * 1.1 + s.i);
      s.nw.y += w * 0.22 * sin(j * 1.3 + 1) + 0.03 * sin(t * 1.43 + s.i * 2);
      const u = t - (year(s.i, t).d - 0.95);
      if (s.kind == 2 && year(s.i, t).n == 0 && u > 0 && u < 0.95) {
        const n = floor(t * 12);
        s.nw.x += (h(n + 3) - 0.5) * 0.34 * ss(0, 0.2, u);
        s.nw.y += (h(n + 77) - 0.5) * 0.34 * ss(0, 0.2, u);
      }
      basis(s.nw, s.q);
    }
  }
  const put = (o, i, m, a, b, k) => {
    const e = m.elements;
    o.m0.array.set([e[0], e[4], e[8], e[12]], i * 4);
    o.m1.array.set([e[1], e[5], e[9], e[13]], i * 4);
    o.m2.array.set([e[2], e[6], e[10], e[14]], i * 4);
    if (a) o.a.array.set(a, i * 4);
    o.b.array.set(b, i * 4);
    if (k) o.k.array.set(k, i * 4);
  };
  const one = new T.Vector3(1, 1, 1),
    zero = [0, 0, 0, 0];

  // ---- the wings a flower turns into, in the butterfly's own shape
  const LEAN = 0.3,
    TILT = new T.Matrix4().makeRotationX(-LEAN),
    wingAt = (role, flap, turn, big) => {
      // role: 0 body, 1 right hind, 2 right fore, 3 left fore, 4 left hind
      const sd = role == 1 || role == 2 ? 1 : -1,
        fore = role == 2 || role == 3;
      let d, n, len, wide;
      if (role == 0) {
        d = [0, -1, 0];
        n = [0, 0, 1];
        len = 0.034;
        wide = 0.1;
      } else {
        const x = fore ? 0.895 : 0.557,
          y = fore ? 0.245 : -0.26;
        d = [sd * x * cos(flap), y, x * sin(flap)];
        n = [-sd * sin(flap), 0, cos(flap)];
        len = 0.075 * (fore ? 0.95 : 0.66);
        wide = fore ? 0.42 : 0.5;
      }
      X.set(...d).normalize();
      Z.set(...n);
      Y.crossVectors(Z, X).normalize();
      Z.crossVectors(X, Y);
      m4.makeBasis(X, Y, Z);
      m4.premultiply(TILT).premultiply(m5.makeRotationY(turn));
      return {
        q: new T.Quaternion().setFromRotationMatrix(m4),
        len: len * big,
        wide,
      };
    };
  const FLAP = (u) =>
    track(
      [
        [0, 0.25],
        [0.3, 0.25],
        [0.6, 1.45, 'in'],
      ],
      u,
    );

  /** a petal while it is still on its flower: its place, and the numbers of its shape */
  function petalOn(s, S, k, t, out) {
    const u = S.u - 0.055 * ((k * 2) % 5),
      e =
        u > 0
          ? track(
              [
                [0, 0],
                [0.5, 0.62, 'in'],
                [0.95, 1.1, 'out'],
                [1.45, 1, 'soft'],
              ],
              u,
            )
          : 0,
      w = gust(t),
      swell = 1 + 0.1 * ss(-0.5, 0, u),
      len =
        COB *
        s.big *
        mix(0.44 * S.bud * swell, 1, clamp(e)) *
        (0.96 + 0.08 * h(k + s.i)),
      old = 0.1 * ss(0.75, 1, S.c),
      fl = w * sin(t * 23 + k * 2 + s.i) * 0.16 * clamp(e);
    q1.setFromAxisAngle(
      v.set(0, 0, 1),
      s.r +
        (k * 2 * PI) / 5 +
        0.1 * (h(k + s.i * 5) - 0.5) * (s.kind == 2 ? 0 : 1),
    );
    out.q.copy(s.q).multiply(q1);
    out.p.copy(s.pos);
    out.a = [
      len,
      mix(80, 57, e) * D + fl,
      mix(-152, 32, e) * D + old + fl,
      clamp(1 - e * 1.5),
    ];
    out.w = mix(0.6, 0.47, clamp(e));
    return out;
  }
  const on = { p: new T.Vector3(), q: new T.Quaternion(), a: null, w: 0 };

  // ---- things in the air. Each knows where it started, where it will land, and how it flutters.
  const falls = [];
  let targets = null,
    home = null;
  const landing = (n, wolf) => {
    const T_ = targets;
    if (wolf && T_) {
      const L_ = T_[wolf];
      return { wolf, v: L_[floor(h(n) * L_.length)] };
    }
    const z = -0.35 - 2.6 * h(n + 31) ** 1.2;
    return { x: -0.62 + 1.3 * h(n + 11) - 0.08 * z, z };
  };
  const where = (T_, t) => {
    if (T_.wolf) {
      const [x, y, z] = home(T_.wolf, T_.v, t);
      return [x, y, z];
    }
    if (T_.nose) return home('nose', 0, t);
    return [X0 + T_.x, ground(T_.z), T_.z];
  };
  const PACK = [
    'father',
    'cub',
    'mother',
    'black',
    'father',
    'cub',
    'mother',
    'grey',
  ];
  function air(o, t, out) {
    const k = t - o.t,
      y0 = o.p[1],
      [x, y, z] = where(o.to, t),
      H = max(0.05, y0 - y),
      fell = o.v * (k - 0.22 * (1 - exp(-k / 0.22))),
      p = clamp(fell / H),
      e = p * p * (3 - 2 * p),
      free = ss(0, 0.12, p) * (1 - ss(0.86, 1, p)),
      a = sin(o.w * k + o.ph) * free;
    out.x = mix(o.p[0], x, e) + o.A * a - 0.1 * (o.g || 0) * sin(p * PI);
    out.y = y0 - fell + 0.25 * o.A * Math.abs(a) * free;
    out.z =
      mix(o.p[2], z, e) + 0.4 * o.A * free * sin(o.w * 0.7 * k + o.ph * 2);
    if (p >= 1) {
      out.x = x;
      out.y = y;
      out.z = z;
    }
    out.k = p;
    out.s = k - (H / o.v + 0.22);
    out.wall = 1.15 + ((out.y - 1.15) * 5.2) / (5.2 - out.z);
    return out;
  }
  const A_ = {},
    LOSE = [];
  function plan() {
    falls.length = 0;
    YEARS.forEach((Y, i) => {
      for (const y of Y) {
        if (y.n == 0 && SITES[i].kind == 2) continue;
        for (let k = 0; k < 5; k++) {
          const n = i * 31 + k * 7 + y.n * 101,
            big = y.d < F + 12;
          falls.push({
            t: lets(y, i, k),
            i,
            k,
            y,
            n,
            v: (big ? 0.72 : 0.5) * (0.85 + 0.35 * h(n)),
            A: 0.05 + 0.05 * h(n + 1),
            w: 4.2 + 2.2 * h(n + 2),
            ph: 6.3 * h(n + 3),
            g: big ? 1 : 0,
            stay: h(n + 4) > 0.8,
            to: null,
            wolf: h(n + 5) > 0.55 ? PACK[floor(h(n + 6) * 8)] : 0,
          });
        }
      }
    });
    for (let j = 0; j < 26; j++)
      falls.push({
        t: F + L.gust + 0.15 + 1.9 * h(j + 400),
        up: 1,
        n: 9000 + j,
        p: [
          X0 + 0.42 + 0.75 * h(j + 410),
          3.72 + 0.2 * h(j + 420),
          -0.2 - 0.6 * h(j + 430),
        ],
        c: h(j + 440),
        v: 0.95 * (0.85 + 0.35 * h(j + 450)),
        A: 0.06 + 0.05 * h(j + 1),
        w: 4.4 + 2.2 * h(j + 2),
        ph: 6.3 * h(j + 3),
        g: 1,
        stay: h(j + 460) > 0.86,
        wolf: h(j + 470) > 0.6 ? PACK[j % 8] : 0,
      });
    // leaves, when she leaves and when she lands
    meta.leaf
      .map((q, j) => j)
      .filter((j) => {
        const p = limb.J[meta.limb + j];
        return p.x > -0.14 && p.x < 0.36;
      })
      .sort((a, b) => h(a) - h(b))
      .slice(0, 5)
      .forEach((j, n) => {
        const t = [
          C.her + 10.52,
          C.her + 10.6,
          C.her + 18.82,
          C.her + 18.9,
          F + L.gust + 0.3,
        ][n];
        LOSE[j] = t;
        falls.push({
          t,
          leaf: j,
          n: 9500 + n,
          v: 0.62,
          A: 0.1,
          w: 3.2 + n * 0.2,
          ph: n,
          stay: true,
          g: n == 4 ? 1 : 0,
        });
      });
    falls.sort((a, b) => a.t - b.t);
  }
  const FL = [];
  for (let j = 0; j < FLAKES; j++) {
    const act = j < 264,
      n = j * 13 + 700,
      late = j - 264;
    FL.push({
      n,
      t: act ? F + L.snow - 0.7 + 8.4 * h(n) ** 1.1 : null,
      late,
      v: 0.4 + 0.16 * h(n + 1),
      A: 0.03 + 0.04 * h(n + 2),
      w: 2.2 + 1.6 * h(n + 3),
      ph: 6.3 * h(n + 4),
      r: 0.0072 + 0.0085 * h(n + 5) ** 2,
      wolf: act && j % 5 < 3 ? PACK[j % 8] : 0,
      from: [
        X0 + 0.02 + 0.72 * h(n + 6) - 0.35 * h(n + 9),
        2.02 + 0.75 * h(n + 7),
        -0.3 - 1.9 * h(n + 8),
      ],
    });
  }
  FL[0] = {
    ...FL[0],
    t: F + L.nose - 2.05,
    v: 0.62,
    A: 0.045,
    w: 2.6,
    ph: 0,
    r: 0.0135,
    nose: 1,
    wolf: 0,
    from: [X0 + 0.16, 1.95, -0.45],
  };
  plan();
  const spinOf = (o, k, q) =>
    q.setFromEuler(
      e1.set(
        1.25 * sin(o.w * k + o.ph + 1.2) - 0.5,
        1.0 * sin(o.w * 0.63 * k + o.ph * 2),
        o.ph + 1.7 * k * (o.n % 2 ? 1 : -1),
      ),
    );

  return {
    mesh,
    cold: cold_,
    air: air_,
    SITES,
    hero,
    others,
    state,
    TURN,
    L,
    /** choose, once, the hairs that the snow will land on. `home(wolf, vertex, t)` says where such a hair is now. */
    choose(list, at) {
      targets = list;
      home = at;
      for (const o of falls) o.to = landing(o.n + 3, o.wolf);
      for (const o of FL)
        o.to = o.nose ? { nose: 1 } : landing(o.n + 3, o.wolf);
    },
    /** how much of a leaf is there: 0 just after it has fallen, and a new one is painted in later */
    leaf: (j, t) =>
      LOSE[j] == null || t < LOSE[j]
        ? 1
        : track(
            [
              [13, 0],
              [13.6, 1.08, 'out'],
              [14, 1],
            ],
            t - LOSE[j],
          ),
    set(t, made, x0) {
      X0 = x0;
      sky.k.value = cold(t);
      wash.visible = sky.k.value > 0;
      sites(t);
      let n = 0;
      for (const s of SITES) {
        const shut = drowse(0.05 + 0.4 * h(s.i + 17), 0.35 + 0.5 * h(s.i + 17)),
          S = state(s.i, t),
          y = S.y,
          grow =
            made > 5
              ? 1
              : ss(
                  0,
                  1,
                  (made - 0.42 - 0.45 * clamp((0.45 - s.p.x) / 1.1)) / 0.12,
                ),
          wing = s.kind == 2 && y.n == 0 ? t - y.d : -9;
        for (let k = 0; k < 5; k++, n++) {
          const off = wing > -9 ? 1e9 : lets(y, s.i, k);
          if (
            t >= off ||
            wing > L.wings - L.turn - 0.02 ||
            (t > y.d + 6 && t < y.back) ||
            !grow ||
            S.bud < 0.03
          ) {
            A.a.array.set(zero, n * 4);
            continue;
          }
          petalOn(s, S, k, t, on);
          let w = 0;
          on.a[0] *= grow;
          if (shut > 0 && wing < 0) {
            const z = shut * (0.8 + 0.16 * h(s.i * 3 + k));
            on.a[1] *= 1 - 0.86 * z;
            on.a[2] *= 1 - 0.55 * z;
            on.a[3] = mix(on.a[3], 0.72, z);
            on.a[0] *= 1 - 0.1 * z;
          }
          if (wing > 0) {
            const g_ = ss(0, 0.42, wing),
              W = wingAt(k, FLAP(wing), 0.15, 1);
            on.q.slerp(W.q, g_);
            on.p.addScaledVector(s.nw, 0.014 * g_);
            on.a = [
              mix(on.a[0], W.len, g_),
              mix(on.a[1], PI / 2, g_),
              on.a[2] * (1 - g_),
              0,
            ];
            on.w = mix(on.w, W.wide, g_);
            w = ss(0.1, 0.5, wing);
          }
          on.p.addScaledVector(s.nw, 0.0006 * ((k * 2) % 5));
          put(
            A,
            n,
            m4.compose(on.p, on.q, one),
            on.a,
            [S.seed + k * 0.17, S.c, S.front, w],
            [0, on.w, 0, 0],
          );
        }
        const e = clamp(S.u / 1.2);
        for (let k = 0; k < 5; k++, n++) {
          q1.setFromAxisAngle(v.set(0, 0, 1), s.r + ((k + 0.5) * 2 * PI) / 5);
          q2.copy(s.q).multiply(q1);
          v2.copy(s.pos).addScaledVector(s.nw, -0.0035);
          const gone = t > y.d + 6 && t < y.back ? 0.75 : 1;
          put(
            A,
            n,
            m4.compose(v2, q2, one),
            [
              0.0185 * s.big * grow * (0.55 + 0.45 * max(S.bud, 0)) * gone,
              mix(82, 100, e) * D,
              mix(-118, -30, e) * D,
              1 - 0.85 * e,
            ],
            [S.seed + k * 0.3, 0, 0, 0],
            [2, 0.42, 0, 0],
          );
        }
        const bloom = clamp((S.u - 0.35) / 0.8),
          left = wing > 0 ? 0 : t > y.d + 5 ? 1 - ss(5.2, 6, t - y.d) : 1;
        v2.copy(s.pos).addScaledVector(s.nw, 0.0045);
        put(CA, s.i, m4.compose(v2, s.q, one), null, [
          0.03 * s.big * bloom * left * grow * (1 - 0.9 * shut),
          S.seed,
          S.front > 0.3 ? S.c : 0,
          0,
        ]);
      }
      // in the air, and on the ground
      let f = 0,
        base = N * 10;
      for (const o of falls) {
        const k = t - o.t;
        if (k < 0) break;
        if (k > 46 || (!o.stay && k > 14) || f >= FREE) continue;
        if (!o.to) continue;
        if (o.leaf != null) {
          const b = limb.bones[meta.limb + o.leaf],
            d = meta.leaf[o.leaf][0];
          if (!o.p || k < 0.09) {
            v.copy(limb.J[meta.limb + o.leaf])
              .applyMatrix4(b.m)
              .applyMatrix4(group.matrixWorld);
            o.p = v.toArray();
            X.set(...d).normalize();
            Z.set(0, 0.35, 1)
              .addScaledVector(X, -X.y * 0.35 - X.z)
              .normalize();
            Y.crossVectors(Z, X);
            o.q0 = new T.Quaternion().setFromRotationMatrix(
              m5.makeBasis(X, Y, Z),
            );
          }
          o.size = meta.leaf[o.leaf][1];
        } else if (!o.up) {
          const s = SITES[o.i],
            S = state(o.i, o.t);
          petalOn(s, S, o.k, o.t, on);
          o.p = on.p.toArray();
          o.q0 = on.q.clone();
          o.a0 = on.a;
          o.c = S.c;
          o.front = S.front;
        }
        const a = air(o, t, A_),
          fade = o.stay ? 0 : ss(1.86, 1.22, a.wall),
          rest = ss(0, 0.1, a.s),
          life = o.stay ? 1 - ss(24, 34, a.s) : 1 - ss(2.5, 6, a.s);
        if (life <= 0) continue;
        spinOf(o, min(k, k - max(0, a.s)), q1);
        if (o.q0) q1.copy(q2.copy(o.q0).slerp(q1, ss(0, 0.35, k)));
        if (rest > 0) {
          e1.set(-PI / 2 + 0.25, 0.1, o.ph);
          q1.slerp(q2.setFromEuler(e1), rest);
        }
        const size =
          (o.size || COB * (o.up ? 0.92 : SITES[o.i].big)) *
          mix(1, 0.27, fade) *
          life *
          ss(-0.02, 0.05, k);
        v.set(a.x, a.y + 0.004 * rest, a.z);
        put(
          A,
          base + f,
          m4.compose(v, q1, one),
          [
            size,
            mix(o.a0 ? o.a0[1] : PI / 2, PI / 2, ss(0, 0.3, k)),
            0.55 * (1 - 0.5 * rest),
            0,
          ],
          [h(o.n + 8), o.c ?? 0, o.front ?? 1.45, 0],
          [
            o.leaf != null ? 1 : 0,
            o.leaf != null ? 0.21 : mix(0.47, 0.5, fade),
            fade * 0.86,
            0,
          ],
        );
        f++;
      }
      for (; f < FREE; f++) A.a.array.set(zero, (base + f) * 4);
      for (const k in A) A[k].needsUpdate = true;
      for (const k in CA) CA[k].needsUpdate = true;
      // snow
      const arr = SA.array;
      FL.forEach((o, j) => {
        let t0 = o.t;
        if (t0 == null) {
          const P_ = 21,
            m = floor((t - F - 22 - o.late * 0.62) / P_);
          if (m < 0) {
            arr[j * 4 + 3] = 0;
            return;
          }
          t0 = F + 22 + o.late * 0.62 + m * P_;
        }
        const k = t - t0;
        if (k < 0 || k > 30) {
          arr[j * 4 + 3] = 0;
          return;
        }
        o.p = o.from;
        const a = air({ ...o, t: t0 }, t, A_),
          long = o.nose ? 1.55 : o.wolf == 'father' ? 9 : o.wolf ? 5.5 : 0.5,
          life = 1 - ss(long, long * 1.5 + 0.3, a.s);
        let r =
          o.r *
          ss(0, 0.5, k) *
          (a.s > 0 && !o.wolf && !o.nose ? 1 - 0.3 * ss(0, 0.2, a.s) : 1) *
          life;
        if (o.wolf == 'cub' && a.s > 0) {
          const s = C.shake + 0.1 + 0.85 * h(o.n + 9),
            q = t - s;
          if (q > 0) {
            const an = 6.3 * h(o.n + 10),
              [x, y, z] = where(o.to, s);
            a.x = x + cos(an) * (0.4 + 0.9 * h(o.n + 12)) * q;
            a.y = max(0.06, y + (0.5 + 0.8 * h(o.n + 11)) * q - 4.9 * q * q);
            a.z = z + sin(an) * 0.4 * q;
            r = o.r * (1 - ss(0.5, 0.8, q));
          }
        }
        arr[j * 4] = a.x;
        arr[j * 4 + 1] = a.y + (a.s > 0 && (o.wolf || o.nose) ? 0.003 : 0);
        arr[j * 4 + 2] = a.z + (a.s > 0 ? 0.012 : 0);
        arr[j * 4 + 3] = r > 0.0008 ? r : 0;
      });
      SA.needsUpdate = true;
    },
  };
}
