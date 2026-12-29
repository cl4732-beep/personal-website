// The toucan. He arrives bill first, looks behind one of your covers, and is not as good with berries as he thinks.
// Times are seconds on his own clock; places are metres in the room.
import * as T from 'three';
import { createActor } from './actor.js';
import { createBird, PERCH } from './bird.js';
import { track } from './rig.js';
import { CUES as C } from './acts.js';
import { gust } from './bloom.js';
import { N, DUSK, rest } from './night.js';
const { sin, cos, PI, exp, max, min, floor, abs, hypot } = Math,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k,
  h = (n) => {
    const q = sin(n * 127.1 + 5.7) * 43758.5453;
    return q - floor(q);
  };
export const TUC = C.her + 24.5;
export const Q = {
  bill: 0.5,
  clack: 2.05,
  eye: 2.9,
  gone: 4.3,
  out: 5.2,
  down: 5.5,
  shrug: 5.75,
  you1: 6.7,
  lean: 8.9,
  in: 9.4,
  yank: 11.0,
  tilt: 12.0,
  you2: 13.5,
  pick1: 15.9,
  toss1: 16.5,
  catch1: 17.0,
  pick2: 18.7,
  toss2: 19.4,
  bonk: 20 + 1 / 6,
  speaker: 20.85,
  amp: 21.31,
  amp2: 21.65,
  disc: 22.03,
  you3: 26.9,
  pick3: 28.4,
  again: 29.8,
  back: 31.9,
  hid: 32.15,
  land: 33.1,
  slip: 34.1,
  end: 36.9,
};
const K = 0.62,
  BODY = -142,
  SIDE = -177,
  G = 9.8,
  EDGE = 2.585; // EDGE: the left side of the poster
const HOME = {
  x: -0.05,
  y: 0.124,
  yaw: BODY,
  pitch: 54,
  hy: SIDE,
  hp: -3,
  fy: -90,
  neck: -20,
};
const TIP = [0.424, 0.004, 0],
  GAPE = [0.286, 0.03, 0],
  CROWN = [0.176, 0.112, 0.01];
/** where he stands: [leaves at, lands at, from, to] */
const HOPS = [
  [Q.out, Q.down, 2.8, 2.36],
  [7.8, 8.02, 2.37, 2.21],
  [8.22, 8.44, 2.21, 2.07],
  [14.9, 15.12, 2.07, 1.955],
  [31.0, 31.22, 1.955, 2.17],
  [31.38, 31.6, 2.17, 2.38],
  [Q.back, Q.hid, 2.38, 2.76],
];
export const COVER = { i: 4, deg: 3.4 };
/** how the cover stands: he feels about behind it, and pulls it crooked on the way out */
export const crook = (u) =>
  u < Q.in
    ? 0
    : u < Q.yank
      ? 0.45 *
        sin(u * 17) *
        ss(Q.in, Q.in + 0.15, u) *
        (sin(u * 5.1) > -0.2 ? 1 : 0.15)
      : COVER.deg *
        (1 - 0.55 * exp(-(u - Q.yank) * 9) * cos((u - Q.yank) * 26));
/** after the bonk the berry is a real thing in a real room */
const R = 0.0115,
  STOPS = [
    [Q.speaker, 1.7, 1.232 + R, 0.235],
    [Q.amp, 1.275, 0.989 + R, 0.225],
    [Q.amp2, 1.035, 0.989 + R, 0.232],
    [Q.disc, 0.522, 0.9905 + R, 0.292],
  ],
  DISC = [0.4351, 0.2],
  RIM = hypot(0.522 - DISC[0], 0.292 - DISC[1]);
export const turn = (u) =>
  u < Q.disc
    ? 0
    : (-3.5 * (1 - exp(-(u - Q.disc) * 0.72))) / (1 - exp(-14 * 0.72));
export const DOTS = STOPS.map(([t, x, y, z], i) => ({
  t,
  x,
  y: y - R,
  z,
  disc: i == 3,
  k: [1, 0.8, 0.6, 0.5][i],
}));

export function createTuc({ toucan, bough }) {
  const A = createActor(toucan[0], toucan[1], { wine: 0.8, big: 1.22 }),
    pose = createBird(A, toucan[1]),
    bm = bough[1],
    B = createActor(bough[0], bm, { wine: 0.5 }),
    group = new T.Group();
  for (const a of [A, B]) a.uni.glass.value.set(0, 0, 0, 0);
  A.uni.ink.value = 0.98;
  B.uni.ink.value = 0.92;
  A.group.scale.setScalar(K);
  B.group.children.slice(-2).forEach((e) => (e.visible = false));
  group.add(B.group, A.group);
  const Z = new T.Vector3(0, 0, 1),
    one = new T.Vector3(1, 1, 1),
    part = new T.Vector3(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    m1 = new T.Matrix4(),
    ax = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    O = [2.05, 2.605, -0.03],
    NB = bm.limb;
  let last = {},
    fix = null;
  // ---- the branch: it takes his weight, further out more of it
  const seatU = (x) => {
    const P = bm.path;
    let i = 1;
    while (i < P.length - 1 && P[i][0] > x - O[0]) i++;
    return [i, clamp((x - O[0] - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))];
  };
  const whereX = (u) => {
    let x = HOPS[0][2];
    for (const [a, b, p, r] of HOPS)
      if (u >= a) x = mix(p, r, clamp((u - a) / (b - a)));
    return x + this_.door * ss(2.45, 2.76, x);
  };
  const weight = (u) => {
    let L = 0;
    const far = (x) => clamp((2.72 - x) / 1.2) + 0.25;
    const on =
      u > Q.down && u < Q.back && !HOPS.some(([a, b]) => u >= a && u < b);
    if (on) L += far(whereX(u));
    for (const [a, b, p, r] of HOPS) {
      const e = u - b,
        o = u - a;
      if (e > 0 && r < 2.6)
        L += 1.5 * far(r) * exp(-e * 2.6) * sin(e * 2 * PI * 2.0);
      if (o > 0 && p < 2.6)
        L -= 0.9 * far(p) * exp(-o * 3) * sin(o * 2 * PI * 2.2 + 0.3);
      if (o > -0.12 && o < 0 && p < 2.6) L += 0.4 * ss(-0.12, 0, o);
    }
    for (const p of [Q.pick1, Q.pick2, Q.pick3, Q.yank]) {
      const e = u - p;
      if (e > 0 && e < 2) L += 0.55 * exp(-e * 3.2) * sin(e * 2 * PI * 2.6);
    }
    return L;
  };
  function limb(t, u) {
    const wind = gust(t) * 0.8,
      b =
        weight(u) + wind * (0.5 * sin(t * 5.0 + 1) - 0.4) + 0.05 * sin(t * 1.1);
    for (let i = 0; i < NB; i++) {
      const p = bm.parent[i],
        J = B.J[i],
        o = B.bones[i];
      o.a =
        (p < 0 ? 0 : B.bones[p].a) +
        b * [0.1, 0.35, 0.55, 0.65, 0.7, 0.6, 0.5][i];
      o.p.copy(J);
      if (p >= 0) o.p.applyMatrix4(B.bones[p].m);
      q.setFromAxisAngle(Z, (o.a * PI) / 180);
      o.m.compose(o.p, q, one).multiply(m1.makeTranslation(-J.x, -J.y, -J.z));
    }
    bm.leaf.forEach(([d], j) => {
      const i = NB + j,
        p = bm.parent[i],
        J = B.J[i],
        o = B.bones[i],
        u0 = u - 0.09 - 0.06 * h(j),
        l0 = weight(u0),
        fl = (weight(u) - l0) * 24 + (l0 - weight(u0 - 0.12)) * 16,
        g =
          3 *
            sin(t * (0.9 + 0.5 * h(j)) + j * 2.1) *
            (0.4 + 0.6 * ss(0.2, 0.9, sin(t * 0.37 + J.x * 3))) +
          wind * (13 * sin(t * (9 + 4 * h(j)) + j) - 12);
      o.p.copy(J).applyMatrix4(B.bones[p].m);
      ax.set(0, 0, 1)
        .cross(v.set(...d))
        .normalize();
      q.setFromAxisAngle(ax, ((fl * 1.4 + g) * PI) / 180).multiply(
        q2.setFromAxisAngle(
          Z,
          ((B.bones[p].a + fl * 0.5 * Math.sign(d[0] || 1) + g * 0.4) * PI) /
            180,
        ),
      );
      o.m.compose(o.p, q, one).multiply(m1.makeTranslation(-J.x, -J.y, -J.z));
    });
  }
  const seatAt = (x) => {
    const [i, f] = seatU(x),
      out = [0, 0, 0];
    for (const [n, k] of [
      [i - 1, 1 - f],
      [i, f],
    ])
      for (let j = 0; j < 4; j++) {
        const g = bm.pw[n][j];
        if (!g) continue;
        v.set(...bm.path[n].slice(0, 3)).applyMatrix4(B.bones[bm.pk[n][j]].m);
        out[0] += g * k * v.x;
        out[1] += g * k * v.y;
        out[2] += g * k * v.z;
      }
    return out.map((c, n) => c + O[n]);
  };
  const hang = (n, s = 1, at = null, spin = 0) => {
    const [b, x, y, z] = bm.berry[n],
      o = B.bones[b],
      p = B.bones[bm.parent[b]];
    if (at) o.p.set(at[0] - O[0], at[1] - O[1], at[2] - O[2]);
    else o.p.copy(B.J[b]).applyMatrix4(p.m);
    q.setFromAxisAngle(Z, at ? spin : (p.a * PI) / 180);
    part.setScalar(max(0.001, s));
    o.m.compose(o.p, q, part).multiply(m1.makeTranslation(-x, -y, -z));
    return o.p;
  };
  const on = (p, bone = 'head') =>
    v
      .set(...p)
      .applyMatrix4(A.bones[A.ix[bone]].m)
      .applyMatrix4(A.group.matrixWorld)
      .toArray();
  // ---- which berries he takes: the ones on his side, at the height of his bill
  const TAKE = [
    [5, Q.pick1, Q.toss1],
    [2, Q.pick2, Q.toss2],
    [0, Q.pick3, Q.pick3 + 0.28],
  ];

  /** turn the head to a place in the room; `k` how much */
  function aim(P, at, k, hr = 0) {
    const dx = at[0] - last.head[0],
      dy = at[1] - last.head[1],
      dz = at[2] - last.head[2];
    let a = (Math.atan2(-dz, dx) * 180) / PI;
    if (a > 60) a -= 360;
    P.hy = mix(P.hy, clamp(a, -205, -60), k);
    P.hp = mix(
      P.hp,
      clamp((Math.atan2(dy, hypot(dx, dz)) * 180) / PI, -66, 50),
      k,
    );
    P.hr = mix(P.hr, hr, k);
  }
  function act(u, you, fly) {
    const P = { ...PERCH, ...HOME },
      S = SIDE + you[0] * 14,
      V = -3 + you[1] * 12,
      FACE = -172 + you[0] * 14;
    P.hy = track(
      [
        [0, SIDE],
        [Q.eye, SIDE],
        [Q.eye + 0.3, -166, 'snap'],
        [Q.gone, -166],
        [Q.gone + 0.1, SIDE],
        [Q.down, -168],
        [Q.you1, -168],
        [Q.you1 + 0.25, FACE, 'snap'],
        [7.4, FACE],
        [7.62, -170, 'snap'],
        [Q.lean, -170],
        [Q.in, -176],
        [Q.yank + 0.3, -176],
        [Q.yank + 0.6, -166, 'snap'],
        [Q.tilt, -160],
        [Q.you2, -160],
        [Q.you2 + 0.25, FACE, 'snap'],
        [14.6, FACE],
        [14.8, SIDE, 'snap'],
        [Q.you3, SIDE],
        [Q.you3 + 0.25, FACE, 'snap'],
        [Q.pick3 - 0.7, FACE],
        [Q.pick3 - 0.45, SIDE, 'snap'],
        [Q.again, SIDE],
        [Q.again + 0.25, -160, 'snap'],
        [30.85, -160],
        [31.0, SIDE],
        [Q.end, SIDE],
      ],
      u,
    );
    P.hp = track(
      [
        [0, 0],
        [Q.eye, 0],
        [Q.eye + 0.3, 2, 'snap'],
        [Q.down, -8],
        [Q.shrug, 0],
        [Q.you1, 0],
        [Q.you1 + 0.25, V, 'snap'],
        [7.4, V],
        [7.62, -42, 'snap'],
        [Q.lean, -46],
        [Q.in, -99, 'soft'],
        [Q.yank, -99],
        [Q.yank + 0.16, -46, 'out'],
        [Q.yank + 0.6, -52, 'snap'],
        [Q.tilt, -50],
        [Q.you2, -50],
        [Q.you2 + 0.25, V, 'snap'],
        [14.6, V],
        [14.8, 2, 'snap'],
        [Q.you3, 0],
        [Q.you3 + 0.25, V, 'snap'],
        [Q.pick3 - 0.7, V],
        [Q.pick3 - 0.45, 2, 'snap'],
        [Q.again, 2],
        [Q.again + 0.25, -50, 'snap'],
        [30.85, -48],
        [31.0, 0, 'snap'],
        [Q.end, 0],
      ],
      u,
    );
    P.hr = track(
      [
        [0, 0],
        [Q.eye + 0.75, 0],
        [Q.eye + 1.0, 16, 'snap'],
        [Q.gone, 14],
        [Q.gone + 0.1, 0],
        [Q.you1, 0],
        [Q.you1 + 0.25, 13, 'snap'],
        [7.4, 13],
        [7.6, 0, 'snap'],
        [Q.tilt, 0],
        [Q.tilt + 0.42, -26, 'snap'],
        [Q.tilt + 0.9, -26],
        [Q.tilt + 1.15, -14, 'snap'],
        [Q.you2, -14],
        [Q.you2 + 0.25, -10, 'snap'],
        [Q.you2 + 0.62, -10],
        [Q.you2 + 0.87, 17, 'snap'],
        [14.6, 17],
        [14.8, 0, 'snap'],
        [Q.you3 + 0.5, 0],
        [Q.you3 + 0.75, -17, 'snap'],
        [Q.pick3 - 0.7, -17],
        [Q.pick3 - 0.45, 0, 'snap'],
        [Q.again + 0.3, 0],
        [Q.again + 0.6, -20, 'snap'],
        [30.85, -20],
        [31.0, 0, 'snap'],
      ],
      u,
    );
    // the body follows the head, a little later and a little less
    const d = ss(Q.lean, Q.in + 0.05, u) * (1 - ss(Q.yank, Q.yank + 0.34, u));
    P.pitch -= 88 * d;
    P.yaw -= 22 * d;
    P.neck += -20 * d;
    P.long = 0.36 * d;
    P.tail -= 30 * d;
    P.y -= 0.012 * d;
    P.x += 0.04 * d;
    P.fan = 0.4 * d;
    if (d > 0.9) {
      const r = u - Q.in;
      P.hr += 9 * sin(r * 11) * ss(0, 0.2, r);
      P.hp += 5 * sin(r * 17);
      P.y += 0.008 * sin(r * 11);
      P.tailY = 12 * sin(r * 5.5);
      P.fan = 0.4 + 0.3 * max(0, sin(r * 5.5));
    }
    if (u > 7.6 && u < Q.lean + 0.1) P.pitch -= 10 * ss(7.6, 7.8, u);
    const br = sin(u * 2.7);
    P.puff = 0.35 + 0.3 * br;
    P.y += 0.0035 * br;
    P.pitch += 1.3 * br;
    {
      const e = 0.8,
        n = floor(u / e),
        k = ss(0, 0.2, u - n * e - 0.35 * h(n)),
        a = (n, s) => (h(n * 3.1 + s) < 0.35 ? 0 : h(n + s * 17) - 0.5),
        z = d > 0.1 ? 0 : 1;
      P.hy += 8 * mix(a(n - 1, 1), a(n, 1), k) * z;
      P.hp += 6 * mix(a(n - 1, 2), a(n, 2), k) * z;
      P.tailY += 3 * sin(u * 0.7);
    }
    // a clack, for no one
    for (const c of [Q.clack, Q.clack + 0.3, 19.86, 20.03])
      P.jaw = max(
        P.jaw,
        15 * (ss(c - 0.12, c - 0.03, u) - ss(c + 0.03, c + 0.06, u)),
      );
    // everything stands up, shakes, and lies down again
    for (const [a, k] of [
      [Q.shrug, 0.9],
      [Q.bonk + 0.42, 0.7],
    ]) {
      const e = u - a,
        up = ss(0, 0.2, e) * (1 - ss(0.6, 0.9, e)),
        sh = ss(0.12, 0.25, e) * (1 - ss(0.5, 0.7, e)),
        s = e * 2 * PI * 5;
      if (up > 0) {
        P.puff += 2.2 * up * k;
        P.lL = P.lR = (10 * up + 8 * sin(s) * sh) * k;
        P.roll = 10 * sin(s + 0.8) * sh * k;
        P.hr += 20 * sin(s + 2) * sh * k;
        P.fan = max(P.fan, 0.7 * up * k);
        P.tailY = 9 * sin(s - 1) * sh * k;
        if (up > 0.3) P.open = 0;
      }
    }
    // berries: reach, nip, throw the head back
    const F = fix;
    TAKE.forEach(([n, p, s], j) => {
      const r = ss(p - 0.34, p - 0.04, u) * (1 - ss(p + 0.06, p + 0.34, u));
      P.jaw = max(
        P.jaw,
        13 * ss(p - 0.3, p - 0.12, u) * (1 - ss(p - 0.03, p + 0.04, u)),
      );
      if (u > p - 0.02 && u < s) P.jaw = max(P.jaw, 5.5);
      P.pitch += -9 * r;
      if (F) {
        P.wx = (P.wx || 0) + F[j][0] * r;
        P.wy = (P.wy || 0) + F[j][1] * r;
      }
    });
    {
      const e = u - Q.toss1;
      P.hp += track(
        [
          [-0.22, 0],
          [-0.05, -14],
          [0.07, 34, 'out'],
          [0.3, 44],
          [0.62, 40],
          [0.95, 52],
          [1.25, 30],
          [1.45, 0],
        ],
        e,
      );
      P.jaw = max(
        P.jaw,
        track(
          [
            [-0.02, 0],
            [0.05, 22, 'hold'],
            [0.48, 24],
            [0.54, 2, 'in'],
            [0.72, 2],
            [0.8, 9],
            [0.92, 0],
          ],
          e,
        ),
      );
      P.pitch += 7 * ss(0, 0.2, e) * (1 - ss(1.1, 1.5, e));
      P.puff += 0.9 * ss(0.6, 0.8, e) * (1 - ss(1.1, 1.6, e));
      if (e > 0.86 && e < 1.2) P.open = 0;
      P.neck += 8 * ss(0.6, 0.85, e) * (1 - ss(0.95, 1.3, e));
    }
    {
      const e = u - Q.toss2;
      P.hp += track(
        [
          [-0.24, 0],
          [-0.05, -18],
          [0.07, 40, 'out'],
          [0.3, 50],
          [0.42, 0, 'snap'],
        ],
        e,
      );
      if (e < 0.36)
        P.jaw = max(
          P.jaw,
          track(
            [
              [-0.02, 0],
              [0.05, 24, 'hold'],
              [0.34, 24],
            ],
            e,
          ),
        );
      P.pitch += 7 * ss(0, 0.2, e) * (1 - ss(0.4, 0.8, e));
    }
    if (u > Q.pick3 && u < Q.pick3 + 1.4) {
      const e = u - Q.pick3 - 0.26;
      P.hp += track(
        [
          [0, 0],
          [0.1, 40, 'out'],
          [0.45, 40],
          [0.7, 0],
        ],
        e,
      );
      if (e > 0.1 && e < 0.34) P.open = 0;
      P.neck += 8 * ss(0.1, 0.3, e) * (1 - ss(0.4, 0.7, e));
    }
    // one in four he misses. It goes down behind the cover, and he looks at the cover
    if (this_.quiet?.drop && u > Q.toss1 && u < 18.6) {
      const e = u - Q.catch1;
      P.jaw = e < 0 ? P.jaw : max(0, 20 - 60 * e);
      if (e > 0) {
        const k = ss(0.02, 0.14, e);
        P.hp = mix(P.hp, -52, k);
        P.hr = mix(P.hr, e > 0.75 ? 20 : -6, k);
        P.pitch -= 9 * k;
        P.neck = HOME.neck;
        P.open = e > 0.5 && e < 0.63 ? 0 : 1;
      }
    }
    // the butterfly goes by, and that is that
    if (fly && u > 19.55 && u < Q.bonk) aim(P, fly, ss(19.55, 19.72, u));
    {
      const e = u - Q.bonk;
      if (e > 0 && e < 1) {
        const k = exp(-e * 5);
        P.hp += -26 * k;
        P.y -= 0.03 * k;
        P.neck -= 16 * k;
        if (e < 0.4) P.open = 0;
        P.jaw = max(P.jaw, 7 * k);
      }
    }
    {
      const k =
        ss(Q.speaker + 0.02, Q.speaker + 0.18, u) *
        (1 - ss(Q.you3 - 0.12, Q.you3 + 0.06, u));
      if (k > 0) {
        const b = this_.fruit(u);
        if (b) {
          const s = u > Q.disc ? 1 - ss(3.6, 4.9, u - Q.disc) * 0.6 : 0,
            a = Math.atan2(b[2] - DISC[1], b[0] - DISC[0]);
          aim(P, b, k, -10 * k + 13 * s * cos(a));
          P.hy += 13 * s * cos(a) * k;
          P.hp += -9 * s * sin(a) * k;
          P.pitch -= 16 * k;
          P.long = max(P.long, 0.25 * k);
          P.neck -= 6 * k;
        }
      }
    }
    // hops
    for (const [a, b, p, r] of HOPS) {
      const D = b - a,
        c = ss(a - 0.13, a - 0.02, u) * (u < a ? 1 : 0),
        e = u - b;
      if (c) {
        P.y -= 0.04 * c;
        P.pitch -= 10 * c;
      }
      if (u >= a && u < b) {
        const s = (u - a) / D,
          up = 4 * s * (1 - s);
        P.air = (0.045 + 0.1 * abs(r - p)) * up;
        P.tuck = 0.55 * up;
        const big = clamp(abs(r - p) / 0.3);
        P.oL = P.oR = mix(0.12, 0.62, big) * up;
        P.flap = s < 0.5 ? 34 : -6;
        P.arm = 6;
        P.fan = 0.5 * up;
        P.tail += 18 * up;
      }
      if (e >= 0 && e < 0.8) {
        const k = exp(-e * 7);
        P.y -= 0.038 * k * ss(0, 0.06, e + 0.02);
        P.pitch -= 12 * k;
        P.fan = max(P.fan, 0.5 * k);
        P.tail += 16 * k;
      }
    }
    P.open = [3.5, 6.95, 7.1, 13.95, 27.45, 27.62, 33.4].some(
      (b) => u >= b && u < b + 0.13,
    )
      ? 0
      : P.open;
    if (u > Q.land && u < Q.slip) P.jaw = 0;
    return P;
  }
  // while the poster hides him, what counts is how much of the bill you can see
  const PEEK = [
      [Q.bill, 2.62],
      [Q.bill + 0.2, 2.535, 'out'],
      [1.25, 2.535],
      [1.47, 2.445, 'out'],
      [Q.eye, 2.445],
      [Q.eye + 0.26, 2.392, 'snap'],
      [Q.gone, 2.396],
      [Q.gone + 0.13, 2.66, 'in'],
    ],
    LEFT = [
      [Q.hid, 2.452],
      [Q.slip, 2.452],
      [Q.slip + 0.75, 2.64, 'in'],
    ];
  const pt = new T.Vector3();
  /** asleep he takes up as little room as a toucan can: the bill along his back, the tail folded up over it */
  function ball(t, z, P) {
    const a = ss(0.4, 0.62, z),
      b = ss(0.58, 0.85, z),
      c = ss(0.8, 1, z),
      br = sin(t * 1.05);
    P.puff = mix(P.puff, 2.6 + 0.5 * br, a);
    P.pitch = mix(P.pitch, 30 + br, a);
    P.y -= 0.03 * a;
    P.neck = mix(P.neck, 6, b);
    P.long = mix(P.long || 0, -0.22, b);
    P.hy = mix(P.hy, BODY + 118, b);
    P.hp = mix(P.hp, -4, b);
    P.hr *= 1 - b;
    P.tail = mix(P.tail, -118, c);
    P.fan = mix(P.fan || 0, 0.1, a);
    P.jaw = 0;
    P.open = a > 0.6 && !(z > 0.7 && z < 0.72) ? 0 : 1;
    return P;
  }
  const this_ = {
    /** where there is no poster he comes out of the joint between two tiles, this much further along */
    door: 0,
    quiet: null,
    guest: false,
    dropped: 0,
    eaten: null,
    A,
    B,
    group,
    TUC,
    get last() {
      return last;
    },
    bend: weight,
    /** the berry once it has left the painting: where it is, or null */
    fruit(u) {
      if (u < Q.bonk || !last.p0) return null;
      let a = [Q.bonk, ...last.p0];
      for (const b of STOPS) {
        if (u < b[0]) {
          const D = b[0] - a[0],
            s = u - a[0];
          return [
            mix(a[1], b[1], s / D),
            a[2] + ((b[2] - a[2]) / D + (G * D) / 2) * s - (G / 2) * s * s,
            mix(a[3], b[3], s / D),
          ];
        }
        a = b;
      }
      const e = u - Q.disc,
        g = Math.atan2(STOPS[3][3] - DISC[1], STOPS[3][1] - DISC[0]) - turn(u),
        r = RIM;
      return [
        DISC[0] + r * cos(g),
        STOPS[3][2] +
          0.022 * max(0, sin(min(e / 0.17, 1) * PI)) +
          0.006 * max(0, sin(clamp((e - 0.17) / 0.1) * PI)),
        DISC[1] + r * sin(g),
      ];
    },
    set(t, X0, you, made, alive, fly) {
      const q = this_.quiet,
        k_ = q?.kind,
        toss = k_ == 'toss',
        zz = q?.who != 'toucan' && t - TUC > Q.slip + 1 ? rest('toucan') : 0;
      let u = t - TUC,
        night = false;
      if (k_ == 'speaker' || k_ == 'peek')
        u = min(Q.out - 0.1, Q.bill - 0.1 + q.u * 0.92);
      else if (toss) {
        const w = q.u;
        u = w < 4.3 ? 4.6 + w : w < 8.2 ? 14.6 + w - 4.3 : 26.9 + w - 8.2;
      } else if (zz > 0.08) {
        if (N.up && zz < 0.35) u = 31.7 + (0.35 - zz) * DUSK;
        else {
          u = min(6.6, 4.9 + (zz - 0.2) * DUSK);
          night = zz > 0.35;
          if (zz < 0.2) u = 99;
        }
      }
      const away = u < Q.bill - 0.1 || u > Q.slip + 0.9;
      this_.guest = k_ == 'speaker';
      this_.dropped = 0;
      if (toss && u >= TAKE[0][1] && u < 26) this_.eaten = [t, 1e9];
      if (toss && u >= TAKE[2][2]) this_.eaten = [this_.eaten?.[0] ?? t, t];
      limb(t, t - TUC);
      last.fly = fly;
      group.position.set(0, 0, 0);
      B.group.position.set(...O);
      B.group.updateMatrixWorld(true);
      A.group.visible = !away;
      if (!away) {
        const x = whereX(u),
          s = seatAt(x);
        last.head = [s[0] - 0.1, s[1] + 0.2, 0];
        let P = act(u, you, fly);
        if (night) P = ball(t, zz, P);
        A.group.position.set(s[0], s[1] + 0.026 * K + (P.air || 0), s[2]);
        pose(P);
        A.group.updateMatrixWorld(true);
        let peek =
          u < Q.out ? track(PEEK, u) : u > Q.hid ? track(LEFT, u) : null;
        if (this_.guest && peek < 2.47) peek = 2.47 - (2.47 - peek) * 0.12;
        if (peek != null) {
          const p = on([0.438, -0.006, 0]);
          A.group.position.x += peek + this_.door - p[0];
          A.group.position.y +=
            2.7 +
            (u < Q.out
              ? 0.055 * ss(Q.eye, Q.eye + 0.2, u)
              : 0.05 * (1 - ss(Q.hid - 0.1, Q.hid + 0.5, u))) +
            0.006 * sin(u * 2.7) * (u > Q.land && u < Q.slip ? 0.3 : 1) -
            p[1];
          if (this_.guest) {
            A.group.position.x -= 1.022 + this_.door;
            A.group.position.y -= 1.575;
          }
          A.group.updateMatrixWorld(true);
        }
        A.eyes.forEach((e) => (e.u.alive.value = alive));
      }
      // the berries: on the stem, in the bill, in the air, gone, and in a while there again
      const real = t - TUC;
      bm.berry.forEach((_, n) => {
        const j = TAKE.findIndex((k) => k[0] == n);
        if (j < 0) return void hang(n);
        if (!toss) {
          if (real < TAKE[j][1]) return void hang(n);
          const e = j != 1 && this_.eaten ? t - this_.eaten[j ? 1 : 0] : 99,
            back = min(ss(24, 40, real - TAKE[j][2]), e < 0 ? 1 : ss(9, 24, e));
          if (real > 36.9 || back > 0) return void hang(n, back);
        } else if (j == 1 || u < TAKE[j][1]) return void hang(n);
        const [, p, s] = TAKE[j];
        if (away) return void hang(n, 0);
        if (u < s) return void hang(n, 1, on(TIP));
        if (j == 2) return void hang(n, u < s + 0.1 ? 1 : 0, on(GAPE));
        if (!last.arc) return void hang(n, 0);
        const [a, b, D, up] = last.arc[j],
          k = (u - s) / D;
        if (toss && j == 0 && q.drop) {
          const y = mix(a[1], b[1], k) + 4 * up * k * (1 - k);
          this_.dropped = k;
          return void hang(
            n,
            y > 2.2 && u < 18.5 ? 1 : 0,
            [mix(a[0], b[0], k) - 0.055 * k, y, a[2] + 0.05 * k],
            u * 9,
          );
        }
        if (k >= 1)
          return void hang(n, j == 0 && u < s + D + 0.06 ? 0.9 : 0, on(GAPE));
        hang(
          n,
          1,
          [
            mix(a[0], b[0], k),
            mix(a[1], b[1], k) + 4 * up * k * (1 - k),
            mix(a[2], b[2], k),
          ],
          u * 9,
        );
      });
      B.upload();
      const ma = made > 5 ? 9 : min(1.3, made * 2.2);
      B.uni.made.value = ma;
      B.group.visible = ma > 0;
      A.uni.made.value = 9;
    },
    /** worked out once: how far he has to lean for each berry, and where each throw begins and ends */
    plan(X0, fly) {
      const R_ = (u) => this.set(TUC + u, X0, [0, 0], 9, 1, fly?.(TUC + u));
      fix = [
        [0, 0],
        [0, 0],
        [0, 0],
      ];
      TAKE.forEach(([n, p], j) => {
        for (let i = 0; i < 5; i++) {
          R_(p - 0.001);
          const a = on(TIP),
            b = B.bones[bm.berry[n][0]].p;
          fix[j][0] += (b.x + O[0] - a[0]) / K;
          fix[j][1] += (b.y + O[1] - a[1]) / K;
        }
      });
      const at = (u, p) => {
        R_(u);
        return on(p);
      };
      last.arc = [
        [at(Q.toss1, TIP), at(Q.catch1, GAPE), Q.catch1 - Q.toss1, 0.13],
        [at(Q.toss2, TIP), at(Q.bonk, CROWN), Q.bonk - Q.toss2, 0.2],
      ];
      const c = last.arc[1][1],
        k = (0.012 - 5.2) / (c[2] - 5.2);
      last.p0 = [
        X0 - 0.6 + (c[0] - X0 + 0.6) * k,
        1.15 + (c[1] - 1.15) * k,
        0.012,
      ];
      return { fix, arc: last.arc, p0: last.p0 };
    },
  };
  return this_;
}
/** the butterfly that gets in the way: off its flower, behind the poster, under his nose, and in the end on the tip of his bill */
export function meddler(home, door = () => 0) {
  const W = [
    [17.5],
    [18.6, 2.74, 2.84, -0.03],
    [19.05, 2.5, 2.97, -0.02],
    [19.35, 2.02, 3.0, 0.03],
    [19.62, 1.74, 2.88, 0.12],
    [19.88, 1.64, 2.77, 0.14],
    [20.15, 1.55, 2.81, 0.1],
    [20.6, 1.47, 2.95, 0.03],
    [21.3, 1.4, 2.9, -0.02],
    [21.9, 1.385, 2.8, -0.02],
    [31.9, 1.385, 2.8, -0.02],
    [32.3, 1.75, 2.93, 0.03],
    [32.75, 2.2, 2.88, 0.06],
    [Q.land, 0, 0, 0],
    [Q.slip + 0.7, 0, 0, 0],
    [35.2, 2.48, 2.9, 0.03],
    [35.8, 2.8, 2.86, -0.03],
    [36.8],
  ];
  const sp = (K, t, j) => {
    let i = 1;
    while (i < K.length - 1 && t > K[i][0]) i++;
    const p0 = K[max(i - 2, 0)],
      p1 = K[i - 1],
      p2 = K[i],
      p3 = K[min(i + 1, K.length - 1)],
      d = p2[0] - p1[0],
      u = clamp((t - p1[0]) / d),
      ma = p1 === p0 ? 0 : ((p2[j] - p0[j]) / (p2[0] - p0[0])) * d,
      mb = p3 === p2 ? 0 : ((p3[j] - p1[j]) / (p3[0] - p1[0])) * d,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * p1[j] +
      (u3 - 2 * u2 + u) * ma +
      (-2 * u3 + 3 * u2) * p2[j] +
      (u3 - u2) * mb
    );
  };
  return (t) => {
    const u = t - TUC,
      b = home(t);
    if (!b || u < W[0][0] || u > W.at(-1)[0]) return b;
    const end = home(TUC + W.at(-1)[0]),
      start = home(TUC + W[0][0]),
      L = [2.478 + door(), 2.738, 0.07],
      K = W.map((k) =>
        k.length == 1
          ? [k[0], ...(k[0] < 20 ? start : end).p]
          : k[1] == 0
            ? [k[0], ...L]
            : k,
      );
    const rest = (u > 21.9 && u < 31.9) || (u > Q.land && u < Q.slip + 0.05);
    const p = [1, 2, 3].map((j) => sp(K, u, j));
    if (u > Q.slip + 0.05 && u < Q.slip + 0.8)
      p[1] += 0.012 * sin((u - Q.slip) * 14);
    return {
      p,
      flap: rest ? 0.3 + 1.05 * max(0, sin(u * 1.9)) ** 2 : null,
      turn: rest ? 0.3 : 0.7 * sin(t * 3.3),
      still: rest ? 1 : 0,
      big: 0.86,
      lean: 0.38,
    };
  };
}
