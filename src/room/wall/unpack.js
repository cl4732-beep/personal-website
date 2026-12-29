import { BLOCK, ORDERS, unshuffle } from './shuffle.js';

/** Unpack what scripts/pack-wall.mjs packed: { cub: [bytes, meta], wolf: … }. */
export async function unpack(response) {
  if (!response.ok) throw new Error(`The wall answered ${response.status}`);
  // some servers have already unzipped it on the way
  let raw = await response.arrayBuffer();
  const b = new Uint8Array(raw, 0, 2);
  if (b[0] == 0x1f && b[1] == 0x8b)
    raw = await new Response(
      new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
  const n = new DataView(raw).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n)));
  return Object.fromEntries(
    Object.entries(head).map(([name, { at, size, orders, meta }]) => {
      const from = new Uint8Array(raw, 4 + n + at, size),
        to = new Uint8Array(size);
      orders.forEach((o, i) => {
        const block = from.subarray(i * BLOCK, (i + 1) * BLOCK);
        to.set(unshuffle(block, ORDERS[o]), i * BLOCK);
      });
      return [name, [to.buffer, meta]];
    }),
  );
}
