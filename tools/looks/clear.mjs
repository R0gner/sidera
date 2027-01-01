/** A full round in two windows, the same picture small and blurred as when one squints at it, and what a bounce looks like: node tools/looks/clear.mjs <folder>. Needs `npx vite --port 5307`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [folder] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] }), open = async (width, height) => {
  const page = await (await browser.newContext({ viewport: { width, height }, locale: 'en-GB' })).newPage();
  page.on('pageerror', (e) => console.log(e.message));
  await page.goto('http://localhost:5307/'); await page.waitForFunction(() => window.sidera);
  return page;
}, save = (name, url) => writeFileSync(`${folder}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
/** A round of eight, as far as its first ring that is whole */
const round = (map) => { const g = window.sidera; for (const k of 'asdfjklp') g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k }); g.options = { ...g.options, map }; g.start(); g.match.players.forEach((p) => { p.bot = 'hard'; }); const ready = () => g.match.world.rings.some((r) => !r.draw) && g.match.world.spheres.some((s) => s.coming) && g.match.world.tick > 600; while (!ready()) g.skip(1); g.skip(20); g.still = 1e9; };
await Promise.all([...[['tv', 1920, 1080, 'rings'], ['phone', 915, 412, 'crown']].map(async ([name, width, height, map]) => {
  const page = await open(width, height);
  await page.evaluate(round, map); await page.waitForTimeout(300);
  await page.screenshot({ path: `${folder}/${name}.png` });
  save(`${name}-squint`, await page.evaluate(() => { const small = document.createElement('canvas'), big = document.createElement('canvas'); small.width = 160; small.height = 90; big.width = 1280; big.height = 720; const on = small.getContext('2d'), to = big.getContext('2d'); on.filter = 'blur(0.7px)'; on.imageSmoothingQuality = 'high'; on.drawImage(window.sidera.canvas, 0, 0, 160, 90); to.imageSmoothingEnabled = false; to.drawImage(small, 0, 0, 1280, 720); return big.toDataURL(); }));
}), ...[['planet', { x: 26, dx: 1 }, true], ['edge', { x: 22, dx: -1 }, false]].map(async ([name, from, planet]) => {
  const page = await open(1920, 1080);
  save(name, await page.evaluate(([from, planet]) => {
    const g = window.sidera; for (const k of 'as') g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k }); g.options = { ...g.options, fill: 0, map: 'twins' }; g.start(); while (g.match.phase !== 'fly') g.skip(1); g.still = 1e9; g.frame = () => {};
    const { world } = g.match, p = world.planets.reduce((a, b) => (b.size > a.size ? b : a)), { left, top, scale } = g.layout.sky, sheet = document.createElement('canvas'), on = sheet.getContext('2d'), side = 480;
    world.spheres = []; world.nextRing = 1e9; world.rings = [];
    Object.assign(world.stars[1], { x: 150, y: 84, dx: 0, dy: 1, hold: -1 });
    Object.assign(world.stars[0], planet ? { x: p.x - p.size - 9, y: p.y, dx: 1, dy: 0, hold: -1 } : { x: 9, y: 20, dx: -0.8, dy: 0.6, hold: -1 });
    sheet.width = side * 4; sheet.height = side * 2;
    const now = () => g.match.world.planets.reduce((a, b) => (b.size > a.size ? b : a)); let hit = -1, n = 0;
    for (let i = 0; i < 200 && n < 8; i++) { const was = world.stars[0].dx; g.step(g.match); g.paint(1 / 60, 0); if (hit < 0 && world.stars[0].dx !== was) hit = i; if (hit >= 0 && (i - hit) % 4 === 0) { const c = planet ? now() : { x: 14, y: 27 }, w = (planet ? p.size * 3.4 : 30) * scale; on.drawImage(g.canvas, left + c.x * scale - w / 2, top + c.y * scale - w / 2, w, w, (n % 4) * side, Math.floor(n / 4) * side, side - 6, side - 6); n++; } }
    return sheet.toDataURL();
  }, [from, planet]));
})]);
await browser.close();
