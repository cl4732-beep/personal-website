import {
  matchesBook,
  normalize,
  subjects,
  readingHistory,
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
  const mobileSearch = el<HTMLInputElement>('mobile-book-search');
  const shelfPages = Array.from(
    root.querySelectorAll<HTMLElement>('[data-shelf-page]'),
  );
  let pageIndex = 0,
    matchingPages = shelfPages.map((_, i) => i);
  function updatePager() {
    const current = matchingPages.indexOf(pageIndex);
    el('shelf-position').textContent =
      `${Math.max(0, current) + 1} / ${Math.max(1, matchingPages.length)}`;
    el<HTMLButtonElement>('shelf-prev').disabled = current <= 0;
    el<HTMLButtonElement>('shelf-next').disabled =
      current < 0 || current >= matchingPages.length - 1;
    el('shelf-navigation').hidden = matchingPages.length === 0;
  }
  function setPage(index: number) {
    pageIndex = Math.max(0, Math.min(shelfPages.length - 1, index));
    shelfPages.forEach((page, i) => (page.hidden = i !== pageIndex));
    if (
      selected &&
      !shelfPages[pageIndex]?.querySelector(`[data-book="${selected}"]`)
    )
      closeDetail();
    updatePager();
  }
  const mobile = window.matchMedia('(max-width: 1100px)');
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
    matchingPages = shelfPages.flatMap((page, i) =>
      Array.from(page.querySelectorAll<HTMLElement>('[data-slot]')).some(
        (slot) => matched.has(slot.dataset.slot!),
      )
        ? [i]
        : [],
    );
    if (matchingPages.length && !matchingPages.includes(pageIndex))
      setPage(matchingPages[0]);
    updatePager();
    mobileSearch.value = search.value;
    el('subject-label').textContent =
      subject === 'all'
        ? 'All subjects'
        : subject.startsWith('topic:')
          ? subject.slice(6)
          : subjects.find((s) => s.id === subject)?.label || 'All subjects';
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
    el('result-count').classList.toggle('visually-hidden', !filtered);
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
    el<HTMLSelectElement>('year-filter').value = 'all';
    setPage(0);
    applyFilters();
  }
  function choose(id: string, button: HTMLElement, focus = true) {
    const b = byId.get(id);
    if (!b) return;
    const page = shelfPages.findIndex((page) =>
      Boolean(page.querySelector(`[data-book="${id}"]`)),
    );
    if (page >= 0 && page !== pageIndex) setPage(page);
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
    const history = readingHistory(b, books);
    const record = el('detail-history');
    record.replaceChildren();
    if (b.status === 'Reading') {
      const row = document.createElement('li');
      row.textContent = 'Currently reading';
      record.append(row);
    }
    for (const entry of history) {
      const row = document.createElement('li');
      const date = document.createElement('span');
      date.textContent = entry.date
        ? new Date(entry.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
          })
        : 'Date not recorded';
      const format = document.createElement('span');
      format.textContent = entry.audiobook ? 'Audio' : 'Read';
      row.append(date, format);
      record.append(row);
    }
    if (history.length > 1)
      el('detail-year').textContent += ` · Read ${history.length} times`;
    const link = el<HTMLAnchorElement>('detail-goodreads');
    link.href = b.goodreadsUrl;
    link.textContent =
      b.goodreadsKind === 'book' ? 'Goodreads' : 'Find on Goodreads';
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
    if (focus) el('detail-close').focus({ preventScroll: true });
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
      subjectDialog.close();
      el('subjects-open').focus();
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
  ] as const) {
    el(id).addEventListener('click', () => {
      const next = matchingPages[matchingPages.indexOf(pageIndex) + delta];
      if (next === undefined) return;
      setPage(next);
      if (!mobile.matches) {
        const first = shelfPages[pageIndex].querySelector<HTMLElement>(
          '.book-slot:not(.not-matching) .spine',
        );
        if (first) {
          detail.setAttribute('open', '');
          choose(first.dataset.book!, first, false);
        }
      }
    });
  }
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
    mobileSearch.focus();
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
  if (!mobile.matches && root.dataset.featuredBook) {
    const first = root.querySelector<HTMLElement>(
      `.spine[data-book="${root.dataset.featuredBook}"]`,
    );
    if (first) {
      detail.setAttribute('open', '');
      choose(root.dataset.featuredBook, first, false);
    }
  }
  // Standard list semantics with convenient optional arrow-key movement on the shelf.
  root
    .querySelector('.library-main')
    ?.addEventListener('keydown', (event: Event) => {
      const e = event as KeyboardEvent;
      const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!delta) return;
      const buttons = Array.from(
        root.querySelectorAll<HTMLButtonElement>('.spine'),
      ).filter((button) => button.getClientRects().length);
      const i = buttons.indexOf(e.target as HTMLButtonElement);
      if (i < 0) return;
      const next = buttons[i + delta];
      if (next) {
        e.preventDefault();
        next.focus();
      }
    });
}
