import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const local = ['/usr/bin/chromium', '/opt/pw-browsers/chromium'].find((path) =>
  existsSync(path),
);
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4322',
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: {
          // Software 3D, so the room can be tested on machines without a GPU.
          args: ['--enable-unsafe-swiftshader'],
          ...(local ? { executablePath: local } : {}),
        },
      },
    },
    ...(process.env.CROSS_BROWSER === '1'
      ? [
          { name: 'firefox', use: { browserName: 'firefox' as const } },
          { name: 'webkit', use: { browserName: 'webkit' as const } },
        ]
      : []),
  ],
  webServer: {
    command:
      'python3 -m http.server 4322 --bind 0.0.0.0 --directory .vercel/output/static',
    url: 'http://127.0.0.1:4322',
    reuseExistingServer: !process.env.CI,
    stderr: 'ignore',
  },
});
