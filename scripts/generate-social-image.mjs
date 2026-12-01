// Regenerate the 1200×630 sharing card using the site's actual type and artwork.
import { chromium } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
const data = (file, mime) =>
  `data:${mime};base64,${readFileSync(file).toString('base64')}`;
const browser = await chromium.launch({
  ...(existsSync('/usr/bin/chromium')
    ? { executablePath: '/usr/bin/chromium' }
    : {}),
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
  @font-face{font-family:EB;src:url('${data('public/fonts/eb-garamond.woff2', 'font/woff2')}')}
  *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#f8e6d3 url('${data('public/textures/paper.svg', 'image/svg+xml')}');color:#183b8b;font-family:EB,Georgia,serif;text-align:center;position:relative}
  main{position:absolute;inset:174px 130px auto}h1{font-size:88px;font-weight:400;letter-spacing:-.025em;margin:0 0 24px;line-height:1.1}p{font-size:28px;margin:0}.url{position:absolute;bottom:60px;width:100%;font-size:24px}img{position:absolute;object-fit:contain;mix-blend-mode:multiply;opacity:.9}.rio{width:300px;left:15px;bottom:65px}.ny{width:155px;height:270px;right:32px;bottom:56px}
  </style><body><img class="rio" src="${data('public/artwork/rio-small.webp', 'image/webp')}" alt=""><img class="ny" src="${data('public/artwork/new-york-small.webp', 'image/webp')}" alt=""><main><h1>Clemente Lacerda</h1><p>Brazilian. Based in New York.</p></main><p class="url">lacerda.cl</p></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator('img')
    .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  await page.screenshot({ path: 'public/og-image.png' });
} finally {
  await browser.close();
}
