// The room's own sense of movement. Everything that can be interrupted moves on a spring
// that remembers its speed, so a change of mind turns around instead of starting again.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => {
    v = clamp((v - a) / (b - a));
    return v * v * (3 - 2 * v);
  },
  travel = (t) => t * t * t * (t * (6 * t - 15) + 10);

/**
 * Move `o[key]` towards `to` without overshooting. `w` is how eager it is (about 6 / w
 * seconds to arrive). It only counts as there once what is left could not be seen.
 */
export function spring(o, key, to, w, dt, eps = 5e-4) {
  const sp = '$' + key,
    x = o[key] - to,
    v = o[sp] ?? 0;
  if (!x && !v) return o[key];
  const e = Math.exp(-w * dt),
    j = (v + w * x) * dt;
  o[sp] = (v - w * j) * e;
  o[key] = to + (x + j) * e;
  if (Math.abs(o[key] - to) < eps && Math.abs(o[sp]) < eps * w * 2) {
    o[key] = to;
    o[sp] = 0;
  }
  return o[key];
}
