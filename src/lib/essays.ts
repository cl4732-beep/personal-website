import { getCollection, type CollectionEntry } from 'astro:content';
import { themes } from '../data/site';

export type Essay = CollectionEntry<'writings'>;

/** Published essays, newest first. */
export async function publishedEssays(): Promise<Essay[]> {
  return (await getCollection('writings'))
    .filter((essay) => !essay.data.draft)
    .sort(
      (a, b) =>
        b.data.date.valueOf() - a.data.date.valueOf() ||
        a.id.localeCompare(b.id),
    );
}
export const listedEssays = async () =>
  (await publishedEssays()).filter((essay) => essay.data.listed);

export function readingMinutes(essay: Essay): number {
  const words = (essay.body || '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 225));
}
export const essayTheme = (essay: Essay) =>
  essay.data.theme ? themes[essay.data.theme] : undefined;

export const essayDate = (date: Date, month: 'short' | 'long' = 'short') =>
  date.toLocaleDateString('en-US', {
    month,
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** The next older essay on the same theme, going round to the newest at the end. */
export function nextInTheme(essay: Essay, essays: Essay[]): Essay | undefined {
  const same = essays.filter((other) => other.data.theme === essay.data.theme);
  const at = same.findIndex((other) => other.id === essay.id);
  return at < 0 || same.length < 2 ? undefined : same[(at + 1) % same.length];
}
