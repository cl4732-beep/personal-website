import { test, expect, type Page } from '@playwright/test';
import { openRoom, settled, withoutWebGL } from './helpers';

test.setTimeout(90_000);
const pages = [
  '/',
  '/writings/',
  '/writings/paris/',
  '/books/',
  '/about/',
  '/404.html',
];

test('the labels in the room lead in, and one button leads back out', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 960, height: 600 });
  test.skip(!(await openRoom(page, '/', true)), 'No 3D in this browser');
  const back = page.locator('#back');
  await expect(back).toBeHidden();
  for (const [label, path, heading] of [
    ['Writing', '/writings/', /essays/],
    ['Books', '/books/', /.+/],
    ['About me', '/about/', /About me/],
  ] as const) {
    // The labels drift gently with the room, so they are never perfectly still.
    await page.locator('#signs a', { hasText: label }).click({ force: true });
    await expect(page).toHaveURL(new RegExp(`${path}(#.*)?$`));
    await expect(page.locator('main h1')).toHaveText(heading);
    await expect(back).toHaveText('Whole room');
    await back.click();
    await expect(page.locator('#signs a').first()).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle('Clemente Lacerda');
  }
});

test('browser back and forward, and Escape, move one step', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/')), 'No 3D in this browser');
  await page.locator('#signs a', { hasText: 'Writing' }).click();
  await page.locator('#records a', { hasText: 'Paris' }).click();
  await expect(page.locator('#sheet h1')).toHaveText('Paris');
  await page.goBack();
  await expect(page.locator('#records')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#sheet h1')).toHaveText('Paris');
  await expect(page).toHaveTitle('Paris');
  await page.keyboard.press('Escape');
  await expect(page.locator('#records')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#signs a').first()).toBeVisible();
});

test('the train stops at five places and Paris leads to its essay', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/about/')), 'No 3D in this browser');
  await expect(page.locator('#stops [data-stop]')).toHaveCount(5);
  const singapore = page
    .locator('#stops')
    .getByRole('button', { name: 'Singapore' });
  await singapore.click();
  await expect(singapore).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-row][data-on] button')).toHaveText(
    'Singapore',
  );
  await expect(page.getByRole('link', { name: /Email/ })).toHaveAttribute(
    'href',
    'mailto:clacerda27@gsb.columbia.edu',
  );
  await expect(page.getByRole('link', { name: /FleetworX/ })).toHaveAttribute(
    'href',
    'https://djfleetworx.com/',
  );
  await page.getByRole('link', { name: 'A week that became an essay' }).click();
  await expect(page.locator('#sheet h1')).toHaveText('Paris');
});

test('a city in the list changes the view, wherever its row is clicked', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/about/')), 'No 3D in this browser');
  const on = page.locator('[data-row][data-on] button');
  await expect(on).toHaveText('Rio de Janeiro');
  await page.locator('[data-row="3"] button').click();
  await expect(on).toHaveText('New York');
  await expect(page.locator('#stops [aria-pressed="true"]')).toHaveText(
    'New York',
  );
  await page.locator('[data-row="1"] span').click();
  await expect(on).toHaveText('São Paulo');
  await page.locator('[data-row="4"] button').press('Enter');
  await expect(on).toHaveText('Paris');
  expect(new URL(page.url()).pathname).toBe('/about/');
});

test('the opening builds nothing once it is moving', async ({ page }) => {
  await page.addInitScript(() => {
    const gl = window.WebGL2RenderingContext?.prototype;
    if (!gl) return;
    const link = gl.linkProgram;
    gl.linkProgram = function (program) {
      // @ts-expect-error the page's own handle on the room
      if (window.__room?.room.flying)
        document.documentElement.dataset.late = 'yes';
      return link.call(this, program);
    };
  });
  await page.goto('/?scale=0.12');
  test.skip(!(await settled(page)), 'No 3D in this browser');
  await expect(page.locator('#signs a').first()).toBeVisible();
  await page.waitForFunction(
    // @ts-expect-error the page's own handle on the room
    () => window.__room && !window.__room.room.flying,
    undefined,
    { timeout: 30_000 },
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-late', 'yes');
});

test('the camera of the opening has no jolts in it', async ({ page }) => {
  // The page's clock is turned by hand, so that a slow machine measures the same path.
  await page.addInitScript(() => {
    const now = performance.now.bind(performance),
      frame = requestAnimationFrame.bind(window),
      add = DOMTokenList.prototype.add;
    let held = false,
      t = 0,
      queue: FrameRequestCallback[] = [];
    performance.now = () => (held ? t : now());
    window.requestAnimationFrame = (f) =>
      held ? queue.push(f) : frame((n) => (held ? queue.push(f) : f(n)));
    DOMTokenList.prototype.add = function (...names) {
      if (names[0] == 'ready' && !held) {
        t = now();
        held = true;
      }
      return add.apply(this, names);
    };
    Object.assign(window, {
      step(ms: number) {
        t += ms;
        const due = queue;
        queue = [];
        due.forEach((f) => f(t));
      },
      // the frames asked for before the clock stopped have to come in first
      due: () => queue.length,
    });
  });
  await page.goto('/?scale=0.1');
  test.skip(!(await settled(page)), 'No 3D in this browser');
  await page.waitForFunction(
    // @ts-expect-error the hands of the clock
    () => '__room' in window && window.due() > 0,
    undefined,
    { polling: 60 },
  );
  const jolt = await page.evaluate(() => {
    // @ts-expect-error the page's own handle on the room
    const { room } = window.__room,
      places: [number, number, number][] = [];
    // @ts-expect-error the hands of the clock
    const step = window.step;
    let eye: any;
    room.R.render = (_: unknown, camera: any) => {
      if (camera.isPerspectiveCamera) eye ??= camera;
    };
    for (let i = 0; i < 400 && (room.flying || i < 5); i++) {
      step(1000 / 60);
      if (!eye) continue;
      const { x, y, z } = eye.position;
      // what the wall seems to do depends on how close we are
      places.push([x, y, z]);
    }
    const speed = places
      .slice(1)
      .map((p, i) => p.map((v, k) => (v - places[i][k]) / Math.max(0.5, p[2])));
    return {
      pictures: places.length,
      worst: Math.max(
        ...speed
          .slice(1)
          .map((v, i) => Math.hypot(...v.map((c, k) => c - speed[i][k]))),
      ),
    };
  });
  expect(jolt.pictures).toBeGreaterThan(200);
  // of the distance to the wall, from one picture to the next
  expect(jolt.worst).toBeLessThan(0.002);
});

test('the introduction stands out from the tiles it is written on', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/')), 'No 3D in this browser');
  const contrast = await page.evaluate(() => {
    const light = (color: string) => {
        const [r, g, b] = color
          .match(/[\d.]+/g)!
          .map((v) => +v / 255)
          .map((v) =>
            v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
          );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      },
      root = getComputedStyle(document.documentElement),
      words = light(
        getComputedStyle(document.querySelector('#hello p')!).color,
      ),
      tiles = light(root.getPropertyValue('--tile-face'));
    return (Math.max(words, tiles) + 0.05) / (Math.min(words, tiles) + 0.05);
  });
  expect(contrast).toBeGreaterThan(4.5);
});

test('the introduction can be read at every hour', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await openRoom(page, '/')), 'No 3D in this browser');
  const words = page.locator('#hello p'),
    light = page.getByRole('slider', { name: /Light/ });
  // Around the switch from blue to white, and at both ends of the evening.
  for (const hour of ['450', '520', '540', '1000']) {
    await light.fill(hour);
    await page.waitForTimeout(1500);
    const color = await words.evaluate((p) => getComputedStyle(p).color),
      clip = (await words.boundingBox())!,
      shots: string[] = [];
    // The words, then only the wall behind them with their glow or shadow.
    for (const ink of ['', 'transparent']) {
      await words.evaluate((p, ink) => (p.style.color = ink), ink);
      await page.waitForTimeout(600);
      shots.push((await page.screenshot({ clip })).toString('base64'));
    }
    await words.evaluate((p) => (p.style.color = ''));
    const contrast = await page.evaluate(
      async ([color, ...shots]) => {
        const light = (rgb: ArrayLike<number>) =>
            [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
              const v = rgb[i] / 255;
              return (
                sum +
                share *
                  (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
              );
            }, 0),
          [inked, bare] = await Promise.all(
            shots.map(async (shot) => {
              const image = new Image();
              image.src = `data:image/png;base64,${shot}`;
              await image.decode();
              const g = new OffscreenCanvas(
                image.width,
                image.height,
              ).getContext('2d')!;
              g.drawImage(image, 0, 0);
              return g.getImageData(0, 0, image.width, image.height).data;
            }),
          ),
          ink = light(color.match(/[\d.]+/g)!.map(Number)),
          found: number[] = [];
        for (let i = 0; i < inked.length; i += 4)
          if (
            Math.abs(inked[i] - bare[i]) +
              Math.abs(inked[i + 1] - bare[i + 1]) +
              Math.abs(inked[i + 2] - bare[i + 2]) >
            60
          ) {
            const wall = light(bare.slice(i, i + 3));
            found.push(
              (Math.max(ink, wall) + 0.05) / (Math.min(ink, wall) + 0.05),
            );
          }
        return found.sort((a, b) => a - b)[Math.floor(found.length / 2)];
      },
      [color, ...shots],
    );
    expect(contrast, `at ${hour} on the slider`).toBeGreaterThan(4.5);
  }
});

test('one slider takes the room into the evening and is remembered', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/')), 'No 3D in this browser');
  const light = page.getByRole('slider', { name: /Light/ });
  await expect(light).toHaveAttribute('aria-valuetext', 'Golden hour');
  await light.fill('700');
  await expect(light).toHaveAttribute('aria-valuetext', 'Lamplight');
  await expect(page.locator('html')).toHaveClass(/night/);
  await light.fill('1000');
  await expect(light).toHaveAttribute('aria-valuetext', 'Lamplight, crackle');
  await page.goto('/about/?scale=0.2');
  await expect(page.locator('html')).toHaveClass(/night/);
});

test('the opening never blocks a visitor who moves on at once', async ({
  page,
}) => {
  await page.goto('/?scale=0.2');
  const link = page.locator('#signs a').first();
  await link.waitFor({ state: 'attached' });
  await page.waitForFunction(
    () => !document.documentElement.matches('.three:not(.ready)'),
    undefined,
    { timeout: 45_000 },
  );
  // The labels have not opened yet, but the keyboard can already use them.
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main h1')).toHaveText(/essays/);
});

test('with reduced motion nothing slides, pages just change', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await openRoom(page, '/')), 'No 3D in this browser');
  await page.locator('#signs a', { hasText: 'Writing' }).click();
  await expect(page.locator('#records')).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.locator('#records a').first().click();
  await expect(page.locator('#sheet h1')).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('without 3D every page is a plain, linked document', async ({ page }) => {
  await withoutWebGL(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('link', { name: /Writing/ }).click();
  await expect(page.locator('#records li')).toHaveCount(9);
  await page.getByRole('link', { name: /Paris/ }).click();
  await expect(page.locator('.prose')).toContainText('week in Paris');
  await page.goto('/books/');
  await expect(page.locator('#shelf li')).toHaveCount(122);
  await expect(page.locator('#shelf')).toBeVisible();
  await page.goto('/about/');
  await expect(page.locator('#about')).toContainText('Riza, Vectis and Stark');
});

test('every page has one main heading', async ({ page }) => {
  await withoutWebGL(page);
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator('h1'), path).toHaveCount(1);
  }
});

for (const [width, height] of [
  [1440, 900],
  [820, 1180],
  [390, 844],
  [320, 640],
])
  test(`nothing spills over or is too small to press at ${width}px`, async ({
    page,
  }) => {
    // six rooms one after another, about 12 seconds each without a graphics card
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    for (const path of pages) {
      await openRoom(page, path);
      const found = await page.evaluate(() => {
        const seen = (el: Element) =>
          el.checkVisibility({ visibilityProperty: true });
        return {
          sideways:
            document.documentElement.scrollWidth > innerWidth ||
            document.body.scrollWidth > innerWidth,
          // Links inside a sentence are exempt, as in WCAG 2.5.8.
          small: [...document.querySelectorAll('button,input,a')]
            .filter((el) => seen(el) && !el.closest('.prose,.skip'))
            .map((el) => ({ el, box: el.getBoundingClientRect() }))
            .filter(({ box }) => box.width < 24 || box.height < 24)
            .map(({ el }) => el.textContent!.trim()),
          // Controls that float over the room must stay on the screen.
          lost: [
            ...document.querySelectorAll('#back,#light,#line,#stops,#signs a'),
          ]
            .filter((el) => seen(el))
            .map((el) => ({ el, box: el.getBoundingClientRect() }))
            .filter(
              ({ box }) =>
                box.left < 0 ||
                box.right > innerWidth + 1 ||
                box.top < 0 ||
                box.bottom > innerHeight + 1,
            )
            .map(({ el }) => el.id || el.textContent!.trim()),
        };
      });
      const plain = await page.evaluate(
        () => !document.documentElement.classList.contains('three'),
      );
      expect({ ...found, lost: plain ? [] : found.lost }, path).toEqual({
        sideways: false,
        small: [],
        lost: [],
      });
    }
  });

for (const light of ['0.2', '1'])
  test(`words on every panel have enough contrast, light ${light}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('room-light', value),
      light,
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of [
      '/writings/',
      '/writings/paris/',
      '/books/',
      '/about/',
    ]) {
      const room = await openRoom(page, path);
      if (room && path === '/books/') await page.locator('#find').click();
      const weak = await page.evaluate(() => {
        const context = document.createElement('canvas').getContext('2d', {
          willReadFrequently: true,
        })!;
        const rgb = (color: string) => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data];
        };
        const light = (c: number[]) => {
          const [r, g, b] = c.slice(0, 3).map((v) => {
            v /= 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const out: string[] = [];
        for (const el of document.querySelectorAll('body *')) {
          const own = [...el.childNodes].some(
            (n) => n.nodeType === 3 && n.textContent!.trim(),
          );
          if (!own || !el.checkVisibility({ visibilityProperty: true }))
            continue;
          let box: Element | null = el;
          while (box && rgb(getComputedStyle(box).backgroundColor)[3] < 255)
            box = box.parentElement;
          // Words over the moving room itself are checked by eye.
          if (!box || (box === document.body && !el.closest('.prose')))
            continue;
          if (box === document.documentElement) continue;
          const a = light(rgb(getComputedStyle(el).color)),
            b = light(rgb(getComputedStyle(box).backgroundColor)),
            ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          if (ratio < 4.5)
            out.push(
              `${el.textContent!.trim().slice(0, 30)}: ${ratio.toFixed(2)}`,
            );
        }
        return out;
      });
      expect(weak, path).toEqual([]);
    }
  });

test('sitemap, robots, feed, fonts and share images are all reachable', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [
    ...sitemap.matchAll(/<loc>https:\/\/lacerda\.cl(.*?)<\/loc>/g),
  ];
  expect(paths.length).toBeGreaterThanOrEqual(13);
  for (const [, path] of paths)
    expect((await request.get(path)).status(), path).toBe(200);
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'sitemap.xml',
  );
  expect((await request.get('/rss.xml')).status()).toBe(200);
  const room = await (await request.get('/room.json')).json();
  expect(room.essays.length).toBe(9);
  expect(room.books.length).toBe(122);
  expect(new Set(room.books.map((book: { id: string }) => book.id)).size).toBe(
    122,
  );
  await withoutWebGL(page);
  await page.goto('/writings/paris/');
  const image = await page
    .locator('meta[property="og:image"]')
    .getAttribute('content');
  expect(image).toBe('https://lacerda.cl/og/paris.jpg');
  expect((await request.get(new URL(image!).pathname)).status()).toBe(200);
});

const inHand = (page: Page) =>
  page.evaluate(() => (window as any).__room.room.keep.held);
/** Where a keepsake is on the screen right now. */
const whereIs = (page: Page, id: string) =>
  page.evaluate((id) => {
    const { room } = (window as any).__room,
      at = new room.THREE.Vector3();
    room.keep.targets
      .find((t: any) => t.userData.id == id)
      .getWorldPosition(at);
    return room.spot(at.x, at.y, at.z) as [number, number];
  }, id);

test('each keepsake can be picked up with the keyboard and put back', async ({
  page,
}) => {
  const three = await openRoom(page, '/');
  test.skip(!three, 'This browser has no 3D; the facts are a plain list');
  const buttons = page.locator('[data-keep]');
  await expect(buttons).toHaveCount(4);
  for (const id of ['trophy', 'cruce', 'rio', 'poster']) {
    const button = page.locator(`[data-keep=${id}]`);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#card')).toBeVisible();
    await expect(page.locator('#putback')).toBeFocused();
    await expect(page.locator('#card h3')).not.toBeEmpty();
    expect(await inHand(page)).toBe(id);
    await page.keyboard.press(id == 'rio' ? 'Escape' : 'Enter');
    await expect(page.locator('#card')).toBeHidden();
    await expect(button).toBeFocused();
    expect(await inHand(page)).toBeNull();
  }
  await expect(page.locator('#signs a').first()).toBeVisible();
});

test('a click picks a medal up, a drag turns it, a click puts it back', async ({
  page,
}) => {
  const three = await openRoom(page, '/');
  test.skip(!three, 'This browser has no 3D');
  await page.mouse.click(...(await whereIs(page, 'rio')));
  await expect(page.locator('#card h3')).toHaveText('Maratona do Rio, 42K');
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await page.mouse.move(520, 300, { steps: 5 });
  await page.mouse.up();
  expect(await inHand(page)).toBe('rio');
  await page.mouse.click(400, 300);
  await expect(page.locator('#card')).toBeHidden();
  expect(await inHand(page)).toBeNull();
});

test('going to another page puts the keepsake back', async ({ page }) => {
  const three = await openRoom(page, '/');
  test.skip(!three, 'This browser has no 3D');
  await page.locator('[data-keep=poster]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#card')).toBeVisible();
  await page.evaluate(() => (window as any).__room.visit('/books/'));
  await expect(page).toHaveURL(/\/books\//);
  expect(await inHand(page)).toBeNull();
  await expect(page.locator('html')).not.toHaveClass(/holding/);
});

test('every click on the shirt sends a ball, and a change of mind turns around', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const three = await openRoom(page, '/', true);
  test.skip(!three, 'This browser has no 3D');
  const shot = await page.evaluate(() => {
    const { keep } = (window as any).__room.room;
    return [keep.goal(), keep.goal()];
  });
  expect(shot).toEqual([true, true]);
  // picked up, put back halfway, picked up again: it never leaps and is never lost
  const steps = await page.evaluate(async () => {
    const { keep } = (window as any).__room.room,
      u = keep.items.trophy,
      out: number[] = [],
      frame = () => new Promise((r) => requestAnimationFrame(r));
    const until = async (ok: () => boolean) => {
      for (let i = 0; i < 400 && !ok(); i++) {
        await frame();
        out.push(u.out);
      }
    };
    keep.hold('trophy');
    await until(() => u.out > 0.5);
    keep.drop();
    await until(() => u.out < 0.3);
    keep.hold('trophy');
    await until(() => u.out == 1);
    keep.drop();
    await until(() => u.out == 0);
    return { most: Math.max(...out), last: out.at(-1) };
  });
  expect(steps).toEqual({ most: 1, last: 0 });
});

test('what the keepsakes say can be read without 3D', async ({ page }) => {
  await withoutWebGL(page);
  await page.goto('/');
  const list = page.locator('#keeps');
  await expect(list).toContainText('El Cruce, first place');
  await expect(list).toContainText('684 hours over 333 days');
  await expect(list.locator('button').first()).toBeHidden();
});
