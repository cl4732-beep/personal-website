import { test, expect } from '@playwright/test';

for (const [width, count, pages] of [
  [1440, 25, 5],
  [390, 12, 11],
]) {
  test(`shelves are present before JavaScript and material downloads at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/_astro/*.js', async (route) => {
      await held;
      await route.continue();
    });
    await page.route('**/artwork/*-display.webp', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/books/', { waitUntil: 'commit' });
    await expect(page.locator('.spine:visible')).toHaveCount(count);
    await expect(page.locator('#library')).not.toHaveClass(/enhanced/);
    await expect(page.locator('#year-filter')).toBeDisabled();
    await expect(page.locator('#binding-preview')).toHaveAttribute(
      'href',
      /^data:image\/webp;base64,/,
    );
    await expect(
      page.locator('.spine:visible .upright-binding .binding-art use'),
    ).toHaveCount(count);
    if (width > 1100) {
      await expect(page.locator('#book-detail')).toBeVisible();
      await expect(page.locator('#detail-title')).toContainText(
        'The Creative Act',
      );
    } else {
      await expect(page.locator('#book-detail')).not.toBeVisible();
      await expect(page.locator('#index-panel')).not.toBeVisible();
    }
    await page.evaluate(() =>
      Promise.all([
        document.fonts.load('20px "EB Garamond"'),
        document.fonts.load('italic 20px "EB Garamond"'),
      ]),
    );
    const before = await page.locator('.shelf-room').boundingBox();
    const titles = await page
      .locator('.spine:visible')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-book')),
      );
    release();
    await expect(page.locator('#library')).toHaveClass(/enhanced/);
    await expect(page.locator('#year-filter')).toBeEnabled();
    // Wait for the actual materials; Firefox can keep a routed preload in
    // its network-idle bookkeeping after the resource has finished loading.
    await page.evaluate(async () => {
      await Promise.all(
        ['bindings', 'covers', 'shelf', 'library-card'].map(
          async (material) => {
            const image = new Image();
            image.src = `/artwork/${material}-display.webp`;
            await image.decode();
          },
        ),
      );
    });
    expect(await page.locator('.shelf-room').boundingBox()).toEqual(before);
    expect(
      await page
        .locator('.spine:visible')
        .evaluateAll((nodes) =>
          nodes.map((node) => node.getAttribute('data-book')),
        ),
    ).toEqual(titles);
    await page.locator('.spine:visible').first().click();
    await expect(page.locator('#book-detail')).toBeVisible();
    await page.locator('#detail-close').click();
    await page.locator('#shelf-next').click();
    await expect(page.locator('#shelf-position')).toHaveText(`2 / ${pages}`);
  });
}

test('typewriter couples keys and ink, finishes once, and replays in the zoom viewer', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-01T12:00:01Z'));
  await page.goto('/writings/');
  const scene = page.locator('[data-writing-illustration] [data-typewriter]');
  const replay = page.locator('[data-draft-replay]');
  await expect(scene).toHaveAttribute('data-animation', 'playing');
  await page.clock.runFor(6500);
  await expect(scene).toHaveAttribute('data-animation', 'finished');
  await replay.click();
  await page.clock.runFor(300);
  await expect(scene).toHaveAttribute('data-key', 'a');
  await expect(scene.locator('[data-key="a"]')).toHaveAttribute(
    'data-pressed',
    'true',
  );
  await expect(scene.locator('[data-glyph="0"]')).toHaveAttribute(
    'opacity',
    '1',
  );
  await expect(scene.locator('[data-glyph="1"]')).toHaveAttribute(
    'opacity',
    '0',
  );
  expect(
    await scene
      .locator('[data-key="a"] [data-key-cap]')
      .getAttribute('transform'),
  ).not.toBe('translate(0 0)');
  await page.clock.runFor(120);
  await expect(scene).toHaveAttribute('data-key', ' ');
  await expect(scene.locator('[data-key=" "]')).toHaveAttribute(
    'data-pressed',
    'true',
  );
  await expect(scene.locator('[data-typebar]')).toHaveAttribute('opacity', '0');
  await expect(replay).toBeDisabled();
  await page.locator('[data-artwork-type="typewriter"]').click();
  await expect(page.locator('#artwork-animation')).toBeVisible();
  const paused = await scene.getAttribute('data-time');
  await page.locator('#artwork-replay').click();
  await page.clock.runFor(300);
  await expect(
    page.locator('#artwork-animation .typewriter-key[data-key="a"]'),
  ).toHaveAttribute('data-pressed', 'true');
  expect(await scene.getAttribute('data-time')).toBe(paused);
  await page.locator('#artwork-plus').click();
  await expect(page.locator('#artwork-zoom')).toHaveText('1.4×');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-artwork-type="typewriter"]')).toBeFocused();
  await page.clock.runFor(6000);
  await expect(replay).toBeEnabled();
});

test('illustrations are unique to each section and reduced motion retains finished art', async ({
  page,
}) => {
  const titles: string[] = [];
  for (const path of ['/', '/writings/', '/books/']) {
    await page.goto(path);
    const current = await page
      .locator('[data-artwork]')
      .evaluateAll((links) => [
        ...new Set(
          links.map((link) => link.getAttribute('data-artwork-title')!),
        ),
      ]);
    expect(current.every((title) => !titles.includes(title))).toBe(true);
    titles.push(...current);
  }
  await page.goto('/writings/paris/');
  await expect(page.locator('[data-artwork]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/writings/');
  await expect(page.locator('[data-draft-replay]')).toBeHidden();
  await expect(page.locator('[data-typewriter]')).toHaveAttribute(
    'data-animation',
    'finished',
  );
  await page.locator('[data-artwork-type="typewriter"]').click();
  await expect(page.locator('#artwork-animation')).toBeVisible();
  await expect(page.locator('#artwork-replay')).toBeHidden();
});

test('failed textures leave usable material previews', async ({ page }) => {
  await page.route('**/artwork/*-display.webp', (route) => route.abort());
  await page.goto('/books/');
  await expect(page.locator('.spine:visible')).toHaveCount(25);
  await expect(
    page.locator('.spine:visible .binding-art image').first(),
  ).toHaveAttribute('opacity', '0');
  await page
    .locator('#book-index button')
    .filter({ hasText: 'The Creative Act' })
    .click();
  await expect(page.locator('#detail-title')).toContainText('The Creative Act');
});
