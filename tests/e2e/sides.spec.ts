/** The first page with both sides of its switch. Where the arrows lead there is in ways.spec.ts. */
import { expect, test } from '@playwright/test';
import type { Inside } from './helpers.ts';

const SIZES = [[1280, 720], [915, 412], [412, 915], [560, 360], [360, 560]] as const;

test('the switch stays where it is, whichever side is chosen', async ({ page }) => {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.switch').waitFor();
    // In the small one that lies the rows take as much width as their words need
    const where = (by: 1 | -1): Promise<number[][]> => page.evaluate((to) => { (window as unknown as Inside).sidera.click('sides', to); return Array.from(document.querySelectorAll('.switch, .half, .more .into, .go'), (e) => { const r = e.getBoundingClientRect(); return (innerHeight === 360 ? [r.y, r.height] : [r.x, r.y, r.width, r.height]).map(Math.round); }); }, by);
    expect(await where(1), `${width}`).toEqual(await where(-1));
  }
});
