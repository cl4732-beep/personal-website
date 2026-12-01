import { test, expect } from '@playwright/test';

for (const path of ['/writings/', '/books/']) {
  test(`drawings on ${path} stay clickable above the page layout`, async ({
    page,
  }) => {
    // A cold CI WebKit renderer can spend ~8s producing the two stable frames
    // required before a real click. Keep hit-testing and bounded actions,
    // while allowing time to open all six full-resolution drawings.
    test.setTimeout(60_000);
    await page.goto(path);
    for (const drawing of await page.locator('[data-artwork]').all()) {
      if (!(await drawing.isVisible())) continue;
      await drawing.click({ timeout: 15_000 });
      await expect(
        page.locator(
          (await drawing.getAttribute('data-artwork-type')) === 'typewriter'
            ? '#artwork-animation'
            : '#artwork-image',
        ),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawing).toBeFocused();
    }
  });
}

test('every home drawing opens at full resolution and restores focus on close', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'X', exact: true }),
  ).toHaveAttribute('href', 'https://x.com/cnmlml');
  const drawings = page.locator('.city-margins [data-artwork]');
  await expect(drawings).toHaveCount(5);
  for (const drawing of await drawings.all()) {
    await drawing.click();
    await expect(page.locator('#artwork-viewer')).toBeVisible();
    await expect(page.locator('#artwork-image')).toBeVisible();
    expect(
      await page
        .locator('#artwork-image')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThanOrEqual(1000);
    await expect(page.locator('#artwork-title')).toHaveText(
      (await drawing.getAttribute('data-artwork-title')) || '',
    );
    await page.keyboard.press('Escape');
    await expect(drawing).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  }
});

test('drawing zoom, pan, fit, and keyboard controls work without moving the page', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('[data-artwork-title="New York"]').click();
  await expect(page.locator('#artwork-image')).toBeVisible();
  await page.locator('#artwork-plus').click();
  await expect(page.locator('#artwork-zoom')).toHaveText('1.4×');
  await page.keyboard.press('+');
  await expect(page.locator('#artwork-zoom')).toHaveText('2×');
  const stage = page.locator('#artwork-stage'),
    box = (await stage.boundingBox())!;
  const before = await page.locator('#artwork-image').getAttribute('style');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 70,
    box.y + box.height / 2 + 40,
    { steps: 5 },
  );
  await page.mouse.up();
  expect(await page.locator('#artwork-image').getAttribute('style')).not.toBe(
    before,
  );
  await page.locator('#artwork-reset').click();
  await expect(page.locator('#artwork-zoom')).toHaveText('1×');
  await expect(page.locator('#artwork-minus')).toBeDisabled();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -350);
  await expect(page.locator('#artwork-zoom')).not.toHaveText('1×');
  await page.keyboard.press('0');
  await expect(page.locator('#artwork-zoom')).toHaveText('1×');
  await page.locator('#artwork-close').click();
  await expect(page.locator('#artwork-viewer')).not.toBeVisible();
});

test('phone pinch zoom and close controls work with all cities reachable', async ({
  browser,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Touch injection uses the Chromium CDP API.',
  );
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4322/');
  await page.locator('[data-artwork-title="New York"]').tap();
  await expect(page.locator('#artwork-image')).toBeVisible();
  const stage = (await page.locator('#artwork-stage').boundingBox())!;
  const cx = stage.x + stage.width / 2,
    cy = stage.y + stage.height / 2;
  const session = await context.newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x: cx - 35, y: cy, id: 1 },
      { x: cx + 35, y: cy, id: 2 },
    ],
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { x: cx - 85, y: cy, id: 1 },
      { x: cx + 85, y: cy, id: 2 },
    ],
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect(page.locator('#artwork-zoom')).not.toHaveText('1×');
  await page.locator('#artwork-reset').tap();
  await expect(page.locator('#artwork-zoom')).toHaveText('1×');
  await page.locator('#artwork-close').tap();
  await expect(page.locator('[data-artwork-title="New York"]')).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await context.close();
});

test('drawing failures offer a readable recovery and no-JavaScript links remain usable', async ({
  page,
  browser,
}) => {
  await page.route('**/artwork/rio.webp', (route) => route.abort());
  await page.goto('/');
  await page.locator('[data-artwork-title="Rio de Janeiro"]').click();
  await expect(page.locator('#artwork-loading')).toContainText(
    'could not load',
  );
  await expect(page.locator('#artwork-original')).toHaveAttribute(
    'href',
    /\/artwork\/rio.webp$/,
  );
  await page.keyboard.press('Escape');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const fallback = await context.newPage();
  await fallback.goto('http://127.0.0.1:4322/');
  const href = await fallback
    .locator('[data-artwork-title="Paris"]')
    .getAttribute('href');
  const response = await fallback.request.get('http://127.0.0.1:4322' + href);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/webp');
  // The standalone drawing must decode as XML, not merely return HTTP 200.
  expect(
    await page.evaluate(async () => {
      const drawing = new Image();
      drawing.src = '/artwork/first-draft.svg';
      await drawing.decode();
      return drawing.naturalWidth;
    }),
  ).toBe(1254);
  await context.close();
});
