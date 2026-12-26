import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  displayAuthor,
  displayTitle,
  groupBooks,
  searchText,
  type ListedBook,
} from '../../src/lib/book-display.ts';

const read = (file: string) =>
  JSON.parse(readFileSync(`src/data/${file}`, 'utf8'));

test('titles are split, corrected and never lose words', () => {
  assert.deepEqual(displayTitle('Leap: How to Thrive'), {
    title: 'Leap',
    subtitle: 'How to Thrive',
  });
  assert.equal(
    displayTitle('Lord of the Rings, Book 1').title,
    'The Lord of the Rings, Book 1',
  );
  assert.equal(
    displayTitle("The Predator's Ball").title,
    'The Predators’ Ball',
  );
  assert.equal(displayAuthor('Douglas Adam'), 'Douglas Adams');
  assert.equal(displayAuthor('Douglas Adams'), 'Douglas Adams');
  assert.equal(displayAuthor('Warren Buffett'), 'Warren Buffett');
});
test('groups start with the current book, then years newest first, then undated', () => {
  const book = (
    id: string,
    year: number | null,
    finished = '',
    reading = false,
  ) => ({ id, year, finished, reading }) as ListedBook;
  const groups = groupBooks([
    book('old', 2023, '2023-01-01'),
    book('none', null),
    book('first', 2026, '2026-01-01'),
    book('now', null, '', true),
    book('last', 2026, '2026-05-01'),
  ]);
  assert.deepEqual(
    groups.map((g) => [g.id, g.books.map((b) => b.id)]),
    [
      ['reading', ['now']],
      ['2026', ['last', 'first']],
      ['2023', ['old']],
      ['undated', ['none']],
    ],
  );
});
test('search ignores accents and curly quotes', () => {
  assert.equal(searchText('Chōmei’s'), "chomei's");
});
test('every story has its pictures, its words and a book in the list', () => {
  const files = new Set<string>(read('stories/files.json'));
  const scenes = read('stories/scenes.json');
  const names = read('books/snapshot.json').books.map((b: { name: string }) =>
    b.name.toLowerCase(),
  );
  assert(files.has('brush.webp'));
  for (const stop of read('stories/stops.json')) {
    assert.equal(stop.pics.length, stop.lines.length + 1);
    assert.equal(stop.alts.length, stop.pics.length);
    assert(names.includes(stop.title.toLowerCase()), stop.title);
    assert(files.has(`${stop.k}-still.webp`) && files.has(`${stop.k}-g.png`));
    for (const pic of stop.pics) assert(files.has(`${stop.k}-${pic}.webp`));
    for (const key of scenes[stop.k].keys)
      if (key.n) assert(files.has(`${stop.k}-${key.n}.webp`), key.n);
  }
});
