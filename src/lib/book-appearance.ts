import { normalize, type LibraryBook } from './book-model.ts';
export type BindingKind = 'paperback' | 'cloth' | 'leather' | 'jacket';
export interface BookAppearance {
  kind: BindingKind;
  color: string;
  ink: string;
  thickness: number;
  coverRatio: number;
  design:
    | 'seed'
    | 'eye'
    | 'cosmos'
    | 'city'
    | 'forest'
    | 'history'
    | 'blueprint'
    | 'blocks'
    | 'botanical';
}
const special: [string, Omit<BookAppearance, 'coverRatio'>][] = [
  [
    'the creative act',
    {
      kind: 'cloth',
      color: '#a44f35',
      ink: '#f6dfb5',
      thickness: 0.17,
      design: 'seed',
    },
  ],
  [
    'ways of seeing',
    {
      kind: 'paperback',
      color: '#e8d8b9',
      ink: '#353b36',
      thickness: 0.27,
      design: 'eye',
    },
  ],
  [
    'hyperion',
    {
      kind: 'jacket',
      color: '#293f53',
      ink: '#eee0b9',
      thickness: 0.29,
      design: 'cosmos',
    },
  ],
  [
    'the fountainhead',
    {
      kind: 'jacket',
      color: '#d4c5aa',
      ink: '#2d444b',
      thickness: 0.31,
      design: 'city',
    },
  ],
  [
    'of wolves and men',
    {
      kind: 'cloth',
      color: '#864836',
      ink: '#f0d6ac',
      thickness: 0.27,
      design: 'forest',
    },
  ],
  [
    'the lessons of history',
    {
      kind: 'leather',
      color: '#2c4144',
      ink: '#e0c48c',
      thickness: 0.29,
      design: 'history',
    },
  ],
  [
    'working backwards',
    {
      kind: 'jacket',
      color: '#dbc7a3',
      ink: '#294559',
      thickness: 0.19,
      design: 'blueprint',
    },
  ],
  [
    'buy then build',
    {
      kind: 'cloth',
      color: '#31526a',
      ink: '#f0dfbc',
      thickness: 0.26,
      design: 'blocks',
    },
  ],
];
const palette = [
  ['#e6d4b2', '#343b39'],
  ['#344859', '#eee0b9'],
  ['#975736', '#f6e6c8'],
  ['#33495a', '#efdeb7'],
  ['#c6b58e', '#3f4036'],
  ['#6b4440', '#f1d7b1'],
  ['#ded2b8', '#3e4c51'],
  ['#b3976c', '#393b36'],
];
export function bookAppearance(book: LibraryBook): BookAppearance {
  const match = special.find(([title]) =>
    normalize(book.name).startsWith(title),
  );
  if (match) return { ...match[1], coverRatio: 0.64 };
  const seed = Array.from(book.id).reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0,
    0,
  );
  const kinds: BindingKind[] = [
    'paperback',
    'cloth',
    'jacket',
    'cloth',
    'paperback',
    'leather',
    'jacket',
    'cloth',
  ];
  const kind = kinds[seed % kinds.length],
    [color, ink] = palette[seed % palette.length];
  return {
    kind,
    color,
    ink,
    // A real shelf mixes slim volumes, ordinary books and the odd thick one.
    // Long titles get at least an ordinary spine so they stay legible.
    thickness:
      seed % 10 < 4 && book.name.split(':')[0].length <= 24
        ? 0.1 + (seed % 4) * 0.008
        : seed % 10 < 8
          ? 0.15 + (seed % 5) * 0.012
          : 0.23 + (seed % 4) * 0.01,
    coverRatio: 0.61 + (seed % 4) * 0.015,
    design: 'botanical',
  };
}
