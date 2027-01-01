/** The design lab: what it changes is seen at once, also in the middle of a round, and stays on this device */
import { expect, test, type Page } from '@playwright/test';
import { hold, listening, opened, pad, until, withPad, type Inside } from './helpers.ts';

const look = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as Inside).sidera.options.spheres);
const value = (page: Page) => page.locator('.lab .row', { hasText: /^(Spheres|Kugeln)/ }).locator('.value'), design = (page: Page) => page.locator('.lab .row', { hasText: /^Design/ }).locator('.value');

test('by keys alone in the middle of a round: the spheres behind it change at once, and the round goes on', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('a');
  await hold(page, 'a');
  await until(page, 'fly');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Pause')).toBeVisible();
  const before = await page.evaluate(() => JSON.stringify((window as unknown as Inside).sidera.match!.world));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Design lab' })).toBeVisible();
  await expect(value(page)).toHaveText('Moons');
  await page.keyboard.press('ArrowDown');
  // One of them, beside the page that lies above it
  const painted = (): Promise<string> => page.evaluate(() => {
    const game = (window as unknown as Inside).sidera, { left, top, scale } = game.layout.sky, c = document.createElement('canvas'), dense = document.querySelector('canvas')!.width / innerWidth;
    Object.assign(game.match!.world.spheres[0]!, { x: 20, y: 20 }); game.scene.before(game.match!);
    (game as unknown as { paint: (seconds: number, played: number) => void }).paint(0, 0);
    c.width = c.height = 40; c.getContext('2d')!.drawImage(document.querySelector('canvas')!, (left + 18 * scale) * dense, (top + 18 * scale) * dense, 4 * scale * dense, 4 * scale * dense, 0, 0, 40, 40);
    return c.toDataURL();
  });
  const world = await page.evaluate(() => JSON.stringify((window as unknown as Inside).sidera.match!.world));
  expect(world).toBe(before);
  const seen = new Set([await painted()]);
  for (const name of ['Globes', 'Satellites', 'Plain']) { await page.keyboard.press('ArrowRight'); await expect(value(page)).toHaveText(name); seen.add(await painted()); }
  expect(seen.size).toBe(4);
  await page.keyboard.press('ArrowRight');
  await expect(value(page)).toHaveText('Moons');
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await expect(value(page)).toHaveText('Satellites');
  // Back leads to the menu first, and from there to the round
  await page.keyboard.press('Escape');
  await expect(page.locator('.item.on')).toHaveText('Design lab');
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Inside).sidera.match!.phase)).toBe('fly');
  await page.reload();
  await page.locator('h1').waitFor();
  expect(await look(page)).toBe('satellites');
});

test('with a controller alone, on the first page', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  const menu = page.getByRole('heading', { name: 'Menu' }), lab = page.getByRole('heading', { name: 'Design lab' });
  await pad(page, 9);
  await expect(menu).toBeVisible();
  await pad(page, 13); await pad(page, 13); await pad(page, 0);
  await expect(lab).toBeVisible();
  await pad(page, 13); await pad(page, 15);
  await expect(value(page)).toHaveText('Globes');
  await pad(page, 2);
  await expect(menu).toBeVisible();
  await pad(page, 0);
  await expect(lab).toBeVisible();
  // The menu button leads back as well: to the menu, and from there out of it
  await pad(page, 9);
  await expect(menu).toBeVisible();
  await pad(page, 9);
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.locator('.place.person')).toHaveCount(0);
});

test('the sample moves, and shows free spheres and those of players', async ({ page }) => {
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.pause(); g.above = 'lab'; g.resized(); });
  const picture = (): Promise<string> => page.locator('.sample').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  for (const name of ['Moons', 'Globes', 'Satellites', 'Plain']) {
    await expect(value(page)).toHaveText(name);
    const first = await picture();
    await expect.poll(picture).not.toBe(first);
    await page.getByRole('button', { name: 'Spheres: More' }).click();
  }
});

test('another design changes everything at once, in the middle of a round, and the round stays as it is', async ({ page }) => {
  const wrong: string[] = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  await page.goto('/');
  await page.keyboard.press('a');
  await hold(page, 'a');
  await until(page, 'fly');
  await page.keyboard.press('Escape');
  // Keys pressed in the same picture as Escape would come before the menu is there
  await expect(page.getByText('Pause')).toBeVisible();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  const world = (): Promise<string> => page.evaluate(() => JSON.stringify((window as unknown as Inside).sidera.match!.world)), before = await world();
  // What lies beside the sheet, and the colours of the pages
  const seen = (): Promise<string> => page.evaluate(() => { const c = document.querySelector('canvas')!, [r, g, b] = c.getContext('2d')!.getImageData(Math.round(c.width * 0.02), Math.round(c.height * 0.5), 1, 1).data; return `${r} ${g} ${b}`; }), night = (): Promise<string> => page.evaluate(() => `${getComputedStyle(document.body).backgroundColor} ${document.querySelector('meta[name="theme-color"]')!.getAttribute('content')}`);
  await expect(design(page)).toHaveText('Poster');
  const fields = new Set([await seen()]), nights = new Set([await night()]);
  for (const name of ['Glowing', 'Star chart', 'Spaceship']) {
    await page.keyboard.press('ArrowRight');
    await expect(design(page)).toHaveText(name);
    await page.waitForTimeout(150);
    fields.add(await seen()); nights.add(await night());
  }
  expect([fields.size, nights.size]).toEqual([4, 4]);
  expect(await world()).toBe(before);
  await page.reload();
  await page.locator('h1').waitFor();
  expect(await page.evaluate(() => [(window as unknown as Inside).sidera.options.design, document.documentElement.dataset['design']])).toEqual(['ship', 'ship']);
  expect(wrong).toEqual([]);
});

/** Whether the surface of the moon has come is seen on a ball of it: a plain one has hardly any shades */
const shades = (page: Page): Promise<number> => page.evaluate(() => {
  const game = (window as unknown as Inside).sidera, p = game.match!.world.planets[6]!, { left, top, scale } = game.layout.sky, c = document.querySelector('canvas')!, dense = c.width / innerWidth, n = Math.ceil(1.6 * scale * dense);
  const { data } = c.getContext('2d')!.getImageData(Math.round((left + p.x * scale) * dense - n / 2), Math.round((top + p.y * scale) * dense - n / 2), n, n);
  // How much pixels beside each other differ
  let sum = 0;
  for (let i = 0; i < data.length - 4; i += 4) sum += Math.abs(data[i]! - data[i + 4]!);
  return sum / (data.length / 4);
});
for (const way of ['in a worker', 'without one']) test(`surfaces come while a round goes on: ${way}`, async ({ page }) => {
  const wrong: string[] = [], flying = async (): Promise<void> => { await page.keyboard.press('a'); await hold(page, 'a'); await until(page, 'fly'); };
  page.on('pageerror', (e) => wrong.push(e.message));
  // At first a worker that never answers, so that the plain ball can be measured however quick the machine is
  await page.addInitScript((without) => {
    if (!sessionStorage.getItem('answers')) { Object.assign(window, { Worker: class { postMessage(): void {} terminate(): void {} } }); return; }
    if (without) Reflect.deleteProperty(window, 'Worker');
  }, way === 'without one');
  await page.addInitScript(() => localStorage.setItem('sidera', JSON.stringify({ design: 'ship', map: 'stones' })));
  await page.goto('/');
  await flying();
  const plain = await shades(page);
  await page.evaluate(() => sessionStorage.setItem('answers', 'yes'));
  await page.reload();
  await flying();
  await expect.poll(() => shades(page), { timeout: 30_000 }).toBeGreaterThan(plain * 1.5 + 1);
  expect(wrong).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  test('with fingers alone', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menü' }).tap();
    await opened(page.getByRole('heading', { name: 'Menü' }));
    await page.locator('.sheet').getByRole('button', { name: 'Designlabor' }).tap();
    await page.getByRole('button', { name: 'Kugeln: Mehr' }).tap(); await page.getByRole('button', { name: 'Kugeln: Mehr' }).tap();
    await expect(value(page)).toHaveText('Trabanten');
    await page.waitForTimeout(600);
    await page.locator('.lab').getByRole('button', { name: 'Zurück' }).tap();
    await opened(page.getByRole('heading', { name: 'Menü' }));
    expect(await look(page)).toBe('satellites');
    // From the first page it is one tap, and back leads there
    await page.locator('.sheet').getByRole('button', { name: 'Zurück' }).tap();
    await expect(page.locator('.sheet')).toHaveCount(0);
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Designlabor' }).tap();
    await opened(page.getByRole('heading', { name: 'Designlabor' }));
    await page.locator('.lab').getByRole('button', { name: 'Zurück' }).tap();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.sheet')).toHaveCount(0);
  });
});

test('another music in the middle of a round: it is heard at once, without a gap, and with what fits the round', async ({ page }) => {
  const strength = await listening(page), sound = () => page.evaluate(() => { const { now, going } = (window as unknown as Inside).sidera['sound'] as unknown as { now: { music: string; score: { step?: number; phase?: string } }; going: unknown[] }; return { music: now.music, step: now.score.step ?? -1, phase: now.score.phase, going: going.length }; });
  await page.goto('/');
  await page.keyboard.press('a');
  await hold(page, 'a');
  await until(page, 'fly');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Pause')).toBeVisible();
  // Somewhere in the middle
  await page.evaluate(() => { const { world } = (window as unknown as Inside).sidera.match!; world.tick = 40 * 60; world.spheres.forEach((s, i) => { s.owner = i % 2; }); });
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  const row = page.locator('.lab .row', { hasText: 'Music' });
  await expect(row.locator('.value')).toHaveText('As before');
  await expect.poll(strength, { timeout: 30_000 }).toBeGreaterThan(0.005);
  await page.waitForTimeout(4000);
  const least = async (seconds: number): Promise<number> => { let all = 1; for (const end = Date.now() + seconds * 1000; Date.now() < end;) { all = Math.min(all, await strength()); await page.waitForTimeout(50); } return all; };
  // Counted before, or a press too many follows while the page still shows the one before
  const down = await page.evaluate(() => { const g = (window as unknown as Inside).sidera; return g.items.findIndex((it) => it.id === 'music') - g.chosen; });
  for (let i = 0; i < down; i++) await page.keyboard.press('ArrowDown');
  await expect(row).toHaveClass(/\bon\b/);
  await page.keyboard.press('ArrowRight');
  await expect(row.locator('.value')).toHaveText('New');
  await expect.poll(async () => (await sound()).music, { timeout: 20_000 }).toBe('new');
  expect(await least(5)).toBeGreaterThan(0.002);
  const now = await sound();
  expect(now.phase).toBe('fly'); expect(now.step).toBeGreaterThan(1); expect(now.going).toBe(0);
  // And back, turned quicker than it can go over
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await sound()).music).toBe('before');
  expect(await least(5)).toBeGreaterThan(0.002);
  expect((await sound()).going).toBe(0);
  await page.keyboard.press('ArrowRight');
  await page.reload();
  await page.locator('h1').waitFor();
  expect(await page.evaluate(() => (window as unknown as Inside).sidera.options.music)).toBe('new');
});
