import { test, expect } from '@playwright/test';

test('index hover previews the physical book and card, click pins it, and departure restores the pin', async ({
  page,
}) => {
  await page.goto('/books/');
  const initial = await page
    .locator('#library')
    .getAttribute('data-pinned-book');
  const row = page
    .locator('#book-index button')
    .filter({ hasText: 'Ways of Seeing' });
  const id = (await row.getAttribute('data-book'))!;
  const book = page.locator(`.book-slot[data-slot="${id}"]`);
  const before = await book
    .locator('.book-solid')
    .evaluate((node) => getComputedStyle(node).transform);
  await row.hover();
  await expect(book).toHaveClass(/is-preview/);
  await expect(page.locator('#detail-title')).toHaveText('Ways of Seeing');
  await expect(row).toHaveAttribute('aria-pressed', 'false');
  await expect
    .poll(() =>
      book
        .locator('.book-solid')
        .evaluate((node) => getComputedStyle(node).transform),
    )
    .not.toBe(before);
  await expect(page.locator('.book-connection path')).toHaveAttribute(
    'd',
    /^M.+C/,
  );
  await row.click();
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  const other = page
    .locator('#book-index button')
    .filter({ hasText: 'Hyperion' });
  await other.hover();
  await expect(page.locator('#detail-title')).toHaveText('Hyperion');
  await page.mouse.move(750, 100);
  await expect(page.locator('#detail-title')).toHaveText('Ways of Seeing');
  expect(
    await page.locator('#library').getAttribute('data-pinned-book'),
  ).not.toBe(initial);
  await expect(book).toHaveClass(/is-active/);
  await expect
    .poll(async () => (await book.locator('.book-front').boundingBox())!.width)
    .toBeGreaterThan(45);
});

test('keyboard previews, reciprocal shelf hover, current-case index and global search remain connected', async ({
  page,
}) => {
  await page.goto('/books/');
  const id = await page
    .locator('#book-index li:visible button')
    .nth(6)
    .getAttribute('data-book');
  const spine = page.locator(`.spine[data-book="${id}"]`),
    row = page.locator(`#book-index [data-book="${id}"]`);
  await spine.hover();
  await expect(row).toHaveClass(/is-active/);
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#detail-title')).toBeFocused();
  await page.locator('#shelf-next').click();
  const shelfIds = await page
    .locator('.spine:visible')
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-book')),
    );
  expect(
    await page
      .locator('#book-index li:visible')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-index-item')),
      ),
  ).toEqual(shelfIds);
  const outside = await page
    .locator('#scene-data')
    .evaluate((node) => JSON.parse(node.textContent!).at(-1).id);
  const title = await page
    .locator('#library-data')
    .evaluate(
      (node, id) =>
        JSON.parse(node.textContent!).find((b: { id: string }) => b.id === id)
          .name,
      outside,
    );
  await page.locator('#book-search').fill(title);
  await expect(page.locator(`.spine[data-book="${outside}"]`)).toBeVisible();
  await expect(
    page.locator(`#book-index li[data-index-item="${outside}"]`),
  ).toBeVisible();
  await page.locator('#reset-filters').click();
  await page
    .locator('#book-index button')
    .filter({ hasText: 'Hyperion' })
    .focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail-title')).toContainText('The Creative Act');
});

test('stacks pull forward, filters keep positions, and rapid previews settle on the last title', async ({
  page,
}) => {
  await page.goto('/books/');
  const stack = page
    .locator('[data-desktop-horizontal="true"]:visible')
    .first();
  const id = await stack.getAttribute('data-slot');
  const row = page.locator(`#book-index [data-book="${id}"]`);
  await row.hover();
  await row.click();
  await expect(stack).toHaveClass(/is-active/);
  await expect(page.locator('#detail-title')).toContainText(
    'Jonathan Livingston Seagull',
  );
  const bounds = await stack.boundingBox();
  await page.locator('#subjects-open').click();
  await page.locator('[data-subject="business"]').click();
  expect(await stack.boundingBox()).toEqual(bounds);
  await page.locator('#reset-filters').click();
  const first = page
    .locator('#book-index button')
    .filter({ hasText: 'Ways of Seeing' });
  const second = page
    .locator('#book-index button')
    .filter({ hasText: 'Hyperion' });
  await first.hover();
  await second.hover();
  await expect(page.locator('#detail-title')).toHaveText('Hyperion');
  await expect(page.locator('.book-slot.is-active')).toHaveCount(1);
});
