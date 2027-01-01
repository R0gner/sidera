/** Every rule of a round, each in a sky that is made for it */
import { expect, test } from 'vitest';
import { createWorld, DASH, hypot, MAPS, NOBODY, paceOf, RATE, RING, SKY, SPHERE, STAR, stepWorld, SUPPLY, type Happening, type Planet, type Ring, type Sphere, type Star, type World } from '../../src/sim/index.ts';
import { createRng } from '../../src/sim/rng.ts';
import { removeStar } from '../../src/sim/world.ts';

const star = (id: number, x: number, y: number, dx = 1, dy = 0): Star => ({ id, x, y, dx, dy, hold: NOBODY, radius: 0, angle: 0, spin: 1, dash: 0, rest: 0, out: NOBODY });
const sphere = (id: number, owner: number, x: number, y: number, more: Partial<Sphere> = {}): Sphere => ({ id, owner, x, y, vx: 0, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: 0, ...more });
const planet = (x: number, y: number, size = 5, field = 20, pull = 0): Planet => ({ x, y, size, field, pull, vx: 0, vy: 0 });
/** tick: 1000 is long after the beginning. The second star is far away, otherwise the round would be over. */
const sky = (stars: Star[], more: Partial<World> = {}): World => ({ map: 'none', sky: SKY, tick: 1000, rng: createRng(1), planets: [], spheres: [], rings: [], nextRing: 1e9, lastRing: null, waves: [], next: 100, over: false, ...more, stars });
const other = (): Star => star(9, 80, 85);
const go = (world: World, steps: number, press: Record<number, number[]> = {}): Happening[] => {
  const events: Happening[] = [];
  for (let i = 0; i < steps; i++) stepWorld(world, press[i] ?? [], events);
  return events;
};
const types = (events: readonly Happening[]): string[] => events.map((e) => e.type).filter((t) => t !== 'coming' && t !== 'more');

test('a star flies at the same speed, and bounces off the edge', () => {
  const s = star(0, 20, 45), world = sky([s, other()]);
  go(world, RATE);
  expect(s.x).toBeCloseTo(20 + STAR.speed);
  go(world, 5 * RATE);
  expect(s.dx).toBe(-1);
  expect(s.x).toBeLessThanOrEqual(SKY.width - STAR.size);
});
test('it bounces off a planet', () => {
  const s = star(0, 20, 45), world = sky([s, other()], { planets: [planet(60, 45)] });
  expect(types(go(world, 2 * RATE))).toContain('bounce');
  expect(s.dx).toBeCloseTo(-1);
  expect(s.out).toBe(NOBODY);
});
test('two stars that meet are thrown off their way, also those that circle, and nobody is hurt', () => {
  const a = star(0, 40, 45), b = star(1, 60, 45.5, -1), world = sky([a, b]);
  const events = go(world, RATE);
  expect(types(events)).toContain('bump');
  expect(a.dx).toBeLessThan(0);
  expect(b.dx).toBeGreaterThan(0);
  expect([a.out, b.out]).toEqual([NOBODY, NOBODY]);
  const c = star(0, 50, 30), d = star(1, 58, 30, -1), circling = sky([c, d], { planets: [planet(50, 45)] });
  go(circling, 1, { 0: [0] });
  expect(c.hold).toBe(0);
  expect(types(go(circling, 15))).toContain('bump');
  expect(c.hold).toBe(NOBODY);
});

test('a press counts in the next step, and the circle begins where the star is', () => {
  const s = star(0, 45, 30), world = sky([s, other()], { planets: [planet(50, 45)] }), before = { x: s.x, y: s.y };
  const events = go(world, 1, { 0: [0] });
  expect(types(events)).toEqual(['hold']);
  expect(hypot(s.x - before.x, s.y - before.y)).toBeCloseTo(STAR.speed / RATE, 2);
  // It was flying past above, to the right: with y down that is the way of the clock
  expect(s.spin).toBe(1);
  const radius = hypot(before.x - 50, before.y - 45);
  for (let i = 0; i < 300; i++) { go(world, 1); expect(hypot(s.x - 50, s.y - 45)).toBeCloseTo(radius, 6); }
});
test('flying past on the other side it circles the other way round', () => {
  const s = star(0, 45, 60), world = sky([s, other()], { planets: [planet(50, 45)] });
  go(world, 1, { 0: [0] });
  expect(s.spin).toBe(-1);
});
test('let go it flies straight on, without a jump and in the direction it had', () => {
  const s = star(0, 45, 30), world = sky([s, other()], { planets: [planet(50, 45)] });
  go(world, 50, { 0: [0] });
  const a = { x: s.x, y: s.y };
  go(world, 1);
  const way = { x: s.x - a.x, y: s.y - a.y }, b = { x: s.x, y: s.y };
  expect(types(go(world, 1, { 0: [0] }))).toEqual(['release']);
  const out = { x: s.x - b.x, y: s.y - b.y }, length = hypot(way.x, way.y) * hypot(out.x, out.y);
  expect((way.x * out.x + way.y * out.y) / length).toBeGreaterThan(0.999);
  expect(hypot(out.x, out.y)).toBeCloseTo(STAR.speed / RATE, 3);
});
test('of two fields the nearer one counts, in parts of its field', () => {
  // 12 from a small field of 15, 16 from a large one of 40
  const s = star(0, 52, 45), world = sky([s, other()], { planets: [planet(40, 45, 3, 15), planet(68, 45, 3, 40)] });
  go(world, 1, { 0: [0] });
  expect(s.hold).toBe(1);
});
test('a circle that meets the edge goes round the other way', () => {
  const s = star(0, 20, 30), world = sky([s, other()], { planets: [planet(20, 12, 3, 30)] });
  const events = go(world, 3 * RATE, { 0: [0] });
  expect(types(events)).toContain('bounce');
  expect(s.hold).toBe(0);
  expect(s.y).toBeGreaterThanOrEqual(STAR.size);
});
test('a black hole draws inwards, and whoever holds on too long is out', () => {
  const s = star(0, 80, 20), world = sky([s, other()], { planets: [planet(80, 45, 5, 37, 5)] });
  go(world, RATE, { 0: [0] });
  expect(s.radius).toBeCloseTo(20, 0);
  const events = go(world, 4 * RATE);
  expect(events.find((e) => e.type === 'out')).toMatchObject({ star: 0, by: NOBODY });
});

test('outside of every field it dashes, and then has to wait', () => {
  const s = star(0, 20, 20), world = sky([s, other()]);
  expect(types(go(world, 1, { 0: [0] }))).toEqual(['dash']);
  expect(s.x - 20).toBeCloseTo((STAR.speed * DASH.speed) / RATE);
  go(world, DASH.steps);
  expect(s.dash).toBe(0);
  const x = s.x;
  expect(types(go(world, 1, { 0: [0] }))).toEqual(['refused']);
  expect(s.x - x).toBeCloseTo(STAR.speed / RATE);
  expect(types(go(world, DASH.rest + 1, { [DASH.rest]: [0] }))).toContain('dash');
});
test('nothing hurts during a dash', () => {
  const s = star(0, 20, 20), world = sky([s, star(1, 80, 85)], { spheres: [sphere(0, 1, 28, 20)] });
  go(world, DASH.steps, { 0: [0] });
  expect(s.x).toBeGreaterThan(32);
  expect(s.out).toBe(NOBODY);
});

test('a free sphere becomes yours, your own do nothing, and those of others put you out', () => {
  const s = star(0, 20, 20), world = sky([s, star(1, 80, 85)], { spheres: [sphere(0, NOBODY, 30, 20), sphere(1, 0, 40, 20), sphere(2, 1, 60, 20)] });
  const events = go(world, 2 * RATE);
  expect(events.filter((e) => e.type === 'take' && e.star === 0)).toMatchObject([{ sphere: 0, from: NOBODY }]);
  expect(events.find((e) => e.type === 'out')).toMatchObject({ star: 0, by: 1 });
  expect(events.find((e) => e.type === 'win')).toMatchObject({ star: 1 });
  expect(world.over).toBe(true);
});
test('a sphere that was only just taken does nothing for a moment', () => {
  const world = sky([star(0, 20, 20), star(1, 80, 85)], { spheres: [sphere(0, 1, 26, 20, { young: 40 })] });
  go(world, 30);
  expect(world.stars[0]!.out).toBe(NOBODY);
});

test('whoever is out hands all spheres on to the one whose sphere it was, and the wave takes its time', () => {
  const world = sky([star(0, 20, 20), star(1, 80, 85), star(2, 120, 85)], { spheres: [sphere(0, 1, 24, 20), sphere(1, 0, 30, 30), sphere(2, 0, 140, 30), sphere(3, 2, 10, 60), sphere(4, NOBODY, 90, 20)] });
  go(world, 15);
  expect(world.stars[0]!.out).not.toBe(NOBODY);
  expect(world.spheres.slice(0, 5).map((s) => s.owner)).toEqual([1, 1, 0, 2, NOBODY]);
  go(world, 2 * RATE);
  expect(world.spheres.slice(0, 4).map((s) => s.owner)).toEqual([1, 1, 1, 2]);
  expect(world.waves).toEqual([]);
});
test('what is on its way to somebody else does nothing', () => {
  const world = sky([{ ...star(0, 20, 20), out: 990 }, star(1, 80, 45), star(2, 120, 85)], { spheres: [sphere(0, 0, 90, 45)] });
  go(world, RATE);
  expect(world.stars[1]!.out).toBe(NOBODY);
});
test('in the same step: they go on to whoever is still in, and through each other they become free', () => {
  // 0 flies into one of 1, and 1 into one of 2
  const chain = sky([star(0, 20, 20), star(1, 60, 20), star(2, 120, 85)], { spheres: [sphere(0, 1, 22, 20), sphere(1, 2, 62, 20), sphere(2, 0, 20, 60), sphere(3, 1, 60, 60)] });
  go(chain, 2 * RATE);
  expect(chain.spheres.slice(0, 4).map((s) => s.owner)).toEqual([2, 2, 2, 2]);
  const both = sky([star(0, 20, 20), star(1, 60, 20), star(2, 120, 85)], { spheres: [sphere(0, 1, 22, 20), sphere(1, 0, 62, 20), sphere(2, 2, 100, 20)] });
  go(both, 2 * RATE);
  expect(both.spheres.slice(0, 3).map((s) => s.owner)).toEqual([NOBODY, NOBODY, 2]);
});
test('what was on its way to somebody who goes out as well goes on with theirs', () => {
  const world = sky([star(0, 20, 20), star(1, 60, 70), star(2, 120, 85)], { spheres: [sphere(0, 1, 22, 20), sphere(1, 0, 150, 20), sphere(2, 2, 66, 70)] });
  go(world, 3 * RATE);
  expect(world.stars.map((s) => s.out !== NOBODY)).toEqual([true, true, false]);
  expect(world.spheres.slice(0, 3).map((s) => s.owner)).toEqual([2, 2, 2]);
});
test('somebody who leaves has nobody to hand on to, so theirs become free', () => {
  const world = sky([star(0, 20, 20), star(1, 60, 70), star(2, 120, 85)], { spheres: [sphere(0, 0, 30, 30)] });
  removeStar(world, 0, []);
  go(world, RATE);
  expect(world.spheres[0]!.owner).toBe(NOBODY);
});

const ring = (x: number, y: number, more: Partial<Ring> = {}): Ring => ({ id: 50, x, y, draw: 0, stay: RING.stay, ...more });
test('a ring takes what is around it, free or not, when the wave gets there, and is gone', () => {
  const world = sky([star(0, 40, 45), star(1, 80, 85)], { rings: [ring(48, 45)], spheres: [sphere(0, NOBODY, 48, 52), sphere(1, 1, 48, 68), sphere(2, NOBODY, 48 + RING.reach + 3, 45)] });
  const events = go(world, 10);
  expect(types(events)).toContain('ring');
  expect(world.rings).toEqual([]);
  expect(world.spheres.slice(0, 3).map((s) => s.owner)).toEqual([0, 1, NOBODY]);
  go(world, 30);
  expect(world.spheres.slice(0, 3).map((s) => s.owner)).toEqual([0, 0, NOBODY]);
  expect(go(world, 60).filter((e) => e.type === 'ring')).toEqual([]);
});
test('while a ring draws itself it does nothing, and if nobody comes it goes', () => {
  const world = sky([star(0, 48, 45, 0.01, 0), other()], { rings: [ring(48, 45, { draw: 20 })] });
  expect(types(go(world, 19))).toEqual([]);
  expect(types(go(world, 2))).toEqual(['whole', 'ring']);
  const alone = sky([star(0, 20, 20), other()], { rings: [ring(120, 20)] });
  Object.assign(alone.stars[0]!, { dx: 0, dy: 1 }); Object.assign(alone.stars[1]!, { dx: 0, dy: 1 });
  go(alone, RING.stay - 1);
  expect(alone.rings).toHaveLength(1);
  go(alone, 1);
  expect(alone.rings).toEqual([]);
});
test.each(MAPS.map((m) => [m.id, m.rings] as const))('%s: rings turn up in the free sky, as a race, and no more than %i', (map, most) => {
  let seen = 0;
  for (let seed = 0; seed < 12; seed++) {
    const world = createWorld(map, [0, 1, 2, 3], seed);
    let last: { x: number; y: number } | null = null;
    // The same four fly on, and nobody is ever out
    for (let i = 0; i < 40 * RATE; i++) {
      const before = new Set(world.rings.map((r) => r.id));
      world.spheres = [];
      go(world, 1, i % 50 ? {} : { 0: [i % 4] });
      expect(world.rings.length).toBeLessThanOrEqual(most);
      for (const r of world.rings) {
        if (before.has(r.id)) continue;
        seen++;
        expect(Math.min(r.x, r.y, SKY.width - r.x, SKY.height - r.y)).toBeGreaterThanOrEqual(RING.edge);
        for (const p of world.planets) expect(hypot(p.x - r.x, p.y - r.y)).toBeGreaterThan(p.field);
        for (const s of world.stars) if (s.out === NOBODY) expect(hypot(s.x - r.x, s.y - r.y)).toBeGreaterThanOrEqual(RING.room);
        if (last) expect(hypot(last.x - r.x, last.y - r.y)).toBeGreaterThanOrEqual(RING.apart);
        last = { x: r.x, y: r.y };
      }
    }
  }
  // On every map there is room for them
  expect(seen).toBeGreaterThan(20);
});

test('new spheres come from the edge one after another, announced, not at somebody, and never disappear', () => {
  const world = sky([star(0, 30, 45), star(1, 130, 45)], { tick: 0 });
  let last = 0;
  for (let i = 0; i < 60 * RATE && !world.over; i++) {
    const events = go(world, 1);
    for (const e of events) {
      if (e.type !== 'coming' && e.type !== 'more') continue;
      const s = world.spheres.find((q) => q.id === e.sphere)!;
      for (const t of world.stars) if (t.out === NOBODY) expect(hypot(t.x - s.x, t.y - s.y)).toBeGreaterThan(e.type === 'coming' ? SUPPLY.room - 1 : SUPPLY.room / 2 - 1);
      if (e.type === 'coming') { expect(s.coming).toBe(SUPPLY.warning); expect(Math.min(s.x, SKY.width - s.x, s.y, SKY.height - s.y)).toBeCloseTo(SPHERE.size); }
    }
    expect(world.spheres.length).toBeGreaterThanOrEqual(last);
    last = world.spheres.length;
  }
  expect(last).toBeGreaterThanOrEqual(Math.min(8, Math.floor(world.tick / paceOf(2)) - 1));
  for (const s of world.spheres) if (!s.coming) { expect(s.x).toBeGreaterThanOrEqual(SPHERE.size); expect(s.y).toBeLessThanOrEqual(SKY.height - SPHERE.size); }
});
test('a new sphere slows down until it drifts like the others', () => {
  const world = sky([star(0, 150, 80), star(1, 150, 10)], { spheres: [sphere(0, NOBODY, 2, 45, { vx: SUPPLY.quick })] });
  go(world, 2.5 * RATE);
  expect(hypot(world.spheres[0]!.vx, world.spheres[0]!.vy)).toBeLessThan(SPHERE.quick + 0.5);
  expect(world.spheres[0]!.vx).toBeGreaterThan(SPHERE.slow);
});
