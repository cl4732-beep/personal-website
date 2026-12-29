// What the cub leaves behind. Every drop is thrown once, followed through the real room to the thing it hits, and stays there:
// it spreads on wood, runs on glazed tile, soaks into the shirt, and all of it goes home when the cub does.
import * as T from 'three';
import { PAINT } from './actor.js';
import { CUES as C, cub } from './acts.js';
import { PRINTS, V, BR, HEM, body, ball } from './visit.js';
const h = (n) => {
    const q = Math.sin(n * 91.7 + 1.3) * 43758.5453;
    return q - Math.floor(q);
  },
  sin = Math.sin,
  cos = Math.cos,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  S = C.visit,
  G = 9.8;
export const NOISE =
  'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
/** a young wolf's foot: one pad, four toes, two of them ahead of the others */
export const PAW = `float paw(vec2 p){float d=length((p-vec2(0.,-.26))*vec2(1.,1.18+.5*p.y))-.40;d=min(d,length((p-vec2(-.62,.14))*mat2(.95,.31,-.31,.95)*vec2(1.25,1.))-.225);d=min(d,length((p-vec2(.62,.14))*mat2(.95,-.31,.31,.95)*vec2(1.25,1.))-.225);d=min(d,length((p-vec2(-.24,.56))*vec2(1.25,1.))-.24);d=min(d,length((p-vec2(.24,.56))*vec2(1.25,1.))-.24);return d;}`;

// ---- what is thrown, and when (seconds of the page, places from X0)
const THROWN = (() => {
  const L = [],
    add = (t, p, v, r, k) => L.push({ t, p, v, r, k });
  for (let i = 0; i < 100; i++) {
    const r = (n) => h(i * 7 + 1190 + n),
      t = C.dry + 0.05 + 1.0 * r(1),
      a = r(2) * 2 * Math.PI,
      q = 0.7 + 1.5 * r(8) ** 1.6;
    add(
      t,
      () => {
        const s = cub(t);
        return [
          s.x + cos(a) * 0.1,
          s.y + 0.3 + 0.22 * r(3),
          s.z + sin(a) * 0.08,
        ];
      },
      [
        cos(a) * q * (0.5 + 1.1 * r(4)),
        0.5 + 1.5 * r(6),
        sin(a) * q * 0.9 * (0.5 + 1.1 * r(5)),
      ],
      0.006 + 0.011 * r(7) ** 2,
      'shake',
    );
  }
  // it lands on your floor wet through
  for (let i = 0; i < 16; i++) {
    const r = (n) => h(i * 11 + 3000 + n),
      a = (i / 16 + 0.05 * r(1)) * 2 * Math.PI,
      w = 0.55 + 0.5 * r(2);
    add(
      C.floor + 0.02 + 0.05 * r(3),
      () => [-0.1 + cos(a) * 0.13, 0.015, 0.53 + sin(a) * 0.1],
      [cos(a) * w, 0.7 + 0.7 * r(4), sin(a) * w * 0.8],
      0.005 + 0.007 * r(5),
      'land',
    );
  }
  // the sneeze, over the bottom row of books
  for (let i = 0; i < 34; i++) {
    const r = (n) => h(i * 13 + 5000 + n),
      w = 1.5 + 1.6 * r(1),
      a = (r(2) - 0.5) * 1.0,
      e = (r(3) - 0.62) * 0.9;
    add(
      S + V.sneeze + 0.04 + 0.07 * r(4),
      () => [-1.4, 0.33 + 0.03 * r(6), 0.47],
      [-w * 0.5 + a * 0.6, w * e, -w],
      0.0028 + 0.0048 * r(5) ** 2,
      'sneeze',
    );
  }
  // lifted by the scruff, it drips
  for (let i = 0; i < 7; i++) {
    const r = (n) => h(i * 17 + 7000 + n),
      t = S + V.lift + 0.22 + i * 0.13 + 0.08 * r(1);
    add(
      t,
      () => [
        -0.1 + (r(2) - 0.5) * 0.22,
        0.1 + (0.05 * i) / 7,
        0.38 - 0.03 * i + (r(3) - 0.5) * 0.08,
      ],
      [0, 0, 0],
      0.0065 + 0.0035 * r(4),
      'drip',
    );
  }
  return L;
})();
const where = (d, k) => [
  d.p0[0] + d.v[0] * k,
  d.p0[1] + d.v[1] * k - (G / 2) * k * k,
  d.p0[2] + d.v[2] * k,
];

// ---- the ball turns as it rolls, and carries the two paws it was hit with
const ROLL = (() => {
  const dt = 1 / 48,
    n = Math.ceil((V.hit + 3.4 - V.ball) / dt),
    Q = [new T.Quaternion().setFromEuler(new T.Euler(0.5, 0.4, 0))],
    ax = new T.Vector3(),
    q = new T.Quaternion();
  for (let i = 1; i <= n; i++) {
    const a = ball(V.ball + (i - 1) * dt),
      b = ball(V.ball + i * dt),
      dx = b[0] - a[0],
      dz = b[2] - a[2],
      d = Math.hypot(dx, dz);
    Q.push(Q[i - 1].clone());
    if (d > 1e-7)
      Q[i].premultiply(q.setFromAxisAngle(ax.set(dz / d, 0, -dx / d), d / BR));
  }
  return { at: (u) => Q[clamp(Math.round((u - V.ball) / dt), 0, n)], dt, n };
})();
export const spin = ROLL.at;
const PAWS = [
  [-0.7, 0.62, 0.1],
  [-0.52, 0.52, 0.62],
].map((d) =>
  new T.Vector3(...d).normalize().applyQuaternion(
    ROLL.at(V.hit + 0.02)
      .clone()
      .invert(),
  ),
);
const STAMPS = (() => {
  const L = [],
    v = new T.Vector3();
  PAWS.forEach((p, j) => {
    let was = -1,
      up = false;
    for (let u = V.hit + 0.05; u < V.hit + 3.3; u += ROLL.dt) {
      const y = -v.copy(p).applyQuaternion(ROLL.at(u)).y,
        b = ball(u);
      if (y < was && up && was > 0.86 && b[1] < BR + 0.004) {
        const w = Math.asin(clamp(v.z, -1, 1)) * BR;
        L.push({ t: S + u, x: b[0], z: b[2] + w, j, a: ball(u - 0.04), b });
      }
      up = y >= was;
      was = y;
    }
  });
  L.sort((a, b) => a.t - b.t);
  return L;
})();
/** The same foot marks on the ball itself. */
export function markBall(m) {
  const uni = { pw: { value: PAWS }, pk: { value: 0 } };
  m = m.clone();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, { lift: { value: 0.85 } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 oP;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\noP=position;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 oP;uniform vec3 pw[2];uniform float pk;${PAINT}${PAW}${NOISE}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n{vec3 n=normalize(oP);for(int i=0;i<2;i++){float c=dot(n,pw[i]);if(c>.6){vec3 a=normalize(cross(pw[i],vec3(.31,.2,.93))),b=cross(pw[i],a);vec2 p=vec2(dot(n,a),dot(n,b))/.40;float d=paw(p)+(vn(p*7.+float(i)*5.)-.5)*.16;float k=smoothstep(.05,-.05,d)*pk;diffuseColor.rgb=mix(diffuseColor.rgb,paintOf(vec3(.62+.4*vn(p*4.),0.,.10)),k*.92);}}}`,
      );
  };
  m.customProgramCacheKey = () => 'paws';
  return { m, uni };
}

export async function createMarks({ scene, X0, skip = [], shirt }) {
  // ---- follow each drop to what it hits
  const solid = [],
    cast = new T.Raycaster(),
    o = new T.Vector3(),
    d = new T.Vector3(),
    nm = new T.Matrix3(),
    no = new Set(skip);
  let shirtMesh = null;
  const box = new T.Box3(),
    reach = new T.Box3(
      new T.Vector3(X0 - 3.4, -0.5, -0.4),
      new T.Vector3(X0 + 2.2, 1.7, 2.4),
    );
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (!m.isMesh) return;
    for (let q = m; q; q = q.parent) if (no.has(q) || !q.visible) return;
    if (m.geometry?.attributes.free) {
      if (m.material.map) solid.push((shirtMesh = m));
      return;
    }
    const a = m.material;
    if (
      !a ||
      Array.isArray(a) ||
      a.visible === false ||
      a.transparent ||
      (a.isShaderMaterial && !m.geometry.attributes.normal) ||
      !m.geometry.attributes.position
    )
      return;
    box.setFromObject(m);
    if (reach.intersectsBox(box)) solid.push(m);
  });
  const M = [],
    soak = [],
    up = new T.Vector3(0, 1, 0),
    t0 = performance.now(),
    hits = {};
  /** a mark on a surface: where, its two half sides, what kind, how much paint */
  const mark = (t, c, u, v, kind, k, o = {}) =>
    M.push({
      t,
      c,
      u,
      v,
      kind,
      k,
      seed: h(M.length * 3.7) * 9,
      grow: o.grow || 0,
      gloss: o.gloss ?? 1,
      span: o.span || 0.1,
      far: Math.hypot(c.x - X0 + 0.1, c.z - 0.3),
    });
  let since = performance.now();
  for (const s of THROWN) {
    // a hundred little throws: the room gets its turn in between
    if (performance.now() - since > 12) {
      await new Promise((r) => setTimeout(r));
      since = performance.now();
    }
    s.p0 = s.p();
    let end = null,
      near = null;
    const step = 1 / 30;
    for (let k = 0; k < 1.6 && !end; k += step) {
      const a = where(s, k),
        b = where(s, k + step);
      if (s.k != 'land' && k == 0 && a[1] < 0.01) break;
      o.set(X0 + a[0], a[1], a[2]);
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const L = d.length();
      if (L < 1e-6) continue;
      cast.set(o, d.divideScalar(L));
      cast.far = L;
      near = cast.intersectObjects(solid, false).find((q) => q.face);
      if (near) end = k + (step * near.distance) / L;
      else if (b[1] < 0) {
        const f = a[1] / (a[1] - b[1]);
        end = k + step * f;
        near = {
          point: new T.Vector3(
            X0 + a[0] + (b[0] - a[0]) * f,
            0,
            a[2] + (b[2] - a[2]) * f,
          ),
          n: up.clone(),
        };
      }
    }
    s.end = end;
    if (!end) continue;
    const n =
        near.n ||
        near.face.normal
          .clone()
          .applyMatrix3(nm.getNormalMatrix(near.object.matrixWorld))
          .normalize(),
      vel = d.set(s.v[0], s.v[1] - G * end, s.v[2]),
      sp = vel.length();
    if (n.dot(vel) > 0) n.negate();
    const p = near.point,
      r = s.r;
    if (near.object === shirtMesh && shirtMesh) {
      hits.shirt = (hits.shirt || 0) + 1;
      soak.push({ t: s.t + end, p, r: r * 1.5, k: 1 });
      continue;
    }
    // the faster and flatter it comes, the longer the mark
    const vn = Math.abs(vel.dot(n)),
      tan = vel.clone().addScaledVector(n, n.dot(vel) * -1);
    const long = clamp(sp / Math.max(vn, 0.25), 1, 2.1),
      side = Math.abs(n.y) < 0.5,
      tile = side && p.z < 0.03 && p.x > 2.36,
      name = tile ? 'tile' : side ? 'upright' : p.y < 0.02 ? 'floor' : 'top';
    hits[name] = (hits[name] || 0) + 1;
    s.on = name;
    const c = p.clone().addScaledVector(n, tile ? 0.0035 : 0.0022),
      sz = r * (side ? 1.35 : 1.75);
    if (side) {
      const run = (tile ? 5.5 : 1.6) * clamp((r - 0.0055) / 0.008) * r * 1.9,
        V_ = new T.Vector3(0, 1, 0),
        U_ = new T.Vector3().crossVectors(V_, n).normalize();
      const H = sz + run / 2;
      mark(
        s.t + end,
        c.addScaledVector(V_, -run / 2),
        U_.multiplyScalar(sz),
        V_.multiplyScalar(H),
        3,
        1,
        { grow: tile ? 2.6 : 1.2, span: sz / H, gloss: tile ? 1 : 0.6 },
      );
    } else {
      if (tan.lengthSq() < 1e-6) tan.set(1, 0, 0).addScaledVector(n, -n.x);
      tan.normalize();
      const U_ = new T.Vector3().crossVectors(n, tan).normalize();
      mark(
        s.t + end,
        c,
        U_.multiplyScalar(sz),
        tan.clone().multiplyScalar(sz * long),
        1,
        1,
      );
    }
  }
  api_time = performance.now() - t0;
  // ---- feet
  const flat = (x, z, yaw, a, b, y = 0.0036) => {
    const w = (yaw * Math.PI) / 180,
      f = new T.Vector3(cos(w), 0, -sin(w)),
      r = new T.Vector3(sin(w), 0, cos(w));
    return [
      new T.Vector3(X0 + x, y, z),
      r.multiplyScalar(a),
      f.multiplyScalar(b),
    ];
  };
  for (const p of PRINTS) {
    const s = p.hind ? 0.041 : 0.047;
    mark(S + p.t, ...flat(p.x, p.z, p.yaw, s, s * 1.06), 0, p.wet);
  }
  // where it sat, where it skidded, where it lay on its back
  mark(C.floor + 0.05, ...flat(-0.1, 0.455, -90, 0.098, 0.07, 0.003), 2, 0.75);
  mark(
    S + V.snap + 0.28,
    ...flat(-1.6, 0.575, -338, 0.095, 0.075, 0.003),
    2,
    0.5,
  );
  mark(
    S + V.belly - 0.12,
    ...flat(-2.3, 0.74, -20, 0.115, 0.235, 0.003),
    2,
    0.62,
    { grow: 0.3 },
  );
  {
    const b = body(V.skid + 0.5),
      w = (b[2] * Math.PI) / 180;
    for (const [fx, fz, k] of [
      [0.19, -0.07, 0.9],
      [0.17, 0.07, 0.8],
      [-0.15, -0.06, 0.55],
      [-0.15, 0.06, 0.5],
    ])
      mark(
        S + V.skid - 0.02,
        ...flat(
          b[0] + (fx * cos(w) + fz * sin(w)) * 1.25 + 0.085,
          b[1] + (-fx * sin(w) + fz * cos(w)) * 1.25,
          b[2],
          0.024,
          0.125,
          0.0032,
        ),
        4,
        k,
        { grow: 0.42 },
      );
  }
  // the ball prints with the paws it was given, fainter each time round
  STAMPS.forEach((q, i) => {
    const yaw = (-Math.atan2(q.b[2] - q.a[2], q.b[0] - q.a[0]) * 180) / Math.PI;
    mark(
      q.t,
      ...flat(q.x, q.z, yaw + 90 * q.j + 30, 0.036, 0.036),
      0,
      0.85 * 0.74 ** i,
    );
  });
  const n = M.length,
    g = new T.InstancedBufferGeometry(),
    q = new T.PlaneGeometry(2, 2),
    at = (k, f, dyn) => {
      const a = new Float32Array(n * k);
      M.forEach((m, i) => a.set(f(m), i * k));
      const b = new T.InstancedBufferAttribute(a, k);
      if (dyn) b.setUsage(T.DynamicDrawUsage);
      return b;
    };
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('normal', q.attributes.normal);
  g.instanceCount = n;
  g.setAttribute(
    'mc',
    at(3, (m) => m.c.toArray()),
  );
  g.setAttribute(
    'mu',
    at(3, (m) => m.u.toArray()),
  );
  g.setAttribute(
    'mv',
    at(3, (m) => m.v.toArray()),
  );
  g.setAttribute(
    'mk',
    at(4, (m) => [m.kind, m.seed, m.span, m.gloss]),
  );
  const K = at(3, () => [0, 0, 0], true);
  g.setAttribute('mw', K);
  const m = new T.MeshStandardMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    side: 2,
    envMapIntensity: 0.35,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.lift = { value: 0.85 };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 mc,mu,mv,mw;attribute vec4 mk;varying vec2 u;varying vec3 mW;varying vec4 mK;',
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 objectNormal=normalize(cross(mu,mv));',
      )
      .replace(
        '#include <begin_vertex>',
        'u=position.xy;mW=mw;mK=mk;vec3 transformed=mc+mu*u.x*1.12+mv*u.y*1.12;u*=1.12;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 u;varying vec3 mW;varying vec4 mK;${PAINT}${PAW}${NOISE}`,
      )
      .replace(
        '#include <map_fragment>',
        `float n=vn(u*4.+mK.y*7.),d,thick=.62,a=1.;int kind=int(mK.x+.5);
 if(kind==0){d=paw(u)+(n-.5)*.12;}
 else if(kind==1){float th=atan(u.x,u.y);d=length(u*vec2(1.,u.y<0.?1.15:1.))-.66-.13*sin(th*5.+mK.y*3.)*vn(vec2(mK.y,2.))-.10*sin(th*3.+mK.y*5.);vec2 s1=vec2(.55*sin(mK.y*4.),.86);d=min(d,length(u-s1)-.10);}
 else if(kind==2){float br=vn(vec2(u.x*17.+mK.y,u.y*2.6));d=length(u)-.80+(n-.5)*.5;a=smoothstep(.30,.62,br+.16*(1.-length(u)));thick=.40;}
 else if(kind==4){float br=vn(vec2(u.x*6.+mK.y,u.y*1.4)),q=(u.y+1.)*.5;d=max(abs(u.x)-.72+(n-.5)*.4,abs(u.y)-.96);a=smoothstep(.22,.60,br+.25*q)*smoothstep(-1.,-.2,u.y+2.*(mW.z-1.)*-1.*0.+.6);a*=step(1.-q,mW.z);thick=.5;}
 else{float sp=mK.z,y=(u.y-(1.-sp))/sp,L=max(0.,2.*(1.-sp)/sp-.3)*mW.z,q=clamp(-y,0.,L);d=length(vec2(u.x,y*.94))-.60-.07*sin(atan(u.x,y)*3.+mK.y*4.)-.05*sin(atan(u.x,y)*5.+mK.y);if(L>.05){float w=mix(.34,.11,smoothstep(0.,1.6,q))+.02*sin(q*2.3+mK.y*3.);float x=u.x+.07*sin(q*1.1+mK.y*5.);d=min(d,length(vec2(x,y+q))-w);d=min(d,length(vec2(x,(y+L)*.8))-.19);}}
 float in_=smoothstep(.05,-.05,d),rim=smoothstep(-.20,0.,d);a*=in_*mW.x;if(a<.012)discard;
 // while wet it is thick; as it dries the colour gathers at the edge
 diffuseColor=vec4(paintOf(vec3(thick+.22+.34*rim*(1.3-mW.y)+.20*(n-.5)+.12*mW.y,0.,.10)),a);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=mix(.88,.34,mW.y*mK.w);',
      );
  };
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  mesh.visible = false;
  // the bite: what the mouth leaves on the hem
  [
    [-0.022, 0.012, 0.012],
    [0.004, 0.008, 0.015],
    [0.026, 0.014, 0.01],
    [0.008, 0.034, 0.008],
  ].forEach(([x, y, r], i) =>
    soak.push({
      t: S + V.bite + 0.02 + i * 0.45,
      p: { x: X0 + HEM[0] + x, y: HEM[1] + y },
      r,
      k: 0.95,
    }),
  );
  soak.sort((a, b) => a.t - b.t);
  soak.length = Math.min(soak.length, 16);
  /** everything is called home, the farthest first */
  const home = (t, far) =>
    1 - ss(0, 1.5, t - S - V.pull - 4.2 * (1 - clamp(far / 3)));
  return {
    mesh,
    hits,
    solid: solid.length,
    shirtMesh,
    count: n,
    stamps: STAMPS.length,
    soak,
    thrown: THROWN,
    set(t) {
      let any = false;
      M.forEach((m, i) => {
        const a = t - m.t,
          o = i * 3;
        let k =
          a >= 0 && t < C.home + 4
            ? m.k * (1 - 0.42 * ss(3, 13, a)) * home(t, m.far)
            : 0;
        if (m.kind == 2) k *= ss(0, 0.12, a);
        K.array[o] = k > 0.01 ? k : 0;
        K.array[o + 1] = 1 - ss(1.2, 9, a);
        K.array[o + 2] = m.grow
          ? m.kind == 4
            ? clamp(a / m.grow)
            : 1 - (1 - clamp(a / m.grow)) ** 3
          : 1;
        any ||= k > 0.01;
      });
      mesh.visible = any;
      K.needsUpdate = true;
      if (shirt)
        shirt.value.forEach((v, i) => {
          const s = soak[i],
            a = s ? t - s.t : -1;
          v.set(
            s ? s.p.x : 0,
            s ? s.p.y : 0,
            s ? s.r * (1 + 0.5 * (1 - Math.exp(-Math.max(a, 0) * 1.6))) : 1,
            a >= 0 && t < C.home + 4
              ? s.k * (1 - 0.1 * ss(3, 13, a)) * home(t, 0.8)
              : 0,
          );
        });
    },
  };
}
let api_time = 0;
export const traced = () => api_time;
/** Drops still in the air: [x, y, z, size], or nothing. */
export function flying(t, X0, put) {
  THROWN.forEach((s, i) => {
    const k = t - s.t;
    if (k < 0 || !s.end || k > s.end) return put(i, 0, 0, 0, 0);
    const p = where(s, k);
    put(i, X0 + p[0], p[1], Math.max(p[2], 0.02), s.r * 0.95);
  });
}
export const DROPS = THROWN.length;
