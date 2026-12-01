import {
  matchesBook,
  normalize,
  subjects,
  bookDetails,
  type ShelfBook,
} from '../lib/book-model';
import type { Placement, SceneSize } from '../lib/library-scene';

const root = document.querySelector<HTMLElement>('#library');
if (root) {
  const el = <T extends HTMLElement>(id: string) =>
    document.getElementById(id) as T;
  const books: ShelfBook[] = JSON.parse(el('library-data').textContent || '[]');
  const scene: ({ id: string } & Record<SceneSize, Placement>)[] = JSON.parse(
    el('scene-data').textContent || '[]',
  );
  const byId = new Map(books.map((book) => [book.id, book]));
  const placements = new Map(scene.map((entry) => [entry.id, entry]));
  const slots = Array.from(root.querySelectorAll<HTMLElement>('[data-slot]'));
  const rows = Array.from(
    root.querySelectorAll<HTMLElement>('[data-index-item]'),
  );
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-book]'),
  );
  const body = root.querySelector<HTMLElement>('.library-body')!;
  const index = el<HTMLDialogElement>('index-panel');
  const detail = el<HTMLDialogElement>('book-detail');
  const subjectsDialog = el<HTMLDialogElement>('subjects-dialog');
  const search = el<HTMLInputElement>('book-search');
  const mobileSearch = el<HTMLInputElement>('mobile-book-search');
  const connector = root.querySelector<SVGSVGElement>('.book-connection')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const getSize = (): SceneSize =>
    innerWidth <= 650 ? 'phone' : innerWidth <= 1100 ? 'tablet' : 'desktop';
  let size = getSize(),
    page = 0,
    year = 'all',
    subject = 'all';
  let pinned: string | null =
    size === 'desktop' ? root.dataset.featuredBook || null : null;
  let preview: string | null = null,
    displayed: string | null = null,
    opener: HTMLElement | null = null;
  let matching = new Set(books.map((book) => book.id)),
    pages: number[] = [];
  let restoringFocus = false;
  let hoverTimer = 0,
    frame = 0,
    motionUntil = 0;
  const effective = () => preview || pinned;
  const onPage = (id: string) => placements.get(id)?.[size].page === page;
  const firstMatch = () =>
    scene.find((entry) => onPage(entry.id) && matching.has(entry.id))?.id ||
    null;

  function drawConnection() {
    frame = 0;
    const id = effective();
    const target = id ? slots.find((slot) => slot.dataset.slot === id) : null;
    const face = target?.querySelector<HTMLElement>('.book-front');
    const horizontal = target?.dataset[`${size}Horizontal`] === 'true';
    connector.style.display =
      size !== 'desktop' ||
      !id ||
      !detail.open ||
      !target ||
      target.hidden ||
      root!.dataset.view === 'list'
        ? 'none'
        : '';
    if (connector.style.display === 'none') return;
    const r = body.getBoundingClientRect(),
      card = detail.getBoundingClientRect();
    const b = (horizontal ? target : face || target).getBoundingClientRect();
    connector.style.width = `${r.width}px`;
    connector.style.height = `${r.height}px`;
    const sx = card.right - r.left - 8,
      sy = Math.min(card.top + 175, card.bottom - 30) - r.top;
    const ex = b.left + b.width * 0.32 - r.left,
      ey = b.top + b.height * 0.55 - r.top;
    connector
      .querySelector('path')!
      .setAttribute(
        'd',
        `M${sx},${sy} C${sx + 65},${sy + 8} ${ex - 70},${ey - 5} ${ex},${ey}`,
      );
    const dot = connector.querySelector('circle')!;
    dot.setAttribute('cx', String(ex));
    dot.setAttribute('cy', String(ey));
    if (performance.now() < motionUntil)
      frame = requestAnimationFrame(drawConnection);
  }
  function connect(animate = true) {
    cancelAnimationFrame(frame);
    motionUntil = performance.now() + (animate && !reduced.matches ? 420 : 0);
    frame = requestAnimationFrame(drawConnection);
  }
  function fillCard(id: string) {
    if (displayed === id) return;
    const book = byId.get(id)!;
    const data = bookDetails(book, books);
    el('detail-title').textContent = book.name;
    el('detail-author').textContent = book.author;
    el('detail-year').textContent = data.eyebrow;
    el('detail-category').textContent = data.category;
    el('detail-blurb').textContent = book.blurb;
    el('detail-history').replaceChildren(
      ...data.history.map((entry) => {
        const li = document.createElement('li');
        for (const value of [entry.date, entry.format]) {
          const span = document.createElement('span');
          span.textContent = value;
          li.append(span);
        }
        return li;
      }),
    );
    const link = el<HTMLAnchorElement>('detail-goodreads');
    link.href = book.goodreadsUrl;
    link.textContent = data.goodreadsLabel;
    displayed = id;
  }
  function renderActive() {
    const active = effective();
    root!.dataset.activeBook = active || '';
    root!.dataset.pinnedBook = pinned || '';
    for (const slot of slots) {
      const id = slot.dataset.slot!;
      slot.classList.toggle('is-active', id === active);
      slot.classList.toggle('is-preview', id === preview && id !== pinned);
      slot.classList.toggle('is-pinned', id === pinned);
    }
    for (const button of buttons) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.book === pinned),
      );
      button.classList.toggle('is-active', button.dataset.book === active);
    }
    if (active) {
      fillCard(active);
      if (size === 'desktop' && !detail.open) detail.show();
    } else if (size === 'desktop') detail.close();
    connect();
  }
  function restorePreview() {
    clearTimeout(hoverTimer);
    preview = null;
    renderActive();
  }
  function previewBook(id: string, source: HTMLElement) {
    if (size !== 'desktop' || !matching.has(id) || !onPage(id)) return;
    preview = id;
    renderActive();
    if (source.closest('.shelves')) {
      const row = rows.find((row) => row.dataset.indexItem === id)!;
      const list = el('book-index'),
        r = row.getBoundingClientRect(),
        bounds = list.getBoundingClientRect();
      if (r.top < bounds.top) list.scrollTop -= bounds.top - r.top;
      else if (r.bottom > bounds.bottom)
        list.scrollTop += r.bottom - bounds.bottom;
    }
  }
  function renderPage(resetScroll = false) {
    for (const slot of slots) {
      const id = slot.dataset.slot!;
      slot.hidden = !onPage(id);
      slot.classList.toggle('not-matching', !matching.has(id));
      slot.querySelector<HTMLButtonElement>('button')!.disabled =
        !matching.has(id);
    }
    for (const row of rows)
      row.hidden =
        !onPage(row.dataset.indexItem!) ||
        !matching.has(row.dataset.indexItem!);
    const position = pages.indexOf(page);
    el('shelf-position').textContent =
      `${Math.max(0, position) + 1} / ${Math.max(1, pages.length)}`;
    el<HTMLButtonElement>('shelf-prev').disabled = position <= 0;
    el<HTMLButtonElement>('shelf-next').disabled =
      position < 0 || position >= pages.length - 1;
    el('shelf-navigation').hidden = !pages.length;
    el('index-empty').hidden = Boolean(firstMatch());
    if (resetScroll) el('book-index').scrollTop = 0;
    renderActive();
  }
  function applyFilters() {
    clearTimeout(hoverTimer);
    preview = null;
    matching = new Set(
      books
        .filter((book) => matchesBook(book, year, subject, search.value))
        .map((book) => book.id),
    );
    pages = [
      ...new Set(
        scene
          .filter((entry) => matching.has(entry.id))
          .map((entry) => entry[size].page),
      ),
    ];
    if (!pages.includes(page)) page = pages[0] || 0;
    if (pinned && (!matching.has(pinned) || !onPage(pinned))) pinned = null;
    if (!pinned && size === 'desktop') pinned = firstMatch();
    if (!matching.size) {
      pinned = null;
      detail.close();
    }
    mobileSearch.value = search.value;
    el('subject-label').textContent =
      subject === 'all'
        ? 'All subjects'
        : subject.startsWith('topic:')
          ? subject.slice(6)
          : subjects.find((s) => s.id === subject)?.label || 'All subjects';
    const filtered =
      year !== 'all' || subject !== 'all' || Boolean(search.value.trim());
    root!.classList.toggle('is-filtered', filtered);
    root!
      .querySelectorAll<HTMLElement>('[data-list-item]')
      .forEach((item) => (item.hidden = !matching.has(item.dataset.listItem!)));
    root!
      .querySelectorAll<HTMLElement>('[data-subject]')
      .forEach((button) =>
        button.setAttribute(
          'aria-pressed',
          String(button.dataset.subject === subject),
        ),
      );
    root!
      .querySelectorAll<HTMLElement>('[data-topic]')
      .forEach((button) =>
        button.setAttribute(
          'aria-pressed',
          String('topic:' + button.dataset.topic === subject),
        ),
      );
    el('result-count').textContent = filtered
      ? `${matching.size} of ${books.length} books`
      : `${books.length} books`;
    el('result-count').classList.toggle('visually-hidden', !filtered);
    el('reset-filters').hidden = !filtered;
    el('empty-results').hidden = matching.size > 0;
    el('active-subject').hidden = !subject.startsWith('topic:');
    el('active-subject').textContent = subject.startsWith('topic:')
      ? subject.slice(6)
      : '';
    renderPage(true);
  }
  function choose(id: string, button: HTMLElement, keyboard = false) {
    if (!byId.has(id)) return;
    clearTimeout(hoverTimer);
    preview = null;
    pinned = id;
    opener = button;
    const nextPage = placements.get(id)![size].page;
    const changed = nextPage !== page;
    page = nextPage;
    renderPage(changed);
    if (size !== 'desktop') {
      index.close();
      detail.close();
      detail.showModal();
      el('detail-close').focus();
    } else if (keyboard) el('detail-title').focus({ preventScroll: true });
  }
  function closeDetail(restore = true) {
    preview = null;
    pinned = null;
    detail.close();
    renderActive();
    restoringFocus = true;
    if (restore)
      (opener?.getClientRects().length ? opener : el('index-open')).focus({
        preventScroll: true,
      });
    queueMicrotask(() => {
      restoringFocus = false;
    });
  }
  function reset() {
    year = 'all';
    subject = 'all';
    search.value = '';
    el<HTMLSelectElement>('year-filter').value = 'all';
    page = 0;
    pinned = size === 'desktop' ? root!.dataset.featuredBook || null : null;
    applyFilters();
  }
  root.addEventListener('click', (event) => {
    const target = event.target as Element;
    const book = target.closest<HTMLButtonElement>('[data-book]');
    if (book && !book.disabled) {
      choose(book.dataset.book!, book, event.detail === 0);
      return;
    }
    const subjectButton = target.closest<HTMLElement>(
      '[data-subject], [data-topic]',
    );
    if (subjectButton) {
      subject =
        subjectButton.dataset.subject || 'topic:' + subjectButton.dataset.topic;
      subjectsDialog.close();
      applyFilters();
      el('subjects-open').focus();
      return;
    }
    const view = target.closest<HTMLElement>('button[data-view]');
    if (view) {
      root!.dataset.view = view.dataset.view;
      root!
        .querySelectorAll('button[data-view]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b === view)));
      restorePreview();
    }
  });
  // Layout changes can fire pointerover beneath a stationary cursor. Preview
  // only after deliberate pointer movement, never as a side effect of filtering.
  body.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const button = (event.target as Element).closest<HTMLButtonElement>(
      '[data-book]',
    );
    if (!button || button.disabled) return;
    clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(
      () => previewBook(button.dataset.book!, button),
      65,
    );
  });
  body.addEventListener('pointerout', (event) => {
    const button = (event.target as Element).closest('[data-book]');
    if (
      button &&
      !(
        event.relatedTarget instanceof Node &&
        button.contains(event.relatedTarget)
      )
    )
      clearTimeout(hoverTimer);
  });
  body.addEventListener('pointerleave', restorePreview);
  body.addEventListener('focusin', (event) => {
    if (restoringFocus) return;
    const button = (event.target as Element).closest<HTMLButtonElement>(
      '[data-book]',
    );
    if (button && !button.disabled) {
      clearTimeout(hoverTimer);
      previewBook(button.dataset.book!, button);
    }
  });
  body.addEventListener('focusout', (event) => {
    if (
      event.relatedTarget instanceof Node &&
      !body.contains(event.relatedTarget)
    )
      restorePreview();
  });
  root.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      !detail.matches(':modal') &&
      !index.matches(':modal') &&
      !subjectsDialog.open
    ) {
      event.preventDefault();
      restorePreview();
      return;
    }
    const target = event.target as HTMLElement;
    const inIndex = Boolean(target.closest('#book-index'));
    const delta = ['ArrowRight', 'ArrowDown'].includes(event.key)
      ? 1
      : ['ArrowLeft', 'ArrowUp'].includes(event.key)
        ? -1
        : 0;
    if (!delta || !target.matches('[data-book]')) return;
    const available = Array.from(
      root!.querySelectorAll<HTMLButtonElement>(
        inIndex ? '#book-index button' : '.spine',
      ),
    ).filter((b) => !b.disabled && b.getClientRects().length);
    const next =
      available[available.indexOf(target as HTMLButtonElement) + delta];
    if (next) {
      event.preventDefault();
      next.focus({ preventScroll: !inIndex });
    }
  });
  search.addEventListener('input', applyFilters);
  mobileSearch.addEventListener('input', () => {
    search.value = mobileSearch.value;
    applyFilters();
  });
  el<HTMLSelectElement>('year-filter').addEventListener('change', (event) => {
    year = (event.target as HTMLSelectElement).value;
    applyFilters();
  });
  for (const [id, delta] of [
    ['shelf-prev', -1],
    ['shelf-next', 1],
  ] as const)
    el(id).addEventListener('click', () => {
      const next = pages[pages.indexOf(page) + delta];
      if (next === undefined) return;
      clearTimeout(hoverTimer);
      preview = null;
      page = next;
      pinned = size === 'desktop' ? firstMatch() : null;
      renderPage(true);
    });
  el('reset-filters').addEventListener('click', reset);
  el('empty-reset').addEventListener('click', reset);
  el('subjects-open').addEventListener('click', () => {
    subjectsDialog.showModal();
    el('subject-search').focus();
  });
  el('subjects-close').addEventListener('click', () => subjectsDialog.close());
  el<HTMLInputElement>('subject-search').addEventListener('input', (event) => {
    const q = normalize((event.target as HTMLInputElement).value);
    let count = 0;
    root!
      .querySelectorAll<HTMLElement>('[data-topic-option]')
      .forEach((item) => {
        item.hidden = !normalize(item.dataset.topicOption!).includes(q);
        if (!item.hidden) count++;
      });
    el('no-subjects').hidden = count > 0;
  });
  el('index-open').addEventListener('click', () => {
    index.close();
    index.showModal();
    mobileSearch.focus();
  });
  el('index-close').addEventListener('click', () => {
    index.close();
    el('index-open').focus();
  });
  index.addEventListener('cancel', () =>
    requestAnimationFrame(() => el('index-open').focus()),
  );
  el('detail-close').addEventListener('click', () => closeDetail());
  detail.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDetail();
  });
  for (const dialog of [detail, index, subjectsDialog])
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      ) {
        if (dialog === detail) closeDetail();
        else dialog.close();
      }
    });
  window.addEventListener('resize', () => {
    const next = getSize();
    if (next !== size) {
      const id = effective();
      size = next;
      page = id ? placements.get(id)![size].page : 0;
      preview = null;
      detail.close();
      index.close();
      if (size === 'desktop') index.show();
      applyFilters();
    }
    connect(false);
  });
  window.addEventListener('scroll', () => connect(false), { passive: true });
  new ResizeObserver(() => connect(false)).observe(body);
  reduced.addEventListener('change', () => connect(false));
  buttons.forEach((button) => (button.disabled = false));
  el<HTMLButtonElement>('detail-close').disabled = false;
  el<HTMLFieldSetElement>('library-controls').disabled = false;
  if (size !== 'desktop') {
    detail.close();
    index.close();
  }
  root.classList.add('enhanced');
  applyFilters();
  document.fonts.ready.then(() => connect(false));
}
