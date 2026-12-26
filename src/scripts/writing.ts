import { mountPaper } from '../engines/paper.js';
import parts from '../data/typewriter-parts.json';
import { themes } from '../data/site';

const root = document.querySelector<HTMLElement>('#paper')!;
const list = document.querySelector<HTMLElement>('#all-essays')!;
const images = Object.fromEntries(
  Object.keys({ ...parts.boxes, keys: 0 }).map((part) => [
    part,
    `/typewriter/${part}.webp`,
  ]),
);

/** The machine has already typed the opening, so the sheet carries on after it. */
function withoutOpening(body: DocumentFragment, opening: string) {
  const first = body.firstElementChild;
  if (first?.tagName !== 'P' || !first.textContent!.startsWith(opening))
    return body;
  let left = opening.length;
  const walker = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
  while (left > 0 && walker.nextNode()) {
    const text = walker.currentNode as Text;
    const cut = Math.min(left, text.data.length);
    text.data = text.data.slice(cut);
    left -= cut;
    if (!left) text.data = text.data.trimStart();
  }
  if (!first.textContent!.trim()) first.remove();
  return body;
}

const essays = [
  ...document.querySelectorAll<HTMLTemplateElement>('template[data-essay]'),
].map((template) => {
  const { essay, title, theme, when, minutes, typed, href } = template.dataset;
  return {
    id: essay,
    k: theme,
    title,
    typed,
    when,
    mins: minutes,
    href,
    body: () =>
      withoutOpening(
        template.content.cloneNode(true) as DocumentFragment,
        typed!,
      ),
  };
});
mountPaper(root, images, parts, essays, {
  list,
  all: list.querySelector('h2')!.textContent!.trim(),
  themes: Object.fromEntries(
    Object.entries(themes).map(([key, theme]) => [
      key,
      [theme.name, theme.ink],
    ]),
  ),
});
root.dataset.ready = '';
