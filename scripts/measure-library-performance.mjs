import { chromium } from '@playwright/test';
import { existsSync, writeFileSync } from 'node:fs';
import { cpus, platform, arch } from 'node:os';

// Run against a built, locally served site with other browser suites stopped.
// This is a repeatable lab workload, not a claim about a visitor's device.
const url = process.argv[2] || 'http://127.0.0.1:4325/books/';
const output = process.argv[3] || '/tmp/library-handling-performance.json';
const browser = await chromium.launch({
  ...(existsSync('/usr/bin/chromium')
    ? { executablePath: '/usr/bin/chromium' }
    : {}),
});
const titles = [
  'Ways of Seeing',
  'Hyperion',
  'The Fountainhead',
  'Of Wolves and Men',
  'The Creative Act',
  'Ways of Seeing',
];
const percentile = (values, fraction) =>
  [...values].sort((a, b) => a - b)[
    Math.min(values.length - 1, Math.floor(values.length * fraction))
  ] ?? 0;
const results = [];
for (const rate of [1, 4]) {
  for (let run = 1; run <= 3; run++) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await page.goto(url);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        ['bindings', 'covers', 'shelf', 'library-card'].map(async (name) => {
          const image = new Image();
          image.src = `/artwork/${name}-display.webp`;
          await image.decode();
        }),
      );
    });
    const sequence = async (select) => {
      for (const title of titles) {
        const row = page
          .locator('#book-index button')
          .filter({ hasText: title })
          .first();
        await row.scrollIntoViewIfNeeded();
        const box = await row.boundingBox();
        await page.mouse.move(box.x + 25, box.y + 18);
        if (select) await page.mouse.click(box.x + 25, box.y + 18);
        await page.waitForTimeout(select ? 360 : 280);
      }
      await page.mouse.move(750, 100);
      await page.waitForTimeout(500);
    };
    // Warm decoded materials, font glyphs, paths, shadow caches and layers.
    await sequence(false);
    await sequence(true);
    for (const mode of ['hover', 'selection']) {
      await page.evaluate(() => {
        const audit = {
          frames: [],
          feedback: [],
          previews: [],
          longTasks: [],
          active: true,
        };
        window.libraryAudit = audit;
        let lastFrame;
        const tick = (now) => {
          if (!audit.active) return;
          if (lastFrame) audit.frames.push(now - lastFrame);
          lastFrame = now;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        const starts = new Map();
        let lastId;
        const pointer = (event) => {
          const button = event.target.closest?.('#book-index button');
          const id = button?.dataset.book;
          if (!id || id === lastId) return;
          lastId = id;
          const start = performance.now();
          starts.set(id, start);
          // Two frames bracket a rendering opportunity; measuring in the
          // first rAF alone would report a DOM update before it can be painted.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              if (
                button.classList.contains('is-intent') ||
                button.classList.contains('is-active')
              )
                audit.feedback.push(performance.now() - start);
            }),
          );
        };
        document.addEventListener('pointermove', pointer, true);
        const root = document.querySelector('#library');
        const previewObserver = new MutationObserver(() => {
          const start = starts.get(root.dataset.activeBook);
          if (start !== undefined) {
            audit.previews.push(performance.now() - start);
            starts.delete(root.dataset.activeBook);
          }
        });
        previewObserver.observe(root, {
          attributes: true,
          attributeFilter: ['data-active-book'],
        });
        const longObserver = new PerformanceObserver((list) => {
          audit.longTasks.push(
            ...list.getEntries().map((entry) => entry.duration),
          );
        });
        longObserver.observe({ type: 'longtask' });
        window.stopLibraryAudit = () => {
          audit.active = false;
          document.removeEventListener('pointermove', pointer, true);
          previewObserver.disconnect();
          longObserver.disconnect();
          return audit;
        };
      });
      const before = await cdp.send('Performance.getMetrics');
      await sequence(mode === 'selection');
      const after = await cdp.send('Performance.getMetrics');
      const audit = await page.evaluate(() => window.stopLibraryAudit());
      const metrics = Object.fromEntries(
        [
          'TaskDuration',
          'ScriptDuration',
          'LayoutDuration',
          'RecalcStyleDuration',
        ].map((name) => [
          name,
          Math.round(
            1000 *
              (after.metrics.find((m) => m.name === name).value -
                before.metrics.find((m) => m.name === name).value),
          ),
        ]),
      );
      const round = (n) => Math.round(n * 10) / 10;
      const result = {
        rate,
        run,
        mode,
        frames: audit.frames.length,
        frameP50: round(percentile(audit.frames, 0.5)),
        frameP95: round(percentile(audit.frames, 0.95)),
        framesOver34ms: audit.frames.filter((n) => n > 34).length,
        feedbackMax: round(Math.max(0, ...audit.feedback)),
        activationP95: round(percentile(audit.previews, 0.95)),
        longTasks: audit.longTasks.map(round),
        metrics,
      };
      results.push(result);
      console.log(JSON.stringify(result));
    }
    await page.close();
  }
}
const report = {
  at: new Date().toISOString(),
  url,
  browser: browser.version(),
  platform: `${platform()} ${arch()}`,
  cpu: cpus()[0]?.model,
  logicalCPUs: cpus().length,
  viewport: '1440×1000',
  warmed: true,
  headless: true,
  workload:
    'Six index hovers (280ms dwell) or pins (360ms dwell), then departure and 500ms settling.',
  results,
};
writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
await browser.close();
