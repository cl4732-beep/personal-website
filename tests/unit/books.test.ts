import test from 'node:test';
import { makeScene, sceneSizes } from '../../src/lib/library-scene.ts';
import assert from 'node:assert/strict';
import {
  matchesBook,
  normalize,
  sortBooks,
  readingHistory,
  type LibraryBook,
} from '../../src/lib/book-model.ts';
const book: LibraryBook = {
  id: 'a',
  name: 'Rebeldes Têm Asas',
  author: 'Rony Meisler',
  year: 2025,
  status: 'Read',
  dateFinished: '2025-03-12',
  isAudiobook: false,
  subject: 'business',
  topics: ['Entrepreneurship'],
  blurb: '',
  goodreadsUrl: '',
  goodreadsKind: 'search',
  sources: [],
};

test('balanced responsive scenes retain every catalog entry exactly once with bounded placements', () => {
  for (const count of [
    0, 1, 2, 3, 12, 18, 24, 25, 27, 28, 41, 42, 43, 122, 127,
  ]) {
    const books = Array.from({ length: count }, (_, i) => ({
      ...book,
      id: String(i),
    }));
    const original = JSON.stringify(books),
      scene = makeScene(books);
    assert.equal(new Set(scene.map((entry) => entry.book.id)).size, count);
    assert.equal(JSON.stringify(books), original);
    for (const size of ['desktop', 'tablet', 'phone'] as const) {
      const counts = new Map<number, number>();
      for (const entry of scene) {
        const p = entry[size];
        counts.set(p.page, (counts.get(p.page) || 0) + 1);
        assert(p.width > 0 && p.height > 0 && p.x >= 0);
        assert(
          p.x + p.width <= sceneSizes[size].width + 1,
          `${size}: book exceeds room`,
        );
        assert(p.y <= sceneSizes[size].height);
      }
      if (!count) continue;
      assert(Math.max(...counts.values()) <= sceneSizes[size].capacity);
      assert(Math.max(...counts.values()) - Math.min(...counts.values()) <= 1);
    }
  }
});

test('reading records combine explicit rereads without inventing dates or conflating volumes', () => {
  const first = {
    ...book,
    name: 'The Lessons of History',
    author: 'Will Durant',
  };
  const second = {
    ...first,
    id: 'b',
    name: 'The Lessons of History (reread)',
    author: 'Will & Ariel Durant',
    dateFinished: null,
  };
  const distinct = {
    ...first,
    id: 'c',
    name: 'The Lessons of History: A study guide',
  };
  assert.deepEqual(readingHistory(first, [first, second, distinct]), [
    { date: '2025-03-12', audiobook: false },
    { date: null, audiobook: false },
  ]);
});

test('filters intersect year, broad subject, and accent-insensitive title/author words', () => {
  assert(matchesBook(book, '2025', 'business', 'tem RONY'));
  assert(!matchesBook(book, '2024', 'business', 'tem'));
  assert(!matchesBook(book, '2025', 'fiction', 'tem'));
  assert(!matchesBook(book, 'all', 'all', 'unrelated'));
  assert(matchesBook(book, 'all', 'topic:Entrepreneurship', ''));
  assert(!matchesBook(book, 'all', 'topic:History', ''));
  assert.equal(normalize('Têm — ASAS!'), 'tem asas');
});
test('undated completed books and currently reading are separate', () => {
  const undated = { ...book, year: null, dateFinished: null };
  assert(matchesBook(undated, 'undated', 'all', ''));
  assert(!matchesBook(undated, 'reading', 'all', ''));
  assert(matchesBook({ ...undated, status: 'Reading' }, 'reading', 'all', ''));
  assert(!matchesBook({ ...undated, status: 'Reading' }, 'undated', 'all', ''));
});
test('sorting and visual metadata are stable without mutating reading records', () => {
  const other = {
    ...book,
    id: 'b',
    author: 'John Berger',
    name: 'Ways of Seeing',
  };
  const input = [book, other];
  const sorted = sortBooks(input);
  assert.deepEqual(
    sorted.map((b) => b.id),
    ['b', 'a'],
  );
  assert.equal(input[0], book);
  assert.deepEqual(makeScene([book])[0], makeScene([book])[0]);
  assert.notDeepEqual(makeScene([book])[0], makeScene([other])[0]);
});
