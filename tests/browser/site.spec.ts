import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const snapshot = JSON.parse(
  readFileSync('src/data/books/snapshot.json', 'utf8'),
);

test('home keeps the approved copy, company destinations, and contact links', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Clemente Lacerda',
  );
  await expect(
    page.getByText('Building AI projects on the side.'),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Email', exact: true }),
  ).toHaveAttribute('href', 'mailto:clacerda27@gsb.columbia.edu');
  await expect(
    page.getByRole('link', { name: /Visit DJ FleetworX/ }),
  ).toHaveAttribute('href', 'https://djfleetworx.com/');
  const name = page.locator('#name-study');
  await name.focus();
  await page.keyboard.press('Enter');
  await expect(name).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(name).toHaveAttribute('aria-expanded', 'false');
});

test('writing index and every published article remain readable', async ({
  page,
  request,
}) => {
  await page.goto('/writings/');
  const links = page.locator('.writing-index li a');
  expect(await links.count()).toBeGreaterThanOrEqual(10);
  for (const href of await links.evaluateAll((els) =>
    els.map((a) => a.getAttribute('href')!),
  )) {
    const response = await request.get(href);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('All writing');
  }
  await expect(links.first()).toHaveCSS('font-family', 'Allura, cursive');
});

test('shelf filtering preserves positions, intersects search, and resets empty results', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/books/');
  await expect(page.locator('#book-list [data-list-item]')).toHaveCount(
    snapshot.books.length,
  );
  expect(await page.locator('.spine').count()).toBe(
    await page.locator('.spine:visible').count(),
  );
  expect(
    (await page.locator('.spine').count()) +
      (await page.locator('[data-volume-template]').count()),
  ).toBe(snapshot.books.length);
  const before = await page
    .locator('[data-slot]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('data-slot')));
  await page.locator('#subjects-open').click();
  await page.locator('[data-subject="craft"]').click();
  await expect(page.locator('.not-matching')).not.toHaveCount(0);
  expect(
    await page
      .locator('[data-slot]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('data-slot'))),
  ).toEqual(before);
  await page.locator('#book-search').fill('no such book zzxx');
  await expect(page.locator('#result-count')).toHaveText(
    `0 of ${snapshot.books.length} books`,
  );
  await page.locator('#empty-reset').click();
  await expect(page.locator('#result-count')).toHaveText(
    `${snapshot.books.length} books`,
  );
  await page.locator('#year-filter').selectOption('reading');
  await expect(page.locator('#result-count')).toHaveText(
    `1 of ${snapshot.books.length} books`,
  );
  await page.locator('#reset-filters').click();
  await page.locator('#subjects-open').click();
  await page.locator('#subject-search').fill('philosophy');
  await page.locator('[data-topic="Philosophy"]').click();
  await expect(page.locator('#active-subject')).toHaveText('Philosophy');
  await page.locator('#reset-filters').click();
  await page.locator('#book-search').fill('hyperion');
  await page.locator('#book-index li:visible button').click();
  await expect(page.locator('#detail-title')).toHaveText('Hyperion');
  await expect(page.locator('#detail-author')).toHaveText('Dan Simmons');
  await expect(page.locator('#detail-blurb')).not.toBeEmpty();
  await expect(page.locator('#detail-goodreads')).toHaveAttribute(
    'href',
    /^https:\/\/www.goodreads.com\//,
  );
  await page.locator('#detail-close').click();
  await page.locator('button[data-view="list"]').click();
  await expect(page.locator('#book-list')).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile index, bottom sheet, Escape, and focus restoration', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/books/');
  await page.locator('#index-open').click();
  await expect(page.locator('#mobile-book-search')).toBeFocused();
  await page.locator('#mobile-book-search').fill('hyperion');
  await page.locator('#book-index li:visible button').click();
  await expect(page.locator('#book-detail')).toBeVisible();
  await expect(page.locator('#index-panel')).not.toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#book-detail')).not.toBeVisible();
  await expect(page.locator('#index-open')).toBeFocused();
  await page.locator('#reset-filters').click();
  const spine = page.locator('.spine:visible').first();
  await spine.click();
  await page.locator('#detail-close').click();
  await expect(spine).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test('no JavaScript still exposes the full catalog and Goodreads links', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4322/books/');
  await expect(page.locator('.book-list li')).toHaveCount(
    snapshot.books.length,
  );
  await expect(page.locator('.book-list li').first()).toBeVisible();
  await expect(page.locator('.book-list li a')).toHaveCount(
    snapshot.books.length,
  );
  await context.close();
});

test('small screens and reduced motion remain usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of ['/', '/books/', '/writings/']) {
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto('/books/');
  await expect(page.locator('.book-solid').first()).toHaveCSS(
    'transition-duration',
    '0s',
  );
});

test('three shelves page through the full collection and the index finds books in other cases', async ({
  page,
}) => {
  await page.goto('/books/');
  await expect(page.locator('.spine:visible')).toHaveCount(41);
  const first = await page
    .locator('.spine:visible')
    .first()
    .getAttribute('data-book');
  await page.locator('#shelf-next').click();
  await expect(page.locator('#shelf-position')).toHaveText('2 / 3');
  expect(
    await page.locator('.spine:visible').first().getAttribute('data-book'),
  ).not.toBe(first);
  const last = page.locator('#book-index li:visible button').last();
  const id = await last.getAttribute('data-book');
  const title = await last.locator('span').textContent();
  await last.click();
  await expect(page.locator(`.spine[data-book="${id}"]`)).toBeVisible();
  await expect(page.locator('#detail-title')).toHaveText(title!);
  await page.locator('#book-search').fill('The Creative Act');
  await expect(page.locator('#detail-title')).toContainText('The Creative Act');
  await expect(page.locator('.spine:visible').first()).toHaveAttribute(
    'data-book',
    first!,
  );
  await expect(page.locator('.spine:enabled')).toHaveCount(1);
  await expect(page.locator('.spine:enabled')).toHaveAttribute(
    'data-book',
    (await page.locator('#library').getAttribute('data-featured-book'))!,
  );
});
