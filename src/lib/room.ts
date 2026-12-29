import { getLibrary, NO_BLURB } from './books';
import { groupBooks, listBook, type BookGroup } from './book-display';
import { normalize } from './book-model';
import { essayTheme, listedEssays, readingMinutes } from './essays';

/** One book as the room needs it. Short names keep the shared file small. */
export interface RoomBook {
  id: string;
  t: string;
  a: string;
  d: string;
  s: string;
  k: string[];
  b: string;
  g: string;
  link: string;
  group: string;
}

/** Every published book, nearest first: reading now, then newest to oldest. */
export async function roomBooks(): Promise<{
  books: RoomBook[];
  groups: (BookGroup & { first: number })[];
}> {
  const { books } = await getLibrary();
  const topics = new Map(books.map((book) => [book.id, book.topics]));
  const used = new Map<string, number>();
  const slug = (title: string) => {
    const base = normalize(title).replace(/ /g, '-') || 'book';
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return n > 1 ? `${base}-${n}` : base;
  };
  let first = 0;
  const groups = groupBooks(books.map((book) => listBook(book, []))).map(
    (group) => {
      const at = first;
      first += group.books.length;
      return { ...group, first: at };
    },
  );
  return {
    groups,
    books: groups.flatMap((group) =>
      group.books.map((book) => ({
        id: slug(book.title),
        t: book.title,
        a: book.author,
        d: book.finished,
        s: book.subject,
        k: topics.get(book.id) ?? [],
        b: book.blurb === NO_BLURB ? '' : book.blurb,
        g: book.url,
        link: book.urlLabel,
        group: group.name,
      })),
    ),
  };
}

/** Listed essays, newest first: each one is a record in the room. */
export async function roomEssays() {
  return (await listedEssays()).map((essay) => ({
    id: essay.id,
    title: essay.data.title,
    description: essay.data.description,
    theme: essay.data.theme,
    themeName: essayTheme(essay)?.name,
    min: readingMinutes(essay),
    place: essay.data.place,
  }));
}
