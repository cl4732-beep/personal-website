import { expect, test, type Page } from '@playwright/test';
import { openRoom } from './helpers';

/* The painted wall. Drawing it without a graphics card is slow, so these tests look at
   its clock and its controls, and give it time: loading alone takes 40 seconds here, and
   twice that on the machines that check a pull request. */
test.describe.configure({ timeout: 180_000 });

async function openWall(page: Page, path = '/', motion = true, told = true) {
  if (told)
    await page.addInitScript(() => sessionStorage.setItem('wall', 'told'));
  test.skip(!(await openRoom(page, path, motion)), 'no 3D in this browser');
  if (path == '/') await wallReady(page);
}
const wallReady = (page: Page) =>
  page.waitForFunction(() => (window as any).__room?.wall?.ready, undefined, {
    timeout: 120_000,
  });
const wall = (page: Page) =>
  page.evaluate(() => {
    const w = (window as any).__room.wall,
      m = w.marks_;
    return {
      now: w.now as number,
      cub: m.cubT as number,
      dragon: m.clock as number,
      lean: w.lean as boolean,
      end: m.END as number,
    };
  });

test('closer and back again, by keyboard, and nothing is left behind', async ({
  page,
}) => {
  await openWall(page);
  await page.locator('#closer').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#back')).toBeFocused();
  expect((await wall(page)).lean).toBe(true);
  await expect(page.locator('#signs a').first()).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#closer')).toBeFocused();
  await expect(page.locator('#back')).toBeHidden();
  await expect(page.locator('#signs a').first()).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
});

test('the wall rests when asked, and remembers it', async ({ page }) => {
  await openWall(page);
  await page.locator('#sleep').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sleep')).toHaveText('Wake the wall');
  const was = (await wall(page)).now;
  await page.waitForTimeout(1500);
  expect((await wall(page)).now).toBe(was);
  expect(await page.evaluate(() => localStorage.getItem('wall-sleeps'))).toBe(
    '1',
  );
});

test('the cub comes out again when called, and holds still while someone reads', async ({
  page,
}) => {
  await openWall(page);
  await page.locator('#cub').focus();
  await page.keyboard.press('Enter');
  const out = await wall(page);
  // his own clock goes back to the shake; the wall's goes on
  expect(out.cub).toBeLessThan(40);
  expect(out.now).toBeGreaterThan(out.end);
  await page.evaluate(() => (window as any).__room.visit('/about/'));
  await expect(page.locator('#about')).toBeVisible();
  await expect(page.locator('#wall')).toBeHidden();
  const reading = (await wall(page)).cub;
  await page.waitForTimeout(1500);
  expect((await wall(page)).cub).toBe(reading);
});

test('anyone can paint the eye with a key, and the dragon wakes', async ({
  page,
}) => {
  await openWall(page);
  // he has flown already; the pearl and the cloud are back, and so is the gap
  await page.locator('#eye').focus();
  await page.keyboard.press('Enter');
  expect((await wall(page)).dragon).toBeLessThan(5);
  await expect(page.locator('#eye')).toBeHidden();
});

test('with reduced motion the wall is a finished, still painting', async ({
  page,
}) => {
  await openWall(page, '/', false, false);
  await page.waitForTimeout(800);
  const was = (await wall(page)).now;
  await page.waitForTimeout(1200);
  expect((await wall(page)).now).toBe(was);
  for (const id of ['#sleep', '#eye', '#cub'])
    await expect(page.locator(id)).toBeHidden();
  await expect(page.locator('#closer')).toBeVisible();
});

test('a page opened directly does not fetch the wall until the room is seen', async ({
  page,
}) => {
  let asked = 0;
  page.on('request', (r) => {
    if (r.url().includes('wall.pack')) asked++;
  });
  await openWall(page, '/books/', false);
  await page.waitForTimeout(1500);
  expect(asked).toBe(0);
  await page.evaluate(() => (window as any).__room.visit('/'));
  await expect.poll(() => asked).toBe(1);
});

test('without the wall the room still works', async ({ page }) => {
  await page.route('**/wall.pack', (r) => r.abort());
  test.skip(!(await openRoom(page, '/', false)), 'no 3D in this browser');
  await page.waitForTimeout(1500);
  await expect(page.locator('#wall')).toBeHidden();
  await page.locator('#signs a').first().click();
  await expect(page).toHaveURL(/\/writings\/$/);
});
