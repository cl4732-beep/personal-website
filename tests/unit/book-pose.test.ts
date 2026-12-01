import test from 'node:test';
import assert from 'node:assert/strict';
import { bookPose, PREVIEW_POSE } from '../../src/lib/book-pose.ts';
import { makeScene, sceneSizes } from '../../src/lib/library-scene.ts';
import { readFileSync } from 'node:fs';

const snapshot = JSON.parse(
  readFileSync(
    new URL('../../src/data/books/snapshot.json', import.meta.url),
    'utf8',
  ),
);
const books = snapshot.books;

test('closed-book poses keep every catalog volume supported and inside every responsive room throughout motion', () => {
  for (const entry of makeScene(books)) {
    for (const size of ['desktop', 'tablet', 'phone'] as const) {
      const p = entry[size],
        room = sceneSizes[size].width;
      for (const progress of [0, 0.1, PREVIEW_POSE, 0.65, 0.85, 1]) {
        const pose = bookPose(p, room, progress);
        assert(
          Math.abs(
            Math.max(...pose.corners.map((c) => c.y)) -
              p.height -
              (p.horizontal ? 3 : 8) * progress,
          ) < 1e-7,
          'book lost its shelf contact',
        );
        for (const corner of pose.corners) {
          assert(corner.x + p.x >= 8 - 1e-7, 'book crosses left boundary');
          assert(
            corner.x + p.x <= room - 8 + 1e-7,
            'book crosses right boundary',
          );
          assert(Number.isFinite(corner.x) && Number.isFinite(corner.y));
        }
      }
    }
  }
});

test('spine-forward previews travel before rotating; outward-facing covers remain closed', () => {
  const placement = { ...makeScene(books)[0].desktop, restYaw: 0 };
  for (const progress of [0.05, PREVIEW_POSE, 0.3]) {
    const pose = bookPose(placement, 1000, progress);
    assert.equal(pose.sin, 0);
    assert(pose.scale > 1);
  }
  assert(bookPose(placement, 1000, 0.6).sin > 0);
  assert(
    Math.abs(
      bookPose({ ...placement, restYaw: 75 }, 1000, 0).sin -
        Math.sin((75 * Math.PI) / 180),
    ) < 1e-7,
  );
});

test('horizontal stacks slide intact; a resting upright book has no exposed top or cover', () => {
  const scene = makeScene(books);
  const stack = scene.find((e) => e.desktop.horizontal)!.desktop;
  for (const amount of [0, PREVIEW_POSE, 1]) {
    const pose = bookPose(stack, 1000, amount);
    assert.equal(pose.sin, 0);
    assert.equal(pose.roll, 0);
    assert.equal(pose.corners[1].x - pose.corners[0].x, stack.width);
    assert.equal(pose.corners[2].y - pose.corners[0].y, stack.height);
  }
  const resting = bookPose(
    scene.find((e) => !e.desktop.horizontal && !e.desktop.restYaw)!.desktop,
    1000,
    0,
  );
  assert.equal(resting.sin, 0);
  assert.equal(resting.rise, 0);
  assert(resting.fall === 0);
});
