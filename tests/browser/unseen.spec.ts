import { expect, test } from '@playwright/test';

// Browsers load a page ahead of time while its address is still being typed, and in tabs
// behind the one in front. Nothing can be measured there: every device looks slow.
test('a page loaded out of sight waits until somebody looks', async ({
  page,
}) => {
  test.setTimeout(120_000); // full sharpness, on machines without a graphics card
  await page.setViewportSize({ width: 480, height: 320 });
  await page.route('**/wall.pack', (route) => route.abort());
  await page.addInitScript(() => {
    let hidden = true;
    Object.defineProperty(document, 'hidden', { get: () => hidden });
    Object.assign(window, {
      look: () => {
        hidden = false;
        document.dispatchEvent(new Event('visibilitychange'));
      },
    });
  });
  await page.goto('/');
  const three = await page.evaluate(() =>
    document.documentElement.classList.contains('three'),
  );
  test.skip(!three, 'This browser has no 3D: the plain page is there at once.');
  // longer than the three seconds after which the introduction appears by itself
  await page.waitForTimeout(4500);
  await expect(page.locator('html')).toHaveClass(/unseen/);
  await expect(page.locator('#main')).toBeHidden();
  await expect(page.locator('html')).not.toHaveClass(/ready/);
  await page.evaluate(() => (window as unknown as { look(): void }).look());
  await expect(page.locator('html')).not.toHaveClass(/unseen/);
  await expect(page.locator('html')).toHaveClass(/ready/, { timeout: 60_000 });
});
