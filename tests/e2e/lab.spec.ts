/** The design lab: what it changes is seen at once, also in the middle of a round, and stays on this device */
import { expect, test, type Page } from '@playwright/test';
import { hold, pad, until, withPad, type Inside } from './helpers.ts';

const look = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as Inside).sidera.options.spheres);
const value = (page: Page) => page.locator('.lab .row .value');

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
  await expect(value(page)).toHaveText('Plain');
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
  for (const name of ['Moons', 'Globes', 'Satellites']) { await page.keyboard.press('ArrowRight'); await expect(value(page)).toHaveText(name); seen.add(await painted()); }
  expect(seen.size).toBe(4);
  await page.keyboard.press('ArrowRight');
  await expect(value(page)).toHaveText('Plain');
  await page.keyboard.press('ArrowLeft');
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
  await pad(page, 9);
  await pad(page, 13); await pad(page, 13); await pad(page, 0);
  await pad(page, 15);
  await expect(value(page)).toHaveText('Moons');
  await pad(page, 2);
  await expect(page.getByRole('heading', { name: 'Menu' })).toBeVisible();
  await pad(page, 0);
  // The menu button leads back as well: to the menu, and from there out of it
  await pad(page, 9);
  await expect(page.getByRole('heading', { name: 'Menu' })).toBeVisible();
  await pad(page, 9);
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.locator('.place.person')).toHaveCount(0);
});

test('the sample moves, and shows free spheres and those of players', async ({ page }) => {
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.pause(); g.above = 'lab'; g.resized(); });
  const picture = (): Promise<string> => page.locator('.sample').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  for (const name of ['Plain', 'Moons', 'Globes', 'Satellites']) {
    await expect(value(page)).toHaveText(name);
    const first = await picture();
    await expect.poll(picture).not.toBe(first);
    await page.getByRole('button', { name: 'Spheres: More' }).click();
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  test('with fingers alone', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menü' }).tap();
    // A page takes no tap in its first moment
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Designlabor' }).tap();
    await page.getByRole('button', { name: 'Kugeln: Weniger' }).tap();
    await expect(value(page)).toHaveText('Trabanten');
    await page.waitForTimeout(600);
    await page.locator('.lab').getByRole('button', { name: 'Zurück' }).tap();
    await expect(page.getByRole('heading', { name: 'Menü' })).toBeVisible();
    expect(await look(page)).toBe('satellites');
  });
});
