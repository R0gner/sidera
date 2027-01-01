/** The end of a round and of a match, the time running to the right: node tools/looks/end.mjs <folder> [window] [players]. Needs `npx vite --port 5307`. */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [folder, only, many = '8'] = process.argv.slice(2), SIZES = { tv: [1920, 1080], phone: [915, 412], upright: [412, 915] };
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
await Promise.all(Object.entries(SIZES).filter(([n]) => !only || n === only).map(async ([name, [width, height]]) => {
  const page = await (await browser.newContext({ viewport: { width, height }, locale: 'de-DE', isMobile: height < 1000, hasTouch: height < 1000 })).newPage();
  page.on('pageerror', (e) => console.log(name, e.message));
  await page.goto('http://localhost:5307/'); await page.waitForFunction(() => window.sidera);
  const shot = async (what) => { await page.evaluate(() => { const g = window.sidera; g.still = 1e9; }); await page.waitForTimeout(120); await page.screenshot({ path: `${folder}/${name}-${what}.png` }); };
  await page.evaluate((n) => { const g = window.sidera; for (const k of 'asdfjklp'.slice(0, n)) g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k }); g.options.fill = 0; g.start(); [3, 12, 6, 15, 7, 14, 10, 5].forEach((p, i) => { if (g.match.players[i]) g.match.players[i].points = p; }); g.match.goal = 24; while (g.match.phase !== 'fly') g.skip(1); g.match.world.stars.forEach((s, i) => { s.out = i === 5 % n ? -1 : 10 + ((i * 3) % 8); }); while (g.match.phase !== 'over') g.skip(1); }, Number(many));
  let at = 0;
  for (const to of [75, 110, 165, 180, 200]) { await page.evaluate((n) => window.sidera.skip(n), to - at); at = to; await shot(`tally-${to}`); }
  // The last round of the match
  await page.evaluate((n) => { const g = window.sidera; while (g.match.phase !== 'fly') g.skip(1); const w = g.match.players[3 % n]; w.points = 23; g.match.world.stars.forEach((s, i) => { s.out = s.id === w.place ? -1 : 10 + i; }); while (g.match.phase !== 'over') g.skip(1); }, Number(many));
  await page.evaluate(() => window.sidera.skip(170)); await shot('burst');
  await page.evaluate(() => { const g = window.sidera; while (g.match.phase !== 'done') g.skip(1); }); at = 0;
  for (const to of [30, 90, 200, 330]) { await page.evaluate((n) => window.sidera.skip(n), to - at); at = to; await shot(`won-${to}`); }
}));
await browser.close();
