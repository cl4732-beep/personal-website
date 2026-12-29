// Numbers of two bytes pack badly when their high and low bytes alternate. Each block of
// 32 KB is stored in whichever order packs smallest, some of them as differences.
// Used by scripts/pack-wall.mjs to write and by the browser to read; nothing is lost.
export const BLOCK = 32768;
/** [bytes in one record, stored as differences?] */
export const ORDERS = [
  [1, false],
  ...[2, 4, 6, 8, 12, 16].flatMap((k) => [
    [k, false],
    [k, true],
  ]),
];

export function shuffle(b, [k, delta]) {
  const s = b.slice(),
    n = Math.floor(b.length / k),
    out = s.slice();
  if (delta) for (let i = b.length - 1; i >= k; i--) s[i] = b[i] - b[i - k];
  for (let i = n * k; i < b.length; i++) out[i] = s[i];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) out[j * n + i] = s[i * k + j];
  return out;
}

export function unshuffle(b, [k, delta]) {
  const n = Math.floor(b.length / k),
    out = b.slice();
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) out[i * k + j] = b[j * n + i];
  if (delta) for (let i = k; i < b.length; i++) out[i] += out[i - k];
  return out;
}
