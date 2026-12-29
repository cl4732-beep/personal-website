// How late it is, and what happens on the wall when nothing in particular is happening.
import { track } from './rig.js';
const { sin, floor, max, min, atan2, hypot, PI } = Math,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  ss = (a, b, t) => {
    t = clamp((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const h = (n) => {
  const q = sin(n * 127.1 + 1.9) * 43758.5453;
  return q - floor(q);
};
export const DUSK = 12; // seconds it takes them to go to bed, or to get up
/** k: how dark it is, 0 to 1. who: how far each of them has got with going to bed; up: they are getting up */
export const N = {
  k: 0,
  up: false,
  who: { all: 0, black: 0, macaw: 0, toucan: 0 },
};
export const rest = (who = 'all') => N.who[who];
/** a share of the falling asleep, so that not everybody does everything at once */
export const drowse = (a, b, who = 'all') => ss(a, b, N.who[who]);
/** one small thing every 20 to 50 seconds, and never the same twice running */
export const ACTS = {
    walk: 22.5,
    speaker: 5.1,
    peek: 5.1,
    toss: 17.3,
    rod: 25,
    song: 9,
    eye: 4.5,
    dream: 4.5,
    moon: 8,
  },
  WHO = {
    walk: 'black',
    speaker: 'toucan',
    peek: 'toucan',
    toss: 'toucan',
    rod: 'macaw',
  };
const DAY = ['walk', 'speaker', 'toss', 'rod', 'peek'],
  NIGHT = ['song', 'eye', 'moon', 'dream'];
/** let time go by; `busy` is whoever is in the middle of something and will not be sent to bed */
export function dusk(dt, target, busy) {
  for (const k in N.who) {
    if (k == busy) continue;
    const d = target - N.who[k];
    N.who[k] += clamp(d, -dt / DUSK, dt / DUSK);
  }
  if (Math.abs(target - N.who.all) > 1e-4) N.up = target < N.who.all;
}
export function plan(from, n = 200) {
  const one = (S, a) => {
    const L = [];
    let t = from,
      was = '',
      c = 0;
    for (let i = 0; i < n; i++) {
      const o = S.filter((k) => k != was),
        k = i < S.length ? S[i] : o[floor(h(i * a + a) * o.length)];
      L.push({ t, k, drop: k == 'toss' && c++ % 4 == 1 });
      was = k;
      t += ACTS[k] + 20 + 28 * h(i + 60 * a);
    }
    return L;
  };
  return { day: one(DAY, 3), night: one(NIGHT, 5) };
}
/** what is going on at time t: its name and how many seconds it has been going. Whether it may start is settled when it starts, and then it is allowed to finish */
export function now(L, t, clear = () => true) {
  for (const night of [false, true]) {
    const K = night ? L.night : L.day;
    let i = K.length - 1;
    while (i >= 0 && K[i].t > t) i--;
    if (i < 0) continue;
    const e = K[i],
      u = t - e.t;
    if (u >= ACTS[e.k]) continue;
    const w = N.who[WHO[e.k] || 'all'];
    if (e.on === undefined || u < e.seen)
      e.on =
        u < 1 || e.on === undefined
          ? N.k > 0.5 == night &&
            (night ? w > 0.99 : w < 0.01) &&
            clear(e.t, ACTS[e.k])
          : e.on;
    e.seen = u;
    if (e.on) return { kind: e.k, u, i, drop: e.drop, who: WHO[e.k] };
  }
  return null;
}
// ---- the black cub goes for a walk along the top of your cabinet, inside the wall. Across from X0, away from you, and which way it faces
const WX = [
    [0.5, 1.13],
    [6.1, -3.93, 'soft'],
    [11.0, -3.93],
    [13.1, -5.35, 'soft'],
    [14.6, -5.35],
    [20.8, 1.13, 'soft'],
  ],
  WY = [
    [0.0, -158],
    [0.5, -181, 'soft'],
    [5.7, -181],
    [6.5, -52, 'soft'],
    [10.6, -52],
    [11.1, -181, 'soft'],
    [13.6, -181],
    [14.2, -360, 'soft'],
    [20.7, -360],
    [21.7, -518, 'soft'],
  ];
export const stroll = (u) => [
  track(WX, u),
  -2.9 + 0.1 * ss(0.5, 2, u) * (1 - ss(19, 20.8, u)),
  track(WY, u),
];
// ---- and at night the three of them end up in one heap
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
/** a short trot from where it is to where it sleeps: where it is after u seconds, and how long that takes */
export function amble(from, to, up) {
  const dx = to[0] - from[0],
    dz = to[1] - from[1],
    T = 1.1 + hypot(dx, dz) / 0.72,
    head = (atan2(-dz, dx) * 180) / PI + (up ? 180 : 0),
    a = wrap(head - from[2]),
    b = wrap(to[2] - head);
  return {
    T,
    at: (u) => {
      const k = ss(0.35, T - 0.35, u);
      return [
        from[0] + dx * k,
        from[1] + dz * k,
        from[2] + a * ss(0, 0.6, u) + b * ss(T - 0.6, T, u),
      ];
    },
    k: (u) => ss(0.35, T - 0.35, u),
  };
}
