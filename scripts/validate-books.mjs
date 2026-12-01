import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const snapshot = JSON.parse(
  await readFile('src/data/books/snapshot.json', 'utf8'),
);
const metadata = JSON.parse(
  await readFile('src/data/books/metadata.json', 'utf8'),
);
const ids = new Set();
for (const book of snapshot.books) {
  assert(book.id && !ids.has(book.id), `Duplicate/missing ID: ${book.name}`);
  ids.add(book.id);
  assert(book.name && book.author, `Missing identity: ${book.id}`);
  assert(
    ['Read', 'Reading'].includes(book.status),
    `Unpublished record: ${book.name}`,
  );
  assert(
    book.year === null || Number.isInteger(book.year),
    `Invalid year: ${book.name}`,
  );
  if (book.dateFinished)
    assert.equal(book.year, Number(book.dateFinished.slice(0, 4)));
  const m = metadata[book.id];
  assert(m, `Missing metadata: ${book.name}`);
  assert(
    [
      'fiction',
      'business',
      'science',
      'history',
      'life',
      'craft',
      'uncategorized',
    ].includes(m.subject),
  );
  assert(
    Array.isArray(m.topics) &&
      m.topics.every((t) => typeof t === 'string' && t.length),
  );
  assert(m.blurb?.trim().length > 20, `Missing description: ${book.name}`);
  const url = new URL(m.goodreadsUrl);
  assert(
    url.protocol === 'https:' &&
      ['goodreads.com', 'www.goodreads.com'].includes(url.hostname),
  );
  assert(
    m.goodreadsKind === 'book'
      ? /^\/book\/show\/\d+/.test(url.pathname)
      : url.pathname === '/search',
  );
  assert(
    Array.isArray(m.sources) &&
      m.sources.every((s) => new URL(s).protocol === 'https:'),
  );
}
assert(snapshot.books.length > 0);
console.log(
  `Validated ${ids.size} book records, metadata, dates, and Goodreads link types.`,
);
