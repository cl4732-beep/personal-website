import { test, expect } from '@playwright/test';

test('continuous movement previews within 100ms, without re-triggering or touching inert books', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T12:00:01Z'));
  await page.goto('/books/');
  await page.evaluate(() => document.fonts.ready);
  const row = page
    .locator('#book-index button')
    .filter({ hasText: 'Ways of Seeing' });
  const id = await row.getAttribute('data-book');
  const box = (await row.boundingBox())!;
  await page.evaluate(() => {
    const audit = { inertWrites: 0, changes: 0 };
    (window as any).responseAudit = audit;
    for (const t of document.querySelectorAll<HTMLTemplateElement>(
      '[data-volume-template]',
    ))
      new MutationObserver(
        (records) => (audit.inertWrites += records.length),
      ).observe(t.content, { attributes: true, subtree: true });
    new MutationObserver(
      (records) => (audit.changes += records.length),
    ).observe(document.querySelector('#library')!, {
      attributes: true,
      attributeFilter: ['data-active-book'],
    });
  });
  for (let i = 0; i < 10; i++) {
    await page.mouse.move(box.x + 20 + (i % 2) * 35, box.y + 20);
    await page.clock.runFor(10);
  }
  await expect(page.locator('#library')).toHaveAttribute(
    'data-active-book',
    id!,
  );
  await expect(page.locator('#detail-title')).toHaveText('Ways of Seeing');
  for (let i = 0; i < 10; i++) {
    await page.mouse.move(box.x + 20 + (i % 2) * 35, box.y + 20);
    await page.clock.runFor(20);
  }
  expect(await page.evaluate(() => (window as any).responseAudit)).toEqual({
    inertWrites: 0,
    changes: 1,
  });
  expect(await page.locator('.book-slot').count()).toBe(
    await page.locator('.book-slot:visible').count(),
  );
  await row.click();
  const other = page
    .locator('#book-index button')
    .filter({ hasText: 'Hyperion' });
  const next = (await other.boundingBox())!;
  await page.mouse.move(next.x + 25, next.y + 20);
  await page.clock.runFor(30);
  await page.mouse.move(750, 100);
  await page.clock.runFor(100);
  await expect(page.locator('#detail-title')).toHaveText('Ways of Seeing');
});
