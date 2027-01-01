/** What a direction chooses is compared with where things are on the screen, on every page */
import { expect, test, type Page } from '@playwright/test';
import { LETTERS, until, type Inside } from './helpers.ts';

const WAYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const;
interface Box { x: number; y: number; w: number; h: number; /** Left and right turn it, or lead to another page */ row: boolean }
const boxes = (page: Page): Promise<Box[]> => page.evaluate(() => Array.from(document.querySelectorAll('.item'), (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, row: e.matches('.row, .switch') }; }));
const chosen = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as Inside).sidera.chosen);

async function compare(page: Page, what: string): Promise<string[]> {
  const list = await boxes(page), wrong: string[] = [];
  expect(list.length, what).toBeGreaterThan(1);
  await expect(page.locator('.item.on')).toHaveCount(1);
  for (let from = 0; from < list.length; from++) for (const [key, [dx, dy]] of Object.entries(WAYS)) {
    const a = list[from]!;
    if (a.row && dx) continue;
    // What is on the same level, or in the same column, in that direction
    const there = list.flatMap((b, i) => { const far = dx ? dx * (b.x - a.x) : dy * (b.y - a.y), level = dx ? b.y < a.y + a.h - 1 && a.y < b.y + b.h - 1 : b.x < a.x + a.w - 1 && a.x < b.x + b.w - 1; return i !== from && level && far > 1 ? [{ i, far }] : []; }).sort((p, q) => p.far - q.far);
    await page.evaluate((i) => { const g = (window as unknown as Inside).sidera; g.chosen = i; g.resized(); }, from);
    await page.keyboard.press(key);
    // Of two things on one level, with one above or below that is as wide as both, up and down go to the other one first
    const other = list[from + dy], beside = dy && other && Math.abs(other.y + other.h / 2 - a.y - a.h / 2) <= 1 && there[0] && list[there[0].i]!.x < other.x + other.w - 1 && list[there[0].i]!.x + list[there[0].i]!.w > other.x + 1, want = beside ? from + dy : there[0]?.i;
    // A key is read with the next picture, the next comparison must not get this one
    if (want === undefined) { await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); })); if (dx) expect(await chosen(page), `${what}: ${key} from ${from}`).toBe(from); continue; }
    try { await expect.poll(() => chosen(page), { timeout: 1500 }).toBe(want); } catch { wrong.push(`${what}: ${key} from ${from} leads to ${await chosen(page)}, there lies ${want}`); }
  }
  return wrong;
}

/** Down alone, and up alone: as many presses as there are things lead to all of them, and back to where one began */
async function reached(page: Page, what: string): Promise<void> {
  const count = await page.locator('.item').count();
  for (const key of ['ArrowDown', 'ArrowUp']) {
    await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.chosen = 0; g.resized(); });
    const been: number[] = [];
    for (let i = 0; i < count; i++) { const before = await chosen(page); await page.keyboard.press(key); await expect.poll(() => chosen(page), { message: `${what}: ${key} from ${before}` }).not.toBe(before); been.push(await chosen(page)); }
    expect(new Set(been).size, `${what}: ${key} leads to ${been.join()}`).toBe(count);
    expect(been.at(-1)).toBe(0);
  }
}

// In the one that lies and is small the switch stands on the left
for (const [name, width, height] of [['a television', 1280, 720], ['a small window that lies', 560, 360], ['a lying phone', 915, 412], ['an upright phone', 412, 915], ['a small window', 360, 560]] as const) {
  test(`a direction leads to what lies there: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.item').first().waitFor();
    for (const key of ['a', 's', 'd']) await page.keyboard.press(key);
    const wrong: string[] = [], at = page.locator('.half.at');
    for (const [key, side] of [['ArrowRight', 'Together'], ['ArrowLeft', 'Against each other']] as const) {
      // Pressed once more it stays there: both lie where the arrow points to
      await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.chosen = 0; g.resized(); });
      for (let i = 0; i < 2; i++) { await page.keyboard.press(key); await expect(at).toHaveText(side); }
      wrong.push(...await compare(page, `the first page, ${side}`));
      await reached(page, `the first page, ${side}`);
    }
    const game = (what: 'pause' | 'goOn' | 'start'): Promise<void> => page.evaluate((w) => (window as unknown as Inside).sidera[w](), what);
    await game('pause');
    wrong.push(...await compare(page, 'the menu'));
    await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.above = 'lab'; g.resized(); });
    wrong.push(...await compare(page, 'the design lab'));
    await game('goOn'); await game('start'); await game('pause');
    wrong.push(...await compare(page, 'the pause'));
    // A page takes no tap in its first moment
    await page.waitForTimeout(700);
    await page.evaluate(() => (window as unknown as Inside).sidera.click('stop'));
    await expect(page.getByText('Stop this match?')).toBeVisible();
    wrong.push(...await compare(page, 'the question'));
    await game('goOn');
    await until(page, 'done');
    await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.skip(330); g.still = 1e6; });
    await expect(page.locator('.done .item').first()).toBeVisible();
    wrong.push(...await compare(page, 'the end'));
    expect(wrong).toEqual([]);
  });
}

test('the difficulty is only there with computer players, and nothing else moves', async ({ page }) => {
  for (const [width, height] of [[1280, 720], [915, 412], [412, 915]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.item').first().waitFor();
    const where = (): Promise<number[][]> => page.evaluate(() => Array.from(document.querySelectorAll('.item, .go, .how li')).filter((e) => !e.textContent!.startsWith('Difficulty')).map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    const fill = (n: number): Promise<void> => page.evaluate((to) => { const g = (window as unknown as Inside).sidera; Object.assign(g.options, { fill: to }); g.resized(); }, n);
    for (const key of LETTERS.slice(0, 2)) await page.keyboard.press(key);
    await expect(page.locator('.place.person')).toHaveCount(2);
    await fill(4);
    await expect(page.getByText('Difficulty')).toBeVisible();
    const before = await where();
    // It was chosen: then the one above it is
    await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.chosen = g.items.findIndex((it) => it.id === 'grade'); });
    await fill(0);
    await expect(page.getByText('Difficulty')).toHaveCount(0);
    await expect(page.locator('.item.on')).toContainText('Computer players');
    expect(await where()).toEqual(before);
    // The one below it was chosen: it still is, whether the difficulty comes or goes
    await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.chosen = g.items.findIndex((it) => it.id === 'lab'); });
    for (const n of [4, 0]) {
      await fill(n);
      await expect(page.getByText('Difficulty')).toHaveCount(n ? 1 : 0);
      await expect(page.locator('.item.on')).toHaveText('Design lab');
      expect(await where()).toEqual(before);
    }
    // Two places for computer players, and both are taken by people
    await fill(2);
    await expect(page.getByText('Difficulty')).toHaveCount(0);
  }
});

test('against each other is chosen at first, below it comes the mode, and the harder one says what it does', async ({ page }) => {
  await page.goto('/');
  await page.locator('.item').first().waitFor();
  await page.keyboard.press('a');
  await expect(page.locator('.switch.on .half.at')).toHaveText('Against each other');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.row.on')).toContainText('Mode');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.row.on .value')).toHaveText('Collision course');
  await expect(page.getByText('It all bounces')).toBeVisible();
  await page.evaluate(() => (window as unknown as Inside).sidera.start());
  expect(await page.evaluate(() => (window as unknown as Inside).sidera.match!.world.mode)).toBe('billiards');
});
