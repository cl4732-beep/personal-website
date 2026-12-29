// The timing sheet. Time is in seconds; everything is read 12 times a second.
import { REST, SIT, track, blend } from './rig.js';
import { visit, V, HOME as MARK } from './visit.js';
export const BOW = {
  ...REST,
  rx: -0.03,
  ry: 0.004,
  pel: -16,
  spi: -22,
  che: -27,
  nec: -4,
  hp: 12,
  FL: [0.165, 0.052, 0.062, 0],
  FR: [0.15, 0.052, 0.062, 0],
  HL: [-0.178, 0.04, 0.06, 0],
  HR: [-0.15, 0.04, 0.06, 0],
  ta: 62,
  tc: 8,
  eL: -8,
  eR: -8,
};
export const UP = {
  ...REST,
  plant: 0,
  rx: 0,
  ry: -0.055,
  pel: 48,
  spi: 52,
  che: 54,
  nec: 38,
  hp: 4,
  FL: [0.158, 0.485, 0.082, 82, 6],
  FR: [0.158, 0.455, 0.082, 82, 6],
  HL: [-0.165, 0.04, 0.07, 0, 10],
  HR: [-0.12, 0.04, 0.066, 0, 8],
  hkL: 10,
  hkR: 16,
  ta: 34,
  tc: -10,
};
const sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
/** a bounding cub: hind feet push, long, front feet catch, gathered */
export function bound(p, big = 1) {
  const f = p * 2 * PI,
    P = { ...REST, plant: 0 },
    foot = (x0, reach, ph, h) => {
      const a = f + ph,
        u = cos(a),
        up = Math.max(0, sin(a));
      return [
        x0 + reach * u * big,
        0.05 + h * up * big,
        0.05,
        -30 * up + 12 * Math.max(0, -u),
      ];
    };
  P.FL = foot(0.085, 0.135, 0, 0.085);
  P.FR = foot(0.085, 0.13, -0.55, 0.08);
  P.HL = foot(-0.115, 0.15, 2.7, 0.075);
  P.HR = foot(-0.115, 0.145, 2.35, 0.07);
  P.hkL = 14 + 20 * cos(f + 2.9);
  P.hkR = 14 + 20 * cos(f + 2.6);
  P.ry = (0.022 + 0.034 * sin(f + 0.5)) * big;
  const flex = cos(f + 2.7) * 15 * big,
    rock = 8 * sin(f + 0.35) * big;
  P.pel = rock + flex * 0.75;
  P.spi = rock;
  P.che = rock - flex * 0.65;
  P.nec = rock * 0.5 - 12;
  P.hp = rock * 0.35 - 2;
  P.eL = P.eR = 22 + 12 * sin(f + 1);
  P.foldR = 35 + 30 * sin(f + 0.4);
  P.ta = 38 + 16 * sin(f - 0.8);
  P.tc = 10 * sin(f - 1.4);
  return P;
}
const C = {
  wake: 0,
  look: 1.0,
  you: 2.2,
  tilt: 3.1,
  shake: 6.9,
  see: 8.6,
  bow: 10.0,
  go: 11.35,
  turn: 12.75,
  back: 13.45,
  bonk: 14.75,
  sit: 15.2,
  up: 17.0,
  paw: 18.35,
  head: 19.3,
  stuck: 20.0,
  pop: 20.95,
  floor: 21.6,
  dry: 22.7,
  visit: 27.4,
  home: 71.1,
  her: 78,
  end: 27.0,
}; // the cub's own clock
/** The flowers open while the cub waits: everything after CUT happens SNOW seconds later. */
const CUT = 6.7,
  SNOW = 17;
export const at = (t) => (t > CUT ? t + SNOW : t);
export const CUES = {
  ...Object.fromEntries(Object.entries(C).map(([k, v]) => [k, at(v)])),
  flowers: CUT,
};
// ---- the head, first at everything
const HY = [
  [0, -6],
  [0.95, -6],
  [1.0, -34, 'hold'],
  [1.45, -31, 'snap'],
  [2.2, -31],
  [2.62, 27, 'snap'],
  [5.0, 27],
  [5.4, 24, 'snap'],
  [6.8, 24],
  [8.6, 6],
  [8.95, -22, 'snap'],
  [9.35, -14, 'snap'],
  [9.7, -2, 'snap'],
  [10.0, 6],
];
const HP = [
  [0, -9],
  [0.12, -9],
  [0.5, 1, 'snap'],
  [1.0, 1],
  [1.4, 6, 'snap'],
  [2.2, 5],
  [2.6, 3, 'snap'],
  [6.8, 2],
  [6.9, -8, 'snap'],
  [8.2, 0],
  [8.6, 1],
  [8.95, 13, 'snap'],
  [9.35, 7, 'snap'],
  [9.7, 11, 'snap'],
  [10.0, 12],
];
const HR = [
  [0, 0],
  [2.6, 0],
  [3.1, 0],
  [3.52, 25, 'snap'],
  [4.75, 23],
  [5.15, -21, 'snap'],
  [6.3, -20],
  [6.6, 0, 'snap'],
  [8.6, 0],
  [8.95, -9, 'snap'],
  [9.7, 5, 'snap'],
  [10, 0],
];
const OPEN = [
  [0, 0],
  [0.42, 0],
  [0.5, 0.35, 'hold'],
  [0.58, 1, 'hold'],
  [1.18, 1],
  [1.2, 0, 'hold'],
  [1.28, 0],
  [1.36, 1, 'hold'],
  [2.24, 1],
  [2.25, 0.15, 'hold'],
  [2.33, 0.6, 'hold'],
  [2.42, 1, 'hold'],
  [4.2, 1],
  [4.21, 0, 'hold'],
  [4.36, 1, 'hold'],
  [5.05, 1],
  [5.06, 0.1, 'hold'],
  [5.2, 1, 'hold'],
  [6.05, 1],
  [6.06, 0, 'hold'],
  [6.2, 1, 'hold'],
  [6.85, 1],
  [6.9, 0.05, 'hold'],
  [8.15, 0.05],
  [8.2, 0.7, 'hold'],
  [8.3, 1, 'hold'],
];
const FOLD = [
  [0, 78],
  [1.0, 78],
  [1.2, 18, 'snap'],
  [2.2, 14],
  [2.75, 84, 'snap'],
  [3.1, 84],
  [3.5, 70, 'soft'],
  [5.15, 70],
  [5.6, 96, 'snap'],
  [8.6, 88],
  [8.85, 6, 'snap'],
  [10, 10],
];
const h = (n) => {
  const q = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return q - Math.floor(q);
};
/** On the floor it has a life of its own. Each act: how long, where the head goes [turn, pitch, tilt], the eyes, how the soft ear hangs,
 *  how far the body goes along [pitch, side]. `me` means it is looking at the visitor. */
const ACTS = {
    fly: {
      d: 4.2,
      head: [-54, 17, 8],
      eye: [-0.35, 0.4],
      ear: 8,
      lean: [6, 9],
    }, // that butterfly, up on the shirt
    you: {
      d: 3.4,
      me: 1,
      head: [0, 10, 0],
      eye: [0, 0],
      ear: 30,
      lean: [0, 0],
    },
    sniff: {
      d: 4.0,
      head: [14, -27, -4],
      eye: [0, -0.5],
      ear: 74,
      lean: [-13, -3],
    }, // the floor smells of something
    tilt: {
      d: 4.4,
      me: 1,
      head: [0, 9, 23],
      eye: [0, 0],
      ear: 94,
      lean: [-6, -9],
    },
    back: { d: 3.6, head: [56, 6, 5], eye: [0.8, 0.1], ear: 40, lean: [3, -8] }, // the hole it came out of
    paw: {
      d: 4.4,
      me: 1,
      head: [0, 12, -9],
      eye: [0, 0],
      ear: 16,
      lean: [-2, 5],
    },
    low: {
      d: 4.6,
      me: 1,
      head: [-4, 1, -13],
      eye: [0.05, 0.25],
      ear: 96,
      lean: [-9, 6],
    },
  },
  FIRST = ['fly', 'you', 'sniff', 'tilt', 'back', 'paw', 'low'],
  AWAY = ['fly', 'sniff', 'back'],
  HOME = ['you', 'tilt', 'paw', 'low'];
const PLAN = [['tilt', 0]];
{
  let T = 0,
    was = '';
  for (let n = 0; n < 400; n++) {
    let k = FIRST[n];
    if (!k) {
      const L = n % 2 ? AWAY : HOME;
      k = L[Math.floor(h(n) * L.length)];
      if (k == was) k = L[(L.indexOf(k) + 1) % L.length];
    }
    PLAN.push([k, T]);
    was = k;
    T += ACTS[k].d * (0.66 + 0.34 * h(n + 70));
  }
}
function life(P, t, you) {
  let i = PLAN.findLastIndex((q) => q[1] <= t);
  if (i < 1) i = 1;
  const [k, T] = PLAN[i],
    A = ACTS[k],
    B = ACTS[PLAN[i - 1][0]],
    u = t - T,
    put = (Q) =>
      Q.me
        ? [Q.head[0] + you[0] - 27, Q.head[1] + you[1] - 3, Q.head[2]]
        : Q.head;
  const go = (a, b, at, d, how) =>
      track(
        [
          [at, a],
          [at + d, b, how],
        ],
        u,
      ),
    [y, p, r] = go(put(B), put(A), 0.25, 0.42, 'snap'),
    [f, s] = go(B.lean, A.lean, 0.42, 0.66, 'soft');
  P.hy = y;
  P.hp = p;
  P.hr = r;
  P.foldR = go(B.ear, A.ear, 0.32, 0.55, 'snap');
  P.bend = go(put(B)[0], put(A)[0], 0.44, 0.7, 'soft') * 0.32;
  [P.gx, P.gy] =
    u < 0.25
      ? u > 0.16
        ? A.eye.map((v, j) => v || (B.eye[j] ? -B.eye[j] * 0.5 : 0))
        : B.eye
      : A.eye;
  P.pel += f * 0.45;
  P.spi += f * 0.8;
  P.che += f * 0.9;
  P.nec += f * 0.9;
  P.rollP += s * 0.5;
  P.rollC += s * 0.55;
  P.rz += s * 0.0011;
  P.rx -= f * 0.0006;
  // it is never quite finished looking: two small corrections in every act, and the weight always on its way somewhere
  {
    const a = 5 + 6 * h(i + 21),
      q = h(i + 33) > 0.5 ? 1 : -1,
      w1 = 1.05 + 0.35 * h(i + 5),
      w2 = w1 + 0.7 + 0.5 * h(i + 6),
      k1 = track(
        [
          [w1, 0],
          [w1 + 0.42, 1, 'snap'],
          [w2, 1],
          [w2 + 0.42, -0.35, 'snap'],
        ],
        u,
      );
    P.hy += q * a * k1;
    P.hp += (h(i + 8) - 0.5) * 9 * k1;
    P.hr += q * 3.5 * k1;
    P.bend +=
      q *
      a *
      0.3 *
      track(
        [
          [w1 + 0.17, 0],
          [w1 + 0.8, 1, 'soft'],
          [w2 + 0.17, 1],
          [w2 + 0.8, -0.35, 'soft'],
        ],
        u,
      );
    P.eR += 7 * k1;
    const v = sin(t * 0.83) + 0.6 * sin(t * 1.37 + 2);
    P.rollC += 1.7 * v;
    P.rollP += 0.9 * v;
    P.hr += 0.5 * v;
    P.rz += 0.0011 * v;
    const br = sin((t * 2 * PI) / 1.9);
    P.breath = 1.9 * br;
    P.hp += 0.55 * br;
    P.ry += 0.0011 * br;
    P.tw +=
      5 * sin(t * 1.9) +
      (k == 'you'
        ? 9 * sin(t * 11) * ss(0.8, 1, u) * (1 - ss(1.5, 1.9, u))
        : 0);
  }
  // a turn of the head hides a blink; so does nothing at all
  const w = 1.5 + 1.6 * h(i),
    wink = (a, d) => u >= a && u < a + d;
  P.open =
    wink(0.33, 0.16) && Math.abs(put(A)[0] - put(B)[0]) > 12
      ? 0
      : wink(w, 0.16)
        ? 0
        : 1;
  P.wide = 0.85;
  const e = u - 2.1 - h(i + 9),
    flick = e > 0 && e < 0.5 ? 28 * sin(e * 40) * Math.exp(-e * 6) : 0;
  if (h(i + 3) > 0.5) P.flL = flick;
  else P.flR = flick;
  P.eL = P.eR = go(B.me ? 0 : -8, A.me ? 0 : -8, 0.3, 0.4, 'snap');
  if (k == 'fly') {
    const a = ss(0.7, 0.9, u) * (1 - ss(2.3, 2.6, u));
    P.tw += 15 * sin(2 * PI * 2 * (u - 0.7)) * a;
    P.wide = 1.1;
    P.hp += 3 * ss(2.4, 2.8, u);
    P.ry += 0.006 * ss(0.5, 1, u) * (1 - ss(3, 3.6, u));
  }
  if (k == 'sniff') {
    const a = ss(0.8, 1, u) * (1 - ss(2.7, 3, u)),
      n = Math.max(0, sin(2 * PI * 2.4 * (u - 0.8))) * a;
    P.hp -= 5 * n;
    P.nec -= 4 * n;
    P.hy += 11 * sin(2 * PI * 0.5 * (u - 0.8)) * a;
    if (u > 1 && u < 2.6) P.open = Math.min(P.open, 0.6);
  }
  if (k == 'paw') {
    const a = ss(0.9, 1.1, u) * (1 - ss(2.0, 2.2, u)),
      tap =
        Math.max(0, sin(2 * PI * 1.8 * (u - 1.1))) * (u > 1.1 && u < 2 ? 1 : 0);
    P.FR = [
      P.FR[0] + 0.03 * a,
      P.FR[1] + 0.058 * a - 0.018 * tap,
      P.FR[2],
      -34 * a - 10 * tap,
    ];
    P.rollC -= 5 * a;
  }
  if (k == 'low') {
    const a = ss(1, 1.6, u) * (1 - ss(3.6, 3.9, u));
    P.open = Math.min(P.open, 1 - 0.55 * a);
    P.ry -= 0.004 * a;
  }
}
// the body follows the head about a sixth of a second later, in one slow lean: [towards what it looks at, sideways]
const LEAN = [
  [0, [0, 0]],
  [1.12, [0, 0]],
  [1.72, [5, 8]],
  [2.36, [5, 8]],
  [2.98, [-5, -5]],
  [3.24, [-5, -5]],
  [3.9, [-13, 9]],
  [5.2, [-12, 8]],
  [5.82, [-7, -10]],
  [6.66, [-6, -8]],
  [7.0, [0, 0]],
  [8.76, [0, 0]],
  [9.34, [7, 8]],
  [9.6, [2, 2]],
];
/** What the cub does at time t. `you` is where the visitor is: how far to turn from its own facing. */
export function cub(
  t,
  you = [27, 3],
  see = { eye: [-2.5, 1.68, 6.76], sx: 0, sy: 0 },
) {
  if (t < CUT) return act(t, you, see);
  if (t >= CUT + SNOW) return act(t - SNOW, you, see);
  const a = act(CUT, you, see);
  snowed(a.P, t - CUT);
  return a;
}
/** It looks up at the tree, then at what comes down. It bites one, waits for another with its mouth open, and gets it on the nose. */
function snowed(P, f) {
  const k = track(
      [
        [0.9, 0],
        [1.2, 1, 'soft'],
        [16.35, 1],
        [16.7, 0, 'soft'],
      ],
      f,
    ),
    put = (n, K) => {
      P[n] += (track(K, f) - P[n]) * k;
    },
    late = (K, d) => track(K, f - d),
    br = sin((f * 2 * PI) / 2.3),
    lagHY = [
      [1.2, 24],
      [1.5, 44, 'snap'],
      [4.1, 44],
      [4.4, 33, 'snap'],
      [6.2, 33],
      [6.5, 41, 'snap'],
      [7.9, 41],
      [8.2, 47, 'snap'],
      [8.8, 47],
      [9.1, 22, 'snap'],
      [9.8, 22],
      [10.1, 6, 'snap'],
      [10.65, 6],
      [10.95, -18, 'snap'],
      [11.3, -12, 'snap'],
      [11.55, -4, 'snap'],
      [12.15, -4],
      [12.45, 20, 'snap'],
      [15.55, 18],
      [15.85, -34, 'snap'],
      [16.3, -34],
      [16.65, 24, 'snap'],
    ];
  const HPs = [
    [1.2, 2],
    [1.5, 27, 'snap'],
    [4.1, 27],
    [4.4, 24, 'snap'],
    [6.2, 24],
    [6.5, 28, 'snap'],
    [8.8, 28],
    [9.1, 24, 'snap'],
    [10.65, 26],
    [10.95, 23, 'snap'],
    [11.25, 10, 'snap'],
    [11.5, 3, 'snap'],
    [11.62, 19, 'snap'],
    [11.9, 8, 'snap'],
    [12.15, 8],
    [12.45, 29, 'snap'],
    [13.5, 29],
    [13.75, 12, 'snap'],
    [15.1, 9],
    [15.5, 9],
    [15.85, -7, 'snap'],
    [16.3, -9],
    [16.65, 2, 'snap'],
  ];
  put('hy', lagHY);
  put('hp', HPs);
  put('hr', [
    [1.2, 0],
    [2.4, 0],
    [2.75, -12, 'snap'],
    [4.1, -11],
    [4.4, 0, 'snap'],
    [10.95, 0],
    [11.3, -14, 'snap'],
    [11.62, 9, 'snap'],
    [12.1, 0, 'snap'],
    [13.6, 0],
    [13.95, 16, 'snap'],
    [15.1, 17],
    [15.5, 0, 'snap'],
    [16.65, 0],
  ]);
  P.jaw = track(
    [
      [11.36, 0],
      [11.5, 27, 'out'],
      [11.62, 0, 'hold'],
      [11.74, 0],
      [11.8, 19, 'out'],
      [11.92, 0, 'hold'],
      [12.6, 0],
      [12.85, 25, 'soft'],
      [13.5, 24],
      [13.62, 0, 'hold'],
    ],
    f,
  );
  P.cross = track(
    [
      [13.66, 0],
      [13.75, 1, 'hold'],
      [15.05, 1],
      [15.12, 0, 'hold'],
    ],
    f,
  );
  P.open = [
    [2.3, 0.16],
    [4.15, 0.16],
    [6.25, 0.12],
    [8.85, 0.16],
    [10.7, 0.12],
    [13.52, 0.12],
    [15.1, 0.3],
    [16.0, 0.16],
  ].some(([a, d]) => f >= a && f < a + d)
    ? 0
    : 1;
  P.wide = 0.7 + 0.35 * ss(1.2, 1.5, f) * (1 - ss(16.2, 16.6, f));
  P.gy = track(
    [
      [1.1, 0],
      [1.2, 0.5, 'hold'],
      [1.7, 0.2, 'soft'],
      [10.6, 0.2],
      [10.9, 0.6, 'hold'],
      [11.5, -0.2, 'snap'],
      [12.4, 0.5, 'hold'],
      [13.5, 0.4],
      [13.6, 0, 'hold'],
      [16.7, 0],
    ],
    f,
  );
  put('eL', [
    [1.2, 2],
    [1.4, -9, 'snap'],
    [11.45, -9],
    [11.6, 14, 'snap'],
    [12, -8, 'snap'],
    [13.55, -8],
    [13.7, 12, 'snap'],
    [15.2, 8],
    [16.6, 6],
  ]);
  P.eR = P.eL * 0.6;
  put('foldR', [
    [1.2, 96],
    [1.55, 22, 'snap'],
    [8.8, 26],
    [9.1, 60, 'snap'],
    [9.7, 24, 'snap'],
    [11.5, 24],
    [11.7, 82, 'snap'],
    [12.3, 30, 'snap'],
    [13.6, 30],
    [14.0, 94, 'snap'],
    [15.4, 90],
    [15.8, 30, 'snap'],
    [16.6, 92, 'snap'],
  ]);
  const up = late(
      [
        [1.2, 0],
        [1.9, 1, 'soft'],
        [10.9, 1],
        [11.5, 0.1, 'soft'],
        [12.4, 0.1],
        [13.0, 1.15, 'soft'],
        [13.6, 1.1],
        [14.0, 0.2, 'soft'],
        [16.4, 0, 'soft'],
      ],
      0,
    ),
    turn = (late(lagHY, 0.22) - 24) * k;
  P.nec += 9 * up;
  P.che += 7 * up;
  P.spi += 4 * up;
  P.bend = P.hy * 0.3;
  P.rollC += turn * 0.1;
  P.rollP += turn * 0.05;
  P.rz += 0.0002 * turn;
  P.breath = 1.6 * br;
  P.ry += 0.0012 * br;
  const n = f > 11.5 && f < 11.95 ? sin(((f - 11.5) / 0.45) * PI) : 0;
  P.ry += 0.01 * n;
  P.tw +=
    16 *
      sin(2 * PI * 2.3 * f) *
      (ss(9.4, 9.8, f) * (1 - ss(11.4, 11.6, f)) +
        ss(12.5, 12.8, f) * (1 - ss(13.5, 13.7, f))) +
    5 * sin(f * 1.7);
  // both hands forward a little, to be that much nearer the sky
  const r = ss(12.45, 12.9, f) * (1 - ss(13.6, 14.0, f));
  P.rollC += 4 * r * sin(f * 5);
  P.FR = [
    P.FR[0],
    P.FR[1] + 0.022 * r * max0(sin(f * 9)),
    P.FR[2],
    P.FR[3] || 0,
  ];
}
const max0 = (v) => Math.max(0, v);
function act(t, you, see) {
  if (t >= C.home) {
    const P = { ...SIT };
    life(P, t - C.home + 3, [22 + see.sx + 27, 3 + see.sy]);
    return {
      P,
      x: MARK.x,
      y: 0,
      z: MARK.z,
      yaw: MARK.yaw,
      glass: 0,
      hole: [0, 0, 0],
      shake: 0,
      tum: 0,
      grip: 0,
      bite: 0,
    };
  }
  if (t >= C.visit) return visit(t - C.visit, see);
  let P,
    x = 0.1,
    z = -0.62,
    yaw = -118,
    y = 0,
    glass = 1,
    hole = [0, 0, 0],
    g = 0;
  const lag = (K, d, k) => track(K, t - d) * k,
    br = sin((t * 2 * PI) / 2.3);
  if (t < C.bow) {
    P = { ...SIT };
    const w = ss(2.2, 2.6, t) * (1 - ss(8.4, 8.7, t));
    P.hy = track(HY, t) + (you[0] - 27) * w;
    P.hp = track(HP, t) + (you[1] - 3) * w;
    P.hr = track(HR, t);
    P.bend = lag(HY, 0.2, 0.3);
    P.rollC = lag(HR, 0.22, 0.12);
    P.open = track(OPEN, t);
    P.foldR = track(FOLD, t);
    P.eL = track(
      [
        [0, 16],
        [0.95, 16],
        [1.15, -6, 'snap'],
        [2.6, 2, 'snap'],
        [6.9, 6],
        [8.6, 10],
        [8.8, -12, 'snap'],
      ],
      t,
    );
    P.eR = P.eL * 0.6;
    P.flR = track(
      [
        [0, 10],
        [5.15, 10],
        [5.5, 34, 'snap'],
        [8.6, 14],
        [8.8, -4, 'snap'],
      ],
      t,
    );
    P.gx = track(
      [
        [0, 0],
        [0.95, 0],
        [0.96, -0.6, 'hold'],
        [1.4, 0, 'snap'],
        [2.12, 0],
        [2.13, 0.8, 'hold'],
        [2.6, 0, 'snap'],
        [8.52, 0],
        [8.53, -0.8, 'hold'],
        [8.95, -0.2, 'snap'],
      ],
      t,
    );
    P.gy = track(
      [
        [0, 0],
        [8.52, 0],
        [8.53, 0.9, 'hold'],
        [9.0, 0.4, 'snap'],
      ],
      t,
    );
    P.wide = track(
      [
        [0, 0.5],
        [2.5, 0.7],
        [3.4, 0.95, 'snap'],
        [6.6, 0.7],
        [8.6, 0.7],
        [8.8, 1.1, 'snap'],
      ],
      t,
    );
    P.breath = br * 0.9;
    P.ry += 0.0012 * br;
    {
      const [f, s] = track(LEAN, t);
      P.pel += f * 0.45;
      P.spi += f * 0.8;
      P.che += f * 0.9;
      P.nec += f * 0.5;
      P.rollP += s * 0.5;
      P.rollC += s * 0.55;
      P.rz += s * 0.0011;
      P.rx -= f * 0.0006;
    }
    P.tw =
      24 +
      track(
        [
          [0, 0],
          [2.7, 0],
          [3.0, 14, 'snap'],
          [3.3, -8, 'snap'],
          [3.6, 0, 'soft'],
          [8.9, 0],
          [9.2, 16, 'snap'],
          [9.5, -12, 'snap'],
          [9.8, 10, 'snap'],
        ],
        t,
      );
    // one front paw is put down again, because it can
    const p = ss(5.72, 5.85, t) * (1 - ss(5.95, 6.1, t));
    P.FR = [
      P.FR[0] + 0.018 * ss(5.75, 6.05, t) * (1 - ss(8, 8.4, t)),
      P.FR[1] + 0.028 * p,
      P.FR[2],
      -26 * p,
    ];
    P.rollC += 5 * p;
    // the shake starts at the nose and arrives late at the tail
    const s = ss(6.95, 7.2, t) * (1 - ss(7.75, 8.25, t));
    if (s > 0) {
      const w = 2 * PI * 4 * (t - 6.95),
        q = (d) => sin(w - d) * s;
      P.hr += 40 * q(0);
      P.hy += 15 * q(0.6);
      P.rollN = 26 * q(0.5);
      P.rollC += 15 * q(1.1);
      P.rollP = 9 * q(1.9);
      P.tw += 26 * q(2.6);
      P.foldL = 50 * Math.max(0, q(1.2));
      P.foldR = 60 + 40 * q(1.8);
      P.flL = 34 * q(1.0);
      P.flR = 34 * q(1.4);
      P.hp -= 6 * s;
      g = s;
    }
    // up on its feet when the butterfly comes low
    const u = ss(9.45, 9.95, t);
    if (u > 0) {
      const S = {
        ...REST,
        hy: P.hy,
        hp: P.hp,
        hr: P.hr,
        open: P.open,
        eL: P.eL,
        eR: P.eR,
        foldR: P.foldR,
        gx: P.gx,
        gy: P.gy,
        wide: P.wide,
        ta: 44,
      };
      P = blend(P, S, u);
      P.ry += 0.012 * sin(u * PI);
    }
  } else if (t < C.go) {
    // elbows down, bottom up, and then the wiggle that decides
    const u = track(
      [
        [10, 0],
        [10.32, 1.06, 'snap'],
        [10.6, 1],
      ],
      t,
    );
    P = blend({ ...REST, hp: 12, ta: 44, hy: -2 }, BOW, Math.min(1, u));
    const w = ss(10.45, 10.6, t) * (1 - ss(11.05, 11.15, t)),
      s = sin(2 * PI * 3 * (t - 10.45)) * w;
    P.rollP = 9 * s;
    P.rz = 0.012 * s;
    P.tw = 34 * sin(2 * PI * 3 * (t - 10.45) - 0.8) * w;
    P.wide = 1.12;
    P.hy = track(
      [
        [10, -2],
        [10.5, -14, 'snap'],
        [10.9, 8, 'snap'],
        [11.1, 2, 'snap'],
      ],
      t,
    );
    const c = ss(11.1, 11.33, t);
    P.ry -= 0.035 * c;
    P.rx -= 0.03 * c;
    P.hp += 6 * c;
    P.eL = P.eR = -8 + 30 * c;
    P.open = 1;
    P.gy = 0.3;
  } else if (t < C.bonk) {
    // away after the butterfly, a skid, and back towards us, faster than it can think
    const k = t - C.go,
      ph = k / 0.417;
    P = bound(ph, 1);
    const path = (t) =>
      t < C.turn
        ? [
            track(
              [
                [C.go, 0.1],
                [C.go + 0.35, 0.16, 'in'],
                [C.turn, 0.84, 'out'],
              ],
              t,
            ),
            track(
              [
                [C.go, -0.62],
                [C.go + 0.35, -1.15, 'in'],
                [C.turn, -3.3, 'out'],
              ],
              t,
            ),
          ]
        : [
            track(
              [
                [C.turn, 0.84],
                [C.back, 0.9, 'out'],
                [C.bonk, -0.1, 'soft'],
              ],
              t,
            ),
            track(
              [
                [C.turn, -3.3],
                [C.back, -3.42, 'out'],
                [C.back + 0.3, -3.0, 'in'],
                [C.bonk, -0.415, 'line'],
              ],
              t,
            ),
          ];
    [x, z] = path(t);
    yaw = track(
      [
        [C.go, -118],
        [C.go + 0.4, 78, 'soft'],
        [C.turn, 70],
        [C.back, -110, 'soft'],
        [C.bonk - 0.3, -106],
        [C.bonk, -90],
      ],
      t,
    );
    if (t > C.turn - 0.1 && t < C.back + 0.05) {
      const s =
        ss(C.turn - 0.1, C.turn + 0.12, t) *
        (1 - ss(C.back - 0.1, C.back + 0.05, t));
      P = blend(
        P,
        {
          ...BOW,
          ry: -0.03,
          pel: 10,
          hy: -34,
          foldR: 60,
          FL: [0.17, 0.052, 0.07, 0],
          FR: [0.15, 0.052, 0.07, 0],
        },
        s,
      );
      P.rollC = 12 * s;
    }
    if (t < C.go + 0.3) P = blend(BOW, P, ss(C.go, C.go + 0.16, t));
    P.wide = 1.1;
    P.hp += 5;
    if (t > C.bonk - 0.26) {
      const e = ss(C.bonk - 0.26, C.bonk, t);
      P.open = 1 - 0.2 * e;
    }
  } else if (t < C.up) {
    // the tile is not air
    const k = t - C.bonk;
    x = -0.1;
    yaw = -90;
    z = track(
      [
        [C.bonk, -0.372],
        [C.bonk + 0.17, -0.366, 'out'],
        [C.sit, -0.6, 'soft'],
        [C.up, -0.6],
      ],
      t,
    );
    const hit = {
      ...REST,
      ry: -0.012,
      rx: 0.03,
      pel: 12,
      spi: 0,
      che: -8,
      nec: -14,
      hp: 7,
      eL: -26,
      eR: -30,
      foldR: 80,
      FL: [0.17, 0.1, 0.06, 20],
      FR: [0.15, 0.14, 0.06, 30],
      ta: 70,
      open: 0.0,
    };
    const u = track(
      [
        [C.bonk, 0],
        [C.sit, 0],
        [C.sit + 0.42, 1, 'snap'],
      ],
      t,
    );
    P = blend(hit, { ...SIT, foldR: 30 }, clamp(u));
    P.hy = 0;
    if (t > C.sit) {
      P.hr = track(
        [
          [C.sit, 0],
          [15.75, -7, 'snap'],
          [15.95, 6, 'snap'],
          [16.15, 0, 'snap'],
          [16.2, 0],
          [16.55, 27, 'snap'],
          [C.up, 25],
        ],
        t,
      );
      P.hp = track(
        [
          [C.sit, 6],
          [15.7, -6, 'snap'],
          [16.2, 2, 'snap'],
          [C.up, 5],
        ],
        t,
      );
      P.open = track(
        [
          [C.sit, 0],
          [15.55, 0],
          [15.56, 0.4, 'hold'],
          [15.66, 0, 'hold'],
          [15.8, 1, 'hold'],
          [16.32, 1],
          [16.33, 0, 'hold'],
          [16.45, 1, 'hold'],
        ],
        t,
      );
      P.foldR = track(
        [
          [C.sit, 90],
          [16.2, 84],
          [16.5, 60, 'snap'],
          [C.up, 40],
        ],
        t,
      );
      P.wide = 0.95;
      P.breath = br;
      P.gx = P.gy = 0;
    }
  } else {
    // paws on the glass, like any cub at any window: one lands, then the other
    x = -0.1;
    yaw = -90;
    glass = 1;
    const u = ss(C.up, C.up + 0.36, t),
      G = -0.222;
    z = track(
      [
        [C.up, -0.6],
        [C.up + 0.4, G, 'soft'],
        [C.paw, G],
        [C.paw + 0.6, -0.145, 'soft'],
        [C.head, -0.145],
        [C.stuck, -0.02, 'soft'],
        [C.pop, 0.0],
        [C.floor - 0.12, 0.46, 'in'],
        [C.floor + 0.1, 0.53, 'out'],
      ],
      t,
    );
    const scr = t < C.paw ? ss(17.5, 17.6, t) * (1 - ss(18.15, 18.3, t)) : 0,
      w = 2 * PI * 3 * (t - 17.5);
    P = blend(SIT, UP, u);
    P.foldR = 30 + 40 * u;
    P.wide = 0.95;
    P.breath = br;
    P.eL = P.eR = -6 * u;
    {
      const l = ss(C.up + 0.1, C.up + 0.36, t),
        r = ss(C.up + 0.22, C.up + 0.5, t),
        at = (S, U, k) =>
          S.map(
            (v, i) =>
              v +
              (U[i] - v) * k +
              (i == 1 ? 0.05 * sin(k * PI) : i == 0 ? -0.03 * sin(k * PI) : 0),
          );
      P.FL = at([0.108, 0.052, 0.042, 0, 0], UP.FL, l);
      P.FR = at([0.098, 0.052, 0.042, 0, 0], UP.FR, r);
    }
    P.FL[1] += 0.045 * sin(w) * scr;
    P.FR[1] -= 0.045 * sin(w) * scr;
    P.rollC = 7 * sin(w) * scr;
    P.hy = 7 * sin(w) * scr;
    P.hr = track(
      [
        [C.up, 25],
        [17.4, -12, 'snap'],
        [18.2, 0],
        [18.4, 16, 'snap'],
        [19.2, 10],
      ],
      t,
    );
    P.tw = 20 * sin(2 * PI * 2.4 * t) * u;
    // first one paw: it feels about for the floor of a room it has never been in
    const a = ss(C.paw, C.paw + 0.5, t);
    if (a > 0) {
      const f =
          ss(C.paw + 0.5, C.paw + 0.62, t) * (1 - ss(C.head - 0.12, C.head, t)),
        n = sin(2 * PI * 2.6 * (t - C.paw - 0.5)) * f;
      P.FL = [
        0.158 + 0.062 * a,
        0.485 - 0.06 * a - 0.035 * n,
        0.082 - 0.012 * a,
        82 - 66 * a + 22 * n,
        6,
      ];
      P.gy = -0.6 * a;
      P.gx = 0.35 * a;
      P.hp = 4 - 8 * a;
      P.hy = -10 * a;
      P.cross = 0;
      hole = [-0.1 + 0.074 * 1.25, 0.485 * 1.25 - 0.05, 0.1 * a];
    }
    if (t > C.head) {
      const h = ss(C.head, C.stuck, t),
        st = ss(C.stuck, C.stuck + 0.1, t) * (1 - ss(C.pop - 0.1, C.pop, t)),
        q = sin(2 * PI * 3 * (t - C.stuck)) * st;
      P.hp = -4 + 6 * h;
      P.gx *= 1 - h;
      P.gy = -0.6 + 0.6 * h;
      P.hy = -10 * (1 - h) + 13 * q;
      P.hr = 10 * (1 - h) - 15 * q;
      P.rollC = 12 * q;
      P.rollP = -10 * q;
      P.open =
        h > 0.25 && h < 0.7
          ? 0.0
          : st > 0.5 && sin((t - C.stuck) * 9) > 0.2
            ? 0.1
            : 1;
      P.eL = P.eR = 46 * (1 - Math.abs(2 * h - 1)) + 10;
      P.foldR = 70 * (1 - h) + 10;
      hole = [-0.1 + 0.092 * (1 - h), 0.56 + 0.1 * h, 0.1 + 0.135 * h];
      P.FR = [
        0.158 + 0.05 * h,
        0.455 - 0.03 * h,
        0.082 - 0.01 * h,
        82 - 62 * h,
        6,
      ];
      P.FL = [0.22, 0.425 - 0.01 * h, 0.07, 16, 6];
    }
    {
      const g = ss(C.pop - 0.2, C.pop - 0.05, t) * (t < C.pop ? 1 : 0);
      P.ry -= 0.035 * g;
      z -= 0.045 * g;
      P.eL += 20 * g;
      P.eR += 20 * g;
      if (g > 0.5) P.open = 0.15;
    } // it gathers itself
    if (t > C.pop) {
      // all of it at once
      const k = ss(C.pop, C.floor, t),
        f = clamp((t - C.pop) / (C.floor - C.pop)),
        D = {
          ...REST,
          plant: 0,
          pel: 34,
          spi: 10,
          che: -16,
          nec: -24,
          hp: -14,
          FL: [0.19, 0.1, 0.055, 10],
          FR: [0.15, 0.12, 0.055, 0],
          HL: [-0.24, 0.12, 0.06, -50],
          HR: [-0.27, 0.14, 0.06, -50],
          hkL: 30,
          hkR: 30,
          ta: 60,
          eL: 34,
          eR: 34,
          foldR: 10,
          wide: 1.1,
        },
        L = {
          ...BOW,
          ry: -0.07,
          pel: -4,
          spi: -16,
          che: -20,
          nec: -26,
          hp: -20,
          foldR: 90,
          eL: 34,
          eR: 34,
          open: 0,
          HL: [-0.15, 0.04, 0.078, 0, 16],
          HR: [-0.12, 0.04, 0.078, 0, 16],
          ta: 78,
          tc: -20,
        };
      P = blend(P, D, ss(0, 0.35, f));
      y = 0.05 * (1 - f) * ss(0, 0.25, f) + 0.1 * sin(f * PI) * (1 - f);
      hole = [-0.1, 0.5, 0.26 + 1.6 * k];
      glass = t < C.floor ? 1 : 0;
      if (t > C.floor - 0.06) {
        P = blend(P, L, ss(C.floor - 0.06, C.floor + 0.08, t));
        y = 0;
      }
      if (t > C.floor + 0.3) {
        P = blend(L, SIT, ss(C.floor + 0.3, C.floor + 0.75, t));
        P.foldR = 90;
        P.open = t > C.floor + 0.65 ? 1 : 0;
        P.hp = track(
          [
            [C.floor + 0.3, -16],
            [C.floor + 0.85, 6, 'snap'],
          ],
          t,
        );
      }
      if (t > C.dry) {
        const s =
            ss(C.dry, C.dry + 0.2, t) * (1 - ss(C.dry + 0.8, C.dry + 1.25, t)),
          w = 2 * PI * 4 * (t - C.dry),
          q = (d) => sin(w - d) * s;
        P.hp = 6 - 12 * s;
        P.hr = 40 * q(0);
        P.hy = 15 * q(0.6);
        P.rollN = 26 * q(0.5);
        P.rollC = 15 * q(1.1);
        P.rollP = 9 * q(1.9);
        P.tw = 24 + 26 * q(2.6);
        P.foldL = 50 * Math.max(0, q(1.2));
        P.foldR = 80 + 40 * q(1.8);
        P.flL = 34 * q(1);
        P.flR = 34 * q(1.4);
        P.open = s > 0.1 ? 0.05 : 1;
        g = s;
        if (t > C.dry + 1.25) {
          P.hy = track(
            [
              [C.dry + 1.3, 0],
              [C.dry + 1.7, you[0] - 27, 'snap'],
            ],
            t,
          );
          P.hp = track(
            [
              [C.dry + 1.3, 6],
              [C.dry + 1.7, 10 + you[1] - 3, 'snap'],
              [C.dry + 2.7, 9 + you[1] - 3],
            ],
            t,
          );
          P.hr = track(
            [
              [C.dry + 2.3, 0],
              [C.dry + 2.7, 23, 'snap'],
            ],
            t,
          );
          P.foldR = track(
            [
              [C.dry + 1.3, 90],
              [C.dry + 1.5, 20, 'snap'],
              [C.dry + 2.35, 16],
              [C.dry + 2.9, 94, 'snap'],
            ],
            t,
          );
          P.wide = 0.95;
          P.breath = br;
          P.open = track(
            [
              [C.dry + 1.3, 1],
              [C.dry + 1.35, 0.1, 'hold'],
              [C.dry + 1.5, 1, 'hold'],
              [C.dry + 3.4, 1],
              [C.dry + 3.41, 0, 'hold'],
              [C.dry + 3.55, 1, 'hold'],
            ],
            t,
          );
          {
            const [f, q] = track(
              [
                [C.dry + 2.45, [0, 0]],
                [C.dry + 3.1, ACTS.tilt.lean],
              ],
              t,
            );
            P.pel += f * 0.45;
            P.spi += f * 0.8;
            P.che += f * 0.9;
            P.nec += f * 0.9;
            P.rollP += q * 0.5;
            P.rollC += q * 0.55;
            P.rz += q * 0.0011;
            P.rx -= f * 0.0006;
          }
          if (t >= C.dry + 4.8) {
            P = { ...SIT, breath: br };
            life(P, t - C.dry - 4.8, you);
          }
        }
      }
    }
  }
  return { P, x, y, z, yaw, glass, hole, shake: g };
}
