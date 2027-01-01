/** On its own address: joining, leaving, and a match with each input alone */
import { expect, test, type Page } from '@playwright/test';
import { listening, hold, LETTERS, opened, pad, tight, until, withPad, wrong, type Inside } from './helpers.ts';

const people = (page: Page) => page.locator('.place.person');
test('a key joins, every tap brings another tail, and after the last one the place is free again', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Any key or button joins')).toBeVisible();
  await page.keyboard.press('q');
  await expect(people(page)).toHaveCount(1);
  await expect(people(page)).toContainText('Vega');
  await expect(people(page).locator('kbd')).toHaveText('Q');
  await expect(page.getByText('Tap your button: another tail. Hold: start.')).toBeVisible();
  const tail = (): Promise<string | undefined> => page.evaluate(() => (window as unknown as Inside).sidera.seats.people[0]?.tail), seen = [await tail()];
  for (let i = 1; i < 8; i++) { await page.keyboard.press('q'); await expect.poll(tail).not.toBe(seen.at(-1)); seen.push(await tail()); }
  expect(new Set(seen).size).toBe(8);
  await page.keyboard.press('q');
  await expect(people(page)).toHaveCount(0);
  // Whoever comes again begins with the first one, and not where the next tap would throw them out
  await page.keyboard.press('q');
  await expect.poll(tail).toBe(seen[0]);
  await page.getByRole('button', { name: 'Vega leaves' }).click();
  await expect(people(page)).toHaveCount(0);
  // Neither for playing nor for going anywhere else
  for (const key of ['Shift', 'ArrowUp', 'Tab']) await page.keyboard.press(key);
  await expect(people(page)).toHaveCount(0);
  await expect(page.getByText('This key is not for playing')).toBeVisible();
});

test('the letters are its own, and there before the first page', async ({ page }) => {
  await page.goto('/');
  await page.locator('h1').waitFor();
  const fonts = (): Promise<string[]> => page.evaluate(() => Array.from(document.fonts).map((f) => `${f.family} ${f.status}`)), of = async (face: string) => (await fonts()).filter((f) => f.includes(face)), others = async () => (await fonts()).filter((f) => !f.includes('Jost') && !f.endsWith(' unloaded'));
  expect((await of('Jost'))[0]).toBe('Jost loaded');
  // Those that only some names need come a little later, and not in the middle of a match
  await expect.poll(() => of('Jost')).toEqual(['Jost loaded', 'Jost loaded']);
  // Another typeface is only fetched for whoever is about to choose one
  expect(await others()).toEqual([]);
  // A page takes no click in its first moment
  await page.waitForTimeout(600);
  await page.evaluate(() => (window as unknown as Inside).sidera.click('lab'));
  await expect.poll(async () => (await others()).length).toBe(7);
});

test('held counts in seconds, however slow the pictures are', async ({ page }) => {
  await page.addInitScript(() => { const next = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => window.setTimeout(() => next(f), 180); });
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.keyboard.press('a');
  await expect(people(page)).toHaveCount(1);
  await hold(page, 'a');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
});

test('held counts also if a picture takes longer than that', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('a');
  await expect(people(page)).toHaveCount(1);
  // Nothing moves for a second, and both have come when it goes on
  await page.evaluate(() => { const next = window.requestAnimationFrame.bind(window), until = performance.now() + 1500; window.requestAnimationFrame = (f) => { const wait = (): number => next((now) => (performance.now() < until ? wait() : f(now))); return wait(); }; });
  await hold(page, 'a');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
});

test('a key and a controller keep their tail on this device, whichever button it is next time', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  const tails = (): Promise<string[]> => page.evaluate(() => (window as unknown as Inside).sidera.seats.people.map((s) => s.tail));
  await page.keyboard.press('a'); await page.keyboard.press('a');
  await pad(page, 7); await pad(page, 7); await pad(page, 7);
  await expect.poll(tails).toEqual(['flames', 'sparks']);
  await page.reload();
  await page.keyboard.press('a');
  await pad(page, 0);
  await expect.poll(tails).toEqual(['flames', 'sparks']);
});
test('the left button of a controller leaves, and only then is that said', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  const hint = page.locator('.hint').getByText('Leave', { exact: true });
  await pad(page, 2);
  await expect(people(page)).toHaveCount(0);
  await expect(hint).toHaveCount(0);
  // Two at one controller: the one who has come last goes first
  await pad(page, 0); await pad(page, 7);
  await expect(people(page)).toHaveCount(2);
  await expect(hint).toBeVisible();
  await pad(page, 2);
  await expect(people(page)).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as Inside).sidera.seats.people[0]!.source)).toBe('pad:0:0');
  await pad(page, 2);
  await expect(people(page)).toHaveCount(0);
  await expect(hint).toHaveCount(0);
});

test('let go and pressed again between two pictures: nobody is thrown out', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.down('a');
  await expect(people(page)).toHaveCount(1);
  // All within one picture, in the order in which it happened
  await page.evaluate(async () => {
    const key = (type: string): boolean => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyA', key: 'a', bubbles: true }));
    key('keyup');
    for (const begun = performance.now(); performance.now() - begun < 20;);
    key('keydown');
    await new Promise((done) => { setTimeout(done, 1000); });
    key('keyup');
  });
  await expect(page.getByText(/^Round 1/)).toBeVisible();
});

test('eight at one keyboard, by keys alone from the first page to another match', async ({ page }) => {
  await page.goto('/');
  for (const key of LETTERS) await page.keyboard.press(key);
  await expect(people(page)).toHaveCount(8);
  // Another length, with the arrows: below the switch and the mode
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.row.on .value')).toHaveText(/^Short, \d+ points$/);
  await hold(page, 'd');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  await until(page, 'fly');
  // Every press is the one of its own star
  const did = await page.evaluate(() => { const { stars } = (window as unknown as Inside).sidera.match!.world; return stars.map((s) => s.id); });
  expect(did).toHaveLength(8);
  await page.keyboard.press('p');
  await expect.poll(() => page.evaluate(() => { const s = (window as unknown as Inside).sidera.match!.world.stars.find((q) => q.id === 7)!; return s.hold >= 0 || s.dash > 0 || s.rest > 0 || s.out >= 0; })).toBe(true);
  await until(page, 'done');
  await expect(page.locator('.glory')).toContainText(/\w/);
  // Nobody presses the celebration away
  await hold(page, 'a');
  await expect(page.locator('.glory')).toBeVisible();
  await expect(page.getByText('Again', { exact: true })).toBeVisible();
  await hold(page, 'a');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  // Escape stops it, but not with one press
  await page.keyboard.press('Escape');
  await expect(page.getByText('Pause')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Stop this match?')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Pause')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Stop this match?')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(people(page)).toHaveCount(8);
});

test('with one controller alone, also two people at it', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await pad(page, 0);
  await pad(page, 5);
  await expect(people(page)).toHaveCount(2);
  await expect(people(page).nth(1).locator('kbd')).toHaveText('RB 1');
  await pad(page, 2);
  await expect(people(page)).toHaveCount(1);
  // Up from the first row is the last one, then the comets, and above them the difficulty
  await pad(page, 12); await pad(page, 12); await pad(page, 12);
  await pad(page, 15);
  await expect(page.locator('.row.on .value')).toHaveText('Hard');
  await pad(page, 0, 900);
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  await pad(page, 9);
  await expect(page.getByText('Pause')).toBeVisible();
  await expect(page.locator('.hint kbd').first()).toHaveText('A');
  await pad(page, 2);
  await expect(page.getByText('Pause')).toHaveCount(0);
  await until(page, 'done');
  await expect(page.getByText('Again', { exact: true })).toBeVisible();
  await pad(page, 15);
  await pad(page, 13);
  await pad(page, 0, 900);
  await expect(people(page)).toHaveCount(1);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  test('with fingers alone, one of them at each side', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Platz antippen und mitmachen')).toBeVisible();
    await page.locator('.place').nth(0).tap();
    await page.locator('.place').nth(6).tap();
    await expect(people(page)).toHaveCount(2);
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Los', exact: true }).tap();
    await expect(page.getByText(/^Runde 1/)).toBeVisible();
    await until(page, 'fly');
    // Whoever taps on the right half is the one on the right
    await page.evaluate(() => { const { stars } = (window as unknown as Inside).sidera.match!.world; for (const s of stars) Object.assign(s, { hold: -1, dash: 0, rest: 30 }); });
    const heard = page.evaluate(() => new Promise<number>((done) => { const { scene } = (window as unknown as Inside).sidera, was = scene.happened.bind(scene); scene.happened = (e, m) => { const p = e.find((h) => h.type === 'refused' || h.type === 'hold'); if (p && 'star' in p && !m.players.find((q) => q.place === p.star)!.bot) done(p.star); was(e, m); }; }));
    await page.touchscreen.tap(700, 200);
    expect(await heard).toBe(6);
    await page.getByRole('button', { name: 'Menü' }).tap();
    await opened(page.getByRole('button', { name: 'Partie beenden' }));
    await page.getByRole('button', { name: 'Partie beenden' }).tap();
    await opened(page.getByRole('button', { name: 'Ja, beenden' }));
    await page.getByRole('button', { name: 'Ja, beenden' }).tap();
    await expect(people(page)).toHaveCount(2);
  });
});

for (const [name, width, height] of [['a desktop window', 1400, 900], ['a phone lying on its side', 915, 412]] as const) test(`the sky fills ${name}, and the next round another one`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.keyboard.press('a');
  await hold(page, 'a');
  await until(page, 'fly');
  const look = () => page.evaluate(() => { const g = (window as unknown as Inside).sidera, { sky } = g.layout; return { left: sky.left, top: sky.top, right: innerWidth - sky.left - sky.width * sky.scale, bottom: innerHeight - sky.top - sky.height * sky.scale, room: 1.6 * sky.scale, sky: { ...g.match!.world.sky } }; });
  // Around it is only the room for its line, WALL.room in src/view/look.ts
  const first = await look();
  for (const gap of [first.left, first.top, first.right, first.bottom]) expect(Math.abs(gap - first.room)).toBeLessThan(1);
  // In the middle of a round all of the sky is still there, with a margin
  await page.setViewportSize({ width: 1000, height: 700 });
  // The window is smaller a moment before the page hears of it
  await expect.poll(() => page.evaluate(() => { const { width, height } = (window as unknown as Inside).sidera.layout; return [width, height]; })).toEqual([1000, 700]);
  const other = await look();
  expect(other.top).toBeGreaterThan(10);
  expect(other.sky).toEqual(first.sky);
  for (const gap of [other.left, other.top, other.right, other.bottom]) expect(gap).toBeGreaterThan(-1);
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.match!.goal = 1e6; });
  await until(page, 'over');
  await until(page, 'ready');
  const next = await look();
  for (const gap of [next.left, next.top, next.right, next.bottom]) expect(Math.abs(gap - next.room)).toBeLessThan(1);
});

/** Every page at its fullest, in both languages */
for (const [design, locale, face] of [['chart', 'en-US', 'jost'], ['chart', 'de-DE', 'fell'], ['ship', 'de-DE', 'oxanium'], ['poster', 'de-DE', 'jost'], ['glow', 'de-DE', 'baloo']] as const) for (const [name, sizes, small] of [['phones', [[915, 412], [360, 560], [560, 360], [412, 915]], true], ['screens', [[1280, 720], [1920, 1080]], false]] as const) {
  test(`nothing is cut off, covered or too small: ${name}, ${locale}, ${design}, ${face}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const context = await browser.newContext({ locale, hasTouch: small, isMobile: small, viewport: { width: sizes[0][0], height: sizes[0][1] } }), page = await context.newPage(), all: string[] = [];
    const look = async (what: string): Promise<void> => {
      for (const [width, height] of sizes) { await page.setViewportSize({ width, height }); await page.waitForTimeout(100); all.push(await wrong(page, `${what} ${width}`, small), ...(await tight(page)).map((t) => `${what}, little room: ${t}`)); }
      await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
    };
    await page.addInitScript((o) => localStorage.setItem('sidera', JSON.stringify({ form: 2, ...o })), { design, face });
    await page.goto('/');
    await look('the empty first page');
    if (small) for (let i = 0; i < 8; i++) await page.locator('.place').nth(i).tap();
    else for (const key of ['Backspace', 'Enter', 'Numpad5', 'PageDown', 'w', 'e', 'r', 't']) await page.keyboard.press(key);
    await expect(people(page)).toHaveCount(8);
    await look('the first page');
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.above = 'comets'; for (const { place } of game.seats.people) for (let i = 0; i <= place; i++) game.sign(place); });
    await look('the comets');
    await page.evaluate(() => (window as unknown as Inside).sidera.goOn());
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.pause(); });
    await look('the menu');
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.above = 'lab'; game.resized(); });
    await look('the design lab');
    await page.evaluate(() => {
      // Whichever map it is, its name is the longest one
      const game = (window as unknown as Inside).sidera, { maps } = game.t, longest = Object.values(maps).sort((a, b) => b.length - a.length)[0]!;
      for (const id of Object.keys(maps)) maps[id] = longest;
      game.goOn(); game.start(); game.match!.round = 12; game.resized();
    });
    await look('before a round');
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.pause(); });
    await look('the pause');
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.goOn(); });
    await until(page, 'over');
    // It stands still while it is looked at
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.match!.players.forEach((p) => { p.points = 88; }); game.match!.left = 1e6; game.skip(220); game.still = 1e6; game.resized(); });
    await look('after a round');
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.pause(); game.above = 'ask'; game.resized(); });
    await look('the question');
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.goOn(); game.match!.players[0]!.points = 99; game.match!.left = 1; });
    await expect(page.locator('.done h1')).toBeVisible();
    await page.evaluate(() => { const game = (window as unknown as Inside).sidera; game.skip(330); game.still = 1e6; });
    await expect(page.locator('.done .item').first()).toBeVisible();
    await look('the end');
    expect(all.filter(Boolean).join('\n')).toBe('');
    await context.close();
  });
}

test.describe('the music', () => {
  for (const music of ['before', 'new']) {
    test(`${music}: it begins with the first press, is off at volume 0 and comes again`, async ({ page }) => {
      const strength = await listening(page);
      await page.addInitScript((m) => localStorage.setItem('sidera', JSON.stringify({ music: m })), music);
      await page.goto('/');
      await page.locator('h1').waitFor();
      expect(await strength()).toBe(0);
      await page.keyboard.press('a', { delay: 30 });
      await expect.poll(strength, { timeout: 30_000 }).toBeGreaterThan(0.005);
      const volume = (to: number): Promise<void> => page.evaluate((v) => (window as unknown as Inside).sidera['sound'].loud(v), to);
      const state = (): Promise<string> => page.evaluate(() => (window as unknown as Inside).sidera['sound']['context']!.state);
      await volume(0);
      await expect.poll(state).toBe('suspended');
      await volume(3);
      await expect.poll(state).toBe('running');
    });
  }
});
