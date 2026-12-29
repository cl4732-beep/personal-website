// The limb above the clearing, and the macaw who lives on it. Her acts are drawn twelve times a second, like the jay's.
import * as T from 'three';
import { createActor } from './actor.js';
import { createBird, PERCH } from './bird.js';
import { track } from './rig.js';
import { gust } from './bloom.js';
import { drowse } from './night.js';
const sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  exp = Math.exp,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k;
const h = (n) => {
  const q = Math.sin(n * 127.1 + 9.1) * 43758.5453;
  return q - Math.floor(q);
};
/** when, on her own clock */
export const M = {
  look: 0.9,
  tilt: 2.2,
  down: 3.9,
  up: 5.6,
  shrug: 6.0,
  step: 7.7,
  away: 9.2,
  crouch: 10.15,
  go: 10.5,
  far: 13.0,
  turn: 14.9,
  back: 15.2,
  brake: 17.75,
  touch: 18.75,
  fold: 19.35,
  settle: 20.3,
  end: 23.5,
};
const SIDE = -172,
  BODY = -124,
  K = 0.9,
  EYE = [-0.6, 1.15, 5.2]; // her face in profile looks at you: a parrot studies things with one eye
const HOME = {
  x: -0.052,
  y: 0.128,
  yaw: BODY,
  pitch: 64,
  hy: SIDE,
  hp: -4,
  fy: -90,
};
/** a place on the wall and a distance, as a place in the room */
const place = (u, v, d) => [
  EYE[0] + ((u - EYE[0]) * d) / EYE[2],
  EYE[1] + ((v - EYE[1]) * d) / EYE[2],
  EYE[2] - d,
];
const PU = 0.47,
  PV = 2.8,
  PD = 5.5; // where she sits, on the wall, and how deep in the picture
const through = (keys, t) => {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const p0 = keys[Math.max(i - 2, 0)],
    p1 = keys[i - 1],
    p2 = keys[i],
    p3 = keys[Math.min(i + 1, keys.length - 1)],
    u = clamp((t - p1[0]) / (p2[0] - p1[0])),
    L = p2[0] - p1[0];
  return p1.slice(1).map((a, j) => {
    const b = p2[j + 1],
      ma = p1 === p0 ? 0 : ((b - p0[j + 1]) / (p2[0] - p0[0])) * L,
      mb = p3 === p2 ? 0 : ((p3[j + 1] - a) / (p3[0] - p1[0])) * L,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * a +
      (u3 - 2 * u2 + u) * ma +
      (-2 * u3 + 3 * u2) * b +
      (u3 - u2) * mb
    );
  });
};
// flight: time, across, up, log2 of the distance, heading, climb, bank
const L2 = Math.log2,
  OUT = [
    [M.go, PU, PV + 0.06, L2(PD), -96, 34, 0],
    [M.go + 0.17, PU, PV + 0.13, L2(5.7), -20, 42, -18],
    [M.go + 0.33, PU + 0.03, PV + 0.21, L2(6.1), 48, 50, -22],
    [M.go + 0.62, PU + 0.03, PV + 0.21, L2(7.4), 84, 46, -8],
    [M.go + 1.0, PU + 0.02, PV + 0.02, L2(11), 94, 34, 8],
    [M.go + 1.5, PU + 0.05, PV - 0.36, L2(20), 104, 22, 18],
    [M.go + 2.1, PU + 0.04, PV - 0.64, L2(40), 96, 14, 14],
    [M.far, PU - 0.02, PV - 0.76, L2(62), 60, 6, 10],
    [M.turn - 0.5, PU - 0.22, PV - 0.74, L2(80), 10, 6, 30],
    [M.turn + 0.15, PU - 0.18, PV - 0.7, L2(74), -62, 4, 42],
  ];
const BACK = [
  [M.turn + 0.15, PU - 0.18, PV - 0.7, L2(74), -62, 4, 42],
  [M.back + 0.35, PU - 0.1, PV - 0.7, L2(48), -84, 0, 16],
  [16.5, PU + 0.03, PV - 0.62, L2(20), -100, 2, -10],
  [17.2, PU + 0.05, PV - 0.4, L2(10.6), -98, 10, -6],
  [M.brake, PU + 0.02, PV - 0.1, L2(7.2), -96, 38, 0],
  [18.25, PU, PV + 0.13, L2(6.1), -98, 66, 2],
  [M.touch, PU, PV + 0.105, L2(PD), -104, 72, 0],
];
/** three or four drawings to a beat; the hand follows the arm one drawing late */
const BEAT = {
  go: [
    [64, 14, -18, 1, 1],
    [8, -4, 26, 1, 1],
    [-46, -10, 16, 1, 0.85],
  ],
  fly: [
    [50, 10, -16, 1, 1],
    [12, 0, 18, 1, 1],
    [-30, -8, 14, 1, 0.9],
    [8, 26, -38, 0.8, 0.6],
  ],
  brake: [
    [58, 6, -22, 1, 1],
    [16, -6, 20, 1, 1],
    [-18, -6, 24, 1, 1],
    [26, 22, -30, 0.86, 0.8],
  ],
};
const beat = (name, n) => {
  const b = BEAT[name],
    q = b[((n % b.length) + b.length) % b.length];
  return {
    flap: q[0],
    arm: q[1],
    hand: q[2],
    oL: q[3],
    oR: q[3],
    spread: q[4],
  };
};
const LAND = (t) => {
    const u = t - M.touch;
    return u < 0 ? 0 : 1.15 * exp(-u * 2.3) * cos(u * 2 * PI * 1.9 - 0.9);
  },
  GO = (t) => {
    const c = t - M.crouch,
      u = t - M.go;
    return (
      (c > 0 && u < 0 ? 0.55 * ss(0, 0.3, c) : 0) +
      (u > 0 ? -1.3 * exp(-u * 1.7) * cos(u * 2 * PI * 2.1) : 0)
    );
  };
/** the limb: 1 is her weight at rest */
const load = (t) => {
  const on = t < M.go || t >= M.touch ? 1 : 0;
  return on + GO(t) + LAND(t) + 0.05 * sin(t * 1.3) + 0.04 * sin(t * 2.17);
};

export function createLoft({ macaw, limb }) {
  const A = createActor(...macaw),
    pose = createBird(A, macaw[1]),
    B = createActor(...limb),
    lm = limb[1],
    group = new T.Group();
  A.uni.glass.value.set(0, 0, 0, 0);
  B.uni.glass.value.set(0, 0, 0, 0);
  A.uni.ink.value = 0.98;
  B.uni.ink.value = 0.92;
  A.group.scale.setScalar(K);
  B.group.children.slice(-2).forEach((e) => (e.visible = false));
  const Z = new T.Vector3(0, 0, 1),
    one = new T.Vector3(1, 1, 1),
    part = new T.Vector3(1, 1, 1),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    m1 = new T.Matrix4(),
    ax = new T.Vector3(),
    v = new T.Vector3(),
    SEAT = new T.Vector3(0, 0.0597, -0.0105);
  let at = [0, 0, 0],
    X0 = 0;
  group.add(B.group, A.group);
  function bough(t, w, leaf) {
    const wind = gust(t),
      b = load(w) + wind * (0.55 * sin(t * 5.2) - 0.5);
    for (let i = 0; i < lm.limb; i++) {
      const p = lm.parent[i],
        J = B.J[i],
        o = B.bones[i];
      o.a =
        (p < 0 ? 0 : B.bones[p].a) +
        (b - 1) * [0.2, 0.5, 0.9, 1.1, 0.8, 0.6, 0.5][i];
      o.p.copy(J);
      if (p >= 0) o.p.applyMatrix4(B.bones[p].m);
      q.setFromAxisAngle(Z, (o.a * PI) / 180);
      o.m.compose(o.p, q, one).multiply(m1.makeTranslation(-J.x, -J.y, -J.z));
    }
    lm.leaf.forEach(([d, L], j) => {
      const i = lm.limb + j,
        p = lm.parent[i],
        J = B.J[i],
        o = B.bones[i],
        w0 = w - 0.1 - 0.06 * h(j),
        fl = (load(w) - load(w0)) * 26 + (load(w0) - load(w0 - 0.12)) * 18,
        gust =
          3.2 *
            sin(t * (0.9 + 0.5 * h(j)) + j * 2.1) *
            (0.4 + 0.6 * ss(0.2, 0.9, sin(t * 0.37 + J.x * 3))) +
          wind * (13 * sin(t * (9 + 4 * h(j)) + j) - 12);
      part.setScalar(Math.max(0.001, leaf ? leaf(j, t) : 1));
      o.p.copy(J).applyMatrix4(B.bones[p].m);
      ax.set(-d[1], d[0], 0).normalize();
      ax.set(0, 0, 1)
        .cross(v.set(...d))
        .normalize();
      q.setFromAxisAngle(ax, ((fl * 1.4 + gust) * PI) / 180).multiply(
        q2.setFromAxisAngle(
          Z,
          ((B.bones[p].a + fl * 0.5 * Math.sign(d[0] || 1) + gust * 0.4) * PI) /
            180,
        ),
      );
      o.m.compose(o.p, q, part).multiply(m1.makeTranslation(-J.x, -J.y, -J.z));
    });
    B.upload();
  }
  /** what she does when she does nothing: every few seconds one thing, never the same twice running */
  const GAZE = [
    [SIDE, -4, -9],
    [SIDE + 8, -8, -32],
    [-112, -52, 0],
    [-52, 2, 8],
    [SIDE - 6, 12, -14],
    [-128, -30, 18],
    [-212, 0, 0],
  ];
  /** never quite still: the head corrects itself, the weight goes from foot to foot, the breath lifts the back */
  function alive(P, t, k = 1) {
    const e = 0.75,
      n = Math.floor(t / e),
      u = ss(0, 0.2, t - n * e - 0.35 * h(n + 7)),
      a = (n, s) => (h(n * 3.1 + s) < 0.3 ? 0 : h(n + s * 17) - 0.5);
    P.hy += 9 * mix(a(n - 1, 1), a(n, 1), u) * k;
    P.hp += 7 * mix(a(n - 1, 2), a(n, 2), u) * k;
    P.hr += 6 * mix(a(n - 1, 3), a(n, 3), u) * k;
    const D = 1.7,
      m = Math.floor(t / D),
      v = ss(0, 0.75, t - m * D - 0.9 * h(m + 31)),
      w = mix(h(m - 1) - 0.5, h(m) - 0.5, v) * 2 * k,
      br = Math.sin(t * 2.5);
    P.z = (P.z || 0) + 0.019 * w;
    P.roll += 6.5 * w;
    P.tailY +=
      -4 *
      mix(
        h(m - 1) - 0.5,
        h(m) - 0.5,
        ss(0.2, 1.1, t - m * D - 0.9 * h(m + 31)),
      ) *
      2 *
      k;
    P.y += 0.0052 * br * k;
    P.pitch += 1.7 * br * k;
    P.puff += 0.25 * br * k;
    return P;
  }
  function idle(t, you) {
    const P = { ...PERCH, ...HOME },
      D = 2.9,
      n = Math.floor(t / D),
      pick = (n) => {
        let a = Math.floor(h(n) * GAZE.length),
          b = Math.floor(h(n - 1) * GAZE.length);
        return a == b ? (a + 1) % GAZE.length : a;
      },
      t0 = n * D + 0.9 * h(n + 50),
      g = (n, j) => {
        const G = GAZE[pick(n)];
        return G[j] + (pick(n) < 2 ? [you[0] * 16, you[1] * 14, 0][j] : 0);
      },
      k = track(
        [
          [0, 0],
          [0.42, 1, 'snap'],
        ],
        t - t0,
      ),
      b = track(
        [
          [0.17, 0],
          [0.8, 1, 'soft'],
        ],
        t - t0,
      );
    P.hy = mix(g(n - 1, 0), g(n, 0), k);
    P.hp = mix(g(n - 1, 1), g(n, 1), k);
    P.hr = mix(g(n - 1, 2), g(n, 2), k);
    const by = mix(g(n - 1, 0), g(n, 0), b),
      bp = mix(g(n - 1, 1), g(n, 1), b);
    P.yaw = BODY + clamp((by - BODY) * 0.16, -11, 11);
    P.pitch = 64 + clamp(bp * 0.16, -9, 3);
    P.neck = -16 + clamp(bp * 0.25, -12, 3);
    P.long = clamp(-bp / 160, 0, 0.3);
    const e = t - t0;
    P.open =
      (Math.abs(g(n, 0) - g(n - 1, 0)) > 24 && e > 0.08 && e < 0.25) ||
      (e > 1.5 && e < 1.66)
        ? 0
        : 1;
    if (pick(n) < 2)
      P.pin =
        ss(0.7, 0.8, e) * (1 - ss(1.0, 1.15, e)) +
        ss(1.35, 1.42, e) * (1 - ss(1.7, 1.9, e));
    const w = sin(t * 0.43);
    P.roll = 1.6 * w;
    P.x += 0.0;
    P.tailY = 2.5 * sin(t * 0.43 - 0.6);
    P.puff = 0.3 + 0.35 * sin(t * 1.9);
    P.y += 0.0012 * sin(t * 1.9);
    if (n % 4 == 2) {
      const u = e - 1.8;
      P.jaw = u > 0 && u < 0.5 ? 12 * sin(u * 2 * PI * 4) ** 2 : 0;
    }
    return alive(P, t);
  }
  function act(t, you) {
    if (t < 0 || t > M.end) return idle(t + 400, you);
    const P = { ...PERCH, ...HOME },
      br = sin(t * 1.9);
    if (t < M.go || t > M.touch) {
      const S = SIDE + you[0] * 16,
        V = -4 + you[1] * 14;
      P.hy = track(
        [
          [0, -52],
          [M.look, -52],
          [M.look + 0.34, S, 'snap'],
          [M.down, S],
          [M.down + 0.42, -112, 'snap'],
          [M.up, -108],
          [M.up + 0.34, S, 'snap'],
          [M.step, S],
          [M.step + 0.3, -120, 'snap'],
          [M.away, -120],
          [M.away + 0.34, -214, 'snap'],
          [M.go, -222],
          [M.touch, -98, 'hold'],
          [M.touch + 0.5, -104],
          [M.fold, -52, 'snap'],
          [M.settle, -52],
          [M.settle + 0.34, S, 'snap'],
          [M.end, S],
        ],
        t,
      );
      P.hp = track(
        [
          [0, 2],
          [M.look, 2],
          [M.look + 0.3, V, 'snap'],
          [M.down, V],
          [M.down + 0.42, -56, 'snap'],
          [M.up, -52],
          [M.up + 0.34, V, 'snap'],
          [M.step, V],
          [M.step + 0.3, -44, 'snap'],
          [M.away, -44],
          [M.away + 0.34, -2, 'snap'],
          [M.go, -6],
          [M.touch, -8, 'hold'],
          [M.touch + 0.35, -20],
          [M.fold, 0, 'snap'],
          [M.settle, 0],
          [M.settle + 0.3, V, 'snap'],
          [M.end, V],
        ],
        t,
      );
      P.hr = track(
        [
          [0, 0],
          [M.look, 0],
          [M.look + 0.3, -9, 'snap'],
          [M.tilt, -9],
          [M.tilt + 0.34, -40, 'snap'],
          [M.down - 0.3, -37],
          [M.down + 0.1, 0, 'snap'],
          [M.up, 0],
          [M.up + 0.3, -9, 'snap'],
          [M.step, -9],
          [M.step + 0.3, 0, 'snap'],
          [M.settle, 0],
          [M.settle + 0.3, -9, 'snap'],
          [M.settle + 1.0, -9],
          [M.settle + 1.34, -34, 'snap'],
          [M.end - 0.5, -32],
          [M.end - 0.15, -9, 'snap'],
        ],
        t,
      );
      const late = (a, b, u) => ss(a + 0.17, b + 0.55, u);
      P.yaw =
        BODY +
        10 * (1 - late(M.look, M.look, t)) +
        6 * late(M.down, M.down, t) * (1 - late(M.up, M.up, t)) -
        16 * late(M.away, M.away, t) * (t < M.go ? 1 : 0);
      P.pitch =
        64 -
        20 *
          ss(M.down + 0.15, M.down + 0.7, t) *
          (1 - ss(M.up + 0.1, M.up + 0.6, t)) -
        6 * ss(M.tilt, M.tilt + 0.6, t) * (1 - ss(M.down - 0.3, M.down, t));
      P.long =
        0.3 * ss(M.down + 0.1, M.down + 0.6, t) * (1 - ss(M.up, M.up + 0.4, t));
      P.neck =
        -16 -
        16 * ss(M.down + 0.1, M.down + 0.6, t) * (1 - ss(M.up, M.up + 0.4, t));
      P.puff = 0.3 + 0.35 * br;
      P.tailY = 2 * sin(t * 0.5);
      P.pin = [2.55, 3.05, 3.4, M.settle + 0.7, M.settle + 1.6].reduce(
        (a, c) =>
          Math.max(a, ss(c, c + 0.08, t) * (1 - ss(c + 0.18, c + 0.34, t))),
        0,
      );
      // the shrug: everything stands up, shakes, and lies down again
      for (const [a, k] of [
        [M.shrug, 1],
        [M.fold + 0.42, 0.55],
      ]) {
        const u = t - a,
          up = ss(0, 0.3, u) * (1 - ss(1.0, 1.35, u)),
          sh = ss(0.24, 0.36, u) * (1 - ss(0.85, 1.05, u));
        if (up > 0) {
          P.puff += 2.4 * up * k;
          P.oL = P.oR = 0.1 * up * k;
          P.lL = P.lR = (12 * up + 9 * sin(u * 2 * PI * 4.6) * sh) * k;
          P.roll = 11 * sin(u * 2 * PI * 4.6 + 0.8) * sh * k;
          P.hr += 16 * sin(u * 2 * PI * 4.6 + 2) * sh * k;
          P.hp += 12 * up * k;
          P.fan = 0.75 * up * k;
          P.tailY = 9 * sin(u * 2 * PI * 4.6 - 1) * sh * k;
          P.pitch -= 9 * up * k;
          if (k == 1) P.open = up > 0.25 ? 0 : 1;
        }
      }
      // each foot is lifted, thought about, and put back
      const s1 = t - M.step - 0.35,
        s2 = t - M.step - 0.85;
      P.fR = ss(0, 0.1, s1) * (1 - ss(0.26, 0.36, s1));
      P.fL = ss(0, 0.1, s2) * (1 - ss(0.26, 0.36, s2));
      const dx = -0.035 * ss(0.05, 0.35, s1),
        dy = -0.035 * ss(0.05, 0.35, s2);
      P.step = t < M.go ? [dy, dx] : [0, 0];
      P.wx = t < M.go ? (dx + dy) / 2 : 0;
      P.roll += 7 * P.fR - 7 * P.fL;
      // two bows, a crouch
      if (t > M.away + 0.35 && t < M.crouch) {
        const u = t - M.away - 0.35,
          d = Math.max(0, sin(u * 2 * PI * 1.9));
        P.y -= 0.018 * d;
        P.pitch -= 9 * d;
      }
      const c = ss(M.crouch, M.crouch + 0.26, t) * (t < M.go ? 1 : 0);
      P.y -= 0.045 * c;
      P.x -= 0.004 * c;
      P.pitch -= 26 * c;
      P.lL += 14 * c;
      P.lR += 14 * c;
      P.oL += 0.12 * c;
      P.oR += 0.12 * c;
      P.fan += 0.25 * c;
      P.tail += 14 * c;
      const u = t - M.touch;
      if (u >= 0) {
        const o = 1 - ss(0.35, 0.72, u),
          sink = exp(-u * 3.2);
        P.yaw = mix(-104, BODY, ss(0.1, 1.0, u));
        P.y -= 0.05 * sink * ss(0, 0.12, u) - 0.0;
        P.pitch += 10 * sink - 14 * ss(0.08, 0.3, u) * (1 - ss(0.4, 0.9, u));
        if (u < 0.72) {
          P.oL = o * (u < 0.1 ? 1 : 0.9);
          P.oR = o * (u < 0.1 ? 1 : 0.84);
          P.flap = 34 + 16 * ss(0, 0.2, u);
          P.arm = 10;
          P.hand = -14;
          P.spread = 0.9;
        }
        P.fan = Math.max(P.fan, 1 - ss(0.3, 0.9, u));
        P.tail = -14 + 26 * sink;
        if (u > 0.55 && u < 0.7) P.open = 0;
      }
      P.open =
        [1.5, 3.55, 9.0, 21.6].some((b) => t >= b && t < b + 0.16) ||
        (t > M.up + 0.08 && t < M.up + 0.22)
          ? 0
          : P.open;
      return alive(
        P,
        t + 400,
        t < M.go ? 1 - ss(M.away, M.crouch, t) : ss(M.fold, M.settle, t),
      );
    }
    // in the air
    const [u, w, d, yaw, climb, bank] = through(
        t < M.turn + 0.15 ? OUT : BACK,
        t,
      ),
      n = Math.round(t * 12),
      D = 2 ** d;
    P.fly = place(u, w, D);
    P.yaw = yaw;
    P.pitch = climb;
    P.roll = bank;
    P.x = P.y = 0;
    P.chest = -3;
    P.neck = -4;
    P.tuck = 1;
    P.hy = yaw;
    P.hp = 0;
    P.hr = bank * 0.25;
    P.tail = 0;
    P.fan = 0.15 + Math.abs(bank) / 90;
    if (t < M.go + 0.09) {
      Object.assign(P, { oL: 0.55, oR: 0.55, flap: 40, tuck: 0.35, fan: 0.6 });
    } else if (t < 11.7) Object.assign(P, beat('go', n));
    else if (t < M.brake - 0.25) {
      Object.assign(P, beat('fly', n));
      if ((t > M.far - 0.1 && t < M.far + 0.8) || (t > 16.85 && t < 17.25))
        Object.assign(P, {
          flap: 9,
          arm: -3,
          hand: 5,
          oL: 1,
          oR: 1,
          spread: 1,
        });
    } else {
      const k = ss(M.brake - 0.25, M.brake + 0.3, t);
      Object.assign(P, beat('brake', n));
      P.twist = 24 * k;
      P.sweep = -16 * k;
      P.fan = 0.2 + 0.95 * k;
      P.tail = -20 * k + 38 * ss(18.3, 18.7, t);
      P.tuck = 1 - ss(17.95, 18.6, t);
      P.hp = -14 * k;
      P.hy = mix(yaw, -98, k);
    }
    return P;
  }
  /** asleep: everything loose, one foot put away, the bill laid along her back. Now and then one eye, to see who is there */
  function doze(P, t, q) {
    const a = drowse(0.15, 0.4, 'macaw'),
      b = drowse(0.4, 0.65, 'macaw'),
      c = drowse(0.62, 1, 'macaw'),
      br = sin(t * 1.15);
    if (!a || P.fly) return;
    const eye =
      q?.kind == 'eye' ? ss(0.5, 0.7, q.u) * (1 - ss(3.6, 3.75, q.u)) : 0;
    P.puff = mix(P.puff, 2.1 + 0.5 * br, a);
    P.fL = Math.max(P.fL || 0, 1.25 * b);
    P.roll = mix(P.roll, 3.5, b);
    P.y -= 0.006 * b;
    P.pitch = mix(P.pitch, 58 + 0.8 * br, a);
    P.tailY *= 1 - a;
    P.long = mix(P.long || 0, -0.1, b);
    P.neck = mix(P.neck, -4, b);
    P.hy = mix(P.hy, BODY - 6 + 106 * c, b);
    P.hp = mix(P.hp, -10 - 26 * c, b);
    P.hr = mix(P.hr, -6 * c, b);
    P.jaw = 0;
    P.pin = 0;
    P.lL = mix(P.lL || 0, 5, a);
    P.lR = mix(P.lR || 0, 5, a);
    P.open =
      eye > 0.5 ? (q.u > 2.1 && q.u < 2.25 ? 0 : 0.62) : 1 - ss(0.3, 0.5, a);
  }
  // ---- the curtain rod: she climbs up behind the curtain, looks at you, looks into the window, and lets herself down again
  const ROD = (u) =>
    u < 4.6
      ? M.away + 0.35 + u
      : u < 17.6
        ? M.turn - 0.4
        : u - 17.6 + M.turn - 0.4;
  function roost(u, you, P) {
    const v = u - 5.4;
    if (v < 0 || v > 11.4) return null;
    delete P.fly;
    const br = sin(v * 2.5),
      lo = -0.46,
      y = track(
        [
          [0, lo],
          [0.5, lo + 0.17, 'out'],
          [0.95, lo + 0.16],
          [1.4, lo + 0.33, 'out'],
          [1.8, lo + 0.32],
          [2.3, 0, 'out'],
          [9.9, 0],
          [10.1, -0.02],
          [10.7, lo - 0.1, 'in'],
        ],
        v,
      ),
      climb = 1 - ss(2.0, 2.5, v),
      S = SIDE + you[0] * 16;
    Object.assign(P, { ...PERCH, ...HOME, puff: 0.3 + 0.3 * br });
    P.tuck = 0;
    P.pitch = mix(66, 84, climb);
    P.hy = track(
      [
        [0, -150],
        [2.4, -150],
        [2.75, S, 'snap'],
        [4.7, S],
        [5.0, -52, 'snap'],
        [7.7, -52],
        [8.0, S, 'snap'],
        [9.5, S],
        [9.8, -110, 'snap'],
      ],
      v,
    );
    P.hp = track(
      [
        [0, 24],
        [2.4, 14],
        [2.75, -2, 'snap'],
        [4.7, -2],
        [5.0, -44, 'snap'],
        [6.2, -44],
        [6.45, -56, 'snap'],
        [7.7, -54],
        [8.0, 0, 'snap'],
        [9.5, 0],
        [9.8, -40, 'snap'],
      ],
      v,
    );
    P.hr = track(
      [
        [3.3, 0],
        [3.65, -26, 'snap'],
        [4.7, -24],
        [5.0, 0, 'snap'],
        [8.3, 0],
        [8.65, 22, 'snap'],
        [9.5, 20],
        [9.8, 0],
      ],
      v,
    );
    P.roll = climb * 11 * sin(v * 6.6);
    P.jaw = climb > 0.5 ? 9 * ss(0.2, 0.9, sin(v * 6.6)) : 0;
    P.long = 0.25 * climb + 0.2 * ss(5.0, 5.4, v) * (1 - ss(7.6, 8.0, v));
    P.open = [2.6, 4.75, 7.75, 9.55].some((b) => v > b && v < b + 0.15) ? 0 : 1;
    alive(P, v + 90, 1 - climb);
    P.fly = undefined;
    return { x: -2.505, y: 2.8 + y };
  }
  const seat = new T.Vector3();
  return {
    A,
    B,
    group,
    M,
    uni: A.uni,
    get at() {
      return at;
    },
    /** where she appears in the picture, brought forward: the pack looks up at her without turning its faces away from you */
    get seen() {
      const k = EYE[2] / (EYE[2] - at[2]);
      return [
        EYE[0] + (at[0] - EYE[0]) * k,
        clamp(EYE[1] + (at[1] - EYE[1]) * k, 2.0, 2.5),
        1.7,
      ];
    },
    leaf: null,
    watch: null,
    quiet: null,
    away: false,
    /** the bones first, because the flowers hang from them */
    sway(t, w, x0) {
      X0 = x0;
      const p0 = place(PU, PV, PD);
      B.group.position.set(
        X0 + p0[0] - SEAT.x * 1,
        p0[1] - SEAT.y - 0.03,
        p0[2] - SEAT.z,
      );
      B.group.scale.setScalar(1.0);
      bough(t, w, this.leaf);
      B.group.updateMatrixWorld(true);
    },
    set(t, w, x0, you, made, alive) {
      // t: the clock of the picture, w: her own clock
      this.away = false;
      if (this.quiet?.kind == 'rod') w = ROD(this.quiet.u);
      this.sway(t, w, x0);
      const p0 = place(PU, PV, PD);
      seat
        .copy(SEAT)
        .applyMatrix4(B.bones[3].m)
        .applyMatrix4(B.group.matrixWorld);
      const P = act(w, you);
      if (t < 0) {
        Object.assign(P, HOME, { open: 1 });
      }
      const W = this.watch?.(t);
      if (W && W.k > 0 && !P.fly) {
        const dx = W.p[0] - (X0 + p0[0] - 0.01),
          dy = W.p[1] - (p0[1] + 0.2),
          dz = W.p[2] - p0[2] + 0.1;
        let a = (Math.atan2(-dz, dx) * 180) / PI;
        if (a > 60) a -= 360;
        let y = clamp(a, -214, -40);
        if (y > -122 && y < -60) y = y > -92 ? -60 : -122;
        const vv = clamp(
          (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / PI,
          -56,
          34,
        );
        P.hy = mix(P.hy, y, W.k);
        P.hp = mix(P.hp, vv, W.k);
        P.hr = mix(P.hr, W.hr || 0, W.k);
        P.long = Math.max(P.long || 0, 0.22 * W.k);
        P.jaw = Math.max(P.jaw || 0, W.jaw || 0);
        if (W.shut) P.open = 0;
      }
      doze(P, t, this.quiet);
      const rod =
        this.quiet?.kind == 'rod' ? roost(this.quiet.u, you, P) : null;
      if (rod) {
        A.group.position.set(rod.x, rod.y, -0.02);
        this.away = true;
      } else if (P.fly) {
        const f = P.fly;
        P.tuck > 0.99
          ? A.group.position.set(X0 + f[0], f[1], f[2])
          : A.group.position.set(X0 + f[0], f[1], f[2]);
        if (P.tuck < 1) {
          v.copy(seat).sub(A.group.position).divideScalar(K);
          P.gx = 0;
          P.reach = v;
        }
      } else A.group.position.set(seat.x, seat.y + 0.026 * K, seat.z);
      pose(P);
      A.group.updateMatrixWorld(true);
      at = P.fly && !rod ? P.fly : [p0[0], p0[1] + 0.2, p0[2]];
      const mb = made > 5 ? 9 : Math.min(1.3, made * 2.2),
        ma = made > 5 ? 9 : Math.max(0, (made - 0.45) / 0.85) * 1.3;
      A.uni.made.value = ma;
      B.uni.made.value = mb;
      A.group.visible = ma > 0;
      B.group.visible = mb > 0;
      A.group.children.slice(-2).forEach((e) => (e.visible = ma > 1));
      A.eyes.forEach((e) => (e.u.alive.value = alive));
    },
  };
}
