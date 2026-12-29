// The visit: what the cub does with your things, and how it is fetched home. `u` is seconds since it first looked at you.
// Places are measured from X0, the middle of the clearing. Feet are planted in the room and stay there; the body moves over them.
import { REST, SIT, STAND, LIE, track, blend } from './rig.js';
import { BOW, UP, bound } from './acts.js';
const sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  D = PI / 180,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k,
  wrap = (a) => ((((a + 540) % 360) + 360) % 360) - 180;
export const V = {
  walk: 0.25,
  books: 2.9,
  sneeze: 5.3,
  see: 6.6,
  turn: 6.85,
  bow: 7.65,
  bite: 8.6,
  tug: 9.05,
  snap: 11.3,
  ball: 12.0,
  chase: 13.35,
  skid: 14.75,
  back: 15.3,
  aim: 15.85,
  leap: 16.7,
  hit: 16.95,
  belly: 17.55,
  up: 19.3,
  sit: 19.9,
  come: 21.4,
  glass: 23.05,
  nose: 24.3,
  drop: 27.1,
  run: 27.55,
  sit2: 29.5,
  howl1: 32.0,
  howl2: 34.1,
  father: 35.9,
  rise: 33.2,
  wade: 34.2,
  near: 37.8,
  face: 38.2,
  take: 39.5,
  lift: 39.9,
  pull: 40.7,
  home: 42.0,
  down: 42.9,
  free: 43.7,
  leave: 44.2,
  lie: 47.4,
  end: 48.6,
};
export const CUB = 1.25,
  HOME = { x: 0.1, z: -0.62, yaw: -118 },
  PANE = 1.46,
  HEM = [-0.84, 0.298, 0.416],
  BR = 0.115;
// ---- where the body goes
const X = [
    [0.25, -0.1],
    [2.9, -1.04, 'soft'],
    [6.85, -1.04],
    [7.6, -1.24, 'soft'],
    [8.42, -1.24],
    [8.6, -1.18, 'out'],
    [9.05, -1.18],
    [9.3, -1.24, 'out'],
    [9.95, -1.22],
    [10.2, -1.3, 'out'],
    [10.9, -1.27],
    [11.25, -1.4, 'in'],
    [11.62, -1.6, 'out'],
    [13.35, -1.6],
    [13.6, -1.66],
    [14.75, -2.72, 'soft'],
    [15.2, -2.86, 'out'],
    [15.3, -2.86],
    [15.85, -2.84],
    [16.7, -2.86],
    [16.98, -2.56, 'line'],
    [17.5, -2.26, 'out'],
    [21.4, -2.26],
    [23.0, -2.1, 'soft'],
    [27.55, -2.1],
    [29.35, -0.22, 'soft'],
    [29.8, -0.12, 'out'],
  ],
  Z = [
    [0.25, 0.53],
    [1.0, 0.56],
    [2.9, 0.575, 'soft'],
    [6.85, 0.575],
    [7.6, 0.575],
    [13.35, 0.575],
    [15.2, 0.6],
    [16.7, 0.62],
    [16.98, 0.74, 'line'],
    [17.5, 0.74],
    [21.4, 0.74],
    [23.0, PANE - 0.215, 'soft'],
    [27.1, PANE - 0.215],
    [27.5, PANE - 0.33, 'soft'],
    [28.4, 0.72, 'soft'],
    [29.5, 0.4, 'soft'],
    [30.1, 0.34, 'soft'],
  ],
  YAW = [
    [0.25, -90],
    [1.05, -180, 'soft'],
    [2.1, -180],
    [2.9, -205, 'soft'],
    [6.85, -205],
    [7.6, -338, 'soft'],
    [13.3, -338],
    [13.68, -180, 'soft'],
    [15.3, -180],
    [15.9, -26, 'soft'],
    [17.6, -20],
    [19.35, -20],
    [19.95, -84, 'soft'],
    [21.4, -84],
    [22.2, -76, 'soft'],
    [23.0, -90, 'soft'],
    [27.3, -90],
    [27.75, 14, 'soft'],
    [28.5, 6],
    [29.35, 4],
    [29.95, -84, 'soft'],
  ];
export const body = (u) => [track(X, u), track(Z, u), track(YAW, u)];
// ---- four feet that do not slide
export const OFF = {
    FL: [0.074, -0.052],
    FR: [0.074, 0.052],
    HL: [-0.158, -0.054],
    HR: [-0.158, 0.054],
  },
  OFFM = {
    FL: [0.132, -0.066],
    FR: [0.132, 0.066],
    HL: [-0.33, -0.066],
    HR: [-0.33, 0.066],
  };
export const GAIT = {
  walk: {
    p: 0.62,
    st: 0.62,
    ph: { HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 },
    h: 0.04,
  },
  trot: {
    p: 0.44,
    st: 0.52,
    ph: { HL: 0, FR: 0.04, HR: 0.5, FL: 0.54 },
    h: 0.05,
  },
  big: {
    p: 1.0,
    st: 0.64,
    ph: { HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 },
    h: 0.075,
  },
};
const put = ([x, z, yaw], [lx, lz], s) => {
    const c = cos(yaw * D),
      d = sin(yaw * D);
    return [x + (lx * c + lz * d) * s, z + (-lx * d + lz * c) * s];
  },
  take = ([x, z, yaw], [wx, wz], s) => {
    const c = cos(yaw * D),
      d = sin(yaw * D),
      a = (wx - x) / s,
      b = (wz - z) / s;
    return [a * c - b * d, a * d + b * c];
  };
function step(f, u, G, at, off, s) {
  const q = u / G.p - G.ph[f],
    n = Math.floor(q),
    e = q - n,
    plant = (n) => put(at((n + G.ph[f] + G.st / 2) * G.p), off[f], s);
  return { n, e, plant, touch: (n) => (n + G.ph[f]) * G.p };
}
export function feet(P, u, G, at, off, s, w = 1) {
  for (const f of ['FL', 'FR', 'HL', 'HR']) {
    const { n, e, plant } = step(f, u, G, at, off, s),
      z = f[1] == 'L' ? -1 : 1,
      a = plant(n);
    let g = a,
      up = 0;
    if (e > G.st) {
      const b = plant(n + 1),
        k = (e - G.st) / (1 - G.st),
        d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        kk = k * k * (3 - 2 * k);
      g = [mix(a[0], b[0], kk), mix(a[1], b[1], kk)];
      up = sin(k * PI) * Math.min(1, d / (0.07 * s));
    }
    const [lx, lz] = take(at(u), g, s),
      o = P[f];
    P[f] = [
      mix(o[0], lx, w),
      o[1] + G.h * up * w,
      mix(o[2], lz * z, w),
      -34 * up * w,
      o[4] || 0,
    ];
    if (f[0] == 'H') P['hk' + f[1]] += 16 * up * w;
  }
}
export function sway(P, u, G, at, k = 1) {
  const a = at(u - 0.06),
    b = at(u + 0.06),
    v = clamp(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12 / 0.3) * k,
    f = (u / G.p) * 2 * PI;
  P.ry += (0.006 * sin(2 * f + 0.4) - 0.004) * v;
  P.rollP += 5 * sin(f) * v;
  P.rollC -= 4.5 * sin(f) * v;
  P.bend += clamp(wrap(at(u + 0.25)[2] - at(u)[2]) * 0.5, -26, 26);
  P.hp += 1.6 * sin(2 * f + 1.4) * v;
  P.tw += 13 * sin(f - 0.6) * v;
  P.pel += 1.5 * sin(2 * f) * v;
  return v;
}
// ---- the football: it comes in the way it always does when somebody pulls the shirt
export function ball(u) {
  if (u < V.ball) return null;
  let x,
    y = 0,
    z = 0.8;
  if (u < V.hit) {
    x = track(
      [
        [V.ball, 1.3],
        [V.ball + 2.7, -2.36, 'out'],
      ],
      u,
    );
    let k = u - V.ball + 0.2,
      T = [
        [0.42, 0.72],
        [0.2, 0.5],
        [0.08, 0.32],
        [0.025, 0.18],
      ];
    for (const [h, d] of T) {
      if (k < d) {
        const q = k / d;
        y = 4 * h * q * (1 - q);
        break;
      }
      k -= d;
    }
  } else {
    const k = u - V.hit;
    x = track(
      [
        [V.hit, -2.36],
        [V.hit + 3.3, 0.24, 'out'],
      ],
      u,
    );
    z = track(
      [
        [V.hit, 0.8],
        [V.hit + 0.5, 0.84],
        [V.hit + 1.6, 0.7, 'soft'],
        [V.hit + 3.3, 0.46, 'soft'],
      ],
      u,
    );
    for (const [h, a, d] of [
      [0.13, 0, 0.4],
      [0.05, 0.4, 0.25],
    ])
      if (k > a && k < a + d) {
        const q = (k - a) / d;
        y = 4 * h * q * (1 - q);
      }
  }
  return [x, y + BR, z, -x / BR];
}
/** the hem after it is let go: [sideways, up, out] */
export function hem(u, from) {
  const k = u - V.snap;
  if (k < 0 || k > 3.2) return [0, 0, 0];
  const e = Math.exp(-k * 1.9),
    c = cos(k * 2 * PI * 1.35);
  return [
    from[0] * e * c,
    from[1] * e * c * 0.6 + 0.012 * e * sin(k * 9),
    from[2] * e * c + 0.05 * e * sin(k * 2 * PI * 1.35),
  ];
}

const LIMP = {
  ...REST,
  plant: 0,
  pel: 66,
  spi: 64,
  che: 58,
  nec: -2,
  hp: -26,
  hr: 10,
  FL: [0.15, 0.25, 0.05, -50],
  FR: [0.14, 0.235, 0.05, -50],
  HL: [0.062, 0.165, 0.052, -14],
  HR: [0.05, 0.15, 0.052, -14],
  hkL: 10,
  hkR: 14,
  ta: 128,
  tc: 26,
  eL: 34,
  eR: 34,
  foldR: 60,
  wide: 0.5,
  open: 0.45,
};
const ONBACK = {
  ...REST,
  plant: 0,
  ry: -0.03,
  pel: -20,
  spi: -20,
  che: -22,
  nec: -58,
  hp: 0,
  FL: [0.13, 0.12, 0.062, -50],
  FR: [0.1, 0.1, 0.062, -60],
  HL: [-0.14, 0.1, 0.085, -30],
  HR: [-0.12, 0.085, 0.085, -40],
  hkL: 40,
  hkR: 46,
  ta: 20,
  eL: 30,
  eR: 30,
  foldR: 10,
  foldL: 10,
  wide: 1,
};
/** eyes on a thing in the room: turn and pitch for a head at `h` metres */
const toward = ([x, z, yaw], p, h = 0.5) => {
  const dx = p[0] - x,
    dz = p[2] - z;
  return [
    clamp(wrap(-Math.atan2(dz, dx) / D - yaw), -66, 66),
    clamp(Math.atan2(p[1] - h, Math.hypot(dx, dz)) / D, -34, 34),
  ];
};
/** One howl: muzzle up, ears flat, eyes shut, and everything it has. */
export function howl(P, t, a, d, big = 1) {
  const k = ss(a - 0.45, a, t) * (1 - ss(a + d, a + d + 0.4, t));
  if (k <= 0) return 0;
  const on = ss(a, a + 0.16, t) * (1 - ss(a + d - 0.12, a + d + 0.05, t)),
    v = sin(t * 2 * PI * 5.3) * on;
  P.hp = mix(P.hp, 40 * big + 1.5 * v, k);
  P.nec = mix(P.nec, 34 * big, k);
  P.hy *= 1 - k * 0.22;
  P.hr *= 1 - k;
  P.jaw = Math.max(P.jaw || 0, 27 * on + 2 * v);
  P.eL = mix(P.eL, 34, k);
  P.eR = mix(P.eR, 34, k);
  P.foldR = mix(P.foldR, 14, k);
  if (k > 0.55) P.open = 0;
  P.che += 5 * k;
  P.breath += 3 * on;
  return on;
}

export function visit(u, see) {
  // see: { eye:[x,y,z] from X0, sx, sy, music }
  const at = body(u);
  let P = { ...REST },
    y = 0,
    tum = 0,
    grip = 0,
    bite = 0,
    [x, z, yaw] = at;
  const me = toward(at, see.eye, 0.55),
    br = sin((u * 2 * PI) / 1.9),
    ear = (a) => {
      P.eL = P.eR = a;
    };
  me[0] = clamp(me[0] + see.sx * 0.8, -62, 62);
  me[1] += see.sy * 0.8 + 3;
  const h1 = (K) => track(K, u);
  if (u < V.see) {
    // to the books, nose first
    P.ta = 34;
    const w = 1 - ss(V.books, V.books + 0.1, u);
    sway(P, u, GAIT.walk, body);
    feet(P, u, GAIT.walk, body, OFF, CUB);
    const n = Math.max(0, sin(2 * PI * 2.4 * u)),
      sn = ss(0.7, 1.1, u) * (1 - ss(4.3, 4.45, u));
    P.nec =
      h1([
        [0.3, 0],
        [1.0, -34, 'snap'],
        [2.7, -32],
        [3.1, -20, 'snap'],
        [4.45, -20],
        [5.0, 14, 'soft'],
        [5.27, 18],
        [5.36, -26, 'snap'],
        [6.1, 0, 'soft'],
      ]) -
      3 * n * sn;
    P.hp +=
      h1([
        [0.3, 4],
        [1.0, -34, 'snap'],
        [2.7, -34],
        [3.1, -12, 'snap'],
        [4.45, -9],
        [5.0, 24, 'soft'],
        [5.27, 31],
        [5.36, -36, 'snap'],
        [5.9, 2, 'snap'],
      ]) -
      4 * n * sn;
    P.hy =
      P.bend * 0.7 +
      h1([
        [0.9, 0],
        [1.4, 16, 'snap'],
        [1.9, -14, 'snap'],
        [2.6, 0],
        [3.0, 14, 'snap'],
        [3.7, -16, 'snap'],
        [4.4, 0, 'snap'],
      ]) *
        1;
    ear(
      h1([
        [0, 0],
        [1, 14],
        [4.4, 10],
        [5.0, 34, 'soft'],
        [5.36, -20, 'hold'],
        [5.7, 6, 'snap'],
      ]),
    );
    P.foldR = h1([
      [0, 90],
      [1, 60],
      [5.3, 40],
      [5.36, 100, 'hold'],
      [6.2, 60],
    ]);
    P.open =
      u < 0.2
        ? 1
        : u > 4.75 && u < 5.27
          ? 0.3
          : u >= 5.2 && u < 5.75
            ? 0
            : (u > 1.9 && u < 2.06) || (u > 3.4 && u < 3.52)
              ? 0
              : 1;
    P.jaw = u >= 5.3 && u < 5.5 ? 16 : 0;
    if (u > 5.3 && u < 5.6) {
      P.che -= 16 * (1 - ss(5.36, 5.6, u));
      P.ry -= 0.03 * (1 - ss(5.36, 5.6, u));
    }
    const q = ss(5.72, 5.8, u) * (1 - ss(6.15, 6.4, u));
    P.hr = 24 * sin(2 * PI * 4 * (u - 5.7)) * q;
    P.tw += 14 * sin(u * 9) * ss(3, 3.3, u);
    if (u < 0.5)
      P = blend({ ...SIT, hy: P.hy, hp: P.hp, foldR: 90 }, P, ss(0.05, 0.5, u));
  } else if (u < V.bow + 0.02) {
    // something behind it moved
    const t = toward(at, HEM, 0.3);
    sway(P, u, GAIT.trot, body);
    feet(P, u, GAIT.trot, body, OFF, CUB);
    const k = track(
      [
        [V.see, 0],
        [V.see + 0.36, 1, 'snap'],
      ],
      u,
    );
    P.hy = mix(0, t[0], k);
    P.hp = mix(2, t[1] - 4, k);
    P.nec = -8 * k;
    ear(-12 * k);
    P.foldR = 60 - 55 * k;
    P.wide = 1.1;
    P.open = u > 6.72 && u < 6.86 ? 0 : 1;
    P.bend = clamp(P.bend + P.hy * 0.3, -30, 30);
    P.ta = 40;
  } else if (u < V.snap) {
    // stalk, bite, pull
    const w = ss(7.85, 7.95, u) * (1 - ss(8.32, 8.42, u)),
      s = sin(2 * PI * 3 * (u - 7.85)) * w;
    P = blend(
      { ...REST, hp: 0, ta: 40 },
      { ...BOW, hp: -4, nec: -20 },
      ss(V.bow, V.bow + 0.28, u),
    );
    P.rollP = 9 * s;
    P.rz = 0.012 * s;
    P.tw = 34 * sin(2 * PI * 3 * (u - 7.85) - 0.8) * w;
    P.wide = 1.1;
    ear(-10);
    const g = ss(8.42, 8.58, u);
    if (g > 0) {
      P = blend(
        P,
        {
          ...BOW,
          ry: 0.012,
          che: -20,
          nec: -16,
          hp: -2,
          pel: -8,
          spi: -14,
          eL: 14,
          eR: 14,
          foldR: 60,
          ta: 66,
          wide: 0.8,
        },
        g,
      );
      bite = u >= V.bite ? 1 : 0;
      P.jaw = u < V.bite ? 20 * g : 5;
    }
    // three tries, each with more of the body in it
    let pull = 0;
    for (const [a, k] of [
      [9.05, 0.6],
      [9.95, 0.85],
      [10.9, 1.25],
    ]) {
      const e = u - a;
      if (e > 0 && e < 0.75)
        pull = Math.max(pull, k * ss(0, 0.12, e) * (1 - ss(0.42, 0.75, e)));
    }
    P.pel -= 10 * pull;
    P.ry -= 0.03 * pull;
    P.rx -= 0.045 * pull;
    P.nec += 7 * pull;
    P.hp += 9 * pull;
    P.eL += 22 * pull;
    P.eR += 22 * pull;
    P.open = pull > 0.5 ? 0.25 : 1;
    P.HL = [P.HL[0] + 0.02 * pull, P.HL[1], P.HL[2] + 0.012 * pull, 0];
    P.HR = [P.HR[0] + 0.02 * pull, P.HR[1], P.HR[2] + 0.012 * pull, 0];
    const sh = ss(10.0, 10.1, u) * (1 - ss(10.45, 10.55, u)),
      v = sin(2 * PI * 4 * (u - 10)) * sh;
    P.hy += 15 * v;
    P.hr += 15 * sin(2 * PI * 4 * (u - 10) - 0.7) * sh;
    P.rollC += 8 * v;
    P.tw += 22 * sin(u * 14) * ss(8.8, 9, u);
    if (u > 9.62 && u < 9.76) P.open = 0;
  } else if (u < V.chase) {
    // it lets go, all at once
    const k = u - V.snap,
      S = {
        ...SIT,
        FL: [0.125, 0.11, 0.07, 20],
        FR: [0.105, 0.13, 0.07, 30],
        HL: [0.075, 0.055, 0.112, 40, 24],
        HR: [0.07, 0.055, 0.112, 40, 24],
        pel: 62,
        spi: 58,
        che: 46,
        nec: 26,
        hp: 10,
        plant: 0,
      };
    P = blend({ ...BOW, hp: 14, pel: 4 }, S, ss(0, 0.24, k));
    y = 0.035 * sin(clamp(k / 0.28) * PI);
    P = blend(
      P,
      {
        ...SIT,
        HL: [0.03, 0.038, 0.105, 10, 20],
        HR: [0.03, 0.038, 0.105, 10, 20],
      },
      ss(0.5, 0.8, k),
    );
    P.open = k < 0.3 ? 0 : k > 0.75 && k < 0.9 ? 0 : 1;
    P.wide = 1.15;
    ear(
      track(
        [
          [0, 34],
          [0.4, -14, 'snap'],
          [1, 0],
        ],
        k,
      ),
    );
    P.foldR = track(
      [
        [0, 10],
        [0.35, 100, 'snap'],
        [0.9, 40],
      ],
      k,
    );
    P.rollC = 9 * sin(k * 16) * Math.exp(-k * 4);
    const b = ball(u),
      f = toward(at, b || [1.3, 0.5, 0.8], 0.45),
      m = track(
        [
          [V.ball + 0.05, 0],
          [V.ball + 0.4, 1, 'snap'],
        ],
        u,
      );
    P.hy = mix(
      track(
        [
          [0.5, 0],
          [0.8, me[0], 'snap'],
        ],
        k,
      ),
      f[0],
      m,
    );
    P.hp = mix(
      track(
        [
          [0, -10],
          [0.5, 2, 'snap'],
          [0.8, me[1], 'snap'],
        ],
        k,
      ),
      f[1],
      m,
    );
    P.bend = P.hy * 0.3;
    P.hr = track(
      [
        [0.9, 0],
        [1.2, 0],
      ],
      k,
    );
  } else if (u < V.back) {
    // after it; far too fast to stop
    const k = u - V.chase;
    P = bound(k / 0.4, 1);
    P.wide = 1.1;
    P = blend({ ...SIT, wide: 1.1, hp: 8 }, P, ss(0, 0.26, k));
    const s =
      ss(V.skid - 0.16, V.skid + 0.06, u) * (1 - ss(V.back - 0.12, V.back, u));
    P = blend(
      P,
      {
        ...BOW,
        ry: -0.02,
        pel: 8,
        hy: -30,
        foldR: 60,
        FL: [0.185, 0.052, 0.07, 0],
        FR: [0.165, 0.052, 0.07, 0],
        ta: 70,
        wide: 1.15,
      },
      s,
    );
    P.rollC += 10 * s;
  } else if (u < V.leap) {
    // it sneaks up on something that is standing still
    sway(P, u, GAIT.trot, body);
    feet(P, u, GAIT.trot, body, OFF, CUB);
    const f = toward(at, ball(u), 0.4),
      S = ss(V.aim, V.aim + 0.25, u);
    P.hy = f[0];
    P.hp = f[1] - 2;
    P.wide = 1.15;
    ear(-12);
    P.foldR = 5;
    const w = ss(16.08, 16.18, u) * (1 - ss(16.5, 16.6, u)),
      s = sin(2 * PI * 3.2 * (u - 16.08)) * w;
    P = blend(P, { ...BOW, hy: f[0], hp: f[1] + 8, wide: 1.15 }, S);
    P.rollP += 9 * s;
    P.rz += 0.012 * s;
    P.tw = 34 * sin(2 * PI * 3.2 * (u - 16.08) - 0.8) * w;
    P.ry -= 0.03 * ss(16.56, 16.68, u);
    P.open = 1;
  } else if (u < V.sit) {
    // the ball is not where it was
    const k = clamp((u - V.leap) / (V.hit - V.leap)),
      J = {
        ...REST,
        plant: 0,
        pel: 26,
        spi: 18,
        che: 6,
        nec: -6,
        hp: -12,
        FL: [0.215, 0.2, 0.05, 26],
        FR: [0.2, 0.215, 0.05, 26],
        HL: [-0.24, 0.1, 0.06, -50],
        HR: [-0.26, 0.12, 0.06, -50],
        hkL: 30,
        hkR: 30,
        ta: 56,
        eL: 24,
        eR: 24,
        wide: 1.15,
      };
    P = blend({ ...BOW, wide: 1.15 }, J, ss(0, 0.6, k));
    y =
      0.17 *
      sin(clamp(k * 0.82) * PI) *
      (u < V.hit ? 1 : 1 - ss(V.hit, V.hit + 0.15, u));
    const L = {
      ...BOW,
      ry: -0.06,
      nec: -34,
      hp: -34,
      che: -26,
      plant: 0,
      open: 0,
      eL: 34,
      eR: 34,
      foldR: 90,
    };
    P = blend(P, L, ss(V.hit - 0.04, V.hit + 0.1, u));
    tum = track(
      [
        [V.hit + 0.08, 0],
        [V.belly, 176, 'soft'],
        [V.belly + 0.5, 184],
        [V.up - 0.3, 176],
        [V.up - 0.25, 180],
        [V.up + 0.15, 330, 'soft'],
        [V.up + 0.3, 360, 'out'],
      ],
      u,
    );
    const b =
      ss(V.hit + 0.15, V.belly - 0.1, u) * (1 - ss(V.up - 0.1, V.up + 0.2, u));
    P = blend(P, ONBACK, b);
    if (u > V.up) P = blend(P, REST, ss(V.up + 0.05, V.up + 0.4, u));
    if (b > 0) {
      const e =
          ss(V.belly + 0.15, V.belly + 0.3, u) *
          (1 - ss(V.up - 0.45, V.up - 0.3, u)),
        c = 2 * PI * 1.9 * (u - V.belly);
      P.FL = [
        P.FL[0] + 0.03 * sin(c) * e,
        P.FL[1] - 0.035 * Math.max(0, sin(c)) * e,
        P.FL[2],
        P.FL[3] + 26 * sin(c) * e,
      ];
      P.FR = [
        P.FR[0] + 0.03 * sin(c + 2.4) * e,
        P.FR[1] - 0.035 * Math.max(0, sin(c + 2.4)) * e,
        P.FR[2],
        P.FR[3] + 26 * sin(c + 2.4) * e,
      ];
      P.HL[1] -= 0.02 * sin(c * 0.7) * e;
      P.HR[1] -= 0.02 * sin(c * 0.7 + 1.8) * e;
      P.hy =
        38 *
        track(
          [
            [V.belly, 0],
            [V.belly + 0.35, 1, 'snap'],
            [V.up - 0.3, 1],
            [V.up, 0, 'snap'],
          ],
          u,
        ) *
        b;
      P.hr += 8 * sin(u * 3) * e;
      P.tw = 26 * sin(u * 12) * e;
      P.rollP += 7 * sin(c * 0.5) * e;
      P.open = u < V.belly + 0.15 ? 0 : u > 18.4 && u < 18.55 ? 0 : 1;
    }
  } else if (u < V.come) {
    // it has just remembered that you are there
    const k = u - V.sit;
    P = blend({ ...REST }, { ...SIT, breath: br * 1.6 }, ss(0, 0.4, k));
    const f = ss(0, 0.3, k),
      late = track(
        [
          [0.75, 0],
          [1.1, 1, 'snap'],
        ],
        k,
      ),
      sp = see.music ? toward(at, [-1.16, 1.15, 0.1], 0.5) : null;
    const t = sp && k < 0.75 ? sp : me;
    P.hy = t[0] * f;
    P.hp = t[1] * f;
    P.bend = P.hy * 0.3 * ss(0.17, 0.8, k);
    P.hr = 23 * late;
    P.rollC = 5 * late;
    P.foldR = track(
      [
        [0, 20],
        [0.7, 12],
        [1.15, 96, 'snap'],
      ],
      k,
    );
    P.wide = 1;
    P.open = (k > 0.3 && k < 0.44) || (k > 1.28 && k < 1.42) ? 0 : 1;
    P.tw += 12 * sin(u * 10) * ss(0.9, 1.1, k);
    ear(-4);
  } else if (u < V.glass) {
    // slowly, in case you are the kind that runs away
    sway(P, u, GAIT.walk, body, 0.7);
    feet(P, u, GAIT.walk, body, OFF, CUB);
    P.hy = me[0];
    P.hp = me[1];
    P.nec = 4;
    P.hr = track(
      [
        [V.come, 23],
        [V.come + 0.35, 0, 'snap'],
      ],
      u,
    );
    P.wide = 1.1;
    ear(-6);
    P.foldR = 70;
    P.ta = 34;
    P.open = u > 22.2 && u < 22.34 ? 0 : 1;
    P = blend(
      { ...SIT, hy: me[0], hp: me[1], hr: P.hr, foldR: 96 },
      P,
      ss(V.come, V.come + 0.35, u),
    );
  } else if (u < V.run) {
    // paws on the glass: this time the glass is yours
    const k = u - V.glass,
      up = ss(0, 0.36, k) * (1 - ss(V.drop, V.drop + 0.34, u)),
      at4 = (S, U, k) =>
        S.map(
          (v, i) =>
            v +
            ((U[i] ?? 0) - v) * k +
            (i == 1 ? 0.05 * sin(k * PI) : i == 0 ? -0.03 * sin(k * PI) : 0),
        );
    P = blend(REST, UP, up);
    const l = ss(0.08, 0.34, k) * (1 - ss(V.drop + 0.05, V.drop + 0.35, u)),
      r = ss(0.2, 0.48, k) * (1 - ss(V.drop, V.drop + 0.3, u));
    P.FL = at4(REST.FL.concat(0), UP.FL, l);
    P.FR = at4(REST.FR.concat(0), UP.FR, r);
    const n = ss(V.nose, V.nose + 0.5, u) * (1 - ss(26.5, 26.9, u)),
      tilt = track(
        [
          [25.0, 0],
          [25.35, 1, 'snap'],
          [26.1, 1],
          [26.45, -0.55, 'snap'],
          [26.9, 0, 'soft'],
        ],
        u,
      );
    P.hy = me[0] * 0.6;
    P.hp = mix(me[1], 12, n);
    P.rx += 0.035 * n;
    P.nec += -8 * n;
    P.hr = 24 * tilt;
    P.rollC += 5 * tilt;
    P.foldR = track(
      [
        [V.glass, 60],
        [25.0, 20],
        [25.4, 98, 'snap'],
        [26.1, 90],
        [26.5, 14, 'snap'],
      ],
      u,
    );
    P.flR = 16 * sin(u * 30) * ss(25.4, 25.45, u) * (1 - ss(25.5, 25.8, u));
    P.wide = 1.12;
    P.breath = br * 1.4;
    P.gx = track(
      [
        [23.7, 0],
        [23.72, -0.7, 'hold'],
        [24.0, 0.7, 'hold'],
        [24.28, 0, 'hold'],
      ],
      u,
    );
    P.gy = 0;
    P.tw = 22 * sin(2 * PI * 2.4 * u) * up;
    ear(-6);
    const tap =
      Math.max(0, sin(2 * PI * 2.6 * (u - 26.05))) *
      ss(26.02, 26.1, u) *
      (1 - ss(26.75, 26.85, u));
    P.FR = [
      P.FR[0] - 0.035 * tap,
      P.FR[1] + 0.02 * tap,
      P.FR[2],
      P.FR[3] - 30 * tap,
      P.FR[4],
    ];
    P.open =
      (u > 24.62 && u < 24.78) ||
      (u > 25.08 && u < 25.2) ||
      (u > 26.9 && u < 27.04)
        ? 0
        : 1;
  } else if (u < V.sit2) {
    // home is that way
    const k = u - V.run;
    P = blend(
      REST,
      bound(k / 0.42, 0.95),
      ss(0, 0.2, k) * (1 - ss(1.6, 1.85, k)),
    );
    if (u > V.run + 1.6) {
      sway(P, u, GAIT.trot, body);
      feet(P, u, GAIT.trot, body, OFF, CUB, ss(V.run + 1.6, V.run + 1.85, u));
    }
    P.wide = 1;
  } else {
    // it sits, looks up at the wall, and tries one
    const k = u - V.sit2;
    feet(P, u, GAIT.trot, body, OFF, CUB);
    P.bend = clamp(wrap(body(u + 0.2)[2] - yaw) * 0.5, -26, 26);
    P = blend(P, { ...SIT }, ss(0.45, 0.95, k));
    P.breath = br * 1.4;
    const wall = [62, 26],
      K = [
        [30.3, me],
        [30.95, me],
        [31.3, wall, 'snap'],
        [32.75, wall],
        [33.0, [8, -6], 'snap'],
        [33.35, [8, -4]],
        [33.55, [me[0], me[1]], 'snap'],
        [33.72, me],
        [33.95, wall, 'snap'],
        [V.father + 0.28, wall],
        [38.1, wall],
        [38.5, me, 'snap'],
        [39.3, me],
      ],
      g = track(K, u);
    P.hy = g[0];
    P.hp = g[1];
    P.bend += P.hy * 0.28;
    P.hr = track(
      [
        [33.5, 0],
        [33.75, -14, 'snap'],
        [34, 0, 'snap'],
        [38.7, 0],
        [39, 16, 'snap'],
        [39.4, 14],
      ],
      u,
    );
    ear(
      track(
        [
          [31, 0],
          [31.3, -10, 'snap'],
          [33.2, 20],
          [33.5, 26, 'snap'],
          [V.father, 0],
          [V.father + 0.25, -14, 'snap'],
          [39.15, -6],
          [39.3, 40, 'snap'],
        ],
        u,
      ),
    );
    P.foldR = track(
      [
        [30, 60],
        [33.2, 98],
        [34, 80],
        [V.father, 80],
        [V.father + 0.3, 4, 'snap'],
        [39.2, 20],
        [39.4, 90, 'snap'],
      ],
      u,
    );
    P.wide = u > 39.2 ? 1.2 : 0.9;
    P.open =
      (u > 31.05 && u < 31.2) ||
      (u > 33.6 && u < 33.74) ||
      (u > 38.2 && u < 38.34)
        ? 0
        : 1;
    P.tw += 8 * sin(u * 7) * ss(36, 36.4, u) * (1 - ss(39, 39.2, u));
    howl(P, u, V.howl1, 0.62, 0.8);
    howl(P, u, V.howl2, 1.45, 1);
    if (u > V.howl1 + 0.62 && u < V.howl1 + 1.0) {
      const e = u - V.howl1 - 0.62;
      P.ry += 0.008 * sin(e * 24) * Math.exp(-e * 6);
      P.hr += 10 * sin(e * 22) * Math.exp(-e * 5);
    } // the first one breaks in the middle
    // she has it by the scruff, and it goes loose, as cubs do
    grip =
      ss(V.take, V.take + 0.12, u) * (1 - ss(V.free - 0.1, V.free + 0.05, u));
    const l =
      ss(V.lift - 0.02, V.lift + 0.42, u) *
      (1 - ss(V.free - 0.75, V.free - 0.2, u));
    if (l > 0) {
      const w =
        sin((u - V.lift) * 2 * PI * 0.9) *
        Math.exp(-(u - V.lift) * 0.5) *
        ss(V.lift, V.lift + 0.2, u);
      P = blend(P, { ...LIMP, open: u > 40.9 && u < 41.05 ? 0 : 0.5 }, l);
      P.rollP += 6 * w;
      P.pel += 5 * w;
      P.tw = 12 * w;
    }
    yaw = mix(
      yaw,
      -34 + 7 * sin((u - V.lift) * 2.4) * Math.exp(-(u - V.lift) * 0.5),
      ss(V.lift, V.lift + 0.7, u),
    );
    if (u > V.home) yaw = mix(yaw, HOME.yaw, ss(V.home, V.free - 0.6, u));
    if (u >= V.home) {
      x = HOME.x;
      z = HOME.z;
    }
  }
  const settle =
    u >= V.snap && u < V.chase ? 1 - ss(V.chase - 0.15, V.chase, u) : 0;
  return {
    P,
    x,
    y,
    z,
    yaw,
    tum,
    settle,
    grip,
    bite,
    glass: 0,
    hole: [0, 0, 0],
    shake: 0,
  };
}

// ---- every print it leaves: when, where, which way, how wet
export const PRINTS = (() => {
  const L = [],
    add = (t, p, yaw, hind) => L.push({ t, x: p[0], z: p[1], yaw, hind });
  for (const f of ['FL', 'FR', 'HL', 'HR']) {
    add(-5.75, put([-0.1, 0.53, -90], OFF[f], CUB * 1.1), -90, f[0] == 'H');
  }
  for (const [a, b, G] of [
    [0.3, 3.0, GAIT.walk],
    [6.85, 7.7, GAIT.trot],
    [15.3, 15.95, GAIT.trot],
    [21.5, 23.1, GAIT.walk],
    [29.2, 30.2, GAIT.trot],
  ])
    for (const f of ['FL', 'FR', 'HL', 'HR']) {
      const s = step(f, a, G, body, OFF, CUB);
      for (let n = s.n + 1; s.touch(n) < b; n++) {
        const p = s.plant(n),
          q = s.plant(n - 1);
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.035)
          add(s.touch(n), p, body(s.touch(n) + 0.15)[2], f[0] == 'H');
      }
    }
  for (const [a, b, p] of [
    [13.6, 14.8, 0.4],
    [27.75, 29.2, 0.42],
  ])
    for (let t = a; t < b; t += p)
      for (const [f, d] of [
        ['HL', 0.05],
        ['HR', 0.08],
        ['FL', 0.22],
        ['FR', 0.27],
      ]) {
        const q = body(t + d);
        add(t + d, put(q, OFF[f], CUB * 1.15), q[2], f[0] == 'H');
      }
  L.sort((a, b) => a.t - b.t);
  let went = 0,
    was = null;
  const h = (n) => {
    const q = sin(n * 91.7) * 43758.5;
    return q - Math.floor(q);
  };
  L.forEach((p, i) => {
    if (was) went += Math.min(0.3, Math.hypot(p.x - was.x, p.z - was.z)) * 0.5;
    was = p;
    p.wet = clamp((0.34 + 0.66 * Math.exp(-went / 2.6)) * (0.75 + 0.4 * h(i)));
  });
  return L;
})();
/** What the camera follows while it leans in: [centre, foot of the picture, width] */
const CAM = [
  [-1, [2.5, -0.1, 1.75]],
  [0.6, [2.45, -0.1, 1.75]],
  [2.6, [1.72, -0.1, 1.7], 'soft'],
  [6.2, [1.72, -0.1, 1.7]],
  [7.6, [1.8, -0.1, 1.75], 'soft'],
  [11.2, [1.78, -0.1, 1.75]],
  [11.9, [1.85, -0.1, 2.5], 'soft'],
  [13.1, [1.5, -0.1, 2.5], 'soft'],
  [14.6, [0.62, -0.12, 2.3], 'soft'],
  [16.4, [0.4, -0.14, 1.95], 'soft'],
  [17.4, [0.62, -0.2, 1.85], 'soft'],
  [19.6, [0.6, -0.2, 1.85]],
  [20.6, [0.6, -0.16, 1.85], 'soft'],
  [21.4, [0.6, -0.16, 1.85]],
  [22.4, [0.7, -0.16, 1.85], 'soft'],
  [23.2, [0.73, -0.1, 1.8], 'soft'],
  [23.7, [0.73, -0.06, 1.8]],
  [25.0, [0.73, 0.34, 1.24], 'soft'],
  [26.7, [0.73, 0.34, 1.24]],
  [27.5, [0.85, -0.12, 2.3], 'soft'],
  [27.9, [1.1, -0.16, 2.4], 'soft'],
  [29.2, [2.5, -0.12, 2.3], 'soft'],
  [30.4, [2.76, -0.12, 1.7], 'soft'],
  [33.2, [2.76, -0.12, 1.7]],
  [35.2, [2.42, -0.12, 4.0], 'soft'],
  [38.3, [2.42, -0.12, 4.0]],
  [39.4, [2.74, -0.12, 2.3], 'soft'],
  [42.4, [2.76, -0.12, 2.3]],
  [44.2, [2.84, -0.16, 2.4], 'soft'],
  [48, [2.84, -0.2, 2.6], 'soft'],
];
export const lens = (u) => track(CAM, u);
/** how far from the wall the thing it follows is standing */
export const depth = (u) =>
  track(
    [
      [-1, 0.55],
      [21.2, 0.55],
      [23.1, 1.22, 'soft'],
      [27.3, 1.22],
      [28.6, 0.55, 'soft'],
    ],
    u,
  );

// ---- its mother
const MX = [
    [V.wade, 0.48],
    [V.near, -0.1, 'soft'],
    [V.pull, -0.1],
    [V.home + 0.3, 0.08, 'soft'],
    [V.leave, 0.08],
    [V.leave + 0.7, 0.12, 'in'],
    [V.lie, 0.48, 'soft'],
  ],
  MZ = [
    [V.wade, -2.2],
    [V.near, -0.66, 'soft'],
    [V.face, -0.66],
    [V.face + 0.95, -0.24, 'soft'],
    [V.pull, -0.24],
    [V.home + 0.6, -1.16, 'soft'],
    [V.leave + 0.3, -1.16],
    [V.lie, -2.2, 'soft'],
  ],
  MY = [
    [V.wade - 0.5, -62],
    [V.wade + 0.3, -100, 'soft'],
    [V.near, -90, 'soft'],
    [V.leave, -90],
    [V.leave + 1.1, 72, 'soft'],
    [V.lie - 0.7, 72],
    [V.lie + 0.5, -62, 'soft'],
  ];
const mbody = (u) => [track(MX, u), track(MZ, u), track(MY, u)];
export function mother(u, see) {
  if (u < V.rise || u > V.end) return null;
  const at = mbody(u),
    k = track(
      [
        [V.wade, 1.3],
        [V.near, 1.16, 'soft'],
        [V.leave, 1.16],
        [V.lie, 1.3, 'soft'],
      ],
      u,
    ),
    g = track(
      [
        [V.wade, 0.28],
        [V.near, -0.06, 'soft'],
        [V.leave, -0.06],
        [V.lie, 0.28, 'soft'],
      ],
      u,
    ),
    G = GAIT.big;
  let P = { ...STAND };
  const v = sway(P, u, G, mbody, 0.8);
  feet(P, u, G, mbody, OFFM, k);
  P.breath = 2 * sin(u * 2);
  P.wide = 0.7;
  P.nec = -14;
  P.hp = -6;
  P.ta = 8;
  P.tw = 6 * sin(u * 1.3) + P.tw * 0.4;
  const out =
      ss(V.face, V.face + 0.95, u) * (1 - ss(V.home - 0.3, V.home + 0.5, u)),
    low = track(
      [
        [V.face, 0],
        [V.face + 0.8, 0.35, 'soft'],
        [V.take - 0.12, 0.75, 'soft'],
        [V.take, 1, 'out'],
        [V.lift, 1],
        [V.lift + 0.4, -0.02, 'soft'],
        [V.home + 0.3, 0.0],
        [V.free - 0.2, 0.74, 'soft'],
        [V.free + 0.3, 0.7],
        [V.free + 0.7, 0, 'soft'],
      ],
      u,
    );
  P.nec -= 34 * low;
  P.hp -= 30 * low;
  P.che -= 6 * low;
  P.jaw =
    u > V.take - 0.35 && u < V.take
      ? 20 * ss(V.take - 0.35, V.take - 0.15, u)
      : u >= V.take && u < V.free
        ? 7
        : 0;
  P.eL = P.eR =
    20 * ss(V.face, V.face + 0.4, u) * (1 - ss(V.face + 0.7, V.face + 1, u)) +
    8 * low;
  P.open =
    u > V.face + 0.2 && u < V.face + 0.55
      ? 0
      : (u > 41.3 && u < 41.45) || (u > 45.2 && u < 45.4)
        ? 0
        : 1;
  const y = toward(at, see.eye, 1.0);
  P.hy =
    track(
      [
        [V.face + 0.8, 0],
        [V.lift + 0.5, 0],
        [V.lift + 0.75, y[0], 'snap'],
        [V.pull + 0.3, y[0]],
        [V.pull + 0.7, 0, 'soft'],
      ],
      u,
    ) +
    P.bend * 0.5;
  const up = ss(V.rise, V.wade - 0.1, u) * (1 - ss(V.lie + 0.3, V.end, u));
  if (up < 1) P = blend({ ...LIE, tw: 30, hy: P.hy }, P, up);
  return { P, x: at[0], z: at[1], yaw: at[2], g, k, out, on: v };
}
/** where she steps in the snow: [when, x, y, z, turn, size] */
export const STEPS = (() => {
  const L = [],
    G = GAIT.big,
    k = 1.2;
  for (const [a, b] of [
    [V.wade, V.near],
    [V.leave, V.lie],
  ])
    for (const f of ['FL', 'FR', 'HL', 'HR']) {
      const s = step(f, a, G, mbody, OFFM, k);
      for (let n = s.n + 1; s.touch(n) < b; n++) {
        const p = s.plant(n),
          q = s.plant(n - 1),
          t = s.touch(n);
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.06)
          L.push([
            t,
            p[0],
            0.07 +
              track(
                [
                  [V.wade, 0.28],
                  [V.near, -0.06, 'soft'],
                  [V.leave, -0.06],
                  [V.lie, 0.28, 'soft'],
                ],
                t,
              ),
            p[1],
            mbody(t + 0.2)[2],
            0.056,
          ]);
      }
    }
  return L;
})();
/** the scruff, on the cub's own neck, and her teeth, on her own head */
export const SCRUFF = ['neck', [0.118, 0.372, 0]],
  TEETH = ['head', [0.5, 0.64, 0]],
  MOUTH = ['head', [0.292, 0.338, 0]];
