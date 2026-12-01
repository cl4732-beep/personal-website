import { test, expect, type Page } from '@playwright/test';

const frame = (page: Page) =>
  page.locator('#book-detail').evaluate((card) => {
    const outer = card.getBoundingClientRect();
    const label = card.querySelector('.card-label')!.getBoundingClientRect();
    const link = card
      .querySelector('#detail-goodreads')!
      .getBoundingClientRect();
    return {
      width: outer.width,
      height: outer.height,
      labelY: label.top - outer.top,
      linkY: link.top - outer.top,
    };
  });

const longestBook = (page: Page) =>
  page.locator('#library-data').evaluate((node) => {
    const books = JSON.parse(node.textContent!);
    return books.sort(
      (a: any, b: any) =>
        b.name.length * 3 +
        b.blurb.length -
        (a.name.length * 3 + a.blurb.length),
    )[0] as { id: string; name: string; author: string; blurb: string };
  });

test('paper and anchors stay fixed while full book details scroll and reset only on a changed title', async ({
  page,
}) => {
  await page.goto('/books/');
  await page.evaluate(() => document.fonts.ready);
  const original = await frame(page);
  const book = await longestBook(page);
  await page.locator('#book-search').fill(book.name);
  await expect(page.locator('#detail-title')).toHaveText(book.name);
  await expect(page.locator('#detail-author')).toHaveText(book.author);
  await expect(page.locator('#detail-blurb')).toHaveText(book.blurb);
  expect(await frame(page)).toEqual(original);

  const scroll = page.locator('#detail-scroll');
  await scroll.focus();
  await page.keyboard.press('End');
  await expect
    .poll(() => scroll.evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0);
  await expect
    .poll(() =>
      scroll.evaluate(
        (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
      ),
    )
    .toBeLessThanOrEqual(1);
  const position = await scroll.evaluate((node) => node.scrollTop);
  await page.locator(`#book-index [data-book="${book.id}"]`).hover();
  expect(await scroll.evaluate((node) => node.scrollTop)).toBe(position);
  expect(await frame(page)).toEqual(original);
  await expect(page.locator('#detail-goodreads')).toBeInViewport();

  await page.locator('#reset-filters').click();
  await expect(page.locator('#detail-title')).toContainText('The Creative Act');
  expect(await scroll.evaluate((node) => node.scrollTop)).toBe(0);
  expect(await frame(page)).toEqual(original);
});

test('phone card keeps its controls visible, full text reachable and focus recoverable with reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/books/');
  const book = await longestBook(page);
  await page.locator('#index-open').click();
  await page.locator('#mobile-book-search').fill(book.name);
  await page.locator(`#book-index [data-book="${book.id}"]`).click();
  await expect(page.locator('#detail-title')).toHaveText(book.name);
  await expect(page.locator('#detail-blurb')).toHaveText(book.blurb);
  await expect(page.locator('#detail-close')).toBeFocused();
  await expect(page.locator('#detail-close')).toBeInViewport();
  await expect(page.locator('#detail-goodreads')).toBeInViewport();
  const original = await frame(page);
  const scroll = page.locator('#detail-scroll');
  await scroll.focus();
  await page.keyboard.press('End');
  await expect
    .poll(() => scroll.evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0);
  expect(await frame(page)).toEqual(original);
  expect(await scroll.evaluate((node) => node.getAnimations().length)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#book-detail')).not.toBeVisible();
  await expect(page.locator('#index-open')).toBeFocused();
});
