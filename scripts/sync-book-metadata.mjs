// Additive, repeatable Notion enrichment. Reads only unless --apply is supplied.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import {
  readLibrary,
  readRecord,
  notion,
  identity,
  subjectNames,
} from './notion-library.mjs';

const apply = process.argv.includes('--apply');
const snapshot = JSON.parse(
  await readFile('src/data/books/snapshot.json', 'utf8'),
);
const metadata = JSON.parse(
  await readFile('src/data/books/metadata.json', 'utf8'),
);
const library = await readLibrary();
const schema = {
  'Library subject': {
    select: { options: Object.values(subjectNames).map((name) => ({ name })) },
  },
  'Library topics': { multi_select: {} },
  'Library blurb': { rich_text: {} },
  Goodreads: { url: {} },
};
const missing = {};
for (const [name, definition] of Object.entries(schema)) {
  const existing = library.database.properties[name];
  if (existing && existing.type !== Object.keys(definition)[0])
    throw new Error(
      `Property ${name} has an incompatible type; no changes made.`,
    );
  if (!existing) missing[name] = definition;
}
const updates = [];
let unmatched = 0;
for (const page of library.records) {
  const record = readRecord(page);
  if (!['Read', 'Reading'].includes(record.status)) continue;
  const book =
    snapshot.books.find((b) => b.notionId === page.id) ||
    snapshot.books.find((b) => identity(b) === identity(record));
  const meta = book && metadata[book.id];
  if (!meta) {
    unmatched++;
    continue;
  }
  const p = page.properties;
  const properties = {};
  // Preserve existing editorial fields; never overwrite dates, names, status, or Genre.
  if (!p['Library subject']?.select && subjectNames[meta.subject])
    properties['Library subject'] = {
      select: { name: subjectNames[meta.subject] },
    };
  if (!p['Library topics']?.multi_select?.length && meta.topics.length)
    properties['Library topics'] = {
      multi_select: meta.topics.map((name) => ({ name })),
    };
  if (!p['Library blurb']?.rich_text?.length && meta.blurb)
    properties['Library blurb'] = {
      rich_text: [{ text: { content: meta.blurb } }],
    };
  if (!p.Goodreads?.url && meta.goodreadsUrl)
    properties.Goodreads = { url: meta.goodreadsUrl };
  if (Object.keys(properties).length) updates.push({ id: page.id, properties });
}
console.log(
  `${apply ? 'Apply' : 'Dry run'}: ${Object.keys(missing).length} new properties, ${updates.length} books to enrich, ${unmatched} unmatched published records.`,
);
if (unmatched)
  throw new Error('Resolve unmatched records before applying metadata.');
if (apply && (updates.length || Object.keys(missing).length)) {
  await mkdir('.cache/notion-backups', { recursive: true });
  const path = `.cache/notion-backups/${new Date().toISOString().replace(/:/g, '-')}.json`;
  await writeFile(path, JSON.stringify(library, null, 2));
  console.log(`Pre-change backup saved to ${path}.`);
  if (Object.keys(missing).length)
    await notion(`databases/${library.database.id}`, 'PATCH', {
      properties: missing,
    });
  for (const [i, update] of updates.entries()) {
    await delay(350);
    await notion(`pages/${update.id}`, 'PATCH', {
      properties: update.properties,
    });
    if ((i + 1) % 20 === 0 || i === updates.length - 1)
      console.log(`Enriched ${i + 1}/${updates.length} books.`);
  }
}
