/** Wormholes, the neutron star and the eight in one design, whole and enlarged, and somebody on their way through: node tools/looks/things.mjs <folder> [design] [port]. Needs `npx vite --port 5307`. */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [folder, design = 'poster', port = '5307'] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'en-GB' })).newPage();
page.on('pageerror', (e) => console.log(e.message));
await page.goto(`http://localhost:${port}/`); await page.waitForFunction(() => window.sidera);
const url = await page.evaluate(async (design) => {
  const g = window.sidera, paint = () => g.paint(1 / 60, 0), wait = (ms) => new Promise((done) => setTimeout(done, ms));
  for (const k of 'asdf') g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k });
  g.frame = () => {};
  const sheet = document.createElement('canvas'), on = sheet.getContext('2d'), W = 960, H = 540, S = 480;
  sheet.width = W * 2; sheet.height = H * 2 + S;
  const begin = (map) => { g.options = { ...g.options, design, fill: 8, grade: 'hard', map }; g.start(); g.still = 1e9; while (g.match.phase !== 'fly') g.skip(1); };
  const star = (s, at) => Object.assign(s, { hold: -1, dash: 0, rest: 0, out: -1, safe: 0 }, at);
  const close = (i, x, y, wide) => { const { left, top, scale } = g.layout.sky, k = g.canvas.width / innerWidth, w = wide * scale * k; on.drawImage(g.canvas, (left + x * scale) * k - w / 2, (top + y * scale) * k - w / 2, w, w, i * S, 2 * H, S - 4, S - 4); };
  for (const [i, map] of ['wormhole', 'neutron', 'eight', 'eights'].entries()) {
    begin(map); const { world } = g.match;
    if (design !== 'chart' && !i) { paint(); await wait(6000); }
    if (map === 'eight' || map === 'eights') { star(world.stars[0], { hold: 0, radius: world.planets[0].eight.radius, angle: 2, spin: 1 }); star(world.stars[1], { hold: 1, radius: world.planets[1].eight.radius, angle: 2, spin: 1 }); }
    if (map === 'neutron') star(world.stars[0], { hold: 0, radius: 15, angle: 0, spin: 1 });
    // So far into a round that there is something in the sky, and nobody is out yet
    for (let n = 0; n < 240; n++) { g.step(g.match); paint(); }
    on.drawImage(g.canvas, (i % 2) * W, Math.floor(i / 2) * H, W - 4, H - 4);
    if (map === 'neutron') close(2, world.planets[0].x, world.planets[0].y, 30);
    if (map === 'eight') close(3, (world.planets[0].x + world.planets[1].x) / 2, world.planets[0].y, 62);
  }
  begin('wormhole');
  const { world } = g.match, [a, b] = world.mouths;
  world.spheres = world.spheres.slice(0, 2).map((s, i) => ({ ...s, x: b.x + 4, y: b.y + 8 - i * 16, vx: 0, vy: 0, owner: i - 1 }));
  world.stars.forEach((s, i) => star(s, i ? { x: 60 + i * 9, y: 6, dx: 1, dy: 0 } : { x: a.x + 12, y: a.y + 1, dx: -1, dy: 0 }));
  while (!world.stars[0].safe) { g.step(g.match); paint(); }
  for (let n = 0; n < 6; n++) { g.step(g.match); paint(); }
  close(0, a.x + 1, a.y, 24); close(1, b.x - 1, b.y, 24);
  return sheet.toDataURL('image/png');
}, design);
const { writeFileSync } = await import('node:fs');
writeFileSync(`${folder}/things-${design}.png`, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
