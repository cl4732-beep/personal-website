import { test, expect, type Locator } from '@playwright/test';

async function joinedFaces(slot: Locator) {
  const errors = await slot.evaluate((root) => {
    const at = (selector: string, x: number, y: number) => {
      const marker = document.createElement('i');
      marker.style.cssText = `position:absolute;left:${x}%;top:${y}%;width:0;height:0;pointer-events:none`;
      root.querySelector(selector)!.append(marker);
      const r = marker.getBoundingClientRect();
      marker.remove();
      return { x: r.x, y: r.y };
    };
    const pairs = [
      [at('.book-spine', 100, 0), at('.book-front', 0, 0)],
      [at('.book-spine', 100, 100), at('.book-front', 0, 100)],
      [at('.book-spine', 0, 0), at('.book-top', 0, 0)],
      [at('.book-front', 100, 0), at('.book-top', 100, 100)],
    ];
    return pairs.map(([a, b]) => Math.hypot(a.x - b.x, a.y - b.y));
  });
  for (const error of errors) expect(error).toBeLessThan(1);
}

test('book surfaces remain joined mid-turn and edge selections stay inside the shelf', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T12:00:01Z'));
  await page.goto('/books/');
  await page.evaluate(() => document.fonts.ready);
  const slots = page.locator(
    '.book-slot[data-desktop-horizontal="false"]:visible',
  );
  const candidates = [slots.first(), slots.nth(5), slots.nth(12), slots.last()];
  for (const slot of candidates) {
    const id = await slot.getAttribute('data-slot');
    const row = page.locator(`#book-index [data-book="${id}"]`);
    await row.hover();
    await page.clock.runFor(155);
    await joinedFaces(slot);
    await row.click();
    await page.clock.runFor(150);
    await joinedFaces(slot);
    await page.clock.runFor(450);
    await joinedFaces(slot);
    await expect(slot).toHaveAttribute('data-pose', '1.0000');
    const room = (await page.locator('.shelf-room').boundingBox())!;
    for (const face of ['.book-spine', '.book-front', '.book-top']) {
      const bounds = (await slot.locator(face).boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(room.x - 1);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(
        room.x + room.width + 1,
      );
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const first = candidates[0],
    id = await first.getAttribute('data-slot');
  await page.locator(`#book-index [data-book="${id}"]`).click();
  await expect(first).toHaveAttribute('data-pose', '1.0000');
  await expect(page.locator('.book-slot.is-moving')).toHaveCount(0);
  await joinedFaces(first);
});
