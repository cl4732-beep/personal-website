import snapshot from '../data/books/snapshot.json';
import metadata from '../data/books/metadata.json';
import { getBooks } from './notion';
import { normalize, sortBooks, subjects, type LibraryBook } from './book-model';

type Meta = {
  subject: string;
  topics: string[];
  blurb: string;
  goodreadsUrl: string;
  goodreadsKind: string;
  sources: string[];
};
const annotations: Record<string, Meta> = metadata;
function enrich(
  book: Omit<
    LibraryBook,
    | 'subject'
    | 'topics'
    | 'blurb'
    | 'goodreadsUrl'
    | 'goodreadsKind'
    | 'sources'
  >,
  extra: Partial<Meta> = {},
): LibraryBook {
  const m = {
    ...annotations[book.id],
    ...Object.fromEntries(
      Object.entries(extra).filter(([, v]) => v !== undefined),
    ),
  };
  const subject =
    subjects.find(
      (s) =>
        s.id === m.subject || s.name === m.subject || s.label === m.subject,
    )?.id || 'uncategorized';
  const direct =
    m.goodreadsUrl &&
    /^https:\/\/(www\.)?goodreads\.com\/book\/show\/\d+/.test(m.goodreadsUrl);
  return {
    ...book,
    subject,
    topics: m.topics || [],
    blurb: m.blurb || NO_BLURB,
    goodreadsUrl: direct
      ? m.goodreadsUrl
      : `https://www.goodreads.com/search?q=${encodeURIComponent(`${book.name} ${book.author}`)}`,
    goodreadsKind: direct ? 'book' : 'search',
    sources: m.sources || [],
  };
}
/** Stands in for a description that has not been written in Notion yet. */
export const NO_BLURB = 'A description for this book is being prepared.';

export async function getLibrary() {
  const fallback = () => ({
    books: sortBooks(snapshot.books.map((b) => enrich(b))),
    syncedAt: snapshot.lastNotionSync as string | null,
    sourceUpdatedAt: snapshot.sourceUpdatedAt,
    usingSnapshot: true,
  });
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_BOOKS_DATABASE_ID)
    return fallback();
  try {
    const records = await getBooks();
    const published = records.filter(
      (b) => b.status === 'Read' || b.status === 'Reading',
    );
    if (!published.length)
      throw new Error(
        'Notion returned no published books; retaining the verified snapshot.',
      );
    const books = published.map((b) => {
      const old =
        snapshot.books.find((s) => s.notionId === b.id) ||
        snapshot.books.find(
          (s) =>
            normalize(s.name) === normalize(b.name) &&
            normalize(s.author) === normalize(b.author),
        );
      return enrich(
        {
          id: old?.id || b.id,
          notionId: b.id,
          name: b.name,
          author: b.author,
          status: b.status,
          dateFinished: b.dateFinished,
          isAudiobook: b.isAudiobook,
          year: b.dateFinished ? Number(b.dateFinished.slice(0, 4)) : null,
        },
        {
          subject: b.subject,
          topics: b.topics?.length ? b.topics : undefined,
          blurb: b.blurb,
          goodreadsUrl: b.goodreadsUrl,
        },
      );
    });
    return {
      books: sortBooks(books),
      syncedAt: new Date().toISOString(),
      sourceUpdatedAt: null,
      usingSnapshot: false,
    };
  } catch (error) {
    console.error(
      '[books] Live refresh failed; using verified public catalog.',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return fallback();
  }
}
