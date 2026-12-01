import {
  bindingVariant,
  curateShelf,
  normalize,
  type LibraryBook,
} from './book-model.ts';
import { bookAppearance, type BookAppearance } from './book-appearance.ts';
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
  footprint: number;
  lean: number;
  horizontal: boolean;
  restYaw: number;
}
export interface SceneBook {
  book: LibraryBook;
  binding: number;
  ornament: number;
  appearance: BookAppearance;
  desktop: Placement;
  tablet: Placement;
  phone: Placement;
}
export const sceneSizes = {
  desktop: { capacity: 27, width: 850, height: 730, bottoms: [250, 505, 705] },
  tablet: { capacity: 18, width: 760, height: 730, bottoms: [250, 505, 705] },
  phone: { capacity: 12, width: 400, height: 710, bottoms: [245, 475, 685] },
} as const;
export function seedFor(id: string) {
  return Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
}
const rowCounts = (count: number) =>
  [0, 1, 2].map((row) => Math.floor(count / 3) + (row < count % 3 ? 1 : 0));
/** Compose the opening display deliberately, then preserve the remaining order. */
function openingOrder(books: LibraryBook[]) {
  const ordered = curateShelf(books);
  const count = Math.ceil(
    ordered.length /
      Math.max(1, Math.ceil(ordered.length / sceneSizes.desktop.capacity)),
  );
  if (count < 21) return ordered;
  const pool = ordered.slice(0, count),
    first: (LibraryBook | undefined)[] = Array(count);
  const counts = rowCounts(count),
    starts = [0, counts[0], counts[0] + counts[1]];
  const place = (row: number, index: number, title: string) => {
    const at = pool.findIndex((book) =>
      normalize(book.name).startsWith(normalize(title)),
    );
    if (at >= 0) first[starts[row] + index] = pool.splice(at, 1)[0];
  };
  place(0, 0, 'The Creative Act');
  place(0, Math.floor(counts[0] / 2), 'Ways of Seeing');
  place(0, counts[0] - 2, 'Hyperion');
  place(1, 0, 'Working Backwards');
  place(1, 2, 'Buy Then Build');
  place(1, counts[1] - 3, 'Jonathan Livingston');
  place(1, counts[1] - 2, 'The Art of Winning');
  place(1, counts[1] - 1, 'The Path to Power');
  place(2, 0, 'Of Wolves and Men');
  place(2, 1, 'The Fountainhead');
  place(2, 2, 'The Lessons of History');
  for (let i = 0; i < first.length; i++) if (!first[i]) first[i] = pool.shift();
  return [...(first as LibraryBook[]), ...ordered.slice(count)];
}
/** Physical thickness never stretches to fill a shelf. Blank space is composed. */
export function makeScene(books: LibraryBook[]): SceneBook[] {
  const result = openingOrder(books).map((book) => ({
    book,
    binding: bindingVariant(book),
    ornament: seedFor(book.id) % 6,
    appearance: bookAppearance(book),
  })) as SceneBook[];
  for (const size of Object.keys(sceneSizes) as SceneSize[]) {
    const config = sceneSizes[size],
      pages = Math.ceil(result.length / config.capacity);
    let cursor = 0;
    for (let page = 0; page < pages; page++) {
      const count =
        Math.floor(result.length / pages) +
        (page < result.length % pages ? 1 : 0);
      let offset = 0;
      for (const [row, rowCount] of rowCounts(count).entries()) {
        const entries = result.slice(
          cursor + offset,
          cursor + offset + rowCount,
        );
        const stacked = size !== 'phone' && row > 0 && rowCount >= 6 ? 3 : 0;
        const stackStart = rowCount - stacked;
        const faces = new Set(
          size === 'desktop' && rowCount >= 5
            ? [0, Math.floor((rowCount - stacked) / 2)]
            : [Math.min(1, rowCount - 1)],
        );
        if (size !== 'desktop') {
          const firstFeature = entries.findIndex(
            (entry, i) =>
              i < stackStart && entry.appearance.design !== 'botanical',
          );
          if (firstFeature >= 0) {
            faces.clear();
            faces.add(firstFeature);
          }
        }
        const placements = entries.map((entry, i): Placement => {
          const seed = seedFor(entry.book.id),
            horizontal = stacked > 0 && i >= stackStart;
          const baseHeight = (
            size === 'phone' ? [216, 204, 182] : [238, 212, 174]
          )[row];
          const uprightHeight = baseHeight + (seed % 21) - 10;
          const thickness = Math.max(
            size === 'phone' ? 25 : 18,
            uprightHeight * entry.appearance.thickness,
          );
          const cover = uprightHeight * entry.appearance.coverRatio;
          const restYaw = !horizontal && faces.has(i) ? 75 : 0;
          const lean =
            !horizontal && !restYaw && i > 0 && seed % 4 === 0 ? -4 : 0;
          const width = horizontal ? uprightHeight * 0.89 : thickness;
          const height = horizontal ? thickness : uprightHeight;
          const footprint = horizontal
            ? width
            : width * Math.cos((restYaw * Math.PI) / 180) +
              cover * Math.sin((restYaw * Math.PI) / 180) +
              height * Math.abs(Math.sin((lean * Math.PI) / 180));
          return {
            page,
            row,
            order: cursor + offset + i,
            x: 0,
            y: config.bottoms[row],
            width,
            height,
            cover,
            footprint,
            lean,
            horizontal,
            restYaw,
          };
        });
        const stackWidth = stacked
          ? Math.max(...placements.slice(stackStart).map((p) => p.width))
          : 0;
        const groupWidth =
          placements.slice(0, stackStart).reduce((n, p) => n + p.footprint, 0) +
          stackWidth;
        const endSpace =
          row === 0
            ? size === 'phone'
              ? 66
              : 128
            : row === 2
              ? size === 'phone'
                ? 42
                : 110
              : 24;
        const available = config.width - 36 - endSpace;
        // Scale the whole object uniformly only for unusually dense/new catalogs.
        const groups = rowCount - stacked + (stacked ? 1 : 0);
        const gap = size === 'phone' ? 9 : 6;
        const scale = Math.min(
          1,
          (available - gap * Math.max(0, groups - 1)) / Math.max(1, groupWidth),
        );
        for (const p of placements) {
          p.width *= scale;
          p.height *= scale;
          p.cover *= scale;
          p.footprint *= scale;
        }
        const filled = groupWidth * scale + gap * Math.max(0, groups - 1);
        let x = 18 + Math.max(0, available - filled) * 0.48;
        const stackX = { value: 0 };
        placements.forEach((p, i) => {
          if (p.horizontal) {
            if (i === stackStart) stackX.value = x;
            p.x = stackX.value + (stackWidth * scale - p.width) * 0.5;
            p.y -= placements
              .slice(i + 1)
              .reduce((n, below) => n + below.height + 1.5, 0);
          } else {
            p.x =
              x +
              (p.lean < 0
                ? p.height * Math.abs(Math.sin((p.lean * Math.PI) / 180))
                : 0);
            x += p.footprint + gap;
          }
          entries[i][size] = p;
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
        `--${prefix}x:${p.x.toFixed(3)}`,
        `--${prefix}y:${p.y.toFixed(3)}`,
        `--${prefix}w:${p.width.toFixed(3)}`,
        `--${prefix}h:${p.height.toFixed(3)}`,
        `--${prefix}c:${p.cover.toFixed(3)}`,
        `--${prefix}lean:${p.lean}deg`,
      ];
    })
    .join(';');
}

/** The postcard tucks behind a real stack (or a phone volume), never floats. */
export function postcardPlacement(
  scene: Pick<SceneBook, SceneSize>[],
  size: SceneSize,
  page: number,
) {
  const row = scene
    .map((entry) => entry[size])
    .filter((p) => p.page === page && p.row === 1);
  const stack = row.filter((p) => p.horizontal);
  if (stack.length) {
    const top = Math.min(...stack.map((p) => p.y - p.height));
    const left = Math.min(...stack.map((p) => p.x));
    return { x: left + 12, y: top - (160 * 407) / 708 + 10 };
  }
  const volume = row.at(-1);
  return {
    x: volume ? Math.min(sceneSizes[size].width - 100, volume.x - 10) : 0,
    y: volume ? volume.y - volume.height + 14 : 300,
  };
}
