/** The first page with both sides of its switch. Where the arrows lead there is in ways.spec.ts. */
import { expect, test } from '@playwright/test';
import type { Inside } from './helpers.ts';

const SIZES = [[1280, 720], [1024, 600], [915, 412], [740, 360], [844, 390], [640, 480], [412, 915], [560, 360], [360, 560]] as const, FACES = ['jost', 'baloo', 'oxanium', 'fell'] as const;

for (const locale of ['en-GB', 'de-DE']) test.describe(locale, () => {
  test.use({ locale });
  test('nothing moves on the first page, whichever side is chosen and whatever stands in its rows', async ({ page }) => {
    await page.goto('/');
    await page.locator('.switch').waitFor();
    // With people there is a hint below the start, and what it says goes by the row
    for (const key of ['a', 's']) await page.keyboard.press(key);
    await expect(page.locator('.place.person')).toHaveCount(2);
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const face of FACES) {
        const { places, wide } = await page.evaluate(async (now) => {
          const g = (window as unknown as Inside).sidera, seen = new Set<string>();
          Object.assign(g.options, { face: now }); g.resized(); void document.body.offsetHeight;
          await document.fonts.ready;
          let over = 0;
          const look = (): void => {
            seen.add(Array.from(document.querySelectorAll('.switch, .half, .left, .right, .more .into, .go'), (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(' '));
            for (const e of document.querySelectorAll('.right, .right .row, .left, .how span, .switch')) over = Math.max(over, e.scrollWidth - e.clientWidth * Number(e.clientWidth > 0) - 1e6 * Number(!e.clientWidth));
          };
          for (const to of [1, -1] as const) {
            g.click('sides', to); look();
            for (let i = 0; i < g.items.length; i++) { g.chosen = i; g.resized(); look(); }
            for (const id of Array.from(g.items).filter((i) => i.turn).map((i) => i.id)) for (let k = 0; k < 6; k++) { g.click(id, 1); look(); }
          }
          return { places: [...seen], wide: over };
        }, face);
        expect(places, `${width} ${height} ${face}`).toHaveLength(1);
        expect(wide, `${width} ${height} ${face}: wider than its place`).toBeLessThanOrEqual(1);
      }
    }
  });
});
