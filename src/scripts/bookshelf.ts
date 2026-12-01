import {
  matchesBook,
  normalize,
  subjects,
  type LibraryBook,
} from '../lib/book-model';

const root = document.querySelector<HTMLElement>('#library');
if (root) {
  const books: LibraryBook[] = JSON.parse(
    document.querySelector('#library-data')?.textContent || '[]',
  );
  const byId = new Map(books.map((b) => [b.id, b]));
  const el = <T extends HTMLElement>(id: string) =>
    document.getElementById(id) as T;
  const index = el<HTMLDialogElement>('index-panel');
  const detail = el<HTMLDialogElement>('book-detail');
  const subjectDialog = el<HTMLDialogElement>('subjects-dialog');
  const search = el<HTMLInputElement>('book-search');
  const mobile = window.matchMedia('(max-width: 900px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let year = 'all',
    subject = 'all',
    selected: string | null = null,
    opener: HTMLElement | null = null;
  const clearSelection = () => {
    selected = null;
    root
      .querySelectorAll('[data-book]')
      .forEach((b) => b.setAttribute('aria-pressed', 'false'));
  };
  function closeDetail(restore = false) {
    detail.close();
    clearSelection();
    if (restore) {
      const target =
        opener && opener.getClientRects().length ? opener : el('index-open');
      target?.focus({ preventScroll: true });
    }
  }
  function applyFilters() {
    const matched = new Set(
      books
        .filter((b) => matchesBook(b, year, subject, search.value))
        .map((b) => b.id),
    );
    const filtered =
      year !== 'all' || subject !== 'all' || !!search.value.trim();
    root!.classList.toggle('is-filtered', filtered);
    root!.querySelectorAll<HTMLElement>('[data-slot]').forEach((slot) => {
      const match = matched.has(slot.dataset.slot!);
      slot.classList.toggle('not-matching', !match);
    });
    root!
      .querySelectorAll<HTMLElement>('[data-index-item]')
      .forEach((item) => (item.hidden = !matched.has(item.dataset.indexItem!)));
    root!
      .querySelectorAll<HTMLElement>('[data-list-item]')
      .forEach((item) => (item.hidden = !matched.has(item.dataset.listItem!)));
    root!
      .querySelectorAll<HTMLElement>('[data-year]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.year === year)),
      );
    root!
      .querySelectorAll<HTMLElement>('[data-subject]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.subject === subject)),
      );
    root!
      .querySelectorAll<HTMLElement>('[data-topic]')
      .forEach((b) =>
        b.setAttribute(
          'aria-pressed',
          String('topic:' + b.dataset.topic === subject),
        ),
      );
    el('result-count').textContent = filtered
      ? `${matched.size} of ${books.length} books`
      : `${books.length} books`;
    el('reset-filters').hidden = !filtered;
    el('empty-results').hidden = matched.size > 0;
    el('index-empty').hidden = matched.size > 0;
    const label = el('active-subject');
    label.hidden = !subject.startsWith('topic:');
    label.textContent = subject.startsWith('topic:') ? subject.slice(6) : '';
    if (selected && !matched.has(selected)) closeDetail();
  }
  function reset() {
    year = 'all';
    subject = 'all';
    search.value = '';
    applyFilters();
  }
  function choose(id: string, button: HTMLElement) {
    const b = byId.get(id);
    if (!b) return;
    opener = button;
    selected = id;
    root!
      .querySelectorAll<HTMLElement>('[data-book]')
      .forEach((item) =>
        item.setAttribute('aria-pressed', String(item.dataset.book === id)),
      );
    el('detail-title').textContent = b.name;
    el('detail-author').textContent = b.author;
    el('detail-category').textContent =
      subjects.find((s) => s.id === b.subject)?.name || 'Uncategorized';
    el('detail-year').textContent = [
      b.status === 'Reading'
        ? 'Currently reading'
        : b.year
          ? `Read in ${b.year}`
          : 'Read',
      b.isAudiobook ? 'Audiobook' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    el('detail-blurb').textContent = b.blurb;
    const link = el<HTMLAnchorElement>('detail-goodreads');
    link.href = b.goodreadsUrl;
    link.textContent =
      b.goodreadsKind === 'book' ? 'Goodreads ↗' : 'Find on Goodreads ↗';
    if (mobile.matches) {
      index.close();
      if (detail.open) detail.close();
      detail.showModal();
    } else {
      if (!detail.open) detail.show();
      if (button.closest('#book-index')) {
        const spine = root!.querySelector<HTMLElement>(
          `.spine[data-book="${id}"]`,
        );
        if (spine?.getClientRects().length)
          spine.scrollIntoView({
            block: 'nearest',
            behavior: reduced.matches ? 'instant' : 'smooth',
          });
      }
    }
    el('detail-close').focus({ preventScroll: true });
  }
  root.addEventListener('click', (event) => {
    const target = event.target as Element;
    const book = target.closest<HTMLElement>('[data-book]');
    if (book) {
      choose(book.dataset.book!, book);
      return;
    }
    const y = target.closest<HTMLElement>('[data-year]');
    if (y) {
      year = y.dataset.year!;
      applyFilters();
      return;
    }
    const s = target.closest<HTMLElement>('[data-subject]');
    if (s) {
      subject = s.dataset.subject!;
      applyFilters();
      return;
    }
    const topic = target.closest<HTMLElement>('[data-topic]');
    if (topic) {
      subject = 'topic:' + topic.dataset.topic;
      subjectDialog.close();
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
    }
  });
  search.addEventListener('input', applyFilters);
  el('reset-filters').addEventListener('click', reset);
  el('empty-reset').addEventListener('click', reset);
  el('subjects-open').addEventListener('click', () => {
    subjectDialog.showModal();
    el('subject-search').focus();
  });
  el('subjects-close').addEventListener('click', () => subjectDialog.close());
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
    if (index.open) index.close();
    index.showModal();
    search.focus();
  });
  el('index-close').addEventListener('click', () => index.close());
  el('detail-close').addEventListener('click', () => closeDetail(true));
  detail.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDetail(true);
  });
  for (const dialog of [subjectDialog, detail, index]) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      ) {
        if (dialog === detail) closeDetail(true);
        else dialog.close();
      }
    });
  }
  function adapt() {
    closeDetail();
    index.close();
    if (!mobile.matches) index.setAttribute('open', '');
  }
  mobile.addEventListener('change', adapt);
  root.classList.add('enhanced');
  el('library-controls').hidden = false;
  adapt();
  applyFilters();
  // Standard list semantics with convenient optional arrow-key movement on the shelf.
  root
    .querySelector('.shelves')
    ?.addEventListener('keydown', (event: Event) => {
      const e = event as KeyboardEvent;
      const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!delta) return;
      const buttons = Array.from(
        root.querySelectorAll<HTMLButtonElement>('.spine'),
      );
      const i = buttons.indexOf(e.target as HTMLButtonElement);
      if (i < 0) return;
      const next = buttons[i + delta];
      if (next) {
        e.preventDefault();
        next.focus();
      }
    });
}
