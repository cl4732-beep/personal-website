// Where the butterflies of the tree are: on the flower they were, in the air, or on another flower.
import { track } from './rig.js';
import { CUES as C } from './acts.js';
import { F, L, gust } from './bloom.js';
import { drowse } from './night.js';
const { sin, cos, PI, max, min, floor } = Math,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k;
const h = (n) => {
  const q = sin(n * 91.3 + 2.9) * 43758.5453;
  return q - floor(q);
};
/** just opened: shut, a flash of blue, shut, and then a long look at the light */
const FIRST = (u) =>
  track(
    [
      [0, 1.45],
      [0.1, 0.12, 'hold'],
      [0.42, 0.18],
      [0.58, 1.4, 'in'],
      [0.75, 0.1, 'out'],
      [1.0, 0.3],
      [1.2, 1.3],
      [1.35, 0.2],
    ],
    u,
  );
const rest = (t, j) => {
  const u = (t + j * 1.7) % 4.6,
    z = drowse(0.2, 0.6);
  if (z) return mix(0.8, 1.46, z);
  return 0.3 + 1.05 * max(0, sin(u * 1.9)) ** 2 * (u < 3.3 ? 1 : 0.35);
}; // slowly open, slowly shut
/** the first one: out of its flower, round the macaw's head, caught by the gust, and down to the top of a pine */
export function firstFlight(bloom, X0, PINE) {
  const s = bloom.SITES[bloom.hero],
    O = F + L.off,
    K = [
      [0, 0, 0, 0],
      [0.32, 0.88, 2.78, -0.1],
      [0.72, 0.78, 3.06, -0.06],
      [1.05, 0.6, 3.2, -0.02],
      [1.36, 0.42, 3.08, -0.04],
      [1.66, 0.4, 2.86, -0.1],
      [2.0, 0.58, 2.62, -0.26],
      [2.4, 0.8, 2.42, -0.4],
      [2.8, 0.7, 2.16, -0.55],
      [3.2, 0.62, 1.98, -0.66],
      [3.55, ...PINE],
    ],
    keys = (i) => K.map((k, n) => (n ? [k[0], k[i]] : [0, null]));
  const way = [1, 2, 3].map(keys);
  return (t) => {
    const w = t - (F + L.wings);
    if (w < 0) return null;
    const u = t - O;
    if (u < 0)
      return {
        p: [
          s.pos.x + s.nw.x * 0.014,
          s.pos.y + s.nw.y * 0.014,
          s.pos.z + s.nw.z * 0.014,
        ],
        flap: FIRST(w),
        turn: 0.15,
        still: 1,
        big: 1,
        lean: 0.3,
      };
    if (u > 3.55) {
      const g = gust(t);
      return {
        p: [X0 + PINE[0], PINE[1], PINE[2]],
        flap: rest(t, 0) + 0.3 * g * sin(t * 30),
        turn: 0.35,
        still: 1,
        big: 1,
        lean: 0.55,
      };
    }
    const from = [s.pos.x - X0, s.pos.y, s.pos.z],
      p = way.map((k, i) => {
        k[0][1] = from[i];
        return spline(k, u);
      });
    return {
      p: [X0 + p[0], p[1], p[2]],
      flap: u > 1.0 && u < 1.9 ? 0.2 + 0.5 * sin(t * 38) : null,
      turn: 0.6 * sin(t * 3.1),
      still: 0,
      big: 1,
      lean: 0.3 + 0.35 * ss(0, 3, u),
    };
  };
}
function spline(K, t) {
  let i = 1;
  while (i < K.length - 1 && t > K[i][0]) i++;
  const p0 = K[max(i - 2, 0)],
    p1 = K[i - 1],
    p2 = K[i],
    p3 = K[min(i + 1, K.length - 1)],
    d = p2[0] - p1[0],
    u = clamp((t - p1[0]) / d),
    ma = p1 === p0 ? 0 : ((p2[1] - p0[1]) / (p2[0] - p0[0])) * d,
    mb = p3 === p2 ? 0 : ((p3[1] - p1[1]) / (p3[0] - p1[0])) * d,
    u2 = u * u,
    u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * p1[1] +
    (u3 - 2 * u2 + u) * ma +
    (-2 * u3 + 3 * u2) * p2[1] +
    (u3 - u2) * mb
  );
}
/** the ones that stay: they sit on open flowers, and move on when they feel like it, when the wind says so, or when she does */
export function stayer(bloom, j) {
  const me = bloom.others[j],
    T0 = F + bloom.TURN[me] + (L.wings - L.turn),
    forced = [
      F + L.gust + 0.12 + 0.2 * j,
      C.her + 10.5 + 0.1 * j,
      C.her + 18.7 + 0.1 * j,
    ],
    good = bloom.SITES.filter(
      (s) => s.kind != 2 && s.p.x > -0.18 && s.p.x < 0.42,
    ).map((s) => s.i),
    open = (i, a, b) => {
      for (let t = a; t <= b; t += 1.5) {
        const S = bloom.state(i, t);
        if (S.u < 1.2 || t > S.y.d - 0.3) return false;
      }
      return true;
    };
  const HOPS = [{ t: T0, i: me }];
  let was = me;
  for (let n = 0, t = forced[0]; t < 3500; n++) {
    const next = t + 9 + 15 * h(n * 3 + j * 50),
      f = forced.find((q) => q > t + 2 && q < next + 4),
      to = f ?? next,
      list = good.filter((i) => i != was && open(i, t + 1.4, to)),
      i = list.length ? list[floor(h(n * 7 + j * 31) * list.length)] : was;
    HOPS.push({ t, i, a: 0.1 + 0.1 * h(n + 5), s: h(n + 9) > 0.5 ? 1 : -1 });
    was = i;
    t = to;
  }
  const place = (i) => {
    const s = bloom.SITES[i];
    return [
      s.pos.x + s.nw.x * 0.022,
      s.pos.y + s.nw.y * 0.022 + 0.004,
      s.pos.z + s.nw.z * 0.022 + 0.01,
    ];
  };
  return (t) => {
    if (t < T0) return null;
    let n = HOPS.length - 1;
    while (n > 0 && HOPS[n].t > t) n--;
    const H = HOPS[n],
      u = t - H.t,
      D = n == 1 ? 2.3 : 1.7;
    if (!n)
      return {
        p: place(me),
        flap: FIRST(t - T0),
        turn: -0.2,
        still: 1,
        big: 0.86,
        lean: 0.38,
      };
    if (u > D)
      return {
        p: place(H.i),
        flap: rest(t, j + 1),
        turn: 0.4 * H.s,
        still: 1,
        big: 0.86,
        lean: 0.38,
      };
    const a = place(HOPS[n - 1].i),
      b = place(H.i),
      k = ss(0, D, u),
      e = sin(k * PI);
    return {
      p: [
        mix(a[0], b[0], k) +
          H.s * H.a * e * cos(u * 3.4) +
          (n == 1 ? 0.1 * e : 0),
        mix(a[1], b[1], k) + 0.16 * e + 0.03 * sin(u * 9) * e,
        mix(a[2], b[2], k) + 0.16 * e,
      ],
      flap: null,
      turn: 0.7 * sin(t * 3.3 + j),
      still: 0,
      big: 0.86,
      lean: 0.6,
    };
  };
}
