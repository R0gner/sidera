/** Free spheres and rings can be found at a glance: nothing of the chart is as bright as a white sphere */
import { expect, test } from '@playwright/test';
import { LETTERS, until, type Inside } from './helpers.ts';
import { DESIGNS } from '../../src/view/look.ts';
import { SPHERE_LOOKS } from '../../src/view/spheres.ts';

for (const [name, width, height, map] of [['a television', 1920, 1080, 'rings'], ['a lying phone', 915, 412, 'crown'], ['a tablet', 1024, 768, 'moons']] as const) {
  test(`free spheres and rings can be found: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const key of LETTERS) await page.keyboard.press(key);
    await page.evaluate((m) => { const game = (window as unknown as Inside).sidera; Object.assign(game.options, { map: m }); game.start(); }, map);
    await until(page, 'fly');
    for (const design of DESIGNS) for (const spheres of SPHERE_LOOKS) {
      const look = `${design}, ${spheres}: `, seen = await page.evaluate((chosen) => {
        const game = (window as unknown as Inside).sidera, { world } = game.match!, ball = world.spheres[0]!, wide = 160, high = Math.round((160 * innerHeight) / innerWidth), { left, top, scale } = game.layout.sky;
        const small = (): Uint8ClampedArray => {
          (game as unknown as { paint: (seconds: number, played: number) => void }).paint(1 / 60, 0);
          const c = document.createElement('canvas'), on = c.getContext('2d')!;
          c.width = wide; c.height = high; on.filter = 'blur(0.7px)'; on.imageSmoothingQuality = 'high'; on.drawImage(document.querySelector('canvas')!, 0, 0, wide, high);
          return on.getImageData(0, 0, wide, high).data;
        };
        game.still = 1e9; game.frame = () => undefined;
        // Far from each other, so that none is seen because of another
        Object.assign(game.options, chosen);
        const spots = [[8, 8], [30, 80], [75, 6], [120, 84], [150, 30], [52, 84]].map(([x, y]) => [(x! * world.sky.width) / 160, (y! * world.sky.height) / 90] as const);
        world.rings = []; world.waves = []; world.spheres = []; world.stars = []; world.planets = [];
        const paper = small();
        world.spheres = spots.slice(0, 5).map(([x, y], i) => ({ ...ball, id: 900 + i, owner: -1, coming: false, x, y }));
        world.rings = [{ id: 990, x: spots[5]![0], y: spots[5]![1], draw: 0, stay: 600 }];
        const full = small(), light = (data: Uint8ClampedArray, i: number): number => 0.3 * data[i * 4]! + 0.59 * data[i * 4 + 1]! + 0.11 * data[i * 4 + 2]!;
        const all = Array.from({ length: wide * high }, (_, i) => light(paper, i)).sort((a, b) => a - b), plain = all[all.length >> 1]!, apart = (x: number, y: number): boolean => (x > wide * 0.94 && y < high * 0.1) || Math.min(x, y, wide - 1 - x, high - 1 - y) < 3;
        // The frame and the sign of the menu are as bright as they like
        let most = 0;
        for (let i = 0; i < wide * high; i++) if (!apart(i % wide, Math.floor(i / wide))) most = Math.max(most, Math.abs(light(paper, i) - plain));
        const near = (x: number, y: number, r: number): number => { const px = ((left + x * scale) / innerWidth) * wide, py = ((top + y * scale) / innerHeight) * high; let best = 0; for (let j = Math.max(0, Math.floor(py - r)); j <= Math.min(high - 1, py + r); j++) for (let i = Math.max(0, Math.floor(px - r)); i <= Math.min(wide - 1, px + r); i++) best = Math.max(best, Math.abs(light(full, j * wide + i) - plain)); return best; };
        return { paper: most, spheres: world.spheres.map((s) => near(s.x, s.y, 1)), ring: near(world.rings[0]!.x, world.rings[0]!.y, 5) };
      }, { design, spheres });
      expect(Math.min(...seen.spheres), look + JSON.stringify(seen)).toBeGreaterThan(2 * seen.paper);
      expect(seen.ring, look + JSON.stringify(seen)).toBeGreaterThan(1.3 * seen.paper);
    }
  });
}

/** Without any colour at all, which is harder than for anybody who takes red for green: a wormhole is dark in the middle and light around it, a sphere the other way round */
test('an end of a wormhole is never taken for the sphere of a player, where that is 11 pixels wide', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('/');
  for (const key of LETTERS) await page.keyboard.press(key);
  await page.evaluate(() => { const game = (window as unknown as Inside).sidera; Object.assign(game.options, { map: 'wormhole' }); game.start(); });
  await until(page, 'fly');
  for (const design of DESIGNS) for (const spheres of SPHERE_LOOKS) {
    const { mouths, balls, wide } = await page.evaluate((chosen) => {
      const game = (window as unknown as Inside).sidera, { world } = game.match!, ball = world.spheres[0]!, canvas = document.querySelector('canvas')!, { left, top, scale } = game.layout.sky, dense = canvas.width / innerWidth;
      game.still = 1e9; game.frame = () => undefined;
      Object.assign(game.options, chosen);
      const spots = Array.from({ length: 8 }, (_, i) => ({ x: (world.sky.width * (i + 1)) / 9, y: 6 }));
      world.rings = []; world.waves = []; world.stars.forEach((s) => { s.x = world.sky.width / 2; s.y = world.sky.height / 2; });
      world.spheres = spots.map(({ x, y }, i) => ({ ...ball, id: 900 + i, owner: i, young: 0, coming: false, around: -1, belt: -1, x, y }));
      (game as unknown as { paint: (seconds: number, played: number) => void }).paint(1 / 60, 0);
      const ctx = canvas.getContext('2d')!;
      // How light it is on average between two circles around a place
      const light = ({ x, y }: { x: number; y: number }, from: number, to: number): number => {
        const r = Math.ceil(to * scale * dense), px = Math.round((left + x * scale) * dense), py = Math.round((top + y * scale) * dense), { data } = ctx.getImageData(px - r, py - r, 2 * r + 1, 2 * r + 1);
        let sum = 0, count = 0;
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const far = Math.hypot(i, j) / scale / dense, k = ((j + r) * (2 * r + 1) + i + r) * 4; if (far < from || far > to) continue; sum += 0.3 * data[k]! + 0.59 * data[k + 1]! + 0.11 * data[k + 2]!; count++; }
        return sum / count;
      };
      // Inside of what a sphere would be, and where it has ended long ago
      const compare = (at: { x: number; y: number }): number => light(at, 0, 0.8) - light(at, 3, 4.1);
      return { mouths: world.mouths!.map(compare), balls: world.spheres.map(compare), wide: 2.6 * scale };
    }, { design, spheres });
    const look = `${design}, ${spheres}: ${JSON.stringify({ mouths, balls })}`;
    expect(wide).toBeLessThan(11.5);
    expect(Math.max(...mouths), look).toBeLessThan(-20);
    expect(Math.min(...balls), look).toBeGreaterThan(40);
  }
});

/** What looks the same belongs together: both ends of a wormhole are alike in every mode, and where there are two of them nobody needs colours to know which is which */
test('the second wormhole of a level is told from the first without any colour', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('/');
  await page.keyboard.press('a');
  await page.evaluate(() => { const game = (window as unknown as Inside).sidera; Object.assign(game.options, { together: true, level: 'pairs' }); game.start(); });
  await until(page, 'fly');
  for (const design of DESIGNS) {
    const around = await page.evaluate((chosen) => {
      const game = (window as unknown as Inside).sidera, { world } = game.match!, canvas = document.querySelector('canvas')!, { left, top, scale } = game.layout.sky, dense = canvas.width / innerWidth;
      game.still = 1e9; game.frame = () => undefined; game.options.design = chosen; world.spheres = [];
      (game as unknown as { paint: (seconds: number, played: number) => void }).paint(1 / 60, 0);
      const ctx = canvas.getContext('2d')!;
      // The lightest there is between its edge and the sky, in any direction: there only the second one has something
      return world.mouths!.map((m) => { const all = Array.from({ length: 180 }, (_, i) => Math.max(...[4.9, 5.1, 5.3].map((r) => { const a = (i * Math.PI) / 90, [red, green, blue] = ctx.getImageData(Math.round((left + (m.x + Math.cos(a) * r) * scale) * dense), Math.round((top + (m.y + Math.sin(a) * r) * scale) * dense), 1, 1).data; return 0.3 * red! + 0.59 * green! + 0.11 * blue!; }))); return all.sort((a, b) => a - b)[90]!; });
    }, design);
    const look = `${design}: ${JSON.stringify(around)}`;
    expect(Math.min(around[2]!, around[3]!), look).toBeGreaterThan(Math.max(around[0]!, around[1]!) + 15);
  }
});
