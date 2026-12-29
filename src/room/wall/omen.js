// What the dragon does, and when. For most of a visit he is weather. Then somebody paints his eye.
// Seconds are counted from the moment the eye is dotted; before that the clock is negative.
import * as T from 'three';
import { track } from './rig.js';
import { rest, drowse } from './night.js';
import { LEN, HEAD, createDragon } from './dragon.js';
const { sin, cos, PI, min, max, floor, hypot, exp } = Math,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k,
  h = (n) => {
    const q = sin(n * 127.1 + 9.1) * 43758.5453;
    return q - floor(q);
  };
/** ripple: the ink lands; see: the pupil finds you; blink; gather: the cloud pulls itself together; snort; go; sky: out in the window; howl: the cubs; back: he has begun to be weather again */
export const O = {
  see: 1.1,
  blink: 1.55,
  gather: 1.9,
  whole: 4.1,
  snort: 4.3,
  go: 4.9,
  sky: 11.4,
  far: 19.4,
  howl: 20.6,
  calm: 27,
  back: 34,
  cloud: 52,
};
export const EYE = { r: 0.02 };
const WIN = { x: -1.42, y: 1.81, w: 0.81, h: 0.71 },
  V = 1.5,
  SMALL = 0.69,
  BIG = 1.06;

/** a smooth way through points, measured in metres */
function way(P) {
  const L = [[P[0][0], P[0][1], 0]];
  for (let i = 0; i < P.length - 1; i++) {
    const p = (j) => P[clamp(j, 0, P.length - 1)],
      [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    for (let k = 1; k <= 24; k++) {
      const f = k / 24,
        g = (j) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * f +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3),
        x = g(0),
        y = g(1),
        q = L.at(-1);
      L.push([x, y, q[2] + hypot(x - q[0], y - q[1])]);
    }
  }
  const n = L.length,
    at = (d) => {
      if (d <= 0) return [L[0][0] + d, L[0][1], 1, 0];
      let a = 0,
        b = n - 1;
      if (d >= L[b][2]) {
        const q = L[b],
          r = L[b - 1],
          e = q[2] - r[2],
          tx = (q[0] - r[0]) / e,
          ty = (q[1] - r[1]) / e;
        return [q[0] + tx * (d - q[2]), q[1] + ty * (d - q[2]), tx, ty];
      }
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (L[m][2] > d) b = m;
        else a = m;
      }
      const p = L[a],
        q = L[b],
        e = q[2] - p[2],
        k = (d - p[2]) / e,
        A = L[max(a - 2, 0)],
        B = L[min(b + 2, n - 1)],
        z = B[2] - A[2];
      return [
        mix(p[0], q[0], k),
        mix(p[1], q[1], k),
        (B[0] - A[0]) / z,
        (B[1] - A[1]) / z,
      ];
    };
  return {
    at,
    L,
    len: L[n - 1][2],
    near: (x, y) =>
      L.reduce(
        (m, q) => {
          const d = hypot(q[0] - x, q[1] - y);
          return d < m[0] ? [d, q[2]] : m;
        },
        [9, 0],
      ),
  };
}
const REST = [
  [-0.62, 2.7],
  [-0.4, 2.66],
  [-0.2, 2.7],
  [-0.01, 2.83],
  [0.22, 2.58],
  [0.46, 2.835],
  [0.7, 2.585],
  [0.89, 2.7],
  [1.04, 2.645],
];
const ROUTE = [
  ...REST,
  [1.4, 2.59],
  [1.8, 2.63],
  [2.2, 2.6],
  [2.58, 2.73],
  [2.86, 2.66],
  [2.93, 2.4],
  [2.8, 2.15],
  [2.52, 2.02],
  [2.3, 1.86],
  [2.22, 1.62],
  [2.08, 1.36],
  [1.78, 1.19],
  [1.3, 1.23],
  [0.8, 1.14],
  [0.3, 1.23],
  [-0.15, 1.15],
  [-0.62, 1.24],
  [-1.4, 1.22],
  [-2.4, 1.24],
];
const SKY = [
  [0.3, 1.9],
  [-0.45, 2.04],
  [-0.82, 2.2],
  [-1.18, 2.31],
  [-1.54, 2.22],
  [-1.84, 2.09],
  [-2.02, 2.2],
  [-1.9, 2.37],
  [-1.68, 2.36],
  [-1.54, 2.25],
  [-1.42, 2.16],
  [-1.34, 2.13],
];

export function createOmen() {
  const D = createDragon(),
    road = way(ROUTE),
    sky = way(SKY),
    home = road.near(1.04, 2.645)[1],
    group = D.group;
  // ---- the cloud: wide wet strokes lying along him, that he later breathes in
  const N = 210,
    st = [];
  {
    let k = 0;
    const r = () => h(k++ * 1.37);
    for (let i = 0; i < N; i++) {
      const kind = i >= 150 ? 3 : i < 84 ? 0 : i < 120 ? 1 : 2,
        s = i % 6 == 0 ? -0.02 - 0.2 * r() : r() * 0.98,
        lump = 0.55 + 0.45 * sin(s * 21 + 0.6),
        o =
          kind == 0
            ? (r() - 0.45) * 0.2
            : kind == 1
              ? -0.035 - 0.075 * r()
              : (0.045 + 0.055 * lump) * (r() < 0.8 ? 1 : -0.6),
        taper = 1 - 0.55 * ss(0.6, 1, s);
      st.push({
        s,
        o: o * taper,
        len:
          (kind == 0
            ? 0.16 + 0.22 * r()
            : kind == 1
              ? 0.12 + 0.16 * r()
              : 0.05 + 0.07 * r()) * taper,
        w:
          (kind == 0
            ? 0.026 + 0.022 * r()
            : kind == 1
              ? 0.012 + 0.01 * r()
              : 0.0042 + 0.003 * r()) * taper,
        bend: kind == 2 ? 0.02 + 0.022 * r() : (r() - 0.35) * 0.03,
        a:
          kind == 0
            ? 0.045 + 0.055 * r()
            : kind == 1
              ? 0.09 + 0.1 * r()
              : 0.26 + 0.22 * r(),
        seed: r(),
        kind,
        late: r(),
        drift: r() * 6.28,
      });
      if (kind == 3) {
        const c = st.at(-1),
          x = mix(-0.42, 1.36, r()),
          low = r();
        Object.assign(c, {
          fx: x,
          fy:
            2.725 +
            0.03 * sin(x * 5) +
            (low - 0.5) * (0.3 - 0.16 * Math.abs(x - 0.6)),
          len: 0.22 + 0.34 * r(),
          w: 0.02 + 0.034 * r(),
          a: 0.035 + 0.055 * r() + 0.05 * (low < 0.3),
          bend: (r() - 0.4) * 0.03,
        });
      }
    }
  }
  const buf = new Float32Array(N * 9),
    ib = new T.InstancedInterleavedBuffer(buf, 9),
    g = new T.InstancedBufferGeometry(),
    pos = [],
    idx = [],
    SEG = 9;
  for (let i = 0; i <= SEG; i++) {
    pos.push(i / SEG, 1, 0, i / SEG, -1, 0);
    if (i) {
      const o = i * 2 - 2;
      idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  }
  g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('A', new T.InterleavedBufferAttribute(ib, 4, 0));
  g.setAttribute('B', new T.InterleavedBufferAttribute(ib, 4, 4));
  g.setAttribute('lite', new T.InterleavedBufferAttribute(ib, 1, 8));
  g.instanceCount = N;
  ib.setUsage(T.DynamicDrawUsage);
  const like = group.children[2].material,
    bare = { value: new T.Vector4(0, 0, 1, 1) },
    U = { ...D.uni, bare, inkAll: { value: 1 } },
    brush = like.fragmentShader.slice(
      like.fragmentShader.indexOf('float h1'),
      like.fragmentShader.indexOf('void main'),
    );
  const cloud = new T.Mesh(
    g,
    new T.ShaderMaterial({
      ...{
        transparent: true,
        depthWrite: false,
        side: 2,
        blending: T.CustomBlending,
        blendSrc: T.DstColorFactor,
        blendDst: T.ZeroFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      },
      uniforms: U,
      vertexShader:
        'attribute vec4 A,B;attribute float lite;varying vec4 v;varying vec3 W;varying float L;void main(){float x=position.x;vec2 d=A.zw,n=normalize(vec2(-d.y,d.x)+1e-7);vec2 p=A.xy+d*(x-.5)+n*(B.x*(1.-4.*(x-.5)*(x-.5))+B.y*position.y);v=vec4(x,position.y,B.zw);L=lite;W=vec3(p,.0012);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);if(B.z<=0.)gl_Position=vec4(3.);}',
      fragmentShader: `varying vec4 v;varying vec3 W;varying float L;uniform vec4 bare;${brush}void main(){float a=L>.5?brush(v.x,v.y,v.w,1.,1.08):(1.-smoothstep(.25,1.,abs(v.y)+(vn(vec2(v.x*2.5+v.w*9.,v.y*3.+v.w*40.))-.5)*.5))*smoothstep(0.,.2,v.x)*(1.-smoothstep(.66,1.,v.x))*(.72+.5*vn(vec2(v.x*2.+v.w*7.,v.y*9.+v.w*21.)));a*=smoothstep(.75,1.25,length((W.xy-bare.xy)/bare.zw));if(a<.01)discard;gl_FragColor=glazed(vec3(v.z,0.,v.z*.08),a,W.xy);}`,
    }),
  );
  cloud.frustumCulled = false;
  cloud.renderOrder = 19;
  group.add(cloud);

  // ---- the tiles under him are keys: each one knows when he comes and when he has gone
  const TW = 48,
    TH = 26,
    TX = -20,
    TY = 2,
    keys = new Float32Array(TW * TH * 4),
    tex = new T.DataTexture(keys, TW, TH, T.RGBAFormat, T.FloatType);
  tex.magFilter = tex.minFilter = T.NearestFilter;
  const met = [];
  for (let j = 0; j < TH; j++)
    for (let i = 0; i < TW; i++) {
      const x = (i + TX + 0.5) * 0.15,
        y = (j + TY + 0.5) * 0.15;
      let a = 1e9,
        b = -1e9;
      for (const q of road.L)
        if (q[2] > home - 0.1 && hypot(q[0] - x, q[1] - y) < 0.115) {
          a = min(a, q[2]);
          b = max(b, q[2]);
        }
      if (a < 1e8)
        met.push({
          n: (j * TW + i) * 4,
          a,
          b,
          x,
          y,
          ...(() => {
            const p = road.at((a + b) / 2),
              s = (x - p[0]) * -p[3] + (y - p[1]) * p[2];
            return { tx: p[2], ty: p[3], side: clamp(s / 0.07, -1, 1) };
          })(),
        });
    }

  const headD = (u) => {
    const w = u - O.go;
    return (
      home +
      (w <= 0
        ? -0.05 * ss(-0.6, -0.05, w) * (w < 0 ? 1 : 0)
        : w < 0.7
          ? -0.05 + (V * w * w) / 1.4
          : -0.05 + V * (w - 0.35))
    );
  };
  const skyD = (u) => {
      const w = u - O.sky;
      return 0.1 + (sky.len - 0.35) * (1 - exp(-w * 0.36));
    },
    skyBig = (u) => mix(0.44, 0.055, ss(0.2, 7.6, u - O.sky) ** 0.8);
  const when = (d) => O.go + (d - home + 0.05) / V + 0.35; // when his head is that far along
  // after dark the pearl goes where the moon belongs: along the branch, behind the poster, and up over the clearing
  const MOON = [3.3, 2.06],
    dMoon = road.near(2.92, 2.4)[1],
    moonAt = (t, k, p) => {
      if (!k) return p;
      const a = ss(0, 0.8, k),
        b = ss(0.62, 1, k),
        q = road.at(mix(home + 0.3, dMoon, a)),
        c = ss(0, 0.2, k),
        w = [mix(p[0], q[0], c), mix(p[1], q[1], c)];
      return [
        mix(w[0], MOON[0], b),
        mix(w[1], MOON[1], b) + 0.006 * sin(t * 0.3) * b,
      ];
    };
  const glow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.DstColorFactor,
      blendDst: T.ZeroFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      uniforms: { k: { value: 0 }, r: { value: 0.04 } },
      vertexShader:
        'varying vec2 p;void main(){p=(modelMatrix*vec4(position,0.)).xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;uniform float k,r;void main(){float d=length(p),core=1.-smoothstep(r*.92,r*1.04,d),halo=exp(-d*d/.012)*1.1+exp(-d*d/.11)*.70+exp(-d*d/.60)*.62;gl_FragColor=vec4(1.+k*(core*vec3(2.6,2.6,2.3)+(1.-core)*halo*vec3(.80,.95,1.20)),1.);}',
    }),
  );
  glow.scale.setScalar(2.6);
  glow.renderOrder = 26;
  glow.frustumCulled = false;
  group.add(glow);
  const api = {
    D,
    group,
    cloud,
    tex,
    road,
    sky,
    home,
    O,
    WIN,
    keys: { tex, at: new T.Vector4(TX, TY, TW, TH) },
    at: 1e9,
    head: [0, 0, 0],
    pearl: [0, 0, 0],
    eye: [0, 0],
    when,
    /** seconds since the eye was painted */
    clock: (t) => t - api.at,
    /** the times something of his passes a place on the wall */
    pass: (x, y) => {
      const [d, a] = road.near(x, y);
      return { d, in: when(a), out: when(a + LEN * BIG) };
    },
    set(t, { you = [0, 0], made = 9, still = false, dark = 0 } = {}) {
      let u = api.clock(t);
      if (still) u = -5;
      const back = u > O.back,
        dim = back ? ss(O.back, O.cloud, u) : 1,
        rise = back ? ss(O.back, O.back + 2.2, u) : 1;
      if (back) u = -5;
      const wait = u < 0,
        uni =
          D.uni; /* once he is back he is weather again, exactly as before */
      const out = u > O.sky && u < O.far + 0.6,
        fly = u > O.go,
        big = out
          ? skyBig(u)
          : back
            ? SMALL
            : mix(SMALL, BIG, ss(O.whole, O.go + 1.6, u)),
        lens_ = LEN * big;
      const d = out ? skyD(u) : back || wait ? home : headD(u),
        line = out ? sky : road,
        amp = (out ? 0.1 * big : 0.04 * ss(O.go - 0.2, O.go + 1, u)) * 1,
        idle = wait || back ? 1 : 1 - ss(O.gather, O.whole, u) * 0.6;
      const along = (s) => {
        const [x, y, tx, ty] = line.at(d - s),
          w =
            amp *
              min(1, 0.3 + s / (0.5 * big)) *
              sin((s / big) * 7.6 - u * 7.5) +
            idle * 0.01 * sin(t * 0.55 + s * 3.1) * (fly ? 0 : 1);
        return [
          x - ty * w,
          y + tx * w + (fly ? 0 : 0.008 * sin(t * 0.42)),
          PI * ss(0.35, -0.35, tx) +
            0.28 * sin((s / big) * 4.2 - u * (fly ? 4 : 0)),
        ];
      };
      const gather = wait || back ? 0 : ss(O.gather, O.whole, u),
        front =
          wait || back
            ? 0
            : u < O.whole
              ? (0.02 + 1.12 * ss(O.gather + 0.15, O.whole, u)) * LEN +
                (u > O.gather + 0.1 ? 0.12 : -9)
              : 9;
      group.visible =
        made > 0 &&
        !(u > when(road.len) + 2 && u < O.sky) &&
        !(u > O.far + 0.6 && u < O.back);
      if (!group.visible) {
        api.none = true;
        keys.fill(0);
        tex.needsUpdate = true;
        return api.none;
      }
      api.none = false;
      // the pearl: idles by his nose, then is chased
      const up = wait || back ? drowse(0, 1) : 0,
        idleP = moonAt(t, up, [
          1.27 + 0.02 * sin(t * 0.5),
          2.855 + 0.014 * sin(t * 0.83),
        ]),
        lead =
          (rest() > 0.5 && !out ? max(0, dMoon - d - 0.45) : 0) +
          d +
          (0.36 + 0.42 * ss(O.go - 0.6, O.go + 0.4, u)) * (out ? big * 1.1 : 1),
        pr = line.at(lead),
        k = out ? 1 : back || wait ? 0 : ss(O.go - 0.55, O.go + 0.25, u),
        pb = out
          ? big * 1.7
          : 1 + 1.15 * drowse(0.55, 1) * (wait ? 1 : 1 - ss(0, 1.6, u)),
        bob = 0.05 * (out ? big : 1) * sin(u * 5.1) * k;
      api.pearl = [
        mix(idleP[0], pr[0], k),
        mix(idleP[1], pr[1], k) + bob,
        0.02,
      ];
      const op =
          wait || back
            ? 1
            : u < O.see
              ? 1
              : track(
                  [
                    [O.see, 1],
                    [O.blink, 1],
                    [O.blink + 0.08, 0, 'hold'],
                    [O.blink + 0.16, 0],
                    [O.blink + 0.25, 1, 'snap'],
                    [3.4, 1],
                    [3.5, 0],
                    [3.58, 1],
                  ],
                  u,
                ),
        look = out
          ? [1, 0]
          : u < O.gather + 0.6
            ? [you[0], you[1] * 0.8 - 0.1]
            : u < O.go - 0.6
              ? [you[0] * 0.7, -0.3]
              : [0.9, 0.2];
      const snort = u - O.snort,
        gape = wait
          ? 0
          : 0.3 * ss(0, 0.12, snort) * (1 - ss(0.3, 0.7, snort)) +
            (fly ? 0.1 + 0.07 * sin(u * 2.3) : 0),
        turn =
          (u > O.whole - 1.6 && u < O.go
            ? track(
                [
                  [2.9, 0],
                  [3.3, 0.1, 'snap'],
                  [3.9, 0.07],
                  [4.05, -0.28, 'snap'],
                  [4.5, -0.18],
                  [4.85, 0.02, 'snap'],
                  [4.95, 0],
                ],
                u,
              )
            : 0) + (fly ? 0.1 * sin(u * 7.5 + 0.6) : 0.02 * sin(t * 0.6));
      D.pose({
        along,
        t: fly ? u : t * 0.4,
        big,
        turn,
        gape,
        swim: fly ? ss(O.go, O.go + 0.5, u) : 0.15,
        front,
        face: wait || back ? 0 : clamp((u - O.gather) / 0.7),
        pearl: [
          api.pearl[0],
          api.pearl[1],
          pb * min(1, made) * max(0.001, rise),
          1,
        ],
        look,
        dot:
          wait || back ? 0 : 0.55 + 0.45 * ss(0, 0.12, u) + 0.9 * exp(-u * 9),
        alive: wait || back ? 0 : ss(O.see - 0.15, O.see, u),
        open: op,
        wind: fly ? 1 : 0,
      });
      uni.moon.value = drowse(0.5, 0.9) * (wait ? 1 : 1 - ss(0, 1.6, u));
      uni.deep.value = out ? 0.0105 : 0;
      uni.inkAll.value = out ? 1.3 : 1;
      uni.night.value = out ? dark : 0;
      uni.wallX.value = out ? -99 : -0.5;
      if (out) uni.clipBox.value.set(WIN.x, WIN.y, WIN.w, WIN.h);
      else uni.clipBox.value.set(0, 0, 0, 0);
      uni.fade.value = out ? 1 - ss(O.far - 0.9, O.far + 0.5, u) : 1;
      uni.hint.value =
        (wait || back ? 1 : 1 - gather) *
        dim *
        min(1, made) *
        (0.55 + 0.45 * sin(t * 0.21 + 1));
      const e = D.at(0, 0.345, 0.125),
        n = D.at(0, 1, 0.05);
      api.eye = e;
      api.head = [n[0], n[1], 0.05];
      bare.value.set(e[0], e[1], 0.03 * (big / SMALL), 0.021 * (big / SMALL));
      D.eu.open.value = op;
      D.group.children[4].visible = made > 0.9 && dim > 0.3;
      {
        const k =
          (wait || back
            ? drowse(0.35, 1)
            : rest() > 0.5 && !out
              ? 1 - 0.5 * ss(O.go, O.go + 1, u)
              : 0) * rise;
        glow.visible = k > 0.01;
        glow.material.uniforms.k.value = k;
        glow.position.set(api.pearl[0], api.pearl[1], 0.0065);
        glow.material.uniforms.r.value = 0.04 * pb;
      }
      // the cloud
      const thin = back ? dim : 1;
      cloud.visible = !fly && gather < 1;
      if (cloud.visible) {
        for (let i = 0; i < N; i++) {
          const c = st[i],
            g_ =
              wait || back
                ? 0
                : ss(
                    0,
                    0.7,
                    u -
                      (O.gather +
                        max(0, c.s) * (O.whole - O.gather - 0.55) +
                        0.1 * c.late),
                  ),
            sl = c.s * lens_,
            [x, y] = c.s < 0 ? [0, 0] : along(sl),
            q = c.s < 0 ? null : along(sl + 0.02);
          let px, py, dx, dy;
          if (c.s < 0) {
            const a = D.at(0, -c.s * 4.2, (c.o * 1.4) / 0.2),
              b = D.at(0, -c.s * 4.2 + 0.1, (c.o * 1.4) / 0.2);
            [px, py] = a;
            dx = b[0] - a[0];
            dy = b[1] - a[1];
          } else {
            const l = hypot(x - q[0], y - q[1]) || 1;
            dx = (x - q[0]) / l;
            dy = (y - q[1]) / l;
            px = x - dy * c.o * (1 - g_);
            py = y + dx * c.o * (1 - g_);
          }
          if (c.fx != null) {
            px = mix(c.fx, px, g_);
            py = mix(c.fy, py, g_);
            dx = mix(1, dx, g_);
            dy = mix(0.05, dy, g_);
          }
          const l = hypot(dx, dy) || 1,
            sw = 0.01 * sin(t * 0.23 + c.drift) * (1 - g_),
            far = (1 - thin) * (0.25 + 0.3 * c.late),
            flatten = mix(0.38, 1, g_);
          /* clouds lie flat */ dx = dx / l;
          dy = (dy / l) * flatten;
          const L = c.len * (1 - 0.6 * g_),
            o = i * 9;
          buf[o] = px + sw + far * (c.late - 0.3);
          buf[o + 1] = py + sw * 0.4 + far * 0.1 * sin(c.drift);
          buf[o + 2] = (dx < 0 ? -dx : dx) * L;
          buf[o + 3] = (dx < 0 ? -dy : dy) * L;
          buf[o + 4] = c.bend * (1 - g_);
          buf[o + 5] = c.w * (1 - 0.5 * g_);
          buf[o + 6] =
            c.a *
            (1 - g_) *
            thin *
            (made > 5 ? 1 : ss(c.late * 0.7, c.late * 0.7 + 0.5, made));
          buf[o + 7] = c.seed;
          buf[o + 8] = c.kind == 2 ? 1 : 0;
        }
        ib.needsUpdate = true;
      }
      // the keys
      keys.fill(0);
      if (fly && !out)
        for (const m of met) {
          const a = u - when(m.a - 0.05),
            b = u - when(m.b + lens_ * 0.98);
          if (a < 0 || b > 1.3) continue;
          const up =
              b < 0
                ? 1 - 0.55 * exp(-a * 6) * cos(a * 21)
                : exp(-b * 5.5) * cos(b * 20),
            r = clamp(a / 0.08) * up,
            wob = 0.35 * sin((u - when(m.a)) * 9 + m.side);
          keys[m.n] = (-m.ty * m.side * 0.8 + m.tx * wob) * r;
          keys[m.n + 1] = (m.tx * m.side * 0.8 + m.ty * wob) * r;
          keys[m.n + 2] = r;
        }
      tex.needsUpdate = true;
      return false;
    },
  };
  return api;
}
