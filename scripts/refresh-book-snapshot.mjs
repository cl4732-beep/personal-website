import { readFile, writeFile } from 'node:fs/promises';
import {
  readLibrary,
  readRecord,
  identity,
  subjectNames,
} from './notion-library.mjs';

const path = 'src/data/books/snapshot.json';
const old = JSON.parse(await readFile(path, 'utf8'));
const metadata = JSON.parse(
  await readFile('src/data/books/metadata.json', 'utf8'),
);
const { records } = await readLibrary();
const books = [];
const used = new Set();
for (const page of records) {
  const record = readRecord(page);
  if (!['Read', 'Reading'].includes(record.status)) continue;
  const previous =
    old.books.find((b) => b.notionId === page.id) ||
    old.books.find((b) => !used.has(b.id) && identity(b) === identity(record));
  const id = previous?.id || page.id.replaceAll('-', '');
  used.add(id);
  books.push({ id, ...record });
  const p = page.properties;
  const prior = metadata[id] || {};
  const subject = p['Library subject']?.select?.name;
  const goodreadsUrl =
    p.Goodreads?.url ||
    prior.goodreadsUrl ||
    `https://www.goodreads.com/search?q=${encodeURIComponent(`${record.name} ${record.author}`)}`;
  metadata[id] = {
    ...prior,
    subject:
      Object.entries(subjectNames).find(
        ([key, name]) => key === subject || name === subject,
      )?.[0] ||
      prior.subject ||
      'uncategorized',
    topics:
      p['Library topics']?.multi_select?.map((t) => t.name) ||
      prior.topics ||
      [],
    blurb:
      p['Library blurb']?.rich_text?.map((t) => t.plain_text).join('') ||
      prior.blurb ||
      'A description for this book is being prepared.',
    goodreadsUrl,
    goodreadsKind: /^https:\/\/(www\.)?goodreads\.com\/book\/show\/\d+/.test(
      goodreadsUrl,
    )
      ? 'book'
      : 'search',
    sources: prior.sources || [],
    verification: prior.verification || 'notion-editorial',
  };
}
if (!books.length)
  throw new Error('Empty Notion library; snapshot was not changed.');
const now = new Date().toISOString();
await writeFile(
  path,
  JSON.stringify(
    {
      source: 'Notion reading library',
      sourceUpdatedAt: now,
      capturedAt: now,
      lastNotionSync: now,
      books,
    },
    null,
    2,
  ) + '\n',
);
await writeFile(
  'src/data/books/metadata.json',
  JSON.stringify(metadata, null, 2) + '\n',
);
console.log(
  `Saved ${books.length} published books and their metadata. Reading dates preserved.`,
);
