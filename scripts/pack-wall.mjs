// Puts everything the living wall is made of (bodies, strokes, skeletons) into one file.
//   node scripts/pack-wall.mjs <folder with the .bin and .json files>
// The file is gzipped here, because hosts do not compress unknown binary types, and
// unpacked in the browser by src/room/wall/unpack.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { BLOCK, ORDERS, shuffle } from '../src/room/wall/shuffle.js';

const CAST = ['cub', 'wolf', 'macaw', 'limb', 'toucan', 'bough', 'snow'];
const from = process.argv[2];
if (!from) throw new Error('Say which folder holds the .bin and .json files.');

const zip = (b) => gzipSync(b, { level: 9, memLevel: 9 });
/** The same bytes in the order that packs smallest, and a note of which order that was. */
function settle(bin) {
  const orders = [],
    blocks = [];
  for (let i = 0; i < bin.length; i += BLOCK) {
    const b = new Uint8Array(bin.subarray(i, i + BLOCK)),
      all = ORDERS.map((o) => shuffle(b, o)),
      size = all.map((x) => zip(x).length),
      best = size.indexOf(Math.min(...size));
    orders.push(best);
    blocks.push(all[best]);
  }
  return [Buffer.concat(blocks), orders];
}

const head = {},
  parts = [];
let at = 0;
for (const name of CAST) {
  const [bin, orders] = settle(readFileSync(join(from, `${name}.bin`))),
    pad = (4 - (bin.length % 4)) % 4; // typed arrays have to start on a whole word
  head[name] = {
    at,
    size: bin.length,
    orders,
    meta: JSON.parse(readFileSync(join(from, `${name}.json`), 'utf8')),
  };
  parts.push(bin, Buffer.alloc(pad));
  at += bin.length + pad;
}
let json = Buffer.from(JSON.stringify(head));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, ' ')]);
const size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const out = zip(Buffer.concat([size, json, ...parts]));
writeFileSync('public/room/wall.pack', out);
console.log(`public/room/wall.pack, ${(out.length / 1e6).toFixed(2)} MB`);
