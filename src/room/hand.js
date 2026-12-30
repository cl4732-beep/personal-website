// The name, written by hand. The letters are the typeface's own; what is added here is when
// each point of them is painted. Every letter has its strokes in the order a sign painter
// makes them, and a point belongs to the moment the brush comes closest to it.
import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  RGFormat,
} from 'three';

// Middle lines of the strokes, in letter heights: x from the left of the letter, y up from
// the line it stands on. They follow Gloock. A third number holds a stroke back where it
// starts out of a thicker one: the edge of a stem belongs to the stem.
// A foot is not a stroke of its own: it spreads to both sides as the stem lands on it, while
// the brush is already on its way to the next one.
const foot = (x, w = 0.15) => ({
    halves: [-1, 1].map((s) => [
      [x, 0.012],
      [x + (s * w) / 2, 0.01],
      [x + s * w, 0.005],
    ]),
  }),
  stem = (x, top, head) => [
    [head, top],
    [x - 0.05, top],
    [x, top - 0.08],
    [x, top - 0.3],
    [x, 0.03],
  ],
  arch = (x) => [
    [x - 0.265, 0.39, 0.08],
    [x - 0.2, 0.475, 0.02],
    [x - 0.1, 0.506],
    [x - 0.03, 0.46],
    [x, 0.36],
    [x, 0.03],
  ];
const round = [
  [0.16, 0.45],
  [0.1, 0.27],
  [0.14, 0.11],
  [0.26, 0.025],
  [0.38, 0.03],
  [0.46, 0.09],
  [0.505, 0.16],
];
const STROKES = {
  C: [
    [
      [0.71, 0.55],
      [0.69, 0.71],
      [0.6, 0.74],
      [0.48, 0.757],
      [0.3, 0.7],
      [0.15, 0.55],
      [0.12, 0.375],
      [0.16, 0.2],
      [0.3, 0.05],
      [0.48, -0.005],
      [0.62, 0.03],
      [0.69, 0.1],
      [0.725, 0.22],
    ],
  ],
  l: [stem(0.155, 0.745, 0.01), foot(0.155)],
  e: [
    [
      [0.17, 0.322],
      [0.3, 0.322],
      [0.42, 0.33],
      [0.45, 0.41],
      [0.39, 0.49],
      [0.28, 0.515],
      ...round,
    ],
  ],
  m: [
    stem(0.158, 0.503, 0.01),
    foot(0.158),
    arch(0.498),
    foot(0.498),
    arch(0.835),
    foot(0.835),
  ],
  n: [stem(0.158, 0.503, 0.01), foot(0.158), arch(0.498), foot(0.498)],
  t: [
    [
      [0.24, 0.65],
      [0.2, 0.57],
      [0.17, 0.48],
      [0.17, 0.12],
      [0.21, 0.025],
      [0.29, 0.02],
      [0.38, 0.085],
    ],
    [
      [0.01, 0.498],
      [0.17, 0.5],
      [0.375, 0.498],
    ],
  ],
  L: [
    [
      [0, 0.745],
      [0.16, 0.74],
      [0.32, 0.745],
    ],
    [
      [0.158, 0.7],
      [0.158, 0.4],
      [0.158, 0.04],
    ],
    [
      [0, 0.005],
      [0.2, 0.01],
      [0.4, 0.008],
      [0.51, 0.06],
      [0.56, 0.22],
    ],
  ],
  a: [
    [
      [0.11, 0.355],
      [0.15, 0.45],
      [0.27, 0.517],
      [0.37, 0.48],
      [0.403, 0.38],
      [0.403, 0.1],
      [0.44, 0.02],
      [0.51, 0.03],
      [0.565, 0.07],
    ],
    [
      [0.33, 0.305, 0.08],
      [0.2, 0.25],
      [0.1, 0.17],
      [0.1, 0.08],
      [0.18, 0.01],
      [0.26, 0.03],
      [0.335, 0.09, 0.08],
    ],
  ],
  c: [[[0.43, 0.32], [0.42, 0.42], [0.3, 0.515], ...round]],
  r: [
    stem(0.158, 0.503, 0.01),
    foot(0.158),
    [
      [0.23, 0.37, 0.08],
      [0.29, 0.46],
      [0.37, 0.475],
      [0.44, 0.45],
    ],
  ],
  d: [
    [
      [0.4, 0.45, 0.08],
      [0.3, 0.513],
      [0.17, 0.45],
      [0.115, 0.27],
      [0.14, 0.1],
      [0.24, 0.01],
      [0.33, 0.03],
      [0.4, 0.11, 0.08],
    ],
    [
      [0.32, 0.745],
      [0.42, 0.745],
      [0.47, 0.67],
      [0.47, 0.3],
      [0.47, 0.05],
    ],
    [
      [0.405, -0.03],
      [0.47, 0.01],
      [0.62, 0.005],
    ],
  ],
};
// a letter nobody has taught it: one broad sweep, so that nothing is ever left out
const SWEEP = [
  [
    [0, 0.35],
    [0.6, 0.35],
  ],
];

/** A smooth line through the points, cut into short straight pieces. */
function bend(p, n = 5) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [
      p[i - 1] ?? p[i],
      p[i],
      p[i + 1],
      p[i + 2] ?? p[i + 1],
    ];
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n,
        f = (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1), (b[2] ?? 0) * (1 - t) + (c[2] ?? 0) * t]);
    }
  }
  return out;
}

/** How far along in time a hand is that has gone `f` of a stroke: it sets off and lands softly. */
function pace(f) {
  let a = 0,
    b = 1;
  for (let i = 0; i < 16; i++) {
    const t = (a + b) / 2;
    if (t + 0.4 * (t * t * (3 - 2 * t) - t) < f) a = t;
    else b = t;
  }
  return (a + b) / 2;
}

/**
 * When every point of the lettering is painted, from 0 to 1.
 * `set` is how the letters stand on the canvas: { g, z, lines: [{ text, x, y }] }.
 * Gives the map as a texture; `at(k)`: where the brush is at that moment, in canvas pixels;
 * and `flow(k)`: the same for somebody who watches the whole word appear, not every stroke.
 */
export function penmanship({ g, z, lines }, width, height) {
  const segs = [], // [x0, y0, x1, y1, t0, t1, held back]
    path = [], // those of them the brush itself goes along
    letters = [];
  let t = 0;
  for (const { text, x, y } of lines) {
    [...text].forEach((ch, i) => {
      // with what comes before it, so that the spacing between two letters is right
      const x1 = x + g.measureText(text.slice(0, i + 1)).width,
        x0 = x1 - g.measureText(ch).width;
      if (ch == ' ') {
        t += 0.25;
        return;
      }
      const from = segs.length;
      const stroke = (s, t, main) => {
        const p = bend(s).map(([a, b, c]) => [x0 + a * z, y - b * z, c * z]),
          len = p.map((q, j) =>
            j ? Math.hypot(q[0] - p[j - 1][0], q[1] - p[j - 1][1]) / z : 0,
          ),
          all = len.reduce((a, b) => a + b, 0),
          ms = 0.12 + all ** 0.75; // a long stroke is quicker than two short ones
        let far = 0;
        for (let j = 1; j < p.length; j++) {
          const a = pace(far / all);
          far += len[j];
          const seg = [
            p[j - 1][0],
            p[j - 1][1],
            p[j][0],
            p[j][1],
            t + a * ms,
            t + pace(far / all) * ms,
            p[j][2],
          ];
          segs.push(seg);
          if (main) path.push(seg);
        }
        return t + ms;
      };
      for (const s of STROKES[ch] ?? SWEEP) {
        if (s.halves) s.halves.forEach((h) => stroke(h, t - 0.16));
        else t = stroke(s, t, true) + 0.03; // lift, and set down again
      }
      t += 0.03;
      letters.push([
        x0 - z * 0.01,
        x1 + z * 0.02,
        y - z * 0.86,
        y + z * 0.1,
        from,
        segs.length,
      ]);
    });
    t += 0.3;
  }
  const end = Math.max(...segs.map((s) => s[5]));
  for (const s of segs) {
    s[4] /= end;
    s[5] /= end;
  }
  // a quarter of the sharpness of the letters is plenty for a moment in time
  const S = 4,
    w = Math.ceil(width / S),
    h = Math.ceil(height / S),
    data = new Float32Array(w * h * 2), // when, and how far across the brush
    best = new Float32Array(w * h).fill(1e9),
    lag = 0.05 * z; // the middle of the brush leads, its edges follow
  const speed = 1 / end / z; // time for a pixel, roughly
  for (const [l, r, top, low, from, to] of letters)
    for (let j = Math.max(0, (top / S) | 0); j < Math.min(h, low / S); j++)
      for (let i = Math.max(0, (l / S) | 0); i < Math.min(w, r / S); i++) {
        const x = (i + 0.5) * S,
          y = (j + 0.5) * S,
          at = (h - 1 - j) * w + i; // pictures are stored upside down
        for (let k = from; k < to; k++) {
          const [ax, ay, bx, by, t0, t1, shy] = segs[k],
            dx = bx - ax,
            dy = by - ay,
            u = Math.min(
              1,
              Math.max(
                0,
                ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1),
              ),
            ),
            ex = x - ax - dx * u,
            ey = y - ay - dy * u,
            room = best[at] - shy;
          // compared as squares: a root is only taken for a stroke that is nearer
          if (room > 0 && ex * ex + ey * ey < room * room) {
            const d = Math.sqrt(ex * ex + ey * ey);
            best[at] = d + shy;
            data[at * 2] =
              t0 + (t1 - t0) * u + ((d * d) / (lag + d)) * speed * 0.9;
            data[at * 2 + 1] =
              (dx * (y - ay) - dy * (x - ax) < 0 ? -d : d) / (0.1 * z);
          }
        }
      }
  // half as precise is still a thousandth of a second, and every phone can blend it
  const half = Uint16Array.from(data, DataUtils.toHalfFloat),
    map = new DataTexture(half, w, h, RGFormat, HalfFloatType);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const at = (k) => {
      let i = 0;
      while (i < path.length - 1 && path[i][5] < k) i++;
      const [ax, ay, bx, by, a, b] = path[i],
        u = Math.min(1, Math.max(0, (k - a) / (b - a || 1)));
      return [ax + (bx - ax) * u, ay + (by - ay) * u];
    },
    // Where the brush has been and will be, at fixed moments. Only how much each of them
    // counts changes with time, so nothing in between can jump. It goes on past both ends
    // as if there were more to write, or the line would stop before the word does.
    N = 60,
    beyond = 24,
    past = [...Array(N + 1)].map((_, i) => at(i / N)),
    known = [];
  for (let i = -beyond; i <= N + beyond; i++) {
    const e = Math.min(N, Math.max(0, i)),
      m = Math.min(N, Math.max(0, 2 * e - i));
    // turned over at the end: as far beyond it as it was before it
    known.push([
      i / N,
      2 * past[e][0] - past[m][0],
      2 * past[e][1] - past[m][1],
    ]);
  }
  return {
    map,
    at,
    flow(k, wide = 0.09) {
      let sum = 0,
        x = 0,
        y = 0;
      for (const [t, a, b] of known) {
        const w = Math.exp(-0.5 * ((t - k) / wide) ** 2);
        sum += w;
        x += w * a;
        y += w * b;
      }
      return [x / sum, y / sum];
    },
  };
}
