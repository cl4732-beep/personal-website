// Make a 1200×630 sharing card for every published essay, in the site's own type and artwork.
// Run after adding or renaming an essay: npm run images:essays
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';

const themes = {
  markets: ['Markets', '#8b3d4b'],
  people: ['Work and people', '#286861'],
  making: ['Making and places', '#76571c'],
};
const folder = 'src/data/writings/';
const data = (file, mime) =>
  `data:${mime};base64,${readFileSync(file).toString('base64')}`;
const field = (text, name) =>
  text
    .match(new RegExp(`^${name}:\\s*(.+)$`, 'm'))?.[1]
    .trim()
    .replace(/^"(.*)"$/, '$1');
const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’');
const font = data('public/fonts/eb-garamond.woff2', 'font/woff2');
const italic = data('public/fonts/eb-garamond-italic.woff2', 'font/woff2');
const drawing = data('public/artwork/typewriter-small.webp', 'image/webp');
const paper = data('public/textures/paper.svg', 'image/svg+xml');

mkdirSync('public/og', { recursive: true });
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium')
    ? { executablePath: '/usr/bin/chromium' }
    : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  });
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.mdx'))) {
    const front = readFileSync(folder + file, 'utf8').split('---')[1];
    if (field(front, 'draft') === 'true') continue;
    const [name, ink] = themes[field(front, 'theme')] || ['', ''];
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
      @font-face{font-family:EB;src:url('${font}')}
      @font-face{font-family:EB;font-style:italic;src:url('${italic}')}
      *{box-sizing:border-box}
      body{margin:0;width:1200px;height:630px;padding:72px;display:flex;gap:56px;align-items:center;background:#f8e6d3 url('${paper}');color:#183b8b;font:32px EB,Georgia,serif}
      main{flex:1;height:100%;display:flex;flex-direction:column;justify-content:space-between}
      i{color:${ink || 'inherit'};min-height:1.2em}
      h1{margin:0;font-weight:400;font-size:82px;line-height:1.04;letter-spacing:-.02em;text-wrap:balance}
      img{width:340px;mix-blend-mode:multiply}
    </style><body><main><i>${name}</i><h1>${escape(field(front, 'title'))}</h1><span>Clemente Lacerda</span></main><img src="${drawing}" alt="">`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('img').evaluate((img) => img.decode());
    const id = file.replace(/\.mdx$/, '');
    await page.screenshot({
      path: `public/og/${id}.jpg`,
      type: 'jpeg',
      quality: 86,
    });
    console.log(`public/og/${id}.jpg`);
  }
} finally {
  await browser.close();
}
