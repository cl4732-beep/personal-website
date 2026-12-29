// The small things around the cub: its shadow on the snow, a butterfly, and what flies off when it shakes.
import * as T from 'three';
import { PAINT } from './actor.js';
import { CUES as C, at as when } from './acts.js';
import { track } from './rig.js';
import { PANE, V, body, STEPS } from './visit.js';
import { cub as cubAt } from './acts.js';
import { PAW, flying, DROPS } from './marks.js';
const h = (n) => {
    const q = Math.sin(n * 91.7 + 1.3) * 43758.5453;
    return q - Math.floor(q);
  },
  sin = Math.sin,
  cos = Math.cos,
  ss = (a, b, t) => {
    t = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
/** paint in the wall, a body in the room: `f` is GLSL that leaves pigment in `c` and coverage in `a` */
function pair(geo, v, f, uni, opt = {}) {
  const wall = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { ...uni, side0: { value: -1 } },
      side: 2,
      transparent: !!opt.wash,
      depthTest: !opt.wash,
      depthWrite: !opt.wash,
      blending: opt.wash ? T.CustomBlending : T.NormalBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      alphaToCoverage: !opt.wash,
      vertexShader: `varying vec2 u;varying vec3 W;varying float K;uniform float t;${v}void main(){u=uv;K=0.;vec3 p=place(position);vec4 w=vec4(p,1.);W=p;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 u;varying vec3 W;varying float K;uniform float t,side0;void main(){vec3 c=vec3(0.);float a=0.;${f}if(W.z*side0<0.||a<.05&&${opt.wash ? 'false' : 'true'})discard;gl_FragColor=vec4(c*.5,${opt.wash ? '0.' : 'a'});}`,
    }),
  );
  const m = new T.MeshStandardMaterial({
    side: 2,
    roughness: 0.7,
    alphaToCoverage: true,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 u;varying vec3 W;varying float K;uniform float t;${v}`,
      )
      .replace(
        '#include <begin_vertex>',
        'u=uv;K=0.;vec3 transformed=position;',
      )
      .replace(
        '#include <project_vertex>',
        'vec3 qW=place(position);W=qW;vec4 mvPosition=viewMatrix*vec4(qW,1.);gl_Position=projectionMatrix*mvPosition;',
      )
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(qW,1.);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 u;varying vec3 W;varying float K;uniform float t;${PAINT}`,
      )
      .replace(
        '#include <map_fragment>',
        `vec3 c=vec3(0.);float a=0.;${f}if(W.z<0.||a<.05)discard;diffuseColor=vec4(vec3(1.04,1.08,1.14)*paintOf(c),a);`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(.1,.35,1.,0.)).xyz);vec3 nonPerturbedNormal=normal;',
      );
  };
  const room = new T.Mesh(geo, m);
  room.receiveShadow = true;
  m.customProgramCacheKey = () => f.length + '-' + v.length;
  wall.frustumCulled = room.frustumCulled = false;
  return { wall, room };
}
const NOISE =
  'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';

export function createShade() {
  // a few wet strokes of blue under the cub: the only thing that says "ground"
  const uni = {
      t: { value: 0 },
      at: { value: new T.Vector4() },
      size: { value: new T.Vector2(1, 1) },
      k: { value: 1 },
    },
    g = new T.PlaneGeometry(2, 2),
    m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: uni,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        vertexShader:
          'uniform vec4 at;uniform vec2 size;varying vec2 u;void main(){u=position.xy;vec3 p=vec3(at.x+(position.x*.44+.10-position.y*.03)*size.x,at.y,at.z+(position.y*.46-.05)*size.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
        fragmentShader: `varying vec2 u;uniform float k;${NOISE}void main(){float r=length(u*vec2(1.,1.05)-vec2(.12*u.y,0.)),n=vn(vec2(u.x*3.+7.,u.y*17.)),m=smoothstep(1.,.30,r+(n-.5)*.75);gl_FragColor=vec4(vec3(.62,.0,.10)*.5*m*(.7+.5*n)*k,0.);}`,
      }),
    );
  m.frustumCulled = false;
  return { m, uni };
}

// the shoulder seam of the number 9, measured on the cloth itself (its highest point there), and half a body's thickness
const PERCH = [-0.462, 0.872 + 0.007, 0.366],
  TROPHY = [-0.835, 1.64, 0.08],
  S0 = C.visit + 11.32;
/** the top of the right-hand pine, where it waits for the snow to stop */
export const PINE = [0.699, 1.8, -0.7];
/** A blue morpho: blue above, brown beneath, so that in flight it flashes and vanishes. */
export function createFly() {
  const uni = {
      t: { value: 0 },
      p: { value: new T.Vector3() },
      flap: { value: 0 },
      turn: { value: 0 },
      big: { value: 1 },
      lean: { value: 0.9 },
      show: { value: 1 },
    },
    g = new T.PlaneGeometry(2, 1, 8, 1);
  const two = pair(
    g,
    `uniform vec3 p;uniform float flap,turn,big,lean;vec3 place(vec3 q){float s=sign(q.x),a=abs(q.x);vec3 w=vec3(q.x*cos(flap),q.y+.05*a,a*sin(flap));K=s;float c=cos(turn),d=sin(turn);w.yz=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*w.yz;w.xz=mat2(c,-d,d,c)*w.xz;return p+w*.075*big;}`,
    `vec2 q=vec2(abs(u.x*2.-1.),u.y*2.-1.);float an=atan(q.y,q.x),r=length(q*vec2(1.,1.));float w=an>-.12?.98*(.62+.38*cos((an-.42)*1.9)):.80*(.60+.40*cos((an+.80)*2.4));w=max(w,.10);float d=r/w;a=smoothstep(1.02,.94,d);if(q.x<.055&&abs(q.y)<.42)a=1.;float vein=.12*sin(an*22.);bool top=gl_FrontFacing;
     c=top?mix(vec3(.62,.0,.04),vec3(1.25,.05,.7),smoothstep(.66,.88,d))+vein*vec3(1.,0.,.3):mix(vec3(.10,.55,.42),vec3(.35,.5,.8),smoothstep(.6,.95,d))+vein*.7;if(top&&d>.84&&d<.94&&sin(an*14.)>.6)c=vec3(.05,0.,0.);if(q.x<.055&&abs(q.y)<.42)c=vec3(1.1,.1,.9);`,
    uni,
  );
  // it has a shadow too, or it would seem to float
  two.room.castShadow = true;
  two.room.customDepthMaterial = new T.ShaderMaterial({
    uniforms: uni,
    side: 2,
    vertexShader:
      'varying vec2 u;varying float K;uniform float t;uniform vec3 p;uniform float flap,turn,big,lean;vec3 place(vec3 q){float s=sign(q.x),a=abs(q.x);vec3 w=vec3(q.x*cos(flap),q.y+.05*a,a*sin(flap));float c=cos(turn),d=sin(turn);w.yz=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*w.yz;w.xz=mat2(c,-d,d,c)*w.xz;return p+w*.075*big;}void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(place(position),1.);}',
    fragmentShader:
      '#include <packing>\nvarying vec2 u;void main(){vec2 q=vec2(abs(u.x*2.-1.),u.y*2.-1.);float an=atan(q.y,q.x),w=an>-.12?.98*(.62+.38*cos((an-.42)*1.9)):.80*(.60+.40*cos((an+.80)*2.4));if(length(q)>max(w,.10))discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',
  });
  // where it goes: x, y, z from the cub's own mark
  const own = (K) => K.map(([t, ...r]) => [when(t), ...r]); // these are on the cub's own clock
  const X = [
      ...own([
        [7.45, PINE[0]],
        [7.95, 0.42],
        [8.35, -0.02],
        [8.95, -0.42, 'soft'],
        [9.4, -0.24],
        [9.9, -0.36],
        [10.6, -0.16],
        [11.2, -0.3],
        [11.9, 0.34],
        [12.7, 1.02],
        [13.4, 0.92],
        [14.2, 0.22],
        [14.78, -0.06],
        [15.5, 0.1],
        [16.3, -0.05],
        [17.4, -0.45],
        [18.2, PERCH[0]],
      ]),
      [S0, PERCH[0]],
      [S0 + 0.5, -0.3, 'out'],
      [S0 + 1.6, -0.95],
      [S0 + 2.9, TROPHY[0]],
    ],
    Y = [
      ...own([
        [7.45, PINE[1]],
        [7.75, 1.86],
        [8.35, 1.16],
        [8.95, 0.66, 'soft'],
        [9.4, 0.4],
        [9.9, 0.52],
        [10.6, 0.3],
        [11.2, 0.44],
        [11.9, 0.62],
        [12.7, 0.52],
        [13.4, 0.6],
        [14.2, 0.52],
        [14.78, 0.56],
        [15.5, 0.82],
        [16.3, 0.98],
        [17.4, 1.0],
        [18.2, PERCH[1]],
      ]),
      [S0, PERCH[1]],
      [S0 + 0.5, 1.12, 'out'],
      [S0 + 1.6, 1.42],
      [S0 + 2.9, TROPHY[1]],
    ],
    Z = [
      ...own([
        [7.45, PINE[2]],
        [8.95, -0.42],
        [10.6, -0.24],
        [11.2, -0.6],
        [12.7, -3.0],
        [13.4, -2.7],
        [14.2, -0.9],
        [14.78, 0.02, 'line'],
        [15.5, 0.34, 'out'],
        [16.3, 0.42],
        [17.4, 0.36],
        [18.2, PERCH[2]],
      ]),
      [S0, PERCH[2]],
      [S0 + 0.5, 0.5, 'out'],
      [S0 + 1.6, 0.42],
      [S0 + 2.9, TROPHY[2]],
    ];
  const LEAVE = when(7.45),
    IN = when(14.95),
    OUT = when(14.6),
    sat = when(18),
    sat2 = when(18.3);
  /** `before(t)`: where it is while it still belongs to the tree: { p, flap, turn, still, big } */
  return {
    ...two,
    uni,
    before: null,
    pose(t, b) {
      const w = 1 - b.still,
        z = b.flap ?? sin(t * 2 * Math.PI * 5.1) * 0.95 + 0.35;
      uni.big.value = b.big;
      uni.lean.value = b.lean ?? 0.9;
      uni.p.value.set(
        b.p[0] + w * 0.014 * sin(t * 13),
        b.p[1] +
          w * (0.018 * sin(t * 2 * Math.PI * 5.1 + 1.2) + 0.01 * sin(t * 7)),
        b.p[2],
      );
      uni.flap.value = z;
      uni.turn.value = b.turn;
    },
    set(t, X0) {
      const b = t < LEAVE ? this.before?.(t) : null;
      two.wall.visible = t < LEAVE ? !!b : t < IN;
      two.room.visible = t > OUT;
      if (t < LEAVE && !b) return;
      if (b) return this.pose(t, b);
      uni.big.value = 1;
      uni.lean.value = 0.9;
      const still =
          ss(sat, sat2, t) * (1 - ss(S0 - 0.1, S0, t)) +
          ss(S0 + 2.8, S0 + 3.0, t),
        beat =
          still < 0.5
            ? sin(t * 2 * Math.PI * 5.1) * 0.95 + 0.35
            : 0.55 + 0.75 * Math.max(0, sin(t * 1.3)) ** 3,
        wob = 1 - still;
      uni.p.value.set(
        X0 + track(X, t) + wob * 0.018 * sin(t * 13),
        track(Y, t) +
          wob * (0.022 * sin(t * 2 * Math.PI * 5.1 + 1.2) + 0.012 * sin(t * 7)),
        track(Z, t),
      );
      uni.flap.value = beat;
      uni.turn.value = still > 0.5 ? 0.5 : 0.7 * sin(t * 2.1) - 0.3;
    },
    at: (t) => [track(X, t), track(Y, t), track(Z, t)],
  };
}

/** Breath in the cold: a pale curl that leaves the nose, opens and is gone. */
export function createBreath() {
  const uni = {
      at: { value: new T.Vector4() },
      age: { value: 0 },
      k: { value: 0 },
      seed: { value: 0 },
    },
    m = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: uni,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        vertexShader:
          'uniform vec4 at;varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(position.xy*at.w,0.),1.);}',
        fragmentShader: `varying vec2 u;uniform float age,k,seed;${NOISE}void main(){float r=length(u),an=atan(u.y,u.x);vec2 q=vec2(an*1.3+r*3.-age*1.6,r*3.4-age*1.2)+seed;float n=vn(q)*.6+vn(q*2.3)*.4,m=smoothstep(1.,.35,r+(n-.5)*1.1)*(.35+.65*smoothstep(.35,.62,n));gl_FragColor=vec4(vec3(.30,.0,.09)*m*k*.5,m*k*.55);}`,
      }),
    );
  m.frustumCulled = false;
  m.visible = false;
  return {
    m,
    uni,
    set(t, from, dir, beat, size) {
      const n = Math.floor(t / beat),
        a = (t / beat - n) * beat,
        on = a < 1.7;
      m.visible = on;
      if (!on) return;
      const g = 1 - Math.exp(-a * 1.7);
      uni.at.value.set(
        from.x + dir * (0.03 + 0.16 * g) * size,
        from.y + (0.05 * a + 0.04 * g - 0.02) * size,
        from.z + 0.1,
        (0.035 + 0.13 * g) * size,
      );
      uni.age.value = a;
      uni.k.value = ss(0, 0.18, a) * (1 - ss(0.35, 1.7, a));
      uni.seed.value = (n % 17) * 3.1;
    },
  };
}

/** Snow kicked up in the wall; paint shaken off in the room. Each fleck knows its own whole flight. */
export function createFlecks() {
  const N = 170 + DROPS,
    A = new Float32Array(N * 4),
    g = new T.InstancedBufferGeometry(),
    q = new T.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('normal', q.attributes.normal);
  g.instanceCount = N;
  const at = new T.InstancedBufferAttribute(A, 4);
  at.setUsage(T.DynamicDrawUsage);
  g.setAttribute('f', at);
  const uni = { t: { value: 0 } },
    two = pair(
      g,
      'attribute vec4 f;vec3 place(vec3 q){float s=abs(f.w);K=f.w;bool flat_=f.z>0.&&f.y<.012;return f.xyz+(flat_?vec3(q.x*1.5,.002,q.y*1.2)*s:vec3(q.x,q.y*1.4,0.)*s);}',
      'float r=length((u-.5)*2.);a=smoothstep(1.,.75,r);c=W.z<0.?vec3(.26,.0,.03):vec3(.95,.0,.18);if(abs(K)<1e-5)a=0.;',
      uni,
    );
  const S = [];
  for (let i = 0; i < 170; i++) {
    const r = (k) => h(i * 7 + k);
    if (i < 60)
      S.push({ k: 'shake', t: C.shake + 0.15 + 1.0 * r(1), d: 0.55, i });
    else
      S.push({
        k: 'run',
        t: C.go + 0.1 + (C.bonk - C.go - 0.15) * r(1),
        d: 0.42,
        i,
      });
  }
  return {
    ...two,
    uni,
    set(t, X0, actor) {
      two.wall.visible = t > C.shake && t < C.up;
      let air = false;
      flying(t, X0, (i, x, y, z, s) => {
        A.set([x, y, z, s], (170 + i) * 4);
        air ||= s > 0;
      });
      at.needsUpdate = true;
      two.room.visible = air;
      if (!two.wall.visible && !two.room.visible) return;
      S.forEach((s, j) => {
        const k = t - s.t,
          r = (n) => h(s.i * 7 + n),
          o = j * 4;
        if (k < 0 || k > s.d) {
          A[o + 3] = 0;
          return;
        }
        s.p ??= actor(s.t);
        const [x, y, z] = s.p,
          an = r(2) * 2 * Math.PI;
        if (s.k == 'run') {
          A[o] = X0 + x + (r(3) - 0.5) * 0.22 + (r(4) - 0.5) * 0.5 * k;
          A[o + 1] = Math.max(
            y + 0.01,
            y + 0.02 + (0.5 + 0.7 * r(5)) * k - 3.4 * k * k,
          );
          A[o + 2] = z - 0.06 + (r(6) - 0.5) * 0.25;
          A[o + 3] = -(0.01 + 0.018 * r(7)) * (1 - (k / s.d) * 0.6);
        } else {
          const v = 0.8,
            px = x + cos(an) * 0.1,
            py = y + 0.3 + 0.22 * r(3),
            pz = z + sin(an) * 0.08,
            vy = 0.5 + 0.9 * r(6),
            Y = py + vy * k - 4.9 * k * k;
          A[o] = X0 + px + cos(an) * v * (0.4 + r(4)) * k;
          A[o + 1] = Math.max(Y, 0.004);
          A[o + 2] = Math.min(pz + sin(an) * v * 0.7 * (0.4 + r(5)) * k, -0.05);
          A[o + 3] = (0.006 + 0.011 * r(7) ** 2) * (Y < y ? 0 : 1);
        }
      });
      at.needsUpdate = true;
    },
  };
}

// ---- what it leaves in the room
/** Snow remembers for a while: small blue hollows where a paw went in, filling slowly. */
export function createTracks() {
  const L = STEPS.map(([t, ...r]) => [t + C.visit, ...r]);
  for (let t = C.go + 0.15, i = 0; t < C.bonk - 0.1; t += 0.085, i++) {
    const a = cubAt(t),
      w = (a.yaw * Math.PI) / 180,
      s = i % 2 ? 0.06 : -0.06,
      f = i % 4 < 2 ? 0.1 : -0.14;
    L.push([
      t,
      a.x + f * cos(w) + s * sin(w),
      0.07,
      a.z - f * sin(w) + s * cos(w),
      a.yaw,
      0.04,
    ]);
  }
  const n = L.length,
    F = new Float32Array(n * 4),
    K = new Float32Array(n * 3),
    g = new T.InstancedBufferGeometry(),
    q = new T.PlaneGeometry(2, 2);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.instanceCount = n;
  L.forEach((s, i) => {
    F.set([s[1], s[2], s[3], (s[4] * Math.PI) / 180], i * 4);
    K[i * 3 + 1] = s[5];
    K[i * 3 + 2] = h(i * 3.1);
  });
  g.setAttribute('f', new T.InstancedBufferAttribute(F, 4));
  const at = new T.InstancedBufferAttribute(K, 3);
  at.setUsage(T.DynamicDrawUsage);
  g.setAttribute('k', at);
  const uni = { x0: { value: 0 } },
    m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: uni,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: 2,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        vertexShader:
          'attribute vec4 f;attribute vec3 k;uniform float x0;varying vec2 u;varying vec3 q;void main(){u=position.xy;q=k;float c=cos(f.w),s=sin(f.w);vec2 l=vec2(u.y*1.25,u.x)*k.y;vec3 p=vec3(x0+f.x+l.x*c+l.y*s,f.y,f.z-l.x*s+l.y*c);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
        fragmentShader: `varying vec2 u;varying vec3 q;${NOISE}void main(){float n=vn(u*3.+q.z*17.),r=length(u*vec2(1.12,1.))+(n-.5)*.35,m=smoothstep(.92,.45,r),lip=smoothstep(.2,1.,-u.y+u.x*.4);gl_FragColor=vec4(vec3(.62,0.,.10)*.5*m*(.55+.45*lip+.35*(n-.5))*q.x,0.);}`,
      }),
    );
  m.frustumCulled = false;
  m.visible = false;
  return {
    m,
    set(t, X0) {
      uni.x0.value = X0;
      let any = false;
      L.forEach((s, i) => {
        const a = t - s[0],
          k = a >= 0 ? 1 - ss(9, 24, a) : 0;
        K[i * 3] = k;
        any ||= k > 0;
      });
      m.visible = any;
      at.needsUpdate = true;
    },
  };
}
/** The visitor's side of the glass: two wet paws and a patch of breath. */
export function createPane() {
  let paws, nose, api;
  const uni = {
      k: { value: new T.Vector3() },
      a: { value: new T.Vector4() },
      b: { value: new T.Vector2() },
      age: { value: 0 },
      nk: { value: 0 },
      day: { value: 1 },
      lift: { value: 0.85 },
    },
    m = new T.Mesh(
      new T.PlaneGeometry(1.1, 1.1),
      new T.ShaderMaterial({
        uniforms: uni,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader:
          'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xy;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec2 w;uniform vec3 k;uniform vec4 a;uniform vec2 b;uniform float age,nk,day;${PAINT}${PAW}${NOISE}
void main(){vec4 o=vec4(0.);float R=.046;vec2 p=(w-a.xy)/R,q=(w-a.zw)/R;float n=vn(w*170.);float d1=paw(p)+(n-.5)*.16,d2=paw(q)+(vn(w*150.+9.)-.5)*.16;float sl=.9*smoothstep(4.05,4.5,age);if(sl>.01){float w1=abs(p.x+.05*sin(p.y*3.))-.42,w2=abs(q.x+.05*sin(q.y*3.+2.))-.42;float br=step(.42,vn(vec2(w.x*620.,w.y*40.)));if(p.y<-.2&&p.y>-.2-sl*1.6&&br>.5)d1=min(d1,w1);if(q.y<-.2&&q.y>-.2-sl*1.6&&br>.5)d2=min(d2,w2);}float s1=smoothstep(.05,-.06,d1)*k.x,s2=smoothstep(.05,-.06,d2)*k.y,s=max(s1,s2),rim=max(smoothstep(-.18,0.,d1)*s1,smoothstep(-.18,0.,d2)*s2);
 vec3 blue=paintOf(vec3(.55+.45*rim+.3*n,0.,.12));o=vec4(blue,s*(.50+.35*rim));vec2 f=(w-b+vec2(0.,.038))*vec2(1.,1.25);float r=length(f)/.088,c=vn(w*26.)*.6+vn(w*70.)*.4,h=smoothstep(1.05,.25,r+(c-.5)*.35)*k.z;o.rgb=mix(o.rgb,vec3(.93,.95,.97),h*(1.-o.a)/(max(o.a+h*(1.-o.a),1e-3)));o.a=o.a+h*.58*(1.-o.a);{vec2 z=(w-b)/vec2(.0125,.0095);float e=length(z*vec2(1.,1.+.25*z.y))-.85+(n-.5)*.25,ns=smoothstep(.10,-.10,e)*nk*(1.-.85*smoothstep(.25,.0,length((z-vec2(sign(z.x)*.42,-.1))*vec2(1.,.8))-.10));o=mix(o,vec4(paintOf(vec3(.9,0.,.2)),1.),ns*.85);}if(o.a<.004)discard;gl_FragColor=vec4(o.rgb*day,o.a);}`,
      }),
    );
  m.renderOrder = 9;
  m.frustumCulled = false;
  m.visible = false;
  return (api = {
    m,
    uni,
    set(u, X0) {
      const on = u > V.glass && u < V.glass + 11;
      m.visible = on;
      if (!on) {
        paws = null;
        return;
      }
      if (!paws) {
        const p = api.touch();
        paws = [p[0], p[1]];
        nose = p[2];
      }
      m.position.set(X0 + body(24)[0], 0.62, PANE);
      uni.a.value.set(X0 + paws[0][0], paws[0][1], X0 + paws[1][0], paws[1][1]);
      uni.b.value.set(X0 + nose[0], nose[1]);
      const gone = 1 - ss(V.drop + 1.2, V.drop + 5, u);
      uni.k.value.set(
        ss(V.glass + 0.3, V.glass + 0.36, u) * gone,
        ss(V.glass + 0.44, V.glass + 0.5, u) * gone,
        0.9 *
          ss(V.nose + 0.35, V.nose + 0.75, u) *
          (0.72 + 0.28 * sin(u * 3.3)) *
          (1 - ss(V.drop - 0.5, V.drop + 1.0, u)),
      );
      uni.age.value = u - V.glass;
      uni.nk.value = ss(V.nose + 0.42, V.nose + 0.5, u) * gone;
    },
  });
}
