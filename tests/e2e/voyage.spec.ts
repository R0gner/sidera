/** The voyage, together: the way in, from level to level, what is kept, and the end */
import { expect, test, type Page } from '@playwright/test';
import { openLobby, surfaceText } from 'couchgames-sdk/playwright';
import { LEVELS } from '../../src/sim/index.ts';
import { hold, opened, pad, pictures, withPad, wrong, type Inside } from './helpers.ts';

const title = (page: Page) => page.locator('.title'), rows = (page: Page) => page.locator('.home .row:not(.into) .value');
/** Puts somebody into the goal, or everybody out. Waiting is skipped. */
const fly = (page: Page): Promise<void> => page.evaluate(() => { const g = (window as unknown as Inside).sidera; for (let i = 0; i < 2000 && g.match && g.match.phase !== 'fly'; i++) g.skip(1); });
const through = (page: Page): Promise<void> => page.evaluate(() => { const g = (window as unknown as Inside).sidera, { world } = g.match!; g.still = 1e6; world.trip!.got = g.scene.picture(g.match!, 1, 0).voyage!.pieces.map((_, i) => i); Object.assign(world.stars[0]!, { ...g.scene.picture(g.match!, 1, 0).voyage!.goal, hold: -1, dash: 0 }); g.skip(1); });
const allOut = (page: Page): Promise<void> => page.evaluate(() => { const g = (window as unknown as Inside).sidera; for (const s of g.match!.world.stars) s.out = 1; g.still = 1e6; g.skip(1); });

test('one alone, by keys: all levels, tried again at once, and what was reached stays on this device', async ({ page }) => {
  await page.goto('/');
  await page.locator('h1').waitFor();
  await expect(page.getByRole('button', { name: 'Against each other' })).toHaveAttribute('aria-pressed', 'true');
  // It is the first that is chosen
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Together' })).toHaveAttribute('aria-pressed', 'true');
  await expect(rows(page)).toHaveText(['1: Orbits']);
  await page.keyboard.press('a');
  // No computer player comes along, and nobody is missing
  await expect(page.locator('.place.taken')).toHaveCount(1);
  await hold(page, 'a');
  await expect(title(page)).toHaveText('Level 1: Orbits');
  await fly(page);
  await expect(title(page)).toHaveCount(0);
  await allOut(page);
  await expect(title(page)).toHaveText('Try 2');
  await fly(page);
  await through(page);
  await expect(title(page)).toHaveText('Through at try 2!');
  await page.evaluate(() => { (window as unknown as Inside).sidera.still = 0; });
  await expect(title(page)).toHaveText('Level 2: Streams');
  await page.reload();
  await expect(rows(page)).toHaveText(['2: Streams']);
  await expect(page.locator('.mark.done')).toHaveCount(1);
  // Both that are open, and no more
  await page.evaluate(() => { (window as unknown as Inside).sidera.chosen = 1; });
  await page.keyboard.press('ArrowRight');
  await expect(rows(page)).toHaveText(['1: Orbits']);
  await page.keyboard.press('ArrowRight');
  await expect(rows(page)).toHaveText(['2: Streams']);
  await page.keyboard.press('a');
  await hold(page, 'a');
  for (let i = 0; i < 60 && (await page.evaluate(() => (window as unknown as Inside).sidera.page)) === 'match'; i++) { await fly(page); await through(page); await page.evaluate(() => { const g = (window as unknown as Inside).sidera; for (let k = 0; k < 400 && g.match!.phase === 'over'; k++) g.skip(1); }); }
  await expect(page.getByText('The voyage is done!')).toBeVisible();
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.skip(330); });
  await expect(page.getByRole('button', { name: 'Again' })).toBeVisible();
  await expect(page.locator('.standing')).toHaveCount(0);
});

const reach = (page: Page, many: number): Promise<void> => page.evaluate(({ done, level }) => { const g = (window as unknown as Inside).sidera; Object.assign(g.options, { together: true, done, level }); g.resized(); }, { done: LEVELS.slice(0, many).map((l) => l.id), level: LEVELS[many]!.id });
test('all levels on one page: by keys and by controller, only what is open, and back again', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await reach(page, 12);
  for (let i = 0; i < 9 && !(await page.locator('.into.on .mark').count()); i++) { await page.keyboard.press('ArrowDown'); await pictures(page); }
  await expect(page.locator('.into .mark.done')).toHaveCount(2);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.levels h2')).toHaveText('13: Counter-flow');
  await expect(page.locator('button.level')).toHaveCount(13);
  await page.waitForTimeout(600);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.levels h2')).toHaveText('2: Streams');
  await page.keyboard.press('Enter');
  await expect(page.locator('.levels')).toHaveCount(0);
  await expect(rows(page)).toHaveText(['2: Streams']);
  // The same with a controller that plays already: right leads there, and the lower button chooses
  await page.keyboard.press('ArrowUp');
  await pad(page, 0);
  await expect(page.locator('.place.person')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.into.on .mark')).toHaveCount(10);
  // Held longer than it takes to repeat: it leads there, and no further
  await pad(page, 15, 900);
  await expect(page.locator('.levels h2')).toHaveText('2: Streams');
  await page.waitForTimeout(600);
  await pad(page, 13);
  await expect(page.locator('.levels h2')).toHaveText('12: Sideways');
  await pad(page, 0);
  await expect(rows(page)).toHaveText(['12: Sideways']);
  await pad(page, 15);
  await page.waitForTimeout(600);
  await pad(page, 2);
  await expect(page.locator('.levels')).toHaveCount(0);
  await expect(rows(page)).toHaveText(['12: Sideways']);
});

test('with a controller alone', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await pad(page, 0);
  await expect(page.locator('.place.person')).toHaveCount(1);
  for (let i = 0; i < 9 && !(await page.locator('.switch.on').count()); i++) await pad(page, 12);
  await pad(page, 15);
  await expect(page.locator('.half.at')).toHaveText('Together');
  await pad(page, 0, 900);
  await expect(title(page)).toHaveText('Level 1: Orbits');
});

for (const [name, sizes, small] of [['phones', [[915, 412], [360, 560], [560, 360], [412, 915]], true], ['screens', [[1280, 720], [1920, 1080]], false]] as const) test(`with fingers or a mouse, and nothing is cut off: ${name}`, async ({ browser }) => {
  test.setTimeout(90_000);
  const context = await browser.newContext({ locale: 'de-DE', hasTouch: small, isMobile: small, viewport: { width: sizes[0][0], height: sizes[0][1] } }), page = await context.newPage(), all: string[] = [];
  const look = async (what: string): Promise<void> => { for (const [width, height] of sizes) { await page.setViewportSize({ width, height }); await page.waitForTimeout(100); all.push(await wrong(page, `${what} ${width}`, small)); } await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] }); };
  await page.goto('/');
  if (small) await page.locator('.place').nth(2).tap(); else await page.keyboard.press('a');
  await page.waitForTimeout(600);
  const half = page.getByRole('button', { name: 'Gemeinsam' });
  if (small) await half.tap(); else await half.click();
  for (const face of ['jost', 'baloo', 'oxanium', 'fell']) { await page.evaluate((f) => { const g = (window as unknown as Inside).sidera; Object.assign(g.options, { face: f }); g.resized(); }, face); await look(`the first page, ${face}`); }
  await reach(page, 15);
  await look('the first page with a world');
  const into = page.locator('.row.into').filter({ has: page.locator('.mark') });
  if (small) await into.tap(); else await into.click();
  await opened(page.locator('.levels'));
  for (const face of ['jost', 'baloo', 'oxanium', 'fell']) { await page.evaluate((f) => { const g = (window as unknown as Inside).sidera; Object.assign(g.options, { face: f }); g.resized(); }, face); await look(`all levels, ${face}`); }
  const first = page.getByRole('button', { name: '1: Umlaufbahnen' });
  if (small) await first.tap(); else await first.click();
  await expect(page.locator('.levels')).toHaveCount(0);
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.start(); g.still = 1e6; });
  await look('before a level');
  await fly(page); await through(page);
  await look('at the goal');
  expect(all.filter(Boolean).join('\n')).toBe('');
  await context.close();
});

test('from the lobby: whoever leaves does not end it, and everybody has won', async ({ browser }) => {
  const lobby = await openLobby(browser, { game: `http://localhost:${process.env['SIDERA_PORT']}/`, shared: 'de', people: [{ name: 'Ada', input: 'keyboard' }, { name: 'Ben', input: 'controller' }, { name: 'Cem', input: 'controller' }] });
  try {
    const page = lobby.game(), frame = await lobby.frame();
    await lobby.page().waitForTimeout(700);
    await page.getByRole('button', { name: 'Gemeinsam' }).click();
    await lobby.press('Ben', 'rt', 900);
    await expect(page.getByText('Level 1: Umlaufbahnen')).toBeVisible();
    lobby.leave('Cem');
    await expect(page.getByText('Cem')).toHaveCount(0);
    expect(surfaceText(await lobby.surface())).toBe('');
    await frame.evaluate(() => {
      const g = (window as unknown as Inside).sidera;
      for (let i = 0; i < 90_000 && g.match!.phase !== 'done'; i++) { if (g.match!.phase === 'fly') { const seen = g.scene.picture(g.match!, 1, 0).voyage!; g.match!.world.trip!.got = seen.pieces.map((_, k) => k); Object.assign(g.match!.world.stars[0]!, { ...seen.goal, hold: -1 }); } g.skip(1); }
    });
    await expect(page.getByText('Die Reise ist geschafft!')).toBeVisible();
    await expect.poll(() => lobby.results.length).toBe(1);
    expect(lobby.results[0]).toMatchObject({ together: true, winners: [lobby.idOf('Ada'), lobby.idOf('Ben')] });
    lobby.check();
  } finally { await lobby.close(); }
});
