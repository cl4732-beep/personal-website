import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchesBook,
  normalize,
  sortBooks,
  spineDesign,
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
test('sorting and binding design are stable without mutating reading records', () => {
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
  assert.deepEqual(spineDesign(book.id), spineDesign(book.id));
  assert.notDeepEqual(spineDesign(book.id), spineDesign(other.id));
});
