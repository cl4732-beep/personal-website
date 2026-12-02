import test from 'node:test';
import assert from 'node:assert/strict';
import snapshot from '../../src/data/books/snapshot.json' with { type: 'json' };
import { makeScene } from '../../src/lib/library-scene.ts';
import type { LibraryBook } from '../../src/lib/book-model.ts';
import {
  flatTitleSize,
  letterSpine,
  shortTitle,
  spineDesign,
  stackLines,
  wrapWords,
} from '../../src/lib/spine-design.ts';

const books = snapshot.books.map(
  (b) =>
    ({
      ...b,
      subject: 'life',
      topics: [],
      blurb: '',
      goodreadsUrl: '',
      goodreadsKind: 'search',
      sources: [],
    }) as LibraryBook,
);

test('wrapping keeps whole words and refuses words that cannot fit', () => {
  assert.deepEqual(wrapWords('Of Wolves and Men', 6), [
    'Of',
    'Wolves',
    'and',
    'Men',
  ]);
  assert.deepEqual(wrapWords('The Lessons of History', 10), [
    'The',
    'Lessons of',
    'History',
  ]);
  assert.equal(wrapWords('Fountainhead', 6), null);
});

test('stacked lines fit inside the spine they were chosen for', () => {
  const fit = stackLines('The Lessons of History', 66, 230);
  assert.ok(fit);
  for (const line of fit.lines)
    assert.ok(line.length * fit.size * 0.46 <= 66 - 13.2 + 0.01, line);
  assert.ok(fit.lines.length * fit.size * 1.08 <= 230 * 0.5);
});

test('every catalogue title is lettered in full at a readable size in every layout', () => {
  for (const entry of makeScene(books)) {
    const title = shortTitle(entry.book.name);
    assert.ok(!title.includes('…'));
    const design = spineDesign(title, entry.binding, 7, false, entry.desktop);
    if (design.mode === 'stack') assert.ok(design.lines.length >= 1);
    assert.equal(design.lines.join(' '), title, 'lines keep every word');
    for (const size of ['desktop', 'tablet', 'phone'] as const) {
      const p = entry[size];
      const size_ = p.horizontal
        ? flatTitleSize(title, p.width, p.height)
        : letterSpine(title, design, p.width, p.height).size;
      assert.ok(size_ >= 6, `${title} (${size}) at ${size_}`);
    }
  }
});

test('a featured single-word title stands upright with its emblem', () => {
  const design = spineDesign('Hyperion', 3, 1, true, {
    width: 62,
    height: 213,
  });
  assert.equal(design.mode, 'vertical');
  assert.ok(design.emblem);
  const fit = letterSpine('Hyperion', design, 62, 213);
  assert.ok(fit.size > 16, String(fit.size));
});
