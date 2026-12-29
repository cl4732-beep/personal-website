// The family. Each wolf has a timetable of what it looks at; where the head goes is worked out from where that thing really is.
import * as T from 'three';
import { createActor } from './actor.js';
import { createRig, REST, SIT, STAND, LIE, track, blend } from './rig.js';
import { BOW, CUES as C, at } from './acts.js';
import { V, mother, howl, feet, sway, GAIT, OFF, OFFM } from './visit.js';
import { N, DUSK, rest, drowse, stroll, amble } from './night.js';
import { ground } from './bloom.js';
const S = C.visit,
  SHIFT = C.her - 47,
  F = C.flowers;
const sin = Math.sin,
  PI = Math.PI,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const h = (n) => {
  const q = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return q - Math.floor(q);
};
export const CURL = {
  ...REST,
  plant: 0,
  ry: -0.172,
  pel: 2,
  spi: 0,
  che: -4,
  nec: -26,
  hp: -10,
  FL: [0.2, 0.03, 0.05, 0, -6],
  FR: [0.185, 0.03, 0.05, 0, 8],
  HL: [-0.05, 0.034, 0.088, 0, 14],
  HR: [-0.04, 0.034, 0.088, 0, 14],
  hkL: 80,
  hkR: 80,
  ta: 40,
  tc: -14,
  tw: 60,
};
const amber = { iris: [0, 2.6, 0.12], deep: [0.0, 1.9, 0.42], big: 1.32 };
/** black coat: pale places turn dark, the darkest turn darker, but the muzzle, the brows and a mark on the chest stay */
const ink = (v, p) => {
  const head = p[1] > 0.33 && p[0] > 0.17,
    muzzle = head && p[0] > 0.262 && p[1] < 0.392 + 0.3 * Math.abs(p[2]);
  if (v > 1.05) return 1.27;
  if (muzzle) return 0.52 + v * 0.5;
  if (head && v < 0.12 && p[1] > 0.43) return 0.5;
  if (
    !head &&
    p[0] > 0.1 &&
    p[1] > 0.22 &&
    p[1] < 0.32 &&
    Math.abs(p[2]) < 0.028
  )
    return 0.16 + v * 0.4;
  return v < 0.2 ? 1.12 : v < 0.45 ? 1.24 : v < 0.7 ? 0.84 : 1.0;
};
/** who, where (from the cub's own mark), which way, how big, when it is painted and when each eye is dotted */
const CAST = [
  {
    id: 'father',
    adult: 1,
    at: [0.46, -3.4],
    g: 0.78,
    yaw: -128,
    k: 1.4,
    made: [-8.6, 3.4],
    eyes: [-4.45, -4.15],
    beat: 3.9,
  },
  {
    id: 'mother',
    adult: 1,
    at: [0.48, -2.2],
    g: 0.28,
    yaw: -62,
    k: 1.3,
    made: [-7.9, 3.4],
    eyes: [-3.35, -3.1],
    beat: 3.1,
  },
  {
    id: 'black',
    at: [1.13, -2.9],
    g: 0.8,
    yaw: -158,
    k: 0.92,
    made: [-7.0, 3.0],
    eyes: [-2.6, -2.4],
    beat: 1.9,
    look: { tone: ink, mouth: [0.2915, 0.351, 0.03, 0.021, 0.024] },
  },
  {
    id: 'grey',
    at: [0.62, -1.55],
    g: 0.1,
    yaw: -118,
    k: 1.08,
    made: [-6.7, 3.0],
    eyes: [-9, -9],
    beat: 2.6,
    look: {
      tone: (v) => Math.min(1.3, v * 1.12 + 0.04),
      lids: [0.36, 0.02, 0.1, 1],
      mouth: [0.2915, 0.351, 0.03, 0.021, 0.024],
    },
  },
];
// what holds each one's attention, and from when. `you`, `cub`, `far`, `down`, another wolf's name, or `sleep`
const TABLE = {
  father: [
    [-99, 'you'],
    [6.7, 'cub'],
    [9.4, 'you'],
    [12.3, 'cub'],
    [13.9, 'you'],
    [15.1, 'cub'],
    [24.6, 'you'],
    [32.4, 'black'],
    [38, 'you'],
    [44, 'cub'],
    [57.6, 'bird'],
    [67.2, 'you'],
    [70, 'far'],
  ],
  mother: [
    [-99, 'cub'],
    [3.9, 'black'],
    [6.3, 'grey'],
    [8.1, 'cub'],
    [16.2, 'black'],
    [17.6, 'cub'],
    [26.2, 'grey'],
    [29.0, 'you'],
    [34, 'black'],
    [40, 'cub'],
    [46, 'grey'],
    [58.0, 'bird'],
    [61.8, 'cub'],
    [65.4, 'bird'],
    [69, 'grey'],
  ],
  black: [
    [-99, 'mother'],
    [1.4, 'you'],
    [3.0, 'tail'],
    [15.05, 'cub'],
    [19.0, 'mother'],
    [21.3, 'cub'],
    [27.4, 'you'],
    [30, 'tail'],
    [36, 'cub'],
    [41, 'tail'],
    [47, 'mother'],
    [52, 'bird'],
    [67.6, 'tail'],
  ],
  grey: [
    [-99, 'sleep'],
    [15.0, 'cub'],
    [17.4, 'sleep'],
    [21.2, 'cub'],
    [28.2, 'you'],
    [31.5, 'mother'],
    [36, 'sleep'],
    [58.4, 'bird'],
    [62, 'sleep'],
    [68, 'you'],
  ],
};
// while the tree is in flower they look up, and then at the snow; the grey cub sleeps through that as well
const SNOW = {
  father: [
    [F + 2.4, 'bird'],
    [F + 9.7, 'sky'],
    [F + 13.2, 'you'],
    [F + 15.4, 'cub'],
  ],
  mother: [
    [F + 1.7, 'bird'],
    [F + 5.0, 'cub'],
    [F + 6.6, 'bird'],
    [F + 9.9, 'sky'],
    [F + 12.4, 'cub'],
  ],
  black: [
    [F + 3.0, 'bird'],
    [F + 5.4, 'tail'],
    [F + 9.6, 'sky'],
    [F + 12.9, 'mother'],
    [F + 15, 'sky'],
  ],
  grey: [],
};
for (const k in TABLE)
  TABLE[k] = [
    ...[
      ...TABLE[k].filter(([t]) => t < 27.6).map(([t, n]) => [at(t), n]),
      ...SNOW[k],
    ].sort((a, b) => a[0] - b[0]),
    ...{
      father: [
        [S + 3.2, 'cub'],
        [S + 7.4, 'you'],
        [S + 9.3, 'cub'],
        [S + 19.5, 'black'],
        [S + 22.6, 'cub'],
        [S + 40.2, 'mother'],
        [S + 45, 'black'],
        [S + 47, 'you'],
      ],
      mother: [
        [S + 1.4, 'cub'],
        [S + 5.6, 'grey'],
        [S + 7.2, 'cub'],
        [S + 18.8, 'you'],
        [S + 21.8, 'cub'],
        [S + 48.6, 'cub'],
      ],
      black: [
        [S + 2.4, 'tail'],
        [S + 7.4, 'cub'],
        [S + 17.8, 'tail'],
        [S + 23, 'cub'],
        [S + 38.4, 'mother'],
        [S + 44, 'cub'],
        [S + 47, 'tail'],
      ],
      grey: [
        [S + 2.6, 'sleep'],
        [S + 11.5, 'cub'],
        [S + 14.6, 'sleep'],
        [S + 32.6, 'cub'],
        [S + 36.2, 'father'],
        [S + 38.8, 'mother'],
        [S + 45, 'cub'],
        [S + 48, 'sleep'],
      ],
    }[k],
    ...TABLE[k].filter(([t]) => t > 51).map(([t, n]) => [t + SHIFT, n]),
  ];
const LATER = {
    father: ['you', 'cub', 'far', 'you', 'mother', 'cub'],
    mother: ['cub', 'grey', 'you', 'black', 'cub', 'sleep'],
    black: ['tail', 'you', 'cub', 'tail', 'grey', 'mother'],
    grey: ['sleep', 'cub', 'you', 'sleep', 'mother', 'black'],
  },
  LONG = { father: 6.5, mother: 5, black: 4, grey: 6 };
for (const k in TABLE) {
  let t = TABLE[k].at(-1)[0] + 4,
    was = TABLE[k].at(-1)[1];
  const s = k.length * 13;
  for (let i = 0; i < 260; i++) {
    const L = LATER[k];
    let n = L[Math.floor(h(s + i) * L.length)];
    if (n == was)
      n = L[(L.indexOf(n) + 1 + Math.floor(h(s + i + 500) * 3)) % L.length];
    TABLE[k].push([t, n]);
    was = n;
    t += LONG[k] * (0.6 + 0.9 * h(s + i + 900));
  }
}

const BASE = Object.fromEntries(Object.entries(TABLE).map(([k, v]) => [k, v]));
/** the eye has been painted at time a: this is what everybody does about it */
const OMEN = {
  father: [
    [0.35, 'dragon'],
    [11.6, 'far'],
    [20.2, 'cub'],
    [23.4, 'you'],
  ],
  mother: [
    [0.5, 'dragon'],
    [4.7, 'cub'],
    [7.0, 'dragon'],
    [11.8, 'far'],
    [20.3, 'cub'],
    [22.1, 'black'],
    [23.3, 'grey'],
  ],
  black: [
    [0.45, 'dragon'],
    [11.7, 'far'],
    [20.5, 'cub'],
    [24.6, 'mother'],
  ],
  grey: [
    [1.75, 'dragon'],
    [4.6, 'mother'],
    [6.6, 'dragon'],
    [11.9, 'far'],
    [20.4, 'cub'],
    [25.6, 'sleep'],
  ],
};
let omenAt = 1e9;
export function omen(a) {
  omenAt = a;
  for (const k in BASE)
    TABLE[k] = [
      ...BASE[k].filter(([t]) => t < a),
      ...OMEN[k].map(([t, n]) => [a + t, n]),
      ...BASE[k].filter(([t]) => t > a + 28),
    ];
}
/** where each one sleeps: across, away, which way round; and who goes first */
const BED = {
  black: { to: [0.9, -1.8, -163], r: 0.1, up: 0.075 },
  cub: { to: [0.36, -1.3, -160], r: 0.22, up: 0 },
};
/** it gets up, trots over, turns round and drops. In the morning the same thing backwards, but facing where it is going */
export function bed(id, from, s, t, q, base) {
  const B = BED[id],
    r = rest(id == 'black' ? 'black' : 'all') - B.r;
  if (r <= 0) return null;
  const go = amble(from, B.to, N.up),
    u = Math.min(go.T, r * DUSK),
    c = ss(go.T - 0.1, go.T + 0.9, r * DUSK),
    P0 = { ...REST, wide: 0.9, foldR: 24, foldL: id == 'black' ? 40 : 6 },
    w = ss(0.2, 0.5, u) * (1 - ss(go.T - 0.4, go.T - 0.1, u)),
    br = sin(t * (id == 'black' ? 2.1 : 1.8));
  let P = P0;
  sway(P, u, GAIT.trot, go.at, w);
  feet(P, u, GAIT.trot, go.at, OFF, s, ss(0.1, 0.35, u));
  P.tw = (P.tw || 0) + 10 * sin(t * 8) * w;
  if (u < 0.45) P = blend(base, P, ss(0, 0.45, u));
  if (c > 0) {
    const up =
        q?.kind == 'song' ? ss(1.4, 2.0, q.u) * (1 - ss(7.4, 8.6, q.u)) : 0,
      dr =
        q?.kind == 'dream' && id == 'cub'
          ? ss(0.4, 0.7, q.u) * (1 - ss(3.6, 4.1, q.u))
          : 0;
    const Z = {
      ...CURL,
      breath: 2.6 * br,
      ry: CURL.ry + 0.0028 * br,
      foldL: 70,
      foldR: 90,
      eL: 14 - 20 * up,
      eR: 14 - 20 * up,
      tw: 60,
      hy: 8,
      hp: -10 + 20 * up,
      nec: CURL.nec + 40 * up,
      che: CURL.che + 10 * up,
      hr: -7 * (1 - up),
      wide: 0.8,
      open: up > 0.4 ? 0.7 : 0,
    };
    if (dr) {
      const k = (a) => sin(q.u * 26 + a) * dr * (sin(q.u * 5) > -0.3 ? 1 : 0.2);
      Z.FL = [
        Z.FL[0] + 0.014 * k(0),
        Z.FL[1] + 0.006 * Math.max(0, k(0)),
        Z.FL[2],
        12 * k(0),
        Z.FL[4],
      ];
      Z.FR = [Z.FR[0] + 0.014 * k(2), Z.FR[1], Z.FR[2], 12 * k(2), Z.FR[4]];
      Z.HL = [Z.HL[0] + 0.012 * k(3.5), Z.HL[1], Z.HL[2], 10 * k(3.5), Z.HL[4]];
      Z.flR = 24 * k(1);
      Z.jaw = 5 * Math.max(0, k(1));
      Z.tw += 8 * k(0.5);
    }
    P = blend(P, Z, c);
    P.open = c > 0.6 ? Z.open : c > 0.3 ? 0.45 : 1;
    if (up > 0.5) howl(P, q.u, id == 'black' ? 3.4 : 3.9, 1.0, 0.7);
  }
  const a = go.at(u),
    g = Math.max(0.04, ground(B.to[1]) - 0.075) + B.up * c;
  P.at = [...a, from[3] + (g - from[3]) * go.k(u)];
  return P;
}
export function createPack({ cub, wolf }) {
  const all = CAST.map((c) => {
    const A = createActor(
      ...(c.adult ? wolf : cub),
      c.adult
        ? {
            coat: c.id == 'mother' ? 1 : 0,
            lids: c.id == 'mother' ? [0.34, 0.05, 0.1, 1] : undefined,
            mouth: [0.475, 0.642, 0.06, 0.04, 0.036],
            ...amber,
          }
        : c.look,
    );
    A.uni.ink.value = { father: 0.8, mother: 1.25, black: 0.86, grey: 1.42 }[
      c.id
    ];
    A.uni.glass.value.set(0, 0, 0, 0);
    A.uni.clip.value = 0;
    A.group.scale.setScalar(c.k);
    return { ...c, A, pose: createRig(A), eye: new T.Vector3() };
  });
  const by = Object.fromEntries(all.map((m) => [m.id, m]));
  let X0 = 0,
    G = 0.07,
    star = null,
    you = [0, 0];
  /** the thing itself, in the room */
  const place = (name, m, t) => {
    if (name == 'cub') {
      const s = star(t);
      return [X0 + s.x, s.y + (s.z > -0.1 ? 0.42 : 0.52), s.z];
    }
    if (name == 'bird') {
      const b = api.bird?.() || [0.5, 2.9, -0.3];
      return [X0 + b[0], b[1], b[2]];
    }
    if (name == 'moon') {
      const p = api.moon?.() || [X0 + 0.4, 2.0];
      return [p[0] + 1.6, p[1] + 1.1, m.at[1] - 0.95];
    }
    if (name == 'dragon') {
      const p = api.dragon?.();
      return p ? [p[0], p[1], 0.02] : [X0 - 1.6, 2.7, 0];
    }
    if (name == 'you')
      return [X0 - 0.5 + you[0] * 2.2, 1.25 + you[1] * 1.2, 4.6];
    if (name == 'sky') return [X0 + 0.15, 2.75, -1.2];
    if (name == 'far') return [X0 - 6, 1.5, -3];
    if (name == 'tail') return [X0 + 0.8, 1.06, -3.3];
    if (name == 'sleep') return null;
    const o = by[name];
    return [
      X0 + o.at[0],
      o.g + (o.id == 'father' ? 1.12 : o.id == 'mother' ? 0.68 : 0.35),
      o.at[1],
    ];
  };
  const angles = (name, m, t) => {
    // head: [turn, pitch] from the wolf's own facing
    const p = place(name, m, t);
    if (!p) return [m.id == 'mother' ? 14 : 8, -12];
    const hx = X0 + m.at[0],
      hy = m.g + (m.id == 'father' ? 1.12 : m.id == 'mother' ? 0.66 : 0.52),
      d = [p[0] - hx, p[1] - hy, p[2] - m.at[1]],
      yaw = (-Math.atan2(d[2], d[0]) * 180) / PI;
    let q = ((yaw - m.yaw + 540) % 360) - 180;
    const lim = m.adult ? 78 : 62;
    q = clamp(q, -lim, lim);
    return [
      q,
      clamp(
        (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / PI +
          (m.adult ? 2 : 4),
        -34,
        name == 'sky'
          ? 11
          : m.adult && name == 'bird'
            ? 17
            : name == 'dragon'
              ? 26
              : 24,
      ),
    ];
  };
  /** head and body at time t: the head is quick and early, the body slow and late */
  function look(m, t) {
    const K = TABLE[m.id];
    let i = K.length - 1;
    while (i > 0 && K[i][0] > t) i--;
    const [t0, name] = K[i],
      was = i ? K[i - 1][1] : name,
      u = t - t0,
      q = 1 / 2.2;
    const follow = (n, t) => {
      const j = Math.floor(t / q) * q,
        a = angles(n, m, j - q),
        b = angles(n, m, j),
        k = track(
          [
            [0, 0],
            [0.34, 1, 'snap'],
          ],
          t - j,
        );
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    };
    const A = follow(was, t0),
      B = follow(name, t),
      heavy = m.id == 'father',
      k = i
        ? track(
            [
              [0, 0],
              heavy
                ? [0.75, 1, 'soft']
                : [m.adult ? 0.5 : 0.42, 1, m.adult ? 'out' : 'snap'],
            ],
            u,
          )
        : 1,
      b = i
        ? track(
            [
              [0.17, 0],
              [heavy ? 1.3 : 0.9, 1, 'soft'],
            ],
            u,
          )
        : 1,
      mix = (k, j) => A[j] + (B[j] - A[j]) * k;
    return {
      hy: mix(k, 0),
      hp: mix(k, 1),
      body: mix(b, 0),
      name,
      was,
      u,
      i,
      turn: Math.abs(B[0] - A[0]),
    };
  }
  const eyelids = (m, L, t) => {
    const n = Math.floor(t / 3.7),
      b = t - n * 3.7 - 0.5 - 2.4 * h(n + m.id.length * 31);
    return (L.turn > 14 && L.u > 0.08 && L.u < 0.25) || (b >= 0 && b < 0.16)
      ? 0
      : 1;
  };
  const flick = (m, t, d, k) => {
    const n = Math.floor(t / d),
      e = t - n * d - d * 0.5 * h(n + k);
    return e > 0 && e < 0.5 ? sin(e * 40) * Math.exp(-e * 6) : 0;
  };
  /** at dusk he turns round to where the moon will be, one foot at a time */
  const TURN = 2.7,
    turned = () => clamp((rest() - 0.28) * DUSK, 0, TURN),
    facing = (u) => -128 + 102 * ss(0.15, TURN - 0.15, u);
  const ACT = {
    father(m, t) {
      const L = look(m, t),
        P = { ...STAND },
        br = sin((t * 2 * PI) / m.beat),
        alert = ss(C.paw, C.paw + 0.3, t) * (1 - ss(at(24), at(24.6), t));
      P.hy = L.hy;
      P.hp = L.hp;
      P.bend = L.body * 0.34;
      P.nec = -10 + (L.name == 'far' ? 6 : 0) * ss(0, 0.8, L.u) - 5 * alert;
      P.breath = 2.4 * br;
      P.ry = 0.004 * br;
      P.che = 1.1 * br;
      P.wide = 0.62 + 0.3 * alert;
      P.open = eyelids(m, L, t);
      if (L.name == 'you') {
        P.gx = clamp(you[0], -0.7, 0.7) * 0.4;
        P.gy = 0;
      }
      const e = t % 7.3;
      P.eL =
        track(
          [
            [0, 0],
            [2.0, 0],
            [2.3, 26, 'snap'],
            [3.4, 24],
            [3.7, 0, 'snap'],
          ],
          e,
        ) *
          (1 - alert) -
        6 * alert;
      P.eR =
        track(
          [
            [0, 0],
            [4.6, 0],
            [4.9, 22, 'snap'],
            [5.5, 0, 'snap'],
          ],
          e,
        ) *
          (1 - alert) -
        6 * alert;
      P.flL = 10 * ss(2, 2.3, e) * (1 - ss(3.4, 3.7, e));
      P.flR = 22 * flick(m, t, 6.1, 4);
      {
        const o = t - omenAt,
          w = ss(0.3, 0.5, o) * (1 - ss(11, 12.5, o)),
          low = ss(6.9, 7.3, o) * (1 - ss(9.4, 10.6, o));
        P.eL = P.eL * (1 - w) - 8 * w + 30 * low;
        P.eR = P.eR * (1 - w) - 8 * w + 30 * low;
        P.nec -= 10 * low;
        P.ry -= 0.012 * low;
      }
      const w = ss(0.2, 0.8, sin(t * 0.31));
      P.rollC = 2.6 * (w - 0.5);
      P.rollP = -3.4 * (w - 0.5);
      P.rz = 0.022 * (w - 0.5);
      P.tw = TAIL(t);
      P.tc = 3 * sin(t * 0.6);
      {
        const u = turned();
        if (u > 0 && u < TURN) {
          const at = (u) => [m.at[0], m.at[1], facing(u)],
            w = ss(0, 0.3, u) * (1 - ss(TURN - 0.4, TURN, u));
          feet(P, u, GAIT.walk, at, OFFM, m.k, w);
          P.bend += (N.up ? 14 : -14) * w;
        }
      }
      howl(P, t, S + V.father + 0.55, 1.75, 0.92);
      if (rest() > 0.02) {
        const z = drowse(0.3, 0.9),
          q = api.quiet,
          u = q?.kind == 'song' ? q.u : -1,
          w = L.name == 'you' && !(u > 0.3 && u < 8) ? 0 : z;
        if (w) {
          const a = angles('moon', m, t);
          P.hy += (a[0] - P.hy) * w;
          P.hp += (a[1] - P.hp) * w * 0.8;
        }
        if (u > 0) {
          howl(P, u, 0.9, 2.3, 1);
          howl(P, u, 4.6, 1.7, 0.95);
        }
      }
      return P;
    },
    mother(m, t) {
      const L = look(m, t),
        P = { ...LIE },
        br = sin((t * 2 * PI) / m.beat),
        up =
          ss(C.bonk + 0.2, C.bonk + 0.5, t) * (1 - ss(at(16.6), at(17.2), t)) +
          ss(C.paw + 0.2, C.paw + 0.6, t) * (1 - ss(at(25.4), at(26), t));
      P.hy = L.hy;
      P.hp = L.hp;
      P.bend = L.body * 0.3;
      P.breath = 2.8 * br;
      P.ry += 0.003 * br;
      P.che += 1.8 * br + 7 * up;
      P.nec += 10 * up;
      P.spi += 3 * up;
      P.wide = 0.6 + 0.4 * up;
      P.open = eyelids(m, L, t);
      P.eL = 6 - 14 * up;
      P.eR = 6 - 14 * up;
      P.flL = 24 * flick(m, t, 5.3, 2);
      P.flR = 24 * flick(m, t, 7.9, 6);
      const s =
        (L.name == 'sleep' ? 1 : 0) * ss(0, 1.1, L.u) +
        (L.was == 'sleep' && L.i ? 1 - ss(0, 0.5, L.u) : 0);
      if (s > 0) {
        P.nec -= 34 * s;
        P.hp = P.hp * (1 - s) - 7 * s;
        P.che -= 6 * s;
        P.eL += 16 * s;
        P.eR += 16 * s;
        if (s > 0.55) P.open = L.u > 1.5 ? 0 : 0.4;
      }
      P.tw = 30 + 5 * sin(t * 0.9);
      P.tc = 2 + 5 * sin(t * 1.1);
      {
        const q = api.quiet;
        if (rest() > 0.5 && q?.kind == 'song') {
          P.open = 1;
          howl(P, q.u, 2.2, 1.5, 0.8);
          howl(P, q.u, 5.2, 1.2, 0.8);
        }
      }
      return P;
    },
    black(m, t) {
      // it is hunting its father's tail; nobody else would dare
      const Q_ = api.quiet;
      if (Q_?.kind == 'walk') return walk(m, Q_.u, t);
      const L = look(m, t);
      let P = { ...SIT },
        dx = 0;
      const sing = (P) => (howl(P, t, S + V.father + 1.35, 0.95, 0.9), P);
      const br = sin((t * 2 * PI) / m.beat);
      if (L.name == 'tail') {
        const u = L.u,
          S =
            track(
              [
                [0, 0],
                [0.5, 1, 'snap'],
              ],
              u,
            ) *
            (1 - ss(3.0, 3.35, u));
        P = blend({ ...SIT }, { ...BOW }, S);
        const w = ss(1.0, 1.15, u) * (1 - ss(1.75, 1.85, u)),
          s = sin(2 * PI * 3 * u) * w;
        P.rollP = 9 * s;
        P.rz = 0.012 * s;
        P.tw = 30 * sin(2 * PI * 3 * u - 0.8) * w;
        const j = clamp((u - 1.92) / 0.5),
          a = u > 1.92 ? 1 : 0;
        if (a && u < 3.35) {
          const f = sin(j * PI);
          P.ry += 0.09 * f;
          P.plant = j < 1 ? 0 : 1;
          if (j < 1) {
            P.FL = [0.17 + 0.03 * f, 0.052 + 0.13 * f, 0.055, -20 * f];
            P.FR = [0.155 + 0.03 * f, 0.052 + 0.11 * f, 0.055, -20 * f];
            P.HL = [-0.17, 0.04 + 0.07 * f, 0.06, -30 * f];
            P.HR = [-0.15, 0.04 + 0.06 * f, 0.06, -30 * f];
          }
        }
        dx = 0.17 * ss(0.05, 1, j) * a * (1 - ss(3.2, 3.9, u));
      } else {
        P.pel += 2 * sin(t * 0.7);
        P.hr =
          L.name == 'you'
            ? track(
                [
                  [0.9, 0],
                  [1.3, -20, 'snap'],
                  [2.6, -20],
                  [3.0, 0, 'snap'],
                ],
                L.u,
              )
            : 0;
      }
      P.hy = L.hy * (P.ry < -0.1 ? 1 : 0.6);
      P.hp = L.hp;
      P.bend = L.body * 0.3;
      P.breath = br * 1.4;
      P.open = eyelids(m, L, t);
      P.wide = 0.95;
      howl(P, t, omenAt + 21.5, 0.75, 0.9);
      howl(P, t, omenAt + 23.7, 0.9, 0.9);
      P.foldL = 70 - 50 * ss(0, 0.3, L.u) + 40 * ss(0.8, 1.2, L.u);
      P.foldR = 18;
      P.flR = 26 * flick(m, t, 4.3, 8);
      P.tw =
        (P.tw || 0) +
        22 *
          sin(t * 6) *
          (L.name == 'you' ? ss(0.6, 0.8, L.u) * (1 - ss(2, 2.3, L.u)) : 0);
      {
        const B = bed('black', [...m.at, m.yaw, m.g], m.k, t, Q_, P);
        if (B) return B;
      }
      return { ...sing(P), dx };
    },
    grey(m, t) {
      // it sleeps through nearly everything
      const L = look(m, t),
        br = sin((t * 2 * PI) / m.beat),
        z = L.name == 'sleep' ? ss(0.1, 1.4, L.u) : 1 - ss(0.1, 0.45, L.u) * 1,
        s = L.name == 'sleep' ? (L.i ? z : 1) : L.was == 'sleep' ? z : 0,
        P = { ...CURL },
        aw = (1 - s) * (1 - drowse(0.1, 0.4));
      P.nec += 44 * aw;
      P.che += 12 * aw;
      P.spi += 3 * aw;
      P.hp = -10 * s + L.hp * aw;
      P.hy = 8 * s + L.hy * aw;
      P.hr =
        -7 * s +
        (L.name == 'cub'
          ? track(
              [
                [1.0, 0],
                [1.4, 17, 'snap'],
                [3, 15],
              ],
              L.u,
            )
          : 0) *
          aw;
      P.bend = L.body * 0.28 * aw;
      P.breath = 2.6 * br;
      P.ry += 0.0025 * br;
      P.foldL = 82;
      P.foldR = 86 - 66 * aw;
      P.flR = 30 * flick(m, t, 5.7, 3);
      P.eL = 14 * s;
      P.eR = 14 * s;
      P.open =
        s > 0.5 || drowse(0.1, 0.4) > 0.5
          ? 0
          : s > 0.05
            ? 0.45
            : eyelids(m, L, t);
      P.wide = 0.85;
      P.tw = 60 + 8 * flick(m, t, 9.1, 5);
      if (aw > 0.6) {
        howl(P, t, omenAt + 22.35, 0.6, 0.8);
        howl(P, t, omenAt + 23.8, 0.7, 0.85);
      }
      return P;
    },
  };
  /** along the top of your cabinet, inside the wall, to see what is turning there; and behind the curtain, because it is a curtain */
  function walk(m, u, t) {
    const P = { ...REST },
      s = m.k,
      a = stroll(u),
      G_ = GAIT.trot,
      br = sin(t * 3.3),
      go = (x, y) => ss(x, x + 0.25, u) * (1 - ss(y - 0.25, y, u)),
      w = Math.max(go(0.4, 6.2), go(10.9, 13.2), go(14.5, 20.9)),
      up = Math.max(1 - ss(0.0, 0.45, u), ss(21.3, 22.0, u));
    sway(P, u, G_, stroll, w);
    feet(P, u, G_, stroll, OFF, s, 1);
    P.tw = (P.tw || 0) + 12 * sin(u * 6);
    P.wide = 0.95;
    P.foldL = 40;
    P.foldR = 16 + 14 * sin(u * 14) * w;
    P.ta = 40;
    const k = ss(6.1, 6.5, u) * (1 - ss(10.6, 11.0, u));
    if (k) {
      const c = u - 6.2;
      P.hy +=
        k *
        track(
          [
            [0.2, 10],
            [0.6, -6, 'snap'],
            [1.9, -6],
            [2.2, 24, 'snap'],
            [3.3, 24],
            [3.6, -4, 'snap'],
          ],
          c,
        );
      P.hp += k * (-15 + 5 * sin(c * 2.2));
      P.hr +=
        k *
        track(
          [
            [0.7, 0],
            [1.05, 24, 'snap'],
            [2.3, 22],
            [2.6, -20, 'snap'],
            [3.6, -18],
            [4.0, 0, 'snap'],
          ],
          c,
        );
      P.foldR += 60 * k;
      P.eL = P.eR = -10 * k;
      P.breath = 1.6 * br;
      P.tw += 16 * sin(c * 9) * k;
    }
    P.open =
      (u > 8.0 && u < 8.15) || (u > 5.95 && u < 6.1) || (u > 16 && u < 16.15)
        ? 0
        : 1;
    const R =
      up > 0 ? blend(P, { ...SIT, foldL: 40, foldR: 18, tw: P.tw }, up) : P;
    R.at = a;
    return R;
  }
  /** his tail is the toy, and he lets it happen */
  const TAIL = (t) => {
    const K = TABLE.black;
    let i = K.length - 1;
    while (i > 0 && K[i][0] > t) i--;
    const u = t - K[i][0],
      on = K[i][1] == 'tail' ? 1 : 0;
    return (
      5 * sin(t * 0.8) +
      3 * sin(t * 0.37) +
      on *
        (22 *
          track(
            [
              [0.6, 0],
              [0.9, 1, 'snap'],
              [1.95, 1],
              [2.05, -0.5, 'snap'],
              [2.7, 0, 'soft'],
            ],
            u,
          ))
    );
  };
  const api = {
    all,
    by,
    bird: null,
    quiet: null,
    set(t, x0, cubAt, pointer, see) {
      X0 = x0;
      star = cubAt;
      you = pointer;
      by.father.yaw = facing(turned());
      for (const m of all) {
        const go = m.id == 'mother' ? mother(t - S, see) : null;
        m.out = go;
        const P = go ? go.P : ACT[m.id](m, Math.max(t, 0));
        if (t < 0) {
          P.open = m.id == 'grey' ? 0 : 1;
        }
        const W = P.at,
          at = go ? [go.x, go.z] : W ? [W[0], W[1]] : m.at,
          rise = go ? go.g : (W?.[3] ?? m.g),
          big = go ? go.k : m.k,
          rad = ((go ? go.yaw : W ? W[2] : m.yaw) * PI) / 180,
          dx = P.dx || 0;
        m.pose(P);
        m.now = [at[0], at[1], rise];
        for (const g of [m.A.group, m.A.body]) {
          g.position.set(
            X0 + at[0] + Math.cos(rad) * dx * big,
            G + rise,
            at[1] - sin(rad) * dx * big,
          );
          g.rotation.y = rad;
          g.scale.setScalar(big);
          g.updateMatrixWorld(true);
        }
        const g = m.A.group;
        const made = t < 0 ? clamp((t - m.made[0]) / m.made[1]) * 1.3 : 9;
        m.A.uni.made.value = made;
        g.visible = made > 0;
        g.children.slice(-2).forEach((e) => (e.visible = made > 1));
        m.A.eyes.forEach((e, i) => {
          e.u.alive.value = clamp((t - m.eyes[i]) / 0.25);
          e.u.shine.value = m.adult ? drowse(0.2, 0.7) : 0;
        });
        m.shade =
          clamp((t - m.made[0] - 2) / 1.5) * (t < 0 ? 1 : 1) ||
          (t >= 0 ? 1 : 0);
      }
    },
    /** where a wolf's nose is, for its breath */
    nose(id, v) {
      const m = by[id];
      return v
        .set(m.adult ? 0.53 : 0.32, m.adult ? 0.7 : 0.38, 0)
        .applyMatrix4(m.A.bones[m.A.ix.head].m)
        .applyMatrix4(m.A.group.matrixWorld);
    },
  };
  return api;
}
