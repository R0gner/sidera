/** Every map in every shape a window can have: what is in the sky, where one begins, and that a round comes to its end */
import { expect, test } from 'vitest';
import { createMatch, createWorld, hypot, MAPS, NOBODY, RATE, SHAPES, SKY, skyOf, SPHERE, STAR, stepMatch } from '../../src/sim/index.ts';
import { placeOf, planIn } from '../../src/sim/maps.ts';
import { START } from '../../src/sim/numbers.ts';

const SHAPE = { '4:3': 4 / 3, '16:10': 1.6, '16:9': 16 / 9, '2.2:1': 2.2, '21:9': 21 / 9 } as const;
const ALL = MAPS.flatMap((m) => Object.entries(SHAPE).map(([name, shape]) => [m.id, name, m, skyOf(shape), shape] as const));
/** Pairs of planets whose fields overlap at some time within three minutes */
const overlaps = (id: string, sky: { width: number; height: number }): Map<string, number> => {
  const plans = planIn(id, sky), out = new Map<string, number>();
  for (let tick = 0; tick < 180 * RATE; tick += RATE / 2) plans.forEach((p, i) => plans.forEach((q, k) => {
    if (k <= i || (tick && !p.path && !q.path)) return;
    const a = placeOf(p, tick), b = placeOf(q, tick), deep = p.field + q.field - hypot(a.x - b.x, a.y - b.y);
    if (deep > 0.01) out.set(`${i} ${k}`, Math.max(deep, out.get(`${i} ${k}`) ?? 0));
  }));
  return out;
};

test('there are twelve', () => expect(new Set(MAPS.map((m) => m.id)).size).toBe(12));
test('the sky is always as large, and as wide as the window within limits', () => {
  expect(skyOf(16 / 9)).toEqual(SKY);
  for (const shape of [0.5, 1, 4 / 3, 1.5, 2, 3, 9]) { const { width, height } = skyOf(shape); expect(width * height).toBeCloseTo(14_400); expect(width / height).toBeCloseTo(Math.min(SHAPES.most, Math.max(SHAPES.least, shape))); }
  expect(skyOf(NaN)).toEqual(SKY);
});
test.each(ALL)('%s, %s: fields are in the sky, overlap only where they always do, and have room for a star', (id, _, map, sky) => {
  const usual = overlaps(id, SKY);
  for (const pair of overlaps(id, sky).keys()) expect(usual.has(pair), `fields ${pair}`).toBe(true);
  for (const p of planIn(id, sky)) {
    const x = p.path?.x ?? 0, y = p.path?.y ?? 0;
    if (!map.beyond) expect(Math.min(p.x - x, sky.width - p.x - x, p.y - y, sky.height - p.y - y)).toBeGreaterThanOrEqual(p.field - 1e-9);
    expect(p.field - p.size).toBeGreaterThan(2 * STAR.size);
  }
  for (const c of map.circling ?? []) expect(c.radius - map.planets[c.planet]!.size).toBeGreaterThan(SPHERE.size);
});
test.each(ALL)('%s, %s: fair starts for 2, 4 and 8', (id, _, __, sky) => {
  for (const n of [2, 4, 8]) for (let seed = 0; seed < 25; seed++) {
    const { stars, planets, spheres } = createWorld(id, Array.from({ length: n }, (_, i) => i), seed, sky);
    const least = { 2: 60, 4: 32, 8: 15 }[n]!;
    for (const s of stars) {
      expect(Math.min(s.x, s.y, sky.width - s.x, sky.height - s.y)).toBeGreaterThanOrEqual(START.edge);
      for (const t of stars) if (t !== s) expect(hypot(s.x - t.x, s.y - t.y)).toBeGreaterThan(least);
      for (const p of planets) expect(hypot(s.x - p.x, s.y - p.y)).toBeGreaterThan(p.size + STAR.size);
      expect(planets.some((p) => hypot(s.x - p.x, s.y - p.y) - p.field <= START.reach)).toBe(true);
      // No crowd next to anybody. Those of a belt or around a planet are where they are.
      expect(spheres.filter((q) => q.around < 0 && q.belt < 0 && hypot(q.x - s.x, q.y - s.y) < START.sphere - 0.5)).toEqual([]);
    }
  }
});
test.each(ALL)('%s, %s: a round is played to its end, and nothing leaves the sky or gets stuck', (id, _, __, sky, shape) => {
  const match = createMatch(Array.from({ length: 4 }, (_, place) => ({ place, bot: 'hard' as const })), { length: 'short', map: id }, 5, shape), { world } = match, was = new Map<number, { x: number; y: number }>();
  for (let i = 0; i < 180 * RATE && match.phase !== 'over'; i++) {
    stepMatch(match, []);
    for (const s of world.stars) if (Math.min(s.x, s.y, sky.width - s.x, sky.height - s.y) < STAR.size - 1e-6) expect.fail(`star ${s.id} at ${s.x}, ${s.y}`);
    for (const s of world.spheres) if (s.around < 0 && !s.coming && Math.min(s.x, s.y, sky.width - s.x, sky.height - s.y) < SPHERE.size - 1e-6) expect.fail(`sphere ${s.id} at ${s.x}, ${s.y}`);
    if (match.phase !== 'fly' || i % 10) continue;
    for (const s of world.stars) {
      const old = was.get(s.id);
      if (old && s.out === NOBODY && hypot(s.x - old.x, s.y - old.y) < 0.02) expect.fail(`star ${s.id} is stuck at ${s.x}, ${s.y}`);
      was.set(s.id, { x: s.x, y: s.y });
    }
  }
  expect(match.phase).toBe('over');
  expect(world.sky).toEqual(sky);
});
test('a window of another shape counts from the next round on', () => {
  const match = createMatch([0, 1].map((place) => ({ place, bot: 'hard' as const })), { length: 'long', map: null }, 2, 4 / 3), before = { ...match.world.sky };
  match.shape = 2.2;
  while (match.round === 1) { expect(match.world.sky).toEqual(before); stepMatch(match, []); }
  expect(match.world.sky).toEqual(skyOf(2.2));
});
