import test from 'node:test';
import assert from 'node:assert/strict';
import { getBooks } from '../../src/lib/notion.ts';

test('Notion pagination preserves full titles, authors, missing dates and editorial fields', async () => {
  const originalFetch = globalThis.fetch;
  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_BOOKS_DATABASE_ID;
  process.env.NOTION_TOKEN = 'test-fixture';
  process.env.NOTION_BOOKS_DATABASE_ID = 'test-database';
  const requests: { url: string; body?: string }[] = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), body: init?.body as string | undefined });
    if (!init?.body) return Response.json({ id: 'test-database' });
    if (JSON.parse(String(init.body)).start_cursor)
      return Response.json({ results: [], has_more: false });
    return Response.json({
      results: [
        {
          id: 'book-1',
          properties: {
            'Book Name': {
              title: [{ plain_text: 'A long ' }, { plain_text: 'title 🎧' }],
            },
            Author: {
              rich_text: [{ plain_text: 'First ' }, { plain_text: 'Last' }],
            },
            Status: { select: { name: 'Read' } },
            'Date Finished': { date: null },
            'Library subject': { select: { name: 'Creativity & craft' } },
            'Library topics': { multi_select: [{ name: 'Design' }] },
            'Library blurb': {
              rich_text: [
                { plain_text: 'A complete ' },
                { plain_text: 'description.' },
              ],
            },
            Goodreads: { url: 'https://www.goodreads.com/search?q=title' },
          },
        },
      ],
      has_more: true,
      next_cursor: 'next-page',
    });
  };
  try {
    const books = await getBooks();
    assert.equal(books.length, 1);
    assert.equal(books[0].name, 'A long title');
    assert.equal(books[0].author, 'First Last');
    assert.equal(books[0].dateFinished, null);
    assert.equal(books[0].isAudiobook, true);
    assert.equal(books[0].blurb, 'A complete description.');
    assert.deepEqual(books[0].topics, ['Design']);
    assert.equal(requests.length, 3);
    assert.equal(JSON.parse(requests[2].body!).start_cursor, 'next-page');
  } finally {
    globalThis.fetch = originalFetch;
    if (token === undefined) delete process.env.NOTION_TOKEN;
    else process.env.NOTION_TOKEN = token;
    if (databaseId === undefined) delete process.env.NOTION_BOOKS_DATABASE_ID;
    else process.env.NOTION_BOOKS_DATABASE_ID = databaseId;
  }
});
