import { normalize, type LibraryBook } from './book-model.ts';

export interface Stop {
  k: string;
  short: string;
  year: string;
  place: string;
  go: string;
  title: string;
  author: string;
  link: string;
  pics: string[];
  lines: string[];
  alts: string[];
}
export interface ListedBook {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  year: number | null;
  finished: string;
  reading: boolean;
  subject: string;
  subjectName: string;
  blurb: string;
  url: string;
  urlLabel: string;
  stop: number | null;
}
export interface BookGroup {
  id: string;
  name: string;
  year: number | null;
  books: ListedBook[];
}

export const subjectNames: Record<string, string> = {
  fiction: 'Fiction',
  history: 'History and biography',
  business: 'Business and investing',
  life: 'Life and philosophy',
  craft: 'Creativity and craft',
  science: 'Science and technology',
};

// Spelling corrections for display. The reading list itself lives in Notion.
const titles: [string, string][] = [
  ["The Lion's Tracker Guide to Life", "The Lion Tracker's Guide to Life"],
  ["The Predator's Ball", "The Predators' Ball"],
  ['Competition Demystifying', 'Competition Demystified'],
  ['Novelist As A Vacation', 'Novelist as a Vocation'],
  ['The Inner Game of Tenis', 'The Inner Game of Tennis'],
  [
    'the curious incident of the dog in the night-time',
    'The Curious Incident of the Dog in the Night-Time',
  ],
];
const authors: [RegExp, string][] = [
  [/\bBuffet\b/, 'Buffett'],
  [/\bLambart\b/, 'Lambert'],
  [/^Howards Yu$/, 'Howard Yu'],
  [/^Douglas Adam$/, 'Douglas Adams'],
  [/^J\. R\. Tolkien$/, 'J. R. R. Tolkien'],
  [/^Allen levi$/, 'Allen Levi'],
];
const curl = (text: string) => text.replace(/'/g, '’');

export function displayTitle(name: string): {
  title: string;
  subtitle: string;
} {
  let title = name.replace(/[’‘]/g, "'");
  for (const [from, to] of titles) title = title.replace(from, to);
  title = title.replace('--a Life', ', a Life');
  if (title.startsWith('Lord of the Rings')) title = `The ${title}`;
  const parts = /^(.+?)(?:: | \| )(.+)$/.exec(title);
  // These two are known by the whole title, not by what stands before the colon.
  if (parts && !/^(Remembrance|Lee Kuan)/.test(title))
    return { title: curl(parts[1]), subtitle: curl(parts[2]) };
  return { title: curl(title), subtitle: '' };
}
export const displayAuthor = (author: string) =>
  authors.reduce((name, [from, to]) => name.replace(from, to), author);

export function listBook(book: LibraryBook, stops: Stop[]): ListedBook {
  const at = stops.findIndex(
    (stop) => normalize(stop.title) === normalize(book.name),
  );
  const stop = stops[at];
  return {
    id: book.id,
    ...(stop ? { title: stop.title, subtitle: '' } : displayTitle(book.name)),
    author: stop ? stop.author : displayAuthor(book.author),
    year: book.year,
    finished: book.dateFinished || '',
    reading: book.status === 'Reading',
    subject: book.subject,
    subjectName: subjectNames[book.subject] || 'Other',
    blurb: curl(book.blurb),
    url: book.goodreadsUrl,
    urlLabel:
      book.goodreadsKind === 'book'
        ? 'See it on Goodreads'
        : 'Search Goodreads',
    stop: stop ? at : null,
  };
}

/** The book being read now, then each year newest first, then books with no year. */
export function groupBooks(books: ListedBook[]): BookGroup[] {
  const read = books.filter((book) => !book.reading);
  const years = [...new Set(read.map((book) => book.year))]
    .filter((year): year is number => year !== null)
    .sort((a, b) => b - a);
  return [
    {
      id: 'reading',
      name: 'Reading now',
      year: null,
      books: books.filter((book) => book.reading),
    },
    ...years.map((year) => ({
      id: String(year),
      name: String(year),
      year,
      books: read
        .filter((book) => book.year === year)
        .sort((a, b) => b.finished.localeCompare(a.finished)),
    })),
    {
      id: 'undated',
      name: 'Year not noted',
      year: null,
      books: read.filter((book) => book.year === null),
    },
  ].filter((group) => group.books.length);
}

/** What the search box looks through, without accents or capitals. */
export const searchText = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase();
export const countBooks = (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`;
