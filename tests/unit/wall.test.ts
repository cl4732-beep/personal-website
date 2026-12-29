import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
// @ts-expect-error plain JavaScript, shared with the browser
import { ORDERS, shuffle, unshuffle } from '../../src/room/wall/shuffle.js';
// @ts-expect-error plain JavaScript, shared with the browser
import { unpack } from '../../src/room/wall/unpack.js';

const pack = readFileSync('public/room/wall.pack');

test('every byte order can be undone, also for odd lengths', () => {
  for (const length of [0, 1, 7, 4096, 4099]) {
    const b = Uint8Array.from({ length }, (_, i) => (i * 197 + (i >> 3)) & 255);
    for (const order of ORDERS)
      assert.deepEqual(unshuffle(shuffle(b, order), order), b, `${order}`);
  }
});

test('the wall unpacks into its whole cast', async () => {
  const cast = await unpack(new Response(pack));
  assert.deepEqual(Object.keys(cast), [
    'cub',
    'wolf',
    'macaw',
    'limb',
    'toucan',
    'bough',
    'snow',
  ]);
  for (const [bytes, meta] of Object.values(cast) as [ArrayBuffer, object][]) {
    assert.ok(bytes.byteLength > 100_000);
    assert.ok(Object.keys(meta).length > 0);
  }
});

test('the wall stays under its 3 MB, and a missing one is an error', async () => {
  assert.ok(pack.length < 2.9e6, `${pack.length} bytes`);
  await assert.rejects(unpack(new Response('no', { status: 404 })), /404/);
});
