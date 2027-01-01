/** The same moment in every look, as it is in the game: node tools/looks/pictures.mjs <folder> [look] [which]. Needs `npx vite --port 5307`. */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [folder, only, which] = process.argv.slice(2), moment = JSON.parse(readFileSync(new URL('crown.json', import.meta.url)));
[3, 9, 6, 12, 7, 4, 10, 5].forEach((points, i) => { moment.players[i].points = points; });
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
const TV = { viewport: { width: 1920, height: 1080 } }, PHONE = { viewport: { width: 915, height: 412 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const shot = async (look, name, size, home) => {
  if ((only && only !== look) || (which && which !== name)) return;
  const page = await (await browser.newContext({ ...size, locale: 'en-US' })).newPage();
  page.on('pageerror', (e) => console.log(look, name, e.message));
  await page.goto(`http://localhost:5307/?look=${look}`);
  await page.waitForFunction(() => window.sidera);
  await page.evaluate(() => document.fonts.ready);
  if (home) {
    for (const key of ['a', 'l', 'Space', 's', 'f', 'p', 'Enter', 'c']) await page.keyboard.press(key, { delay: 30 });
  } else {
    await page.evaluate((m) => { const g = window.sidera; g.options.fill = 8; for (const k of 'asdfjklp') g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k }); g.start(); Object.assign(g.match, m); g.skip(60); g.still = 1e9; g.behind = 1; g.resized(); }, moment);
  }
  await page.waitForTimeout(500);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({ path: `${folder}/${look}-${name}.png` });
  await page.context().close();
};
await Promise.all(['atlas', 'orrery', 'garden'].map(async (look) => { await shot(look, 'tv', TV, false); await shot(look, 'phone', PHONE, false); await shot(look, 'first-page', TV, true); }));
await browser.close();
