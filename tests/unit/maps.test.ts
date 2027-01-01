import { expect, test } from 'vitest';
import { createWorld, hypot, MAPS, RING, SKY, SPHERE, STAR } from '../../src/sim/index.ts';
import { START } from '../../src/sim/numbers.ts';

/** Where the middle of a planet gets to */
const way = (p: (typeof MAPS)[number]['planets'][number]) => ({ left: p.x - (p.path?.x ?? 0), right: p.x + (p.path?.x ?? 0), top: p.y - (p.path?.y ?? 0), bottom: p.y + (p.path?.y ?? 0) });

test('there are twelve', () => expect(new Set(MAPS.map((m) => m.id)).size).toBe(12));
test.each(MAPS.map((m) => [m.id, m] as const))('%s: fields are in the sky, and have room for a star between planet and edge', (_, map) => {
  for (const p of map.planets) {
    const { left, right, top, bottom } = way(p);
    if (!map.beyond) { expect(left - p.field).toBeGreaterThanOrEqual(0); expect(right + p.field).toBeLessThanOrEqual(SKY.width); expect(top - p.field).toBeGreaterThanOrEqual(0); expect(bottom + p.field).toBeLessThanOrEqual(SKY.height); }
    expect(p.field - p.size).toBeGreaterThan(2 * STAR.size);
  }
  for (const c of map.circling ?? []) expect(c.radius - map.planets[c.planet]!.size).toBeGreaterThan(SPHERE.size);
});
test.each(MAPS.map((m) => [m.id] as const))('%s: fair starts for 2, 4 and 8', (id) => {
  for (const n of [2, 4, 8]) for (let seed = 0; seed < 25; seed++) {
    const { stars, planets, rings, spheres } = createWorld(id, Array.from({ length: n }, (_, i) => i), seed);
    const least = { 2: 60, 4: 32, 8: 15 }[n]!;
    for (const s of stars) {
      for (const t of stars) if (t !== s) expect(hypot(s.x - t.x, s.y - t.y)).toBeGreaterThan(least);
      for (const r of rings) expect(hypot(s.x - r.x, s.y - r.y)).toBeGreaterThan(RING.size + 5);
      for (const p of planets) expect(hypot(s.x - p.x, s.y - p.y)).toBeGreaterThan(p.size + STAR.size);
      expect(planets.some((p) => hypot(s.x - p.x, s.y - p.y) - p.field <= START.reach)).toBe(true);
      // No crowd next to anybody. Those of a belt or around a planet are where they are.
      expect(spheres.filter((q) => q.around < 0 && q.belt < 0 && hypot(q.x - s.x, q.y - s.y) < RING.size + 8)).toEqual([]);
    }
  }
});
