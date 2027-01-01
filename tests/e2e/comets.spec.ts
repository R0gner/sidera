/** The page with the comets: everybody chooses the sign in their head with their own button, all at the same time */
import { expect, test, type Page } from '@playwright/test';
import { openLobby } from 'couchgames-sdk/playwright';
import { pad, withPad, type Inside } from './helpers.ts';

const signs = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as Inside).sidera.seats.people.map((s) => s.sign)), mates = (page: Page) => page.locator('.mate'), title = (page: Page) => page.getByRole('heading', { name: 'Comets' });

test('two keys and a controller, each for themselves, and it is kept', async ({ page }) => {
  await withPad(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.keyboard.press('a'); await page.keyboard.press('l');
  await pad(page, 0);
  await expect(page.locator('.place.person')).toHaveCount(3);
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
  await expect(page.locator('.item.on')).toHaveText('Comets');
  await page.keyboard.press('ArrowRight');
  await expect(title(page)).toBeVisible();
  await expect(mates(page)).toHaveCount(3);
  const before = await page.evaluate(() => (window as unknown as Inside).sidera.seats.people.map((s) => s.tail));
  await page.keyboard.press('a');
  await expect.poll(() => signs(page)).toEqual(['arrow', 'none', 'none']);
  await page.keyboard.press('l'); await page.keyboard.press('l');
  await pad(page, 0); await pad(page, 0); await pad(page, 0);
  await expect.poll(() => signs(page)).toEqual(['arrow', 'eye', 'rocket']);
  await expect(mates(page).nth(2)).toContainText('Rocket');
  // Held it does not begin, arrows choose nothing, and the tails are as they were
  await page.keyboard.down('a'); await page.waitForTimeout(900); await page.keyboard.up('a');
  await page.keyboard.press('ArrowRight');
  expect(await signs(page)).toEqual(['eye', 'eye', 'rocket']);
  expect(await page.evaluate(() => { const g = (window as unknown as Inside).sidera; return [g.page, ...g.seats.people.map((s) => s.tail)]; })).toEqual(['home', ...before]);
  // Somebody comes only now
  await page.keyboard.press('Enter');
  await expect(mates(page)).toHaveCount(4);
  await pad(page, 2);
  await expect(title(page)).toHaveCount(0);
  await expect(page.locator('.item.on')).toHaveText('Comets');
  await expect(page.locator('.place.person')).toHaveCount(4);
  await page.reload();
  await page.locator('h1').waitFor();
  await page.keyboard.press('l');
  await expect.poll(() => signs(page)).toEqual(['eye']);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  test('with fingers one taps on ones own, and joins there as well', async ({ page }) => {
    await page.goto('/');
    await page.locator('.place').nth(0).tap();
    // A page that has only just opened takes no click yet
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Kometen' }).tap();
    await expect(page.getByText('Deinen Kometen antippen: anderes Zeichen')).toBeVisible();
    await expect(mates(page)).toHaveCount(2);
    await page.getByRole('button', { name: 'Wega' }).tap();
    await expect(page.getByRole('button', { name: 'Wega, Pfeilspitze' })).toBeVisible();
    await page.locator('.comets').getByRole('button', { name: 'Frei' }).tap();
    await expect(mates(page)).toHaveCount(3);
    await mates(page).nth(1).tap();
    await expect.poll(() => signs(page)).toEqual(['arrow', 'arrow']);
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Zurück' }).tap();
    await expect(page.locator('.place.person')).toHaveCount(2);
  });
});

test('in the lobby', async ({ browser }) => {
  const lobby = await openLobby(browser, { game: `http://localhost:${process.env['SIDERA_PORT']}/`, shared: 'de', people: [{ name: 'Ada', input: 'keyboard' }, { name: 'Ben', input: 'controller', pad: 0 }] });
  try {
    const page = lobby.game(), frame = await lobby.frame(), of = (name: string): Promise<string> => frame.evaluate((id) => (window as unknown as Inside).sidera.seats.of(id)!.sign, `person:${lobby.idOf(name)}`);
    await lobby.page().waitForTimeout(700);
    await page.getByRole('button', { name: 'Kometen' }).click();
    await expect(page.locator('.mate')).toHaveCount(2);
    await lobby.press('Ben', 'rt', 200);
    await expect.poll(() => of('Ben')).toBe('arrow');
    expect(await of('Ada')).toBe('none');
    await lobby.page().keyboard.press('g');
    await expect.poll(() => of('Ada')).toBe('arrow');
    // Going back is no sign
    await lobby.press('Ben', 'x', 200);
    await expect(page.locator('.comets')).toHaveCount(0);
    expect(await of('Ben')).toBe('arrow');
    lobby.check();
  } finally { await lobby.close(); }
});
