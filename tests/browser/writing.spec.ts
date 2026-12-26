import { test, expect } from '@playwright/test';

test('the list reaches every essay, and each essay leads onward', async ({
  page,
  request,
}) => {
  await page.goto('/writings/');
  const links = page.locator('#all-essays li a');
  const count = await links.count();
  expect(count).toBeGreaterThanOrEqual(9);
  await expect(page.locator('template[data-essay]')).toHaveCount(count);
  for (const href of await links.evaluateAll((all) =>
    all.map((a) => a.getAttribute('href')!),
  )) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
    const html = await response.text();
    expect(html).toContain('All writing');
    expect(html).toContain('Next in');
  }
});

test('the machine types, and the sheet becomes the whole essay', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/writings/');
  const paper = page.locator('#paper');
  const essay = paper.locator('article');
  await expect(essay.getByRole('heading').first()).toHaveText(
    'Legibility at scale: why hiring is broken',
  );
  // The first letters are struck by the typewriter.
  await expect
    .poll(() => essay.locator('span[aria-hidden]').count(), {
      timeout: 20_000,
    })
    .toBeGreaterThan(3);
  await paper.getByRole('button', { name: 'Read on' }).click();
  await expect(
    essay.getByText('These questions have permeated'),
  ).toBeInViewport({ timeout: 15_000 });
  // Nothing is said twice: the typed opening is not repeated in the text.
  expect((await essay.locator('.tw-b').textContent())!.trim()).toMatch(
    /^These questions/,
  );
  await paper
    .getByRole('navigation', { name: 'Other essays' })
    .getByRole('button', { name: 'Paris' })
    .click();
  await expect(essay.getByRole('heading').first()).toHaveText('Paris');
  await expect(
    essay.getByRole('link', { name: 'Open this essay on its own page' }),
  ).toHaveAttribute('href', '/writings/paris/');
  expect(errors).toEqual([]);
});

test('a visitor can type on a blank sheet and go back with Escape', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/writings/');
  const letters = page.locator('#paper article span[aria-hidden]');
  await expect
    .poll(() => letters.count(), { timeout: 20_000 })
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Try a blank sheet' }).click();
  const input = page.getByRole('textbox', { name: 'Type on the typewriter' });
  await expect(input).toBeFocused();
  await page.keyboard.type('hello');
  await expect(letters).toHaveText(['h', 'e', 'l', 'l', 'o'], {
    timeout: 20_000,
  });
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Try a blank sheet' }),
  ).toBeFocused();
});

test('without JavaScript the list and the essays can still be read', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4322/writings/');
  await expect(page.locator('#paper')).toBeHidden();
  await page.getByRole('link', { name: 'Paris', exact: true }).click();
  await expect(page.locator('.prose')).toContainText('Musée Picasso');
  await context.close();
});

for (const [path, body, width] of [
  ['/writings/legibility-at-scale/', '.prose', 1440],
  ['/writings/', '.tw-b', 1440],
  ['/writings/', '.tw-b', 820],
] as const)
  test(`essay lines on ${path} stay within 75 characters at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const average = await page.locator(`${body} > p`).evaluateAll((all) => {
      const long = all.filter((p) => p.textContent!.length > 300);
      const lines = long.map(
        (p) =>
          p.getBoundingClientRect().height /
          parseFloat(getComputedStyle(p).lineHeight),
      );
      const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
      // The last line of a paragraph is half full on average.
      return (
        sum(long.map((p) => p.textContent!.length)) /
        (sum(lines) - long.length / 2)
      );
    });
    expect(average).toBeGreaterThan(45);
    expect(average).toBeLessThanOrEqual(75);
  });
