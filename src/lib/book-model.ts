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
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export function matchesBook(
  book: LibraryBook,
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
export function spineDesign(id: string) {
  const seed = Array.from(id).reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0,
    0,
  );
  const palette = [
    ['#344859', '#f6e9cf'],
    ['#93524a', '#fff0d4'],
    ['#e2d2ad', '#44372b'],
    ['#526451', '#f4e9cb'],
    ['#b8864b', '#2b231b'],
    ['#4d4358', '#fff0d4'],
    ['#d0c6b7', '#362f27'],
    ['#465b76', '#f8eaca'],
    ['#855b47', '#fff0d4'],
  ];
  const [color, ink] = palette[seed % palette.length];
  return {
    color,
    ink,
    height: 181 + (seed % 47),
    width: 77 + (seed % 19),
    variant: seed % 5,
    motif: seed % 6,
  };
}
