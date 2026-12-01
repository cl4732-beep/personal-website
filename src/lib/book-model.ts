export const subjects = [
  { id: 'fiction', label: 'Fiction', name: 'Fiction' },
  { id: 'business', label: 'Business', name: 'Business & investing' },
  { id: 'science', label: 'Science & tech', name: 'Science & technology' },
  { id: 'history', label: 'History', name: 'History & biography' },
  { id: 'life', label: 'Life', name: 'Life & philosophy' },
  { id: 'craft', label: 'Craft', name: 'Creativity & craft' },
] as const;
export interface LibraryBook {
  id: string;
  notionId?: string;
  name: string;
  author: string;
  year: number | null;
  status: string;
  dateFinished: string | null;
  isAudiobook: boolean;
  subject: string;
  topics: string[];
  blurb: string;
  goodreadsUrl: string;
  goodreadsKind: 'book' | 'search';
  sources: string[];
}
export type ShelfBook = Omit<LibraryBook, 'sources' | 'notionId'>;

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export function matchesBook(
  book: ShelfBook,
  year: string,
  subject: string,
  query: string,
): boolean {
  const yearMatches =
    year === 'all' ||
    (year === 'reading'
      ? book.status === 'Reading'
      : year === 'undated'
        ? book.year === null && book.status === 'Read'
        : String(book.year) === year);
  const subjectMatches =
    subject === 'all' ||
    book.subject === subject ||
    (subject.startsWith('topic:') && book.topics.includes(subject.slice(6)));
  const haystack = normalize(`${book.name} ${book.author}`);
  const queryMatches = normalize(query)
    .split(' ')
    .every((word) => haystack.includes(word));
  return yearMatches && subjectMatches && queryMatches;
}
export function sortBooks(books: LibraryBook[]): LibraryBook[] {
  const surname = (name: string) =>
    name.split(',')[0].trim().split(/\s+/).at(-1) || name;
  return [...books].sort(
    (a, b) =>
      surname(a.author).localeCompare(surname(b.author)) ||
      a.name.localeCompare(b.name) ||
      String(b.year).localeCompare(String(a.year)),
  );
}
export function curateShelf(books: LibraryBook[]) {
  const titles = [
    'The Creative Act',
    'Ways of Seeing',
    'Hyperion',
    'The Fountainhead',
    'Of Wolves and Men',
    'The Lessons of History',
    'I and Thou',
    'The Hitchhiker',
    'Working Backwards',
    'Buy Then Build',
    'Daring Greatly',
    'From Strength to Strength',
    'Jonathan Livingston Seagull',
    'The Art of Winning',
    'The Path to Power',
  ];
  const featured = titles
    .map((title) =>
      books.find(
        (book) =>
          normalize(book.name).startsWith(normalize(title)) &&
          !book.name.includes('(reread)'),
      ),
    )
    .filter((book): book is LibraryBook => Boolean(book));
  const ids = new Set(featured.map((book) => book.id));
  return [...featured, ...books.filter((book) => !ids.has(book.id))];
}
export function bindingVariant(book: LibraryBook) {
  const title = normalize(book.name);
  if (title.startsWith('the creative act')) return 1;
  if (title.startsWith('ways of seeing')) return 2;
  if (
    title.startsWith('hyperion') ||
    title.startsWith('buy then build') ||
    title.startsWith('the art of winning')
  )
    return 3;
  if (
    title.startsWith('the fountainhead') ||
    title.startsWith('working backwards') ||
    title.startsWith('jonathan livingston')
  )
    return 2;
  if (title.startsWith('the path to power')) return 4;
  if (title.startsWith('of wolves and men')) return 4;
  if (title.startsWith('the lessons of history')) return 0;
  return Array.from(book.id).reduce((n, c) => n + c.charCodeAt(0), 0) % 8;
}

/** Explicit reread suffixes share a record; distinct volumes and editions stay separate. */
export function readingHistory(book: ShelfBook, books: ShelfBook[]) {
  const title = (value: string) =>
    normalize(value.replace(/\s*\(reread\)\s*/gi, ''));
  const surname = (value: string) => normalize(value).split(' ').at(-1);
  return books
    .filter(
      (other) =>
        other.status === 'Read' &&
        title(other.name) === title(book.name) &&
        surname(other.author) === surname(book.author),
    )
    .map((other) => ({
      date: other.dateFinished,
      audiobook: other.isAudiobook,
    }))
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
}

/** Shared by the initial HTML card and interactive selections. */
export function bookDetails(book: ShelfBook, books: ShelfBook[]) {
  const history = readingHistory(book, books);
  const eyebrow = [
    book.status === 'Reading'
      ? 'Currently reading'
      : book.year
        ? `Read in ${book.year}`
        : 'Read',
    book.isAudiobook ? 'Audiobook' : '',
    history.length > 1 ? `Read ${history.length} times` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    eyebrow,
    category:
      subjects.find((subject) => subject.id === book.subject)?.name ||
      'Uncategorized',
    goodreadsLabel:
      book.goodreadsKind === 'book' ? 'Goodreads' : 'Find on Goodreads',
    history: [
      ...(book.status === 'Reading'
        ? [{ date: 'Currently reading', format: '' }]
        : []),
      ...history.map((entry) => ({
        date: entry.date
          ? new Date(entry.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              timeZone: 'UTC',
            })
          : 'Date not recorded',
        format: entry.audiobook ? 'Audio' : 'Read',
      })),
    ],
  };
}
