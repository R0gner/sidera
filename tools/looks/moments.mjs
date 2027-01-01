/** The moments of a round enlarged, one sheet for each with the time running to the right: node tools/looks/moments.mjs <folder> [name]. Needs `npx vite --port 5307`. */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [folder, only] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const star = (x, y, dx = 1, dy = 0) => ({ x, y, dx, dy, hold: -1, dash: 0, rest: 0 }), ball = (x, y, owner = -1) => ({ x, y, owner });
/** press: who presses in the first step. at: steps after which a picture is taken. look: the middle and the width of what is shown. */
const MOMENTS = {
  take: { map: 'crown', stars: [star(20, 15)], spheres: [ball(30, 15)], look: [34, 15, 30], at: [14, 18, 24, 34, 50, 84] },
  dash: { map: 'crown', stars: [star(12, 12)], spheres: [], press: [0], look: [30, 12, 44], at: [1, 6, 13, 18, 30, 70] },
  out: { map: 'crown', stars: [star(30, 14), star(60, 70)], spheres: [ball(38, 14, 1), ball(28, 22, 0), ball(44, 24, 0), ball(52, 12, 0)], look: [40, 17, 36], at: [6, 12, 20, 30, 45, 90] },
  ring: { map: 'rings', stars: ['ring'], spheres: ['around'], look: ['ring', 62], at: [4, 14, 20, 30, 50, 90] },
  hole: { map: 'hole', stars: ['hole'], spheres: [], look: ['hole', 60], at: [1, 24, 36, 46, 60, 100] },
  win: { map: 'crown', stars: [star(20, 20)], spheres: [ball(44, 30, 0), ball(50, 14, 1)], over: true, look: [38, 20, 44], at: [2, 12, 25, 45, 80, 150] },
};
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
await Promise.all(Object.entries(MOMENTS).filter(([n]) => !only || n === only).map(async ([name, moment]) => {
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'en-GB' })).newPage();
  page.on('pageerror', (e) => console.log(name, e.message));
  await page.goto('http://localhost:5307/'); await page.waitForFunction(() => window.sidera);
  const sheet = await page.evaluate(async (m) => {
    const g = window.sidera;
    for (const k of 'asdf') g.seats.join(`key:${k}`, { kind: 'key', code: `Key${k.toUpperCase()}`, text: k });
    g.options = { ...g.options, fill: 0, map: m.map };
    g.start(); while (g.match.phase !== 'fly') g.skip(1);
    g.still = 1e9; g.frame = () => {};
    const { world } = g.match, ring = { id: 800, x: 80, y: 45, draw: 0, stay: 900 }, hole = world.planets.find((p) => p.pull), blank = world.spheres[0];
    const places = { ring: () => ({ x: ring.x - 7, y: ring.y, dx: 1, dy: 0 }), hole: () => ({ x: hole.x - hole.size - 21, y: hole.y + 1, dx: 1, dy: 0 }) };
    world.stars.forEach((s, i) => { const at = m.stars[i]; Object.assign(s, { hold: -1, dash: 0, rest: 0 }, at ? places[at]?.() ?? at : { x: 150 - i * 4, y: 86, dx: 0, dy: 1 }); });
    const spheres = m.spheres[0] === 'around' ? [[-12, -8], [10, 9], [18, -6], [-6, 14], [4, -17]].map(([x, y], i) => ({ x: ring.x + x, y: ring.y + y, owner: i % 3 - 1 })) : m.spheres;
    world.spheres = spheres.map((s, i) => ({ ...blank, id: 900 + i, vx: 1, vy: 0, young: 0, coming: 0, belt: -1, around: -1, ...s }));
    world.tick = 1201; world.nextRing = 1e9; world.rings = m.map === 'rings' ? [ring] : [];
    if (m.over) world.stars.forEach((s, i) => { if (i) s.out = 1100; });
    const [x, y, wide] = typeof m.look[0] === 'string' ? [...(m.look[0] === 'ring' ? [ring.x, ring.y] : [hole.x, hole.y]), m.look[1]] : m.look, sheet = document.createElement('canvas'), on = sheet.getContext('2d'), { left, top, scale } = g.layout.sky, side = 620;
    sheet.width = side * 3; sheet.height = side * 2;
    let steps = 0;
    for (const [i, until] of m.at.entries()) {
      while (steps < until) { if (!steps && m.press) g.pending = m.press; g.step(g.match); steps++; g.paint(1 / 60, 0); }
      const w = wide * scale, h = w;
      on.drawImage(g.canvas, left + x * scale - w / 2, top + y * scale - h / 2, w, h, (i % 3) * side, Math.floor(i / 3) * side, side - 6, side - 6);
    }
    return sheet.toDataURL();
  }, moment);
  (await import('node:fs')).writeFileSync(`${folder}/${name}.png`, Buffer.from(sheet.split(',')[1], 'base64'));
}));
await browser.close();
