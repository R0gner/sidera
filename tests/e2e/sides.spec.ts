/** The first page with both sides of its switch, and with the two ways out that lie side by side */
import { expect, test, type Page } from '@playwright/test';
import type { Inside } from './helpers.ts';

const SIZES = [[1280, 720], [915, 412], [412, 915], [560, 360], [360, 560]] as const;
const chosen = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as Inside).sidera.chosen);

/** Down alone leads to everything, and up from the first to the last, with the one beside it to the left */
async function around(page: Page, what: string): Promise<void> {
  const count = await page.locator('.item').count(), press = async (key: string, to: number): Promise<void> => { await page.keyboard.press(key); await expect.poll(() => chosen(page), { timeout: 1500, message: `${what}: ${key}` }).toBe(to); };
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.chosen = 0; g.resized(); });
  for (let i = 1; i <= count; i++) await press('ArrowDown', i % count);
  await press('ArrowUp', count - 1);
  await press('ArrowLeft', count - 2);
}

test('the arrows lead everywhere, whichever side is chosen', async ({ page }) => {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.switch').waitFor();
    for (const side of ['Against each other', 'Together']) {
      await page.evaluate((by) => (window as unknown as Inside).sidera.click('sides', by), side === 'Together' ? 1 as const : -1 as const);
      await expect(page.locator('.half.at')).toHaveText(side);
      await around(page, `${side} ${width}`);
    }
  }
});

test('the switch stays where it is, whichever side is chosen', async ({ page }) => {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.switch').waitFor();
    const where = (by: 1 | -1): Promise<number[][]> => page.evaluate((to) => { (window as unknown as Inside).sidera.click('sides', to); return Array.from(document.querySelectorAll('.switch, .half, .into, .go'), (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }); }, by);
    expect(await where(1), `${width}`).toEqual(await where(-1));
  }
});
