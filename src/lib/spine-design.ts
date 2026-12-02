/**
 * Spine lettering and gilt tooling, decided once on the server.
 *
 * Wide spines set their title horizontally, a word or two per line, the way
 * cloth and leather volumes are lettered. Narrow spines run the title up the
 * spine and may wrap onto a second column. Titles are never truncated: the
 * type steps down until the whole title fits.
 */
export type SpineMode = 'stack' | 'vertical';
export type Tooling =
  'none' | 'bands' | 'fleuron' | 'vine' | 'panel' | 'antique';
export interface SpineLettering {
  mode: SpineMode;
  /** Title size in scene units. */
  size: number;
  /** Author size in scene units. */
  author: number;
}
export interface SpineDesign {
  lines: string[];
  mode: SpineMode;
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
export function stackLines(
  title: string,
  width: number,
  height: number,
  min = 9.5,
) {
  const inner = width - Math.max(8, width * 0.2);
  for (let size = 20; size >= min; size -= 0.5) {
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

/** Shared by the server sizes and the CSS title box. */
export const titleZone = (tooling: Tooling) =>
  tooling === 'antique' ? 0.53 : 0.7;
export const emblemReserve = (width: number) => Math.min(width * 0.5, 30) + 8;

/** Fit the chosen lettering on a spine of one layout. */
export function letterSpine(
  title: string,
  design: Pick<SpineDesign, 'lines' | 'mode' | 'emblem' | 'tooling'>,
  width: number,
  height: number,
): SpineLettering {
  const author = Math.max(6.5, Math.min(10, width * 0.2));
  if (design.mode === 'stack') {
    const longest = Math.max(...design.lines.map((l) => l.length));
    const inner = width - Math.max(8, width * 0.2);
    const size = Math.min(
      20,
      inner / (longest * ADVANCE),
      (height * 0.5) / (design.lines.length * LEADING),
    );
    if (size >= 8.5) return { mode: 'stack', size: round(size), author };
  }
  // Up the spine: one column, or two when that allows larger type.
  // Space below the title is kept for the author, when there is one.
  const length =
    height * titleZone(design.tooling) -
    (width < 24 ? 4 : 30) -
    (design.emblem ? emblemReserve(width) : 0);
  const run = title.length * ADVANCE * 1.15;
  const one = Math.min(
    design.emblem ? 32 : 16,
    (width - 6) * 0.6,
    length / run,
  );
  const two = Math.min((width - 6) * 0.34, (2 * length) / run);
  const size = width >= 24 && one < 10 ? Math.max(one, two) : one;
  return {
    mode: 'vertical',
    size: round(Math.max(6, size)),
    // Slim spines carry the title alone, as on the reference shelf.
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
  const oneWord = !title.includes(' ');
  // A featured single word reads best large and upright, as Hyperion does.
  const stacked =
    desktop.width >= 40 && !(featured && oneWord)
      ? stackLines(title, desktop.width, desktop.height, featured ? 8.5 : 9.5)
      : null;
  const slim = desktop.width < 30;
  const tooling: Tooling = ornamented.has(frame)
    ? 'none'
    : featured
      ? 'bands'
      : slim && title.length <= 16 && seed % 3 !== 0
        ? 'antique'
        : (slim
            ? ['vine', 'bands', 'fleuron']
            : ['bands', 'fleuron', 'panel', 'bands'])[seed % (slim ? 3 : 4)];
  return {
    lines: stacked?.lines ?? [title],
    mode: stacked ? 'stack' : 'vertical',
    tooling,
    ink: light.has(frame) ? DARK_INK : GILT,
    binding: frameColors[frame],
    emblem: featured && (!!stacked || (oneWord && desktop.width >= 40)),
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
