import {
  bindingVariant,
  curateShelf,
  normalize,
  type LibraryBook,
} from './book-model.ts';

export type SceneSize = 'desktop' | 'tablet' | 'phone';
export interface Placement {
  page: number;
  row: number;
  order: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cover: number;
  lean: number;
  horizontal: boolean;
}
export interface SceneBook {
  book: LibraryBook;
  binding: number;
  ornament: number;
  desktop: Placement;
  tablet: Placement;
  phone: Placement;
}
export const sceneSizes = {
  desktop: { capacity: 42, width: 1000, height: 730, bottoms: [250, 505, 705] },
  tablet: { capacity: 18, width: 760, height: 730, bottoms: [250, 505, 705] },
  phone: { capacity: 12, width: 400, height: 710, bottoms: [245, 475, 685] },
} as const;
export function seedFor(id: string) {
  return Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
}
/** Balanced cases avoid a nearly empty final display. Metadata never changes catalog facts. */
export function makeScene(books: LibraryBook[]): SceneBook[] {
  const curated = curateShelf(books);
  const opening = [
    15, 16, 17, 0, 18, 1, 2, 3, 4, 5, 19, 20, 21, 22, 23, 24, 6, 7, 8, 9, 10,
    11, 12, 13, 14, 25, 26,
  ];
  const used = new Set(opening);
  const ordered = [
    ...opening.map((i) => curated[i]).filter(Boolean),
    ...curated.filter((_, i) => !used.has(i)),
  ];
  const result = ordered.map((book) => ({
    book,
    binding: bindingVariant(book),
    ornament: seedFor(book.id) % 6,
  })) as SceneBook[];
  for (const size of Object.keys(sceneSizes) as SceneSize[]) {
    const config = sceneSizes[size];
    const pages = Math.ceil(result.length / config.capacity);
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const count =
        Math.floor(result.length / pages) +
        (page < result.length % pages ? 1 : 0);
      const pageBooks = result.slice(cursor, cursor + count);
      let offset = 0;
      for (let row = 0; row < 3; row++) {
        const rowCount =
          Math.floor(count / 3) + (row >= 3 - (count % 3) ? 1 : 0);
        const rowBooks = pageBooks.slice(offset, offset + rowCount);
        const stacked = size !== 'phone' && row > 0 && rowCount >= 6 ? 3 : 0;
        const stackStart = rowCount - stacked - (row === 1 ? 2 : 0);
        const weights = rowBooks.map((entry, i) => {
          if (stacked && i >= stackStart && i < stackStart + stacked)
            return i === stackStart ? 190 : 0;
          if (size !== 'desktop') return 60 + (seedFor(entry.book.id) % 18);
          const featured =
            /^(the creative act|ways of seeing|hyperion|the fountainhead|of wolves|the lessons|working backwards|buy then build)/.test(
              normalize(entry.book.name),
            );
          return featured ? 68 : 22 + (seedFor(entry.book.id) % 17);
        });
        const room =
          config.width -
          (row === 0
            ? size === 'phone'
              ? 56
              : 110
            : row === 2
              ? size === 'phone'
                ? 35
                : 105
              : 25) -
          28;
        const gap = size === 'desktop' ? 1.5 : 4;
        const unit =
          (room - gap * (rowCount - stacked + (stacked ? 1 : 0))) /
          weights.reduce((a, b) => a + b, 0);
        let x = 18,
          stackX = 0;
        rowBooks.forEach((entry, i) => {
          const seed = seedFor(entry.book.id);
          const horizontal = Boolean(
            stacked && i >= stackStart && i < stackStart + stacked,
          );
          const stackLevel = i - stackStart;
          const width = horizontal
            ? 190 * unit - stackLevel * 4
            : weights[i] * unit;
          const height = horizontal
            ? row === 1
              ? 42
              : 34
            : (size === 'phone' ? [206, 195, 175][row] : [245, 205, 150][row]) +
              (seed % 25) -
              10;
          if (horizontal && stackLevel === 0) stackX = x;
          entry[size] = {
            page,
            row,
            order: cursor + offset + i,
            x: horizontal ? stackX + stackLevel * 2 : x,
            y:
              config.bottoms[row] -
              (horizontal ? (2 - stackLevel) * (height + 2) : 0),
            width,
            height,
            cover: height * 0.63,
            lean: horizontal
              ? 0
              : i > 0 && seed % 9 === 0
                ? -5
                : seed % 11 === 0
                  ? 3
                  : 0,
            horizontal,
          };
          if (!horizontal || stackLevel === 2)
            x += width + gap + (entry[size].lean < 0 ? 9 : 0);
        });
        offset += rowCount;
      }
      cursor += count;
    }
  }
  return result;
}

export function placementStyle(entry: SceneBook) {
  return (['desktop', 'tablet', 'phone'] as const)
    .flatMap((size) => {
      const p = entry[size],
        prefix = size[0];
      return [
        `--${prefix}x:${p.x.toFixed(2)}`,
        `--${prefix}y:${p.y}`,
        `--${prefix}w:${p.width.toFixed(2)}`,
        `--${prefix}h:${p.height}`,
        `--${prefix}c:${p.cover.toFixed(2)}`,
        `--${prefix}lean:${p.lean}deg`,
        `--${prefix}pull:${Math.min(-8, sceneSizes[size].width - 20 - (p.x + p.width * 0.515 + p.cover * 0.857 + 7)).toFixed(2)}`,
      ];
    })
    .join(';');
}
