import { storyUI } from '../engines/story-ui.js';
import scenes from '../data/stories/scenes.json';
import stops from '../data/stories/stops.json';
import files from '../data/stories/files.json';

const root = document.querySelector<HTMLElement>('#story')!;
const list = document.querySelector<HTMLElement>('#all-books')!;
const heading = list.querySelector<HTMLElement>('#all-books-title')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pictures = Object.fromEntries(
  files.map((file) => [file.replace(/\.\w+$/, ''), `/story/${file}`]),
);
const story = storyUI(root, pictures, scenes, stops, {
  first: Number(root.dataset.first),
  all: heading.textContent!.trim(),
  toList() {
    list.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    heading.focus({ preventScroll: true });
  },
});
for (const button of list.querySelectorAll<HTMLElement>('[data-visit]'))
  button.addEventListener('click', () =>
    story.visit(Number(button.dataset.visit)),
  );
root.dataset.ready = '';
