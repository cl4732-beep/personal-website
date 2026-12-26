import { test, expect } from '@playwright/test';

const pages = [
  '/',
  '/writings/',
  '/books/',
  '/writings/ramp-developing-the-ess-business-model/',
  '/404.html',
];

test('home keeps the approved copy, company destinations and contact links', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Clemente Lacerda',
  );
  await expect(page.getByText('Building AI projects')).toBeVisible();
  await expect(page.getByText('Riza, Vectis and Stark Infra')).toBeVisible();
  const footer = page.locator('#contact');
  await expect(
    footer.getByRole('link', { name: 'Email', exact: true }),
  ).toHaveAttribute('href', 'mailto:clacerda27@gsb.columbia.edu');
  await expect(
    footer.getByRole('link', { name: 'X', exact: true }),
  ).toHaveAttribute('href', 'https://x.com/cnmlml');
  await expect(
    page.getByRole('link', { name: /DJ FleetworX/ }),
  ).toHaveAttribute('href', 'https://djfleetworx.com/');
  const name = page.locator('#name-study');
  await name.focus();
  await page.keyboard.press('Enter');
  await expect(name).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(name).toHaveAttribute('aria-expanded', 'false');
});

test('the Rio drawing goes to a place and back, or stays a picture', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const rio = page.locator('#rio');
  await expect(rio).toHaveAttribute('data-mode', /moving|still/, {
    timeout: 30_000,
  });
  if ((await rio.getAttribute('data-mode')) === 'still') {
    await expect(rio.getByRole('button')).toHaveCount(0);
    await expect(rio.getByRole('img')).toBeVisible();
    return;
  }
  await rio.getByRole('button', { name: 'Take me somewhere' }).click();
  await expect(rio.getByRole('status')).toContainText('Guanabara Bay');
  await rio.getByRole('button', { name: 'Back to the whole bay' }).click();
  await expect(rio.getByRole('status')).toContainText('Rio de Janeiro');
});

test('without WebGL, Rio stays a picture and offers no dead controls', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  const rio = page.locator('#rio');
  await expect(rio).toHaveAttribute('data-mode', 'still');
  await expect(rio.getByRole('button')).toHaveCount(0);
  await expect(rio.getByRole('status')).not.toContainText('Drag');
  await expect(rio.getByRole('img')).toBeVisible();
});

test('city drawings open at full size and return focus on close', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const drawings = page.locator('.places [data-artwork]');
  await expect(drawings).toHaveCount(4);
  for (const drawing of await drawings.all()) {
    await drawing.click();
    await expect(page.locator('#artwork-image')).toBeVisible();
    expect(
      await page
        .locator('#artwork-image')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThanOrEqual(1000);
    await page.keyboard.press('Escape');
    await expect(drawing).toBeFocused();
  }
});

test('a drawing that cannot load says so', async ({ page }) => {
  await page.route('**/artwork/paris.webp', (route) => route.abort());
  await page.goto('/');
  await page.locator('[data-artwork-title="Paris"]').click();
  await expect(page.locator('#artwork-loading')).toContainText(
    'could not load',
  );
  await expect(page.locator('#artwork-image')).toBeHidden();
});

test('drawing zoom works from the buttons and the keyboard', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('[data-artwork-title="New York"]').click();
  await expect(page.locator('#artwork-image')).toBeVisible();
  await page.locator('#artwork-plus').click();
  await expect(page.locator('#artwork-zoom')).toHaveText('1.4×');
  await page.keyboard.press('+');
  await expect(page.locator('#artwork-zoom')).toHaveText('2×');
  await page.locator('#artwork-reset').click();
  await expect(page.locator('#artwork-zoom')).toHaveText('1×');
  await page.locator('#artwork-close').click();
  await expect(page.locator('#artwork-viewer')).not.toBeVisible();
});

test('every page has the menu, one main heading and a working Contact link', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  for (const path of pages.filter((path) => path !== '/writings/')) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const menu = page.getByRole('navigation', { name: 'Main' });
    await expect(menu.getByRole('link')).toHaveText([
      'Writing',
      'Books',
      'Contact',
    ]);
    await menu.getByRole('link', { name: 'Contact' }).click();
    await expect(page.locator('#contact')).toBeInViewport();
  }
});

for (const width of [1440, 820, 390, 320])
  test(`no page scrolls sideways or has a tiny target at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      const app = { '/books/': '#story', '/writings/': '#paper' }[path];
      if (app)
        await expect(page.locator(app)).toHaveAttribute('data-ready', '');
      const found = await page.evaluate(() => ({
        sideways:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
        // Links inside a sentence are exempt, as in WCAG 2.5.8.
        tiny: [
          ...document.querySelectorAll<HTMLElement>(
            'button,input,summary,nav a',
          ),
        ]
          .map((el) => ({ el, box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.width && (box.width < 24 || box.height < 24))
          .map(({ el }) => el.textContent!.trim()),
      }));
      expect(found, path).toEqual({ sideways: false, tiny: [] });
    }
  });

test('sitemap, robots, feed and share images are all reachable', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [
    ...sitemap.matchAll(/<loc>https:\/\/lacerda\.cl(.*?)<\/loc>/g),
  ];
  expect(paths.length).toBeGreaterThanOrEqual(12);
  for (const [, path] of paths)
    expect((await request.get(path)).status(), path).toBe(200);
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'sitemap.xml',
  );
  expect((await request.get('/rss.xml')).status()).toBe(200);
  await page.goto('/writings/paris/');
  const image = await page
    .locator('meta[property="og:image"]')
    .getAttribute('content');
  expect(image).toBe('https://lacerda.cl/og/paris.jpg');
  expect((await request.get(new URL(image!).pathname)).status()).toBe(200);
});
