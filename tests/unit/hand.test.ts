import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error plain JavaScript, shared with the room
import { penmanship } from '../../src/room/hand.js';

const z = 100,
  // every letter 0.6 of its height wide: enough to know the order of things
  g = { measureText: (t: string) => ({ width: t.length * 0.6 * z }) };
const write = (...lines: string[]) =>
  penmanship(
    { g, z, lines: lines.map((text, i) => ({ text, x: 8, y: 90 + i * 98 })) },
    1000,
    120 + (lines.length - 1) * 98,
  );

test('the brush goes from the first letter to the last', () => {
  const { at } = write('Clemente Lacerda'),
    x = [0, 0.25, 0.5, 0.75, 1].map((k) => at(k)[0]);
  assert.deepEqual(
    x,
    [...x].sort((a, b) => a - b),
  );
  assert.ok(x[0] < 90, 'starts in the C');
  assert.ok(x[4] > 8 + 15 * 60, 'ends in the last a');
});

test('the second line is written after the first', () => {
  const { at } = write('Clemente', 'Lacerda');
  assert.ok(at(0.4)[1] < 95);
  assert.ok(at(0.7)[1] > 105);
});

test('a letter it was never taught is still painted', () => {
  const { map, at } = write('Zq');
  assert.ok(at(1)[0] > 60);
  assert.ok(map.image.data.some((v: number) => v > 0));
});

test('whoever follows the writing is never jolted', () => {
  for (const lines of [['Clemente Lacerda'], ['Clemente', 'Lacerda']]) {
    const { flow } = write(...lines),
      // a sixtieth of a second at a time, and a little beyond both ends
      x = Array.from({ length: 221 }, (_, i) => flow(i / 200 - 0.05)[0]),
      speed = x.slice(1).map((v, i) => v - x[i]),
      jolt = speed.slice(1).map((v, i) => Math.abs(v - speed[i]));
    assert.ok(Math.max(...jolt) < z / 50, `${Math.max(...jolt)} of ${z}`);
    if (lines.length == 1) assert.ok(Math.min(...speed) > 0, 'never goes back');
  }
});
