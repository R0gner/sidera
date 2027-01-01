/** Whoever has won: every one of the words fits, with the longest name, in every typeface and in the smallest windows */
import { expect, test } from '@playwright/test';
import { until, type Inside } from './helpers.ts';

// A lobby gives names of 12 letters at most, and capitals are the widest
const LONG = 'WOMMELSDORFF', SIZES = [[360, 560], [560, 360], [915, 412], [1280, 720]] as const;
for (const locale of ['en-US', 'de-DE']) test(`every one of them fits: ${locale}`, async ({ browser }) => {
  const context = await browser.newContext({ locale }), page = await context.newPage();
  await page.goto('/');
  await page.locator('h1').waitFor();
  for (const key of ['a', 's', 'd', 'f', 'j', 'k', 'l', 'p']) await page.keyboard.press(key);
  const check = async (what: 'round' | 'match'): Promise<string[]> => {
    const wrong: string[] = [];
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      wrong.push(...await page.evaluate(async ([w, long]) => {
        const g = (window as unknown as Inside).sidera, found: string[] = [];
        const { match } = g, winner = w === 'round' ? match!.world.stars.find((q) => q.out < 0)!.id : match!.winner;
        Object.assign(g.who(winner), { name: long });
        for (const face of ['jost', 'baloo', 'oxanium', 'fell'] as const) {
          Object.assign(g.options, { face }); g.resized();
          const fonts = [`700 16px ${getComputedStyle(document.documentElement).getPropertyValue('--font')}`, `${getComputedStyle(document.documentElement).getPropertyValue('--heavy')} 16px ${getComputedStyle(document.documentElement).getPropertyValue('--head')}`];
          await Promise.all(fonts.map((f) => document.fonts.load(f)));
          for (let i = 0; i < (w === 'round' ? g.t.wins : g.t.won).length; i++) {
            g.said[w] = i; g.resized();
            const line = document.querySelector<HTMLElement>(w === 'round' ? '.over h2' : '.glory')!, all = [line, document.querySelector<HTMLElement>('.sheet')!].map((e) => e.getBoundingClientRect()), size = parseFloat(getComputedStyle(line).fontSize);
            const covers = w === 'match' && all[1]!.top < all[0]!.bottom;
            if (covers || line.scrollWidth > line.clientWidth + 1 || size < 16 || all.some((r) => r.left < 0 || r.right > innerWidth + 0.5 || r.top < 0 || r.bottom > innerHeight + 0.5)) found.push(`${innerWidth} ${face} ${size.toFixed(1)} px, ${line.scrollWidth} in ${line.clientWidth}, sheet ${all[1]!.top.toFixed()} to ${all[1]!.bottom.toFixed()}${covers ? ', covers it' : ''}: ${line.textContent}`);
          }
        }
        return found;
      }, [what, LONG] as const));
    }
    return wrong;
  };
  await page.evaluate(() => (window as unknown as Inside).sidera.start());
  await until(page, 'over');
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.match!.left = 1e6; g.skip(220); g.still = 1e6; });
  expect(await check('round')).toEqual([]);
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.match!.players[0]!.points = 99; g.match!.left = 1; g.still = 0; });
  await until(page, 'done');
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.skip(400); g.still = 1e6; });
  await expect(page.locator('.done .item').first()).toBeVisible();
  expect(await check('match')).toEqual([]);
  await context.close();
});
