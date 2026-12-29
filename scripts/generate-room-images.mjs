// Regenerate the 1200×630 sharing images: photographs of the real pages, without controls.
// Run `npm run build` first. Pass slugs (or "home") to redo only some of them.
import { chromium } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const root = '.vercel/output/static';
if (!existsSync(join(root, 'index.html')))
  throw new Error('Run "npm run build" first.');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const server = createServer(async (request, response) => {
  const path = normalize(new URL(request.url, 'http://x').pathname);
  const file = join(root, path.endsWith('/') ? `${path}index.html` : path);
  try {
    const body = await readFile(file);
    response.setHeader('content-type', types[extname(file)] ?? 'image/jpeg');
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const local = ['/usr/bin/chromium', '/opt/pw-browsers/chromium'].find((path) =>
  existsSync(path),
);
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader'],
  ...(local ? { executablePath: local } : {}),
});
const asked = process.argv.slice(2);
const names = [
  'home',
  ...readdirSync(join(root, 'writings'), { withFileTypes: true })
    .filter((entry) =>
      existsSync(join(root, 'writings', entry.name, 'index.html')),
    )
    .map((entry) => entry.name),
].filter((name) => !asked.length || asked.includes(name));

try {
  for (const name of names) {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      reducedMotion: 'reduce',
    });
    const path = name === 'home' ? '/' : `/writings/${name}/`;
    await page.goto(`http://127.0.0.1:${server.address().port}${path}?scale=1`);
    await page.waitForSelector('html.ready', { timeout: 60_000 });
    await page.addStyleTag({
      content:
        '#back, #light, #signs, #wall, .skip { visibility: hidden !important } * { outline: 0 !important; scrollbar-width: none !important }',
    });
    if (name === 'home')
      await page.waitForFunction(() => window.__room?.wall?.ready, null, {
        timeout: 60_000,
      });
    await page.waitForTimeout(2500);
    await page.screenshot({
      ...(name === 'home'
        ? { path: 'public/og/home.jpg', type: 'jpeg', quality: 84 }
        : { path: `public/og/${name}.jpg`, type: 'jpeg', quality: 84 }),
    });
    console.log(name);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
