/** Every page as a picture, to look at: node tools/looks/pages.mjs <folder> [name]. Needs `npx vite --port 5307`. */
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [folder, only] = process.argv.slice(2), moment = JSON.parse(readFileSync(new URL('crown.json', import.meta.url)));
mkdirSync(folder, { recursive: true });
[3, 9, 6, 12, 7, 4, 10, 5].forEach((points, i) => { moment.players[i].points = points; });
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
const SIZES = { tv: { viewport: { width: 1920, height: 1080 } }, small: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, upright: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } };
await Promise.all(Object.entries(SIZES).filter(([n]) => !only || n === only).map(async ([name, size]) => {
  const page = await (await browser.newContext({ ...size, locale: 'de-DE' })).newPage(), shot = async (what) => { await page.waitForTimeout(450); await page.screenshot({ path: `${folder}/${name}-${what}.png` }); };
  page.on('pageerror', (e) => console.log(name, e.message));
  await page.goto('http://localhost:5307/'); await page.waitForFunction(() => window.sidera);
  await shot('empty');
  await page.evaluate(() => { const g = window.sidera; for (const k of 'asdfjklp') g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k }); g.resized(); });
  await shot('home');
  await page.evaluate((m) => { const g = window.sidera; g.start(); g.still = 1e9; g.resized(); }, moment); await shot('ready');
  await page.evaluate((m) => { const g = window.sidera, { sky } = g.match.world;
    // The moment was kept in 16:9, here it is stretched into this window
    for (const list of [m.world.planets, m.world.stars, m.world.spheres, m.world.rings]) for (const o of list) { o.x *= sky.width / 160; o.y *= sky.height / 90; }
    Object.assign(g.match, m); m.world.sky = sky; g.skip(60); g.still = 1e9; g.behind = 1; g.resized(); }, moment); await shot('match');
  await page.evaluate(() => { const g = window.sidera; g.pause(); g.resized(); }); await shot('pause');
  await page.evaluate(() => { const g = window.sidera; g.above = 'ask'; g.resized(); }); await shot('ask');
  await page.evaluate(() => { const g = window.sidera; g.goOn(); while (g.match.phase !== 'over') g.skip(1); g.skip(200); g.still = 1e9; g.resized(); }); await shot('over');
  await page.evaluate(() => { const g = window.sidera; g.match.players[3].points = 99; g.match.left = 1; g.skip(1); g.skip(330); g.still = 1e9; g.resized(); }); await shot('done');
}));
await browser.close();
