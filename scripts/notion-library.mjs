import { setTimeout as delay } from 'node:timers/promises';

export const normalize = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const identity = (book) =>
  `${normalize(book.name)}|${normalize(book.author)}`;
export const subjectNames = {
  fiction: 'Fiction',
  business: 'Business & investing',
  science: 'Science & technology',
  history: 'History & biography',
  life: 'Life & philosophy',
  craft: 'Creativity & craft',
};

export async function notion(path, method = 'GET', body) {
  const token = process.env.NOTION_TOKEN;
  if (!token || !process.env.NOTION_BOOKS_DATABASE_ID)
    throw new Error(
      'Set NOTION_TOKEN and NOTION_BOOKS_DATABASE_ID in your secure environment.',
    );
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(`https://api.notion.com/v1/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (response.status === 429 && attempt < 3) {
      await delay(
        Math.min(Number(response.headers.get('retry-after')) || 2, 30) * 1000,
      );
      continue;
    }
    if (!response.ok) {
      const error = new Error(
        `Notion ${method} request failed (${response.status}).`,
      );
      error.status = response.status;
      throw error;
    }
    return response.json();
  }
}

export async function readLibrary() {
  let id = process.env.NOTION_BOOKS_DATABASE_ID;
  let database;
  try {
    database = await notion(`databases/${id}`);
  } catch (error) {
    if (![400, 404].includes(error.status)) throw error;
    const children = await notion(`blocks/${id}/children?page_size=100`);
    const databases = children.results.filter(
      (b) => b.type === 'child_database',
    );
    if (databases.length !== 1)
      throw new Error(
        'Use the book database ID directly when the parent has zero or multiple databases.',
      );
    id = databases[0].id;
    database = await notion(`databases/${id}`);
  }
  const records = [];
  let cursor;
  do {
    const page = await notion(`databases/${id}/query`, 'POST', {
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    records.push(...page.results);
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return { database, records };
}

export function readRecord(page) {
  const p = page.properties;
  const raw = (p['Book Name']?.title || [])
    .map((t) => t.plain_text ?? t.text?.content ?? '')
    .join('');
  const author = p.Author;
  const dateFinished = p['Date Finished']?.date?.start || null;
  return {
    notionId: page.id,
    name: raw.replace(/\s*🎧\s*/g, '').trim(),
    author:
      author?.multi_select?.map((a) => a.name).join(', ') ??
      author?.rich_text?.map((a) => a.plain_text).join('') ??
      author?.select?.name ??
      '',
    status: p.Status?.select?.name ?? p.Status?.status?.name ?? '',
    dateFinished,
    year: dateFinished ? Number(dateFinished.slice(0, 4)) : null,
    isAudiobook: raw.includes('🎧'),
  };
}
