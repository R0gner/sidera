/** Nothing flickers: a page comes once, and then only what is another changes */
import { expect, test, type Page } from '@playwright/test';
import { pad, until, withPad, type Inside } from './helpers.ts';

/** Goes up, down, left and right several times. Every picture is looked at, and everything that stood there has to be there still. */
async function still(page: Page, what: string): Promise<void> {
  await page.waitForTimeout(450);
  await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#page *:not(svg *), #places *:not(svg *)')).filter((e) => !e.closest('.value, .hint, .room, .go, .place:not(.person)')), where = new Map(Array.from(document.querySelectorAll('.item, .sheet .hint > *')).map((e) => [e, e.getBoundingClientRect().x]));
    const seen = { gone: new Set<string>(), least: 1, moved: new Set<string>(), on: true }, name = (e: Element): string => `${e.tagName} ${e.className.toString()} ${e.textContent}`;
    const look = (): void => {
      for (const e of all) if (!e.isConnected) seen.gone.add(name(e));
      for (const e of document.querySelectorAll('.sheet')) seen.least = Math.min(seen.least, Number(getComputedStyle(e).opacity));
      for (const [e, x] of where) if (e.isConnected && Math.abs(e.getBoundingClientRect().x - x) > 0.5) seen.moved.add(name(e));
      if (seen.on) requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { seen });
  });
  const rows = await page.locator('.item').count();
  // Right leads away from a row that is a way to another page, and with another typeface every width is another
  const into = () => page.locator('.item.on.into, .item.on.switch, .item.on:has-text("Typeface")').count();
  for (const way of ['ArrowDown', 'ArrowUp']) for (let i = 0; i < rows; i++) {
    await page.keyboard.press(way);
    await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
    for (const turn of ['ArrowLeft', 'ArrowRight']) if (!(await into())) await page.keyboard.press(turn);
  }
  await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
  const { gone, least, moved } = await page.evaluate(() => { const { seen } = window as unknown as { seen: { gone: Set<string>; least: number; moved: Set<string>; on: boolean } }; seen.on = false; return { gone: [...seen.gone], least: seen.least, moved: [...seen.moved] }; });
  expect({ gone, least, moved }, what).toEqual({ gone: [], least: 1, moved: [] });
}

for (const [name, width, height] of [['a television', 1280, 720], ['a lying phone', 915, 412]] as const) test(`choosing and turning changes only that: ${name}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.locator('h1').waitFor();
  for (const key of ['a', 's']) await page.keyboard.press(key);
  await still(page, 'the first page');
  const game = (what: 'pause' | 'goOn' | 'start'): Promise<void> => page.evaluate((w) => (window as unknown as Inside).sidera[w](), what), above = (to: 'lab' | 'ask'): Promise<void> => page.evaluate((a) => { const g = (window as unknown as Inside).sidera; g.above = a; g.resized(); }, to);
  await game('pause');
  // It fades in when it comes
  expect(await page.locator('.sheet').evaluate((e) => getComputedStyle(e).animationName)).toBe('come');
  await still(page, 'the menu');
  await above('lab');
  await still(page, 'the design lab');
  await game('goOn'); await game('start'); await game('pause');
  await still(page, 'the pause');
  await above('ask');
  await still(page, 'the question');
  await game('goOn');
  await until(page, 'done');
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.skip(400); g.still = 1e6; });
  await expect(page.locator('.done .item').first()).toBeVisible();
  await still(page, 'the end');
});

test('the hints say what works there, and no word twice', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.keyboard.press('Escape');
  const hints = (): Promise<string[]> => page.locator('.sheet .hint').evaluate((p) => Array.from(p.querySelectorAll<HTMLElement>('span')).filter((e) => !e.matches('.does') && getComputedStyle(e).visibility === 'visible').map((e) => e.textContent!));
  await expect.poll(hints).toEqual(['EnterChoose', 'EscBack']);
  await page.keyboard.press('ArrowDown');
  await expect.poll(hints).toEqual(['Change', 'EscBack']);
  // A phone in the lobby: its button is called Back already
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; Object.assign(g.input, { device: { kind: 'phone' } }); g.resized(); });
  expect(await hints()).toEqual(['Change', 'Back']);
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.chosen = 0; g.resized(); });
  expect(await hints()).toEqual(['OKChoose', 'Back']);
});

test('the design lab from the first page, and back there', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  const lab = page.getByRole('heading', { name: 'Design lab' }), on = page.locator('.item.on'), people = page.locator('.place.person');
  // By keys: the right arrow, and Enter as long as nobody plays with it
  await page.keyboard.press('ArrowUp');
  await expect(on).toHaveText('Design lab');
  await page.keyboard.press('ArrowRight');
  await expect(lab).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(on).toHaveText('Design lab');
  await expect(page.locator('.sheet')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(lab).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(people).toHaveCount(0);
  // Whoever plays with a button keeps it: a tap is the next tail
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.switch')).toHaveClass(/\bon\b/);
  await pad(page, 0);
  await expect(people).toHaveCount(1);
  await pad(page, 12);
  await expect(on).toHaveText('Design lab');
  await expect(page.locator('.hint').getByText('Open')).toBeVisible();
  await pad(page, 0);
  await expect(lab).toHaveCount(0);
  await pad(page, 15);
  await expect(lab).toBeVisible();
  await pad(page, 2);
  await expect(on).toHaveText('Design lab');
  await expect(people).toHaveCount(1);
});
