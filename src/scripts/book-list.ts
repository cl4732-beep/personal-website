import { countBooks, searchText } from '../lib/book-display';

const root = document.querySelector<HTMLElement>('#all-books')!;
const search = root.querySelector<HTMLInputElement>('#book-search')!;
const count = root.querySelector<HTMLElement>('#book-count')!;
const none = root.querySelector<HTMLElement>('#no-books')!;
const bar = root.querySelector<HTMLElement>('.bar')!;
const body = root.querySelector<HTMLElement>('.groups')!;
const filters = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')].map(
  (el) => ({
    el,
    rows: [...el.querySelectorAll<HTMLElement>('[data-book]')],
    count: el.querySelector<HTMLElement>('[data-group-count]'),
    jump: root.querySelector<HTMLElement>(`[data-jump="${el.dataset.group}"]`),
  }),
);
let only = '';

function draw() {
  const words = searchText(search.value).trim().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const group of groups) {
    let shown = 0;
    for (const row of group.rows) {
      const kind =
        !only ||
        (only === 'place'
          ? row.classList.contains('place')
          : row.dataset.subject === only);
      row.hidden = !(
        kind && words.every((word) => row.dataset.find!.includes(word))
      );
      if (!row.hidden) shown++;
    }
    group.el.hidden = !shown;
    if (group.jump) group.jump.hidden = !shown;
    if (group.count) group.count.textContent = countBooks(shown);
    total += shown;
  }
  for (const button of filters)
    button.setAttribute('aria-pressed', String(button.dataset.filter === only));
  count.textContent = countBooks(total);
  none.hidden = total > 0;
  const query = search.value.trim();
  if (!total)
    none.querySelector('p')!.textContent = query
      ? `No book here matches “${query}”${only ? ' in this group.' : '.'}`
      : 'Nothing here.';
}
/** Deep in the list, a new search should start again from its first result. */
function toFirst() {
  if (body.getBoundingClientRect().top >= 0) return;
  body.style.scrollMarginTop = `${bar.offsetHeight}px`;
  (none.hidden ? body : none).scrollIntoView({
    block: 'start',
    behavior: 'instant',
  });
}
for (const button of filters)
  button.addEventListener('click', () => {
    const next = button.dataset.filter!;
    only = only === next ? '' : next;
    draw();
    toFirst();
  });
search.addEventListener('input', () => {
  draw();
  toFirst();
});
search.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !search.value) return;
  search.value = '';
  draw();
});
root.querySelector('#show-all-books')!.addEventListener('click', () => {
  search.value = '';
  only = '';
  draw();
  search.focus();
});
// The browser can bring back a typed search when someone returns to the page.
draw();
