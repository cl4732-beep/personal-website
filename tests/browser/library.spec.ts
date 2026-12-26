import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

const snapshot = JSON.parse(
  readFileSync('src/data/books/snapshot.json', 'utf8'),
);
const total = snapshot.books.length;
const rows = (page: Page) => page.locator('#all-books [data-book]:visible');
const ready = (page: Page) =>
  expect(page.locator('#story')).toHaveAttribute('data-mode', /moving|still/, {
    timeout: 30_000,
  });
/** Pictures only: a machine with no graphics card draws the journey too slowly to test the telling. */
const picturesOnly = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

test('a story goes in one stop at a time and names its book only at the end', async ({
  page,
}) => {
  await picturesOnly(page);
  await page.goto('/books/');
  await ready(page);
  const story = page.locator('#story');
  const line = story.locator('[aria-live]');
  await expect(story.getByRole('heading', { level: 1 })).toHaveText(
    'The far future',
  );
  await expect(story).not.toContainText('Hyperion');
  await story.getByRole('button', { name: 'Go in', exact: true }).click();
  await expect(line).toContainText('One of them carries his daughter');
  for (let stop = 2; stop <= 5; stop++) {
    const before = await line.textContent();
    await story.getByRole('button', { name: 'Go on', exact: true }).click();
    await expect(line).not.toHaveText(before!);
    await expect(line).not.toBeEmpty();
  }
  await expect(line).toContainText('Hyperion');
  await expect(
    story.getByRole('link', { name: 'Find the book' }),
  ).toHaveAttribute('href', /goodreads\.com/);
  await story.getByRole('button', { name: /^1212\./ }).click();
  await expect(line).toHaveText('Someone is still awake.');
});

test('the moving story starts with every file it needs', async ({ page }) => {
  test.setTimeout(60_000);
  const missing: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) missing.push(response.url());
  });
  await page.goto('/books/');
  await ready(page);
  const supported = await page.evaluate(
    () => !!document.createElement('canvas').getContext('webgl2'),
  );
  if (supported)
    await expect(page.locator('#story')).toHaveAttribute('data-mode', 'moving');
  expect(missing).toEqual([]);
});

test('every book is listed once, newest year first', async ({ page }) => {
  await page.goto('/books/');
  await expect(rows(page)).toHaveCount(total);
  await expect(page.locator('#all-books-title')).toHaveText(
    `All ${total} books`,
  );
  const years = await page
    .locator('#all-books .dated h3')
    .evaluateAll((all) => all.map((h) => Number(h.textContent)));
  expect(years).toEqual([...years].sort((a, b) => b - a));
});

test('search and filters narrow the list and can be undone', async ({
  page,
}) => {
  await picturesOnly(page);
  await page.goto('/books/');
  await ready(page);
  const search = page.getByRole('searchbox', { name: 'Search' });
  await search.fill('murakami');
  await expect(rows(page)).toHaveCount(
    snapshot.books.filter((b: { author: string }) =>
      b.author.includes('Murakami'),
    ).length,
  );
  await search.fill('chomei');
  await expect(rows(page)).toContainText(['Hojoki']);
  await search.fill('zzz');
  await expect(page.locator('#no-books')).toContainText(
    'No book here matches “zzz”.',
  );
  await page.getByRole('button', { name: `Show all ${total}` }).click();
  await expect(rows(page)).toHaveCount(total);
  await expect(search).toBeFocused();
  const places = page.getByRole('button', { name: 'With a place to visit' });
  await places.click();
  await expect(places).toHaveAttribute('aria-pressed', 'true');
  await expect(rows(page)).toHaveCount(7);
  await places.click();
  await expect(rows(page)).toHaveCount(total);
});

test('a title opens with the keyboard, and its place can be visited', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await picturesOnly(page);
  await page.goto('/books/');
  await ready(page);
  const row = rows(page).filter({ hasText: 'Hojoki' });
  await row.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(row.locator('.blurb')).toBeVisible();
  await expect(row.getByRole('link', { name: /Goodreads/ })).toBeVisible();
  await row.getByRole('button', { name: /Go to 1212/ }).click();
  await expect(
    page.locator('#story').getByRole('heading', { level: 1 }),
  ).toHaveText('1212');
  await expect(page.locator('#story [role="button"]').first()).toBeInViewport();
});

test('without JavaScript every description and link is still there', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4322/books/');
  await expect(rows(page)).toHaveCount(total);
  await expect(page.locator('#book-search')).toBeHidden();
  const row = rows(page).nth(1);
  await row.locator('summary').click();
  await expect(row.locator('.blurb')).toBeVisible();
  await expect(row.locator('.facts a')).toHaveAttribute('href', /goodreads/);
  await context.close();
});
