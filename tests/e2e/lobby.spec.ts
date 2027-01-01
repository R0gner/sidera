/** In the test lobby: everybody is there already, with each of the inputs */
import { expect, test } from '@playwright/test';
import { openLobby, surfaceText } from 'couchgames-sdk/playwright';
import type { Inside } from './helpers.ts';

const game = `http://localhost:${process.env['SIDERA_PORT']}/`;

test('a match with a controller, a phone and the keyboard, to the result and back', async ({ browser }) => {
  const lobby = await openLobby(browser, { game, shared: 'de', people: [{ name: 'Ada', input: 'keyboard' }, { name: 'Ben', input: 'controller', pad: 0 }, { name: 'Cem', input: 'controller' }] });
  try {
    const page = lobby.game(), frame = await lobby.frame(), id = (name: string) => `person:${lobby.idOf(name)}`;
    await expect(page.locator('.place.person')).toHaveCount(3);
    await expect(page.getByText('Cem')).toBeVisible();
    expect(surfaceText(await lobby.surface())).toBe('');
    // A tap is no start, and nobody leaves with one: it brings the next tail, and after the last one the first
    const tail = (): Promise<string> => frame.evaluate((of) => (window as unknown as Inside).sidera.seats.of(of)!.tail, id('Ben'));
    const first = await tail(), seen = new Set([first]);
    // A tap of 100 ms can get lost between two late pictures, so it is not counted how many it takes
    for (let i = 0; i < 24 && !(seen.size > 1 && (await tail()) === first); i++) { await lobby.press('Ben', 'rt'); seen.add(await tail()); }
    expect(await tail()).toBe(first);
    expect(seen.size).toBeGreaterThan(5);
    await expect(page.locator('.place.person')).toHaveCount(3);
    await expect(page.getByText(/^Runde 1/)).toHaveCount(0);
    await lobby.press('Cem', 'rt', 900);
    await expect(page.getByText(/^Runde 1/)).toBeVisible();
    await frame.evaluate(() => { const g = (window as unknown as Inside).sidera; while (g.match!.phase === 'ready') g.skip(1); });
    // Whatever somebody presses is theirs. Nobody can go out meanwhile.
    await frame.evaluate(() => {
      const { match, scene } = (window as unknown as Inside).sidera, was = scene.happened.bind(scene), heard: number[] = [];
      match!.world.spheres = [];
      match!.world.stars = match!.world.stars.filter((s) => !match!.players.find((p) => p.place === s.id)!.bot);
      Object.assign(window, { heard });
      scene.happened = (e, m) => { for (const h of e) if (['hold', 'release', 'dash', 'refused'].includes(h.type) && 'star' in h) heard.push(h.star); was(e, m); };
    });
    const pressed = async (name: string, how: () => Promise<void>): Promise<void> => {
      await frame.evaluate(() => { (window as unknown as { heard: number[] }).heard.length = 0; });
      await how();
      await expect.poll(() => frame.evaluate((of) => { const place = (window as unknown as Inside).sidera.seats.of(of)!.place, { heard } = window as unknown as { heard: number[] }; return heard.length > 0 && heard.every((h) => h === place); }, id(name))).toBe(true);
    };
    await pressed('Ben', () => lobby.press('Ben', 'x'));
    await pressed('Cem', () => lobby.press('Cem', 'rt'));
    await pressed('Ada', () => lobby.page().keyboard.press('g'));
    await frame.evaluate(() => { const g = (window as unknown as Inside).sidera; while (g.match!.phase !== 'done') g.skip(1); });
    await expect.poll(() => lobby.results.length).toBe(1);
    await expect(page.locator('.glory')).toBeVisible();
    expect(surfaceText(await lobby.surface())).toBe('');
    // Going back opens the menu, and from there it is one more press into the lobby. Held for a moment: a short tap can get lost between two late pictures of the celebration.
    await lobby.press('Ben', 'x', 400);
    await expect(page.getByText('Andere Spiele')).toBeVisible();
    expect(surfaceText(await lobby.surface())).toBe('');
    lobby.check();
  } finally { await lobby.close(); }
});

test('people come late, fall asleep and leave in the middle of a match', async ({ browser }) => {
  const lobby = await openLobby(browser, { game, people: [{ name: 'Ada', input: 'keyboard' }, { name: 'Ben', input: 'controller' }] });
  try {
    const page = lobby.game();
    // Nothing that has only just appeared is clicked by accident
    await lobby.page().waitForTimeout(700);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByText(/^Round 1/)).toBeVisible();
    expect(await lobby.join({ name: 'Maximiliane-Zoe', input: 'controller' })).toBe(true);
    await expect(page.locator('.place.taken')).toHaveCount(4);
    await expect(page.getByText('Maximiliane-Zoe')).toBeAttached();
    await lobby.sleep('Ben');
    await expect(page.locator('.place.away')).toHaveCount(1);
    await lobby.wake('Ben');
    lobby.leave('Ben');
    await expect(page.getByText('Ben')).toHaveCount(0);
    lobby.leave('Maximiliane-Zoe');
    await lobby.reload();
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
    lobby.check();
  } finally { await lobby.close(); }
});

test('eight with long names fit on every page', async ({ browser }) => {
  const names = ['Maximiliane-Zoe', 'Bartholomaeus W', 'Anna-Magdalena', 'Wolfgang-Werner', 'Christina-Marie', 'Alexandra Wagner', 'Konstantin Mohr', 'Friederike Baum'];
  const lobby = await openLobby(browser, { game, shared: 'de', people: names.map((name, i) => ({ name, input: i ? 'controller' as const : 'keyboard' as const })) });
  try {
    const frame = await lobby.frame();
    expect(surfaceText(await lobby.surface())).toBe('');
    await frame.evaluate(() => { const g = (window as unknown as Inside).sidera; g.start(); while (g.match!.phase !== 'over') g.skip(1); g.match!.left = 1e6; g.skip(220); g.still = 1e6; g.resized(); });
    // The points have arrived: whoever overtakes passes above the others
    expect(surfaceText(await lobby.surface())).toBe('');
    lobby.check();
  } finally { await lobby.close(); }
});
