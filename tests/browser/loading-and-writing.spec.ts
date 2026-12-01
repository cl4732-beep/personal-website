import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
  test(`shelves are present before JavaScript or material downloads at ${width}px`, async ({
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
    await expect(page.locator('.spine:visible')).toHaveCount(23);
    await expect(page.locator('#library')).not.toHaveClass(/enhanced/);
    await expect(page.locator('#library-controls')).toBeVisible();
    await expect(page.locator('#year-filter')).toBeDisabled();
    await expect(page.locator('#binding-preview')).toHaveAttribute(
      'href',
      /^data:image\/webp;base64,/,
    );
    await expect(page.locator('#shelf-preview')).toHaveAttribute(
      'href',
      /^data:image\/webp;base64,/,
    );
    await expect(
      page.locator('.shelves:not([hidden]) .binding-art use'),
    ).toHaveCount(23);
    if (width > 1100) {
      await expect(page.locator('#book-detail')).toBeVisible();
      await expect(page.locator('#detail-title')).toContainText(
        'The Creative Act',
      );
      await expect(page.locator('#detail-blurb')).not.toBeEmpty();
      await expect(page.locator('#index-panel')).toBeVisible();
    } else {
      await expect(page.locator('#book-detail')).not.toBeVisible();
      await expect(page.locator('#index-panel')).not.toBeVisible();
    }
    await page.evaluate(() => document.fonts.ready);
    const shelf = page.locator('.shelves:not([hidden])');
    const before = await shelf.boundingBox();
    const titleBefore = await page.locator('#detail-title').textContent();
    release();
    await expect(page.locator('#library')).toHaveClass(/enhanced/);
    await expect(page.locator('#year-filter')).toBeEnabled();
    await page.waitForLoadState('networkidle');
    expect(await shelf.boundingBox()).toEqual(before);
    expect(await page.locator('#detail-title').textContent()).toBe(titleBefore);
    await page.locator('.spine:visible').first().click();
    await expect(page.locator('#book-detail')).toBeVisible();
    await page.locator('#detail-close').click();
    await page.locator('#shelf-next').click();
    await expect(page.locator('#shelf-position')).toHaveText('2 / 6');
  });
}

test('Writing has its own finite typing animation, replay, and expandable drawing', async ({
  page,
}) => {
  await page.goto('/writings/');
  const scene = page.locator('[data-writing-illustration]');
  const replay = page.getByRole('button', {
    name: 'Replay the typing animation',
  });
  await expect(scene).toHaveAttribute('data-animation', 'playing');
  await expect(scene.locator('.ink-reveal').first()).toHaveCSS(
    'animation-name',
    'type-line',
  );
  await expect(scene).toHaveAttribute('data-animation', 'finished', {
    timeout: 7000,
  });
  await expect(replay).toBeEnabled();
  await replay.click();
  await expect(scene).toHaveAttribute('data-animation', 'playing');
  await expect(replay).toBeDisabled();
  await page.locator('[data-artwork-title="A first draft"]').click();
  await expect(page.locator('#artwork-image')).toBeVisible();
  await page.locator('#artwork-plus').click();
  await expect(page.locator('#artwork-zoom')).toHaveText('1.4×');
  await page.keyboard.press('Escape');
  await expect(
    page.locator('[data-artwork-title="A first draft"]'),
  ).toBeFocused();
});

test('illustrations are unique to each section and motion preferences stop typing', async ({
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
  await expect(page.locator('.ink-reveal').first()).toHaveCSS(
    'animation-name',
    'none',
  );
  await expect(page.locator('[data-draft-replay]')).toBeHidden();
  await expect(page.locator('[data-writing-illustration]')).not.toHaveClass(
    /is-writing/,
  );
  await page.locator('[data-artwork-title="A first draft"]').click();
  await expect(page.locator('#artwork-image')).toBeVisible();
});

test('failed material downloads retain the illustrated previews', async ({
  page,
}) => {
  await page.route('**/artwork/*-display.webp', (route) => route.abort());
  await page.goto('/books/');
  await expect(page.locator('.spine:visible')).toHaveCount(23);
  await expect(
    page.locator('.spine:visible .binding-art image').first(),
  ).toHaveAttribute('opacity', '0');
  await expect(
    page.locator('.shelves:not([hidden]) .binding-art use'),
  ).toHaveCount(23);
  await page.locator('.spine:visible').first().click();
  await expect(page.locator('#detail-title')).toContainText('The Creative Act');
});
