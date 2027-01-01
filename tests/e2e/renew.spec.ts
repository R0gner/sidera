/** A new version comes by itself between two rounds, and nothing is needed from the server while a match goes on */
import { expect, test, type Page } from '@playwright/test';
import { openLobby } from 'couchgames-sdk/playwright';
import type { Inside } from './helpers.ts';
import { hold, until } from './helpers.ts';

/** What the server hands out: the page says which version it is, as deploy/release.mjs writes it */
async function serve(page: Page): Promise<{ online: string; answer: string | null; loads: number }> {
  const server = { online: 'one', answer: null as string | null, loads: 0 };
  await page.route((url) => url.pathname === '/', async (route) => {
    const from = await route.fetch();
    if (route.request().isNavigationRequest()) server.loads++;
    await route.fulfill({ response: from, body: (await from.text()).replace('<head>', `<head><meta name="build" content="${server.online}">`) });
  });
  await page.route('**/version.json', (route) => route.fulfill({ contentType: 'application/json', body: server.answer ?? JSON.stringify({ build: server.online, commit: 'x' }) }));
  return server;
}
const look = (page: Page): Promise<boolean> => page.evaluate(async () => { const { update } = (window as unknown as Inside).sidera; await update.look(); return update.due; });
const state = (page: Page) => page.evaluate(() => { const { match, seats, page: at } = (window as unknown as Inside).sidera; return { at, phase: match?.phase, round: match?.round, goal: match?.goal, points: match?.players.map((p) => [p.place, p.bot, p.points]), people: seats.people.map((s) => [s.place, s.source, s.tail]) }; });

test('after a round the match goes on in the new version, with everybody and all points', async ({ page }) => {
  const server = await serve(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  for (const key of ['a', 'l', 'l']) await page.keyboard.press(key);
  await hold(page, 'a');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  server.online = 'two';
  expect(await look(page)).toBe(true);
  // Never in the middle of a round, and not before the points have arrived
  await until(page, 'over');
  await page.evaluate(() => (window as unknown as Inside).sidera.skip(100));
  const before = await state(page);
  expect(server.loads).toBe(1);
  await page.evaluate(() => { const g = (window as unknown as Inside).sidera; g.match!.left = 2; });
  await expect(page.getByText(/^Round 2/)).toBeVisible();
  await expect(page.getByText('New version')).toBeVisible();
  const after = await state(page);
  expect(after).toMatchObject({ at: 'match', round: 2, goal: before.goal, points: before.points, people: before.people });
  expect(server.loads).toBe(2);
  // Their key still is theirs
  await until(page, 'fly');
  await page.keyboard.press('l');
  await expect.poll(() => page.evaluate(() => { const s = (window as unknown as Inside).sidera.match!.world.stars.find((q) => q.id === 1)!; return s.hold >= 0 || s.dash > 0 || s.rest > 0 || s.out >= 0; })).toBe(true);
  await expect(page.getByText('New version')).toBeHidden();
  expect(await look(page)).toBe(false);
});

test('on the first page it comes once nobody presses anything, and only once', async ({ page }) => {
  const server = await serve(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.keyboard.press('k');
  await expect(page.locator('.place.person')).toHaveCount(1);
  // Nothing that makes sense, or a page that is not there yet: it stays
  for (const answer of ['<html>', '{}', '[]', 'null', '{"build":7}', '{"build":""}', '{"build":"<b>"}', '{"build":"two"}']) { server.answer = answer; expect(await look(page), answer).toBe(false); }
  server.answer = null;
  await page.context().setOffline(true);
  await page.route('**/version.json', (route) => route.abort(), { times: 1 });
  expect(await look(page)).toBe(false);
  await page.context().setOffline(false);
  server.online = 'two';
  await page.keyboard.down('k');
  const held = page.waitForTimeout(300).then(() => state(page));
  void look(page).catch(() => undefined);
  expect((await held).people).toHaveLength(1);
  await page.keyboard.up('k');
  await expect.poll(() => server.loads).toBe(2);
  await expect(page.locator('.place.person')).toHaveCount(1);
  // The server says something else than the page it hands out: not a second time for the same one
  server.answer = '{"build":"three"}';
  expect(await look(page)).toBe(false);
  expect(server.loads).toBe(2);
});

test('the same version is not loaded twice, even if the page that comes is still the old one', async ({ page }) => {
  const server = await serve(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.evaluate(() => sessionStorage.setItem('sidera tried', 'two'));
  server.online = 'two';
  expect(await look(page)).toBe(false);
});

test('after a match another one begins in the new version at once', async ({ page }) => {
  const server = await serve(page);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await hold(page, 's');
  await hold(page, 's');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  await until(page, 'done');
  await page.evaluate(() => (window as unknown as Inside).sidera.skip(300));
  server.online = 'two';
  expect(await look(page)).toBe(true);
  await page.waitForTimeout(800);
  expect(server.loads).toBe(1);
  await hold(page, 's');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  expect(server.loads).toBe(2);
  expect((await state(page)).people).toHaveLength(1);
});

test('the whole screen comes back with the next key', async ({ page }) => {
  const server = await serve(page), full = (): Promise<boolean> => page.evaluate(() => !!document.fullscreenElement);
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.keyboard.press('Escape');
  // What has only just appeared is not clicked by accident
  await page.waitForTimeout(600);
  await page.getByText('Full screen').click();
  await expect.poll(full).toBe(true);
  await page.evaluate(() => (window as unknown as Inside).sidera.goOn());
  server.online = 'two';
  void look(page).catch(() => undefined);
  await expect.poll(() => server.loads).toBe(2);
  await page.locator('h1').waitFor();
  expect(await full()).toBe(false);
  await page.keyboard.press('a');
  await expect.poll(full).toBe(true);
});

test('the server goes away in the middle of a match: it is played to its end, and nothing is asked for', async ({ page }) => {
  await page.goto('/');
  await page.locator('h1').waitFor();
  await page.keyboard.press('a');
  await page.waitForLoadState('networkidle');
  // The icon is fetched by the browser for its own tab, whenever it likes
  const asked: string[] = [], errors: string[] = [];
  page.on('request', (r) => { if (!r.url().endsWith('/icon.svg')) asked.push(r.url()); }); page.on('pageerror', (e) => errors.push(e.message));
  await page.context().setOffline(true);
  await hold(page, 'a');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  for (const phase of ['fly', 'over', 'ready', 'done']) { await until(page, phase); await page.waitForTimeout(300); }
  await page.evaluate(() => (window as unknown as Inside).sidera.skip(300));
  await expect(page.getByRole('button', { name: 'Again' })).toBeVisible();
  await hold(page, 'a');
  await expect(page.getByText(/^Round 1/)).toBeVisible();
  expect([asked, errors]).toEqual([[], []]);
});

test('in the lobby everybody is still there, and the match goes on', async ({ browser }) => {
  const lobby = await openLobby(browser, { game: `http://localhost:${process.env['SIDERA_PORT']}/`, people: [{ name: 'Ada', input: 'keyboard' }, { name: 'Ben', input: 'controller', pad: 0 }, { name: 'Cem', input: 'controller' }] });
  try {
    const page = lobby.game();
    await expect(page.locator('.place.person')).toHaveCount(3);
    await lobby.press('Cem', 'rt', 900);
    await expect(page.getByText(/^Round 1/)).toBeVisible();
    const before = await (await lobby.frame()).evaluate(() => {
      const g = (window as unknown as Inside).sidera;
      for (let i = 0; i < 400_000 && g.match!.phase !== 'over'; i++) g.skip(1);
      // As if there were a newer one: what the server says is played above
      Object.assign(g.update, { waiting: { build: 'two', seen: performance.now() } });
      const points = g.match!.players.map((p) => [p.place, p.points]);
      g.match!.left = 2;
      return points;
    });
    await expect(page.getByText(/^Round 2/)).toBeVisible();
    const frame = await lobby.frame();
    expect(await frame.evaluate(() => (window as unknown as Inside).sidera.match!.players.map((p) => [p.place, p.points]))).toEqual(before);
    await frame.evaluate(() => { const g = (window as unknown as Inside).sidera; while (g.match!.phase === 'ready') g.skip(1); g.match!.world.spheres = []; Object.assign(window, { heard: [] }); const was = g.scene.happened.bind(g.scene); g.scene.happened = (e, m) => { for (const h of e) if ('star' in h && ['hold', 'release', 'dash', 'refused'].includes(h.type)) (window as unknown as { heard: number[] }).heard.push(h.star); was(e, m); }; });
    // The keyboard belongs to the frame as before, nobody has to click into it
    for (const name of ['Ada', 'Ben', 'Cem']) {
      if (name === 'Ada') await lobby.page().keyboard.press('g', { delay: 200 }); else await lobby.press(name, 'rt', 300);
      await expect.poll(() => frame.evaluate((id) => { const place = (window as unknown as Inside).sidera.seats.of(`person:${id}`)!.place; return (window as unknown as { heard: number[] }).heard.includes(place); }, lobby.idOf(name))).toBe(true);
    }
  } finally { await lobby.close(); }
});
