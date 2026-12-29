import { test, expect } from '@playwright/test';
import { openRoom, withoutWebGL } from './helpers';

test.setTimeout(90_000);

test('a record plays its essay, and each essay leads onward', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/writings/')), 'No 3D in this browser');
  await expect(page.locator('#records li')).toHaveCount(9);
  await page.locator('#records a', { hasText: 'Holding two ideas' }).click();
  await expect(page.locator('#sheet h1')).toHaveText(/Holding two ideas/);
  await expect(page.locator('#sheet')).toBeFocused();
  const next = page.locator('.next');
  const name = (await next.locator('b').textContent())!;
  await next.click();
  await expect(page.locator('#sheet h1')).toHaveText(name);
  await expect
    .poll(() => page.locator('#sheet').evaluate((el) => el.scrollTop))
    .toBe(0);
  await page.locator('#back').click();
  await expect(page.locator('#records')).toBeVisible();
});

test('going back to an essay returns to the same line', async ({ page }) => {
  test.skip(
    !(await openRoom(page, '/writings/paris/')),
    'No 3D in this browser',
  );
  const sheet = page.locator('#sheet');
  await sheet.evaluate((el) => el.scrollTo(0, 700));
  await page.locator('#back').click();
  await expect(page.locator('#records')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#sheet h1')).toHaveText('Paris');
  await expect.poll(() => sheet.evaluate((el) => el.scrollTop)).toBe(700);
});

test('an unlisted essay keeps its address and stays off the wall', async ({
  page,
}) => {
  await openRoom(page, '/writings/hello-world/');
  await expect(page.locator('#sheet h1')).toBeVisible();
  await withoutWebGL(page);
  await page.goto('/writings/');
  await expect(page.locator('a[href*="hello-world"]')).toHaveCount(0);
});

test('without JavaScript the list and the essays can still be read', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/writings/');
  await page.getByRole('link', { name: /Paris/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paris');
  await expect(page.locator('.prose')).toBeVisible();
  await page.getByRole('link', { name: 'All essays' }).click();
  await expect(page.locator('#records li')).toHaveCount(9);
  await context.close();
});

for (const [width, plain] of [
  [1440, false],
  [1440, true],
  [390, false],
] as const)
  test(`essay lines stay within 75 characters at ${width}px${plain ? ', without 3D' : ''}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    if (plain) await withoutWebGL(page);
    await openRoom(page, '/writings/paris/');
    await page.evaluate(() => document.fonts.ready);
    const longest = await page.evaluate(() => {
      let most = 0;
      for (const p of document.querySelectorAll('.prose > p')) {
        const text = document.createTreeWalker(p, NodeFilter.SHOW_TEXT),
          range = document.createRange();
        let top = -1,
          count = 0;
        while (text.nextNode()) {
          const node = text.currentNode;
          for (let i = 0; i < node.textContent!.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const box = range.getBoundingClientRect();
            if (!box.width) continue;
            if (Math.abs(box.top - top) > 8) {
              top = box.top;
              count = 0;
            }
            most = Math.max(most, ++count);
          }
        }
      }
      return most;
    });
    expect(longest).toBeLessThanOrEqual(75);
  });
