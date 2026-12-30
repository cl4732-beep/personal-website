import type { Page } from '@playwright/test';

/**
 * Open a page with the 3D room drawn small, so slow machines keep up.
 * Motion is off unless a test is about motion.
 */
export async function openRoom(page: Page, path: string, motion = false) {
  if (!motion) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => sessionStorage.setItem('seen', '1'));
  const [address, hash] = path.split('#');
  await page.goto(`${address}?scale=0.2${hash ? `#${hash}` : ''}`);
  return settled(page);
}

/** True when the room is ready, false when this browser has no 3D. */
export async function settled(page: Page) {
  const state = await page.waitForFunction(
    () => {
      const root = document.documentElement;
      if (root.classList.contains('ready')) return 'room';
      return root.classList.contains('three') ? false : 'plain';
    },
    undefined,
    { timeout: 45_000, polling: 60 },
  );
  return (await state.jsonValue()) === 'room';
}

/** Pretend this browser cannot draw 3D. */
export const withoutWebGL = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
