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
