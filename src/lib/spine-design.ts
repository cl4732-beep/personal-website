/**
 * Spine lettering and gilt tooling, decided once on the server.
 *
 * Wide spines set their title horizontally, a word or two per line, the way
 * cloth and leather volumes are lettered. Narrow spines run the title up the
 * spine and may wrap onto a second column. Titles are never truncated: the
 * type steps down until the whole title fits.
 */
export type SpineMode = 'stack' | 'vertical';
export type Tooling = 'none' | 'bands' | 'fleuron' | 'vine' | 'panel';
export interface SpineLettering {
  mode: SpineMode;
  /** Title size in scene units. */
  size: number;
  /** Author size in scene units. */
  author: number;
}
export interface SpineDesign {
  lines: string[];
  tooling: Tooling;
  ink: string;
  binding: string;
  emblem: boolean;
}

/** Average advance of EB Garamond, in em, with a margin for capitals. */
const ADVANCE = 0.46;
const LEADING = 1.08;

/** Atlas frames, matching public/artwork/bindings-display.webp. */
export const frameColors = [
  '#3e434c', // navy cloth, gilt fleurons
  '#ad4e2a', // rust cloth
  '#e1bc89', // cream cloth
  '#2f3843', // navy leather
  '#713631', // oxblood leather
  '#c7904a', // ochre cloth
  '#72694f', // olive cloth, gilt vine
  '#75442e', // brown leather, gilt fleurons
];
const GILT = '#e3c27e';
const DARK_INK = '#3a2a1b';
/** Frames that already carry printed gilt ornaments at head and tail. */
const ornamented = new Set([0, 6, 7]);
const light = new Set([2, 5]);

export function shortTitle(name: string) {
  return name
    .split(':')[0]
    .split(' | ')[0]
    .replace(/\s*\(.*?\)/g, '')
    .trim();
}

/** Greedy word wrap; null when a single word cannot fit. */
export function wrapWords(title: string, perLine: number) {
  const lines: string[] = [];
  for (const word of title.split(/\s+/).filter(Boolean)) {
    if (word.length > perLine) return null;
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= perLine)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Choose horizontal lines for a desktop spine of the given size. */
export function stackLines(title: string, width: number, height: number) {
  const inner = width - Math.max(8, width * 0.2);
  for (let size = 20; size >= 9.5; size -= 0.5) {
    const lines = wrapWords(title, Math.floor(inner / (size * ADVANCE)));
    if (
      lines &&
      lines.length <= 5 &&
      lines.length * size * LEADING <= height * 0.5
    )
      return { lines, size };
  }
  return null;
}

/** Fit existing lines on a spine of another size, or fall back to vertical. */
export function letterSpine(
  title: string,
  lines: string[] | null,
  width: number,
  height: number,
): SpineLettering {
  const author = Math.max(6.5, Math.min(10, width * 0.2));
  if (lines) {
    const longest = Math.max(...lines.map((l) => l.length));
    const inner = width - Math.max(8, width * 0.2);
    const size = Math.min(
      20,
      inner / (longest * ADVANCE),
      (height * 0.5) / (lines.length * LEADING),
    );
    if (size >= 9) return { mode: 'stack', size: round(size), author };
  }
  // Up the spine: one column, or two when the spine is wide enough.
  const length = height - 64;
  const run = title.length * ADVANCE * 1.15;
  const one = Math.min(16, (width - 6) * 0.6, length / run);
  // Two columns only on wider spines, and only when they allow larger type.
  const two = Math.min((width - 6) * 0.34, (2 * length) / run);
  const size = width >= 30 && one < 10 ? Math.max(one, two) : one;
  // Slim spines carry the title alone, as on the reference shelf.
  return {
    mode: 'vertical',
    size: round(Math.max(6, size)),
    author: width < 24 ? 0 : author,
  };
}

const round = (n: number) => Math.round(n * 100) / 100;

export function spineDesign(
  title: string,
  frame: number,
  seed: number,
  featured: boolean,
  desktop: { width: number; height: number },
): SpineDesign {
  const stacked =
    desktop.width >= 40
      ? stackLines(title, desktop.width, desktop.height)
      : null;
  const choices: Tooling[] =
    desktop.width < 30
      ? ['vine', 'bands', 'fleuron', 'bands']
      : ['bands', 'fleuron', 'panel', 'bands'];
  const tooling: Tooling = ornamented.has(frame)
    ? 'none'
    : featured
      ? 'bands'
      : choices[seed % choices.length];
  return {
    lines: stacked?.lines ?? [title],
    tooling,
    ink: light.has(frame) ? DARK_INK : GILT,
    binding: frameColors[frame],
    emblem: featured && !!stacked,
  };
}

/** A book lying flat shows its title along the spine, on one line. */
export function flatTitleSize(title: string, width: number, height: number) {
  return round(
    Math.max(
      6,
      Math.min(16, (width - 18) / (title.length * ADVANCE), height * 0.62),
    ),
  );
}
