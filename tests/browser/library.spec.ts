import { test, expect } from '@playwright/test';
import { openRoom, settled } from './helpers';

test.setTimeout(90_000);
const title = '#book h2';

test('the list opens beside the books, searches, and jumps to one', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/books/')), 'No 3D in this browser');
  await page.locator('#find').click();
  await expect(page.locator('#shelf li:visible')).toHaveCount(122);
  const search = page.getByRole('searchbox', { name: 'Search the books' });
  await expect(search).toBeFocused();
  await search.fill('lyndon');
  await expect(page.locator('#finder-title')).toHaveText('4 of 122 books');
  const pick = page.locator('#shelf li:visible a').last();
  const name = (await pick.textContent())!.trim().split('\n')[0].trim();
  await pick.click();
  await expect(page.locator(title)).toContainText(name.slice(0, 20));
  await expect(page).toHaveURL(/#.+/);
  await search.fill('zzzz');
  await expect(page.locator('#none')).toBeVisible();
  await search.fill('');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.locator('#finder-title')).toHaveText(/^\d+ of 122 books$/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#finder')).toBeHidden();
  await expect(page.locator('#find')).toBeFocused();
});

test('nearer, further, keys and the timeline all move through the books', async ({
  page,
}) => {
  test.skip(!(await openRoom(page, '/books/')), 'No 3D in this browser');
  const line = page.getByRole('slider', { name: /Books/ });
  await expect(line).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('button', { name: 'Further' }).click();
  await expect(line).toHaveAttribute('aria-valuenow', '2');
  await page.getByRole('button', { name: 'Nearer' }).click();
  await expect(line).toHaveAttribute('aria-valuenow', '1');
  await line.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('PageUp');
  await page.keyboard.press('End');
  await expect(line).toHaveAttribute('aria-valuenow', '122');
  const box = (await line.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect
    .poll(async () => Number(await line.getAttribute('aria-valuenow')))
    .toBeGreaterThan(55);
  await expect
    .poll(async () => Number(await line.getAttribute('aria-valuenow')))
    .toBeLessThan(68);
});

test('a book and a year each have an address of their own', async ({
  page,
}) => {
  test.skip(
    !(await openRoom(page, '/books/#the-fountainhead')),
    'No 3D in this browser',
  );
  await expect(page.locator(title)).toHaveText('The Fountainhead');
  await page.goto('/?scale=0.2');
  await settled(page);
  await page.goto('/books/?scale=0.2#books-2025');
  await settled(page);
  await expect(page.locator('#ticks')).toHaveAttribute(
    'aria-valuetext',
    /2025$/,
  );
});

test('a book without a description shows no filler text', async ({ page }) => {
  await page.route('**/room.json', async (route) => {
    const response = await route.fetch();
    const room = await response.json();
    expect(JSON.stringify(room)).not.toContain('being prepared');
    room.books[0].b = '';
    await route.fulfill({ response, json: room });
  });
  test.skip(!(await openRoom(page, '/books/')), 'No 3D in this browser');
  await expect(page.locator(title)).not.toBeEmpty();
  await expect(page.locator('#book .about')).toBeHidden();
});

test('without JavaScript every book and link is still there', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/books/');
  const links = page.locator('#shelf a');
  await expect(links).toHaveCount(122);
  await expect(links.first()).toBeVisible();
  for (const href of await links.evaluateAll((all) =>
    all.map((a) => (a as HTMLAnchorElement).href),
  ))
    expect(href).toMatch(/^https:\/\//);
  await context.close();
});
