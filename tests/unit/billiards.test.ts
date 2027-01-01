/** The mode in which everything bounces off everything */
import { expect, test } from 'vitest';
import { BILLIARDS, createMatch, createWorld, DASH, hypot, MAPS, NOBODY, RATE, skyOf, SPHERE, STAR, stepMatch, stepWorld, type Happening, type Sphere, type World } from '../../src/sim/index.ts';

const BOTH = STAR.size + SPHERE.size;
/** Nothing but one or two comets and the spheres of the test, in a sky without planets */
function empty(spheres: Partial<Sphere>[], star: object = {}, mode: 'normal' | 'billiards' = 'billiards'): World {
  const world = createWorld('crown', [0, 1], 1, undefined, mode), ball = { id: 0, owner: NOBODY, x: 0, y: 0, vx: 0, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1 as const, belt: NOBODY, young: 0, coming: false };
  Object.assign(world, { planets: [], nextRing: 1e9, tick: 1000, rings: [] });
  Object.assign(world.stars[0]!, { x: 40, y: 45, dx: 1, dy: 0, hold: NOBODY }, star);
  Object.assign(world.stars[1]!, { x: 150, y: 85, dx: 0, dy: 1, hold: NOBODY });
  world.spheres = spheres.map((s, i) => ({ ...ball, id: 900 + i, ...s }));
  return world;
}
const go = (world: World, steps: number, press = false): Happening[] => { const events: Happening[] = []; for (let i = 0; i < steps; i++) stepWorld(world, press && !i ? [0] : [], events); return events; };
const quick = (s: { vx: number; vy: number }): number => hypot(s.vx, s.vy);

test('two spheres swap their flight, whoever they belong to, and both stay whose they are', () => {
  const world = empty([{ x: 80, y: 20, vx: 9, vy: 0, owner: 1 }, { x: 84, y: 20, vx: -6, vy: 0, owner: 0 }]);
  go(world, 30);
  const [a, b] = world.spheres;
  expect([a!.vx, b!.vx]).toEqual([expect.closeTo(-6, 5), expect.closeTo(9, 5)]);
  expect([a!.owner, b!.owner]).toEqual([1, 0]);
  expect(b!.x - a!.x).toBeGreaterThan(2 * SPHERE.size);
});
test('a sphere that circles keeps its way, and the other one flies off', () => {
  const world = empty([{ x: 80, y: 20, vx: 8, vy: 0 }, { x: 90, y: 20, belt: 84 }]), belt = { ...world.spheres[1]! };
  // On the belt it goes along the edge, so the other one is put into its way
  go(world, 1);
  Object.assign(world.spheres[0]!, { x: world.spheres[1]!.x + 2.6, y: world.spheres[1]!.y, vx: -8, vy: 0 });
  go(world, 1);
  expect(world.spheres[0]!.vx).toBeGreaterThan(0);
  expect(world.spheres[1]!.belt).toBeGreaterThan(belt.belt);
});
test('one bounces off a sphere of one\'s own and pushes it away, and in the normal mode one flies through', () => {
  const own = { x: 50, y: 45, owner: 0 }, world = empty([own]), events = go(world, 40), star = world.stars[0]!, [s] = world.spheres;
  expect(events.filter((e) => e.type === 'push')).toHaveLength(1);
  expect(star.dx).toBe(-1);
  expect(s!.vx).toBeGreaterThan(SPHERE.quick);
  const normal = empty([own], {}, 'normal');
  expect(go(normal, 40).some((e) => e.type === 'push')).toBe(false);
  expect(normal.stars[0]!.dx).toBe(1);
});
test('a free one becomes one\'s own and flies off, is harmless at first, and comes to rest again', () => {
  const world = empty([{ x: 50, y: 46 }]), events = go(world, 30), [s] = world.spheres;
  expect(events.filter((e) => e.type === 'take')).toHaveLength(1);
  expect(s!.owner).toBe(0);
  expect(s!.young).toBeGreaterThan(0);
  expect(world.stars[0]!.dx).toBeLessThan(0);
  expect(quick(s!)).toBeGreaterThan(SPHERE.quick);
  go(world, 5 * RATE);
  expect(quick(world.spheres[0]!)).toBeLessThanOrEqual(SPHERE.quick);
});
test('a dangerous one still gets everybody who flies into it', () => {
  const world = empty([{ x: 50, y: 45, owner: 1 }]), events = go(world, 40);
  expect(events.some((e) => e.type === 'push')).toBe(false);
  expect(events).toContainEqual(expect.objectContaining({ type: 'out', star: 0, by: 1 }));
});
test('in a dash it is knocked away, harder than by flying, but never quicker than there is', () => {
  const at = { x: 40 + BOTH + 3, y: 45, owner: 1 }, world = empty([at]), events = go(world, 10, true), fast = quick(world.spheres[0]!);
  expect(events.some((e) => e.type === 'out')).toBe(false);
  expect(events.filter((e) => e.type === 'push')).toHaveLength(1);
  expect(world.spheres[0]!.owner).toBe(1);
  const slow = empty([{ ...at, owner: 0 }]);
  go(slow, 10);
  expect(fast).toBeGreaterThan(1.3 * quick(slow.spheres[0]!));
  expect(fast).toBeLessThanOrEqual(BILLIARDS.most);
  expect(DASH.steps).toBeGreaterThan(5);
});
test('in a field one loses hold of it and flies away from the sphere, and has to press anew', () => {
  const world = createWorld('crown', [0, 1], 1, undefined, 'billiards'), p = world.planets[0]!, [star, other] = world.stars, r = p.size + 7;
  Object.assign(star!, { hold: 0, radius: r, angle: 0, spin: 1, x: p.x + r, y: p.y }); Object.assign(other!, { x: 155, y: 86, hold: NOBODY, dx: 0, dy: 1 });
  world.nextRing = 1e9; world.spheres = [{ id: 900, owner: 0, x: p.x + r, y: p.y + BOTH + 1.5, vx: 0, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: false }];
  const events = go(world, 12);
  expect(events.filter((e) => e.type === 'push')).toHaveLength(1);
  expect(star!.hold).toBe(NOBODY);
  expect(star!.dy).toBeLessThan(0);
  expect(world.spheres[0]!.vy).toBeGreaterThan(0);
  expect(go(world, 1, true)).toContainEqual(expect.objectContaining({ type: 'hold', star: 0 }));
});
test.each(['normal', 'billiards'] as const)('%s: at the edge, at a planet and at a comet', (mode) => {
  const loses = mode === 'billiards';
  const set = (x: number, y: number, planets: { x: number; y: number; size: number; field: number }[]): World => {
    const world = empty([], {}, mode);
    // Its planets do not move
    world.map = 'rings';
    world.planets = planets.map((p) => ({ pull: 0, vx: 0, vy: 0, ...p }));
    const p = world.planets[0]!, star = world.stars[0]!;
    Object.assign(star, { x, y, hold: 0, radius: hypot(x - p.x, y - p.y), angle: Math.atan2(y - p.y, x - p.x), spin: 1 });
    return world;
  };
  const edge = set(20, 12, [{ x: 12, y: 12, size: 2, field: 20 }]);
  // Clockwise from the right downwards, round to the left edge
  edge.planets[0]!.x = 8; Object.assign(edge.stars[0]!, { x: 20, radius: 12 });
  const atEdge = go(edge, 90).filter((e) => e.type === 'bounce' && e.star === 0);
  expect(atEdge[0]).toMatchObject({ star: 0, planet: NOBODY });
  expect(edge.stars[0]!.hold).toBe(loses ? NOBODY : 0);
  const next = set(50, 45, [{ x: 40, y: 45, size: 2, field: 14 }, { x: 40, y: 57, size: 3, field: 5 }]), events = go(next, 40);
  expect(events).toContainEqual(expect.objectContaining({ type: 'bounce', star: 0, planet: 1 }));
  expect(next.stars[0]!.hold).toBe(loses ? NOBODY : 0);
  const two = set(50, 45, [{ x: 40, y: 45, size: 2, field: 14 }]);
  Object.assign(two.stars[1]!, { x: 50, y: 50, dx: 0, dy: -1 });
  expect(go(two, 10).some((e) => e.type === 'bump')).toBe(true);
  expect(two.stars[0]!.hold).toBe(NOBODY);
});
test.each([[2, 'belt'], [4, 'moons'], [8, 'wanderers'], [8, 'hole'], [8, 'carousel']])('whole rounds of %i on %s: everything stays in the sky, nothing gets faster and faster, and nobody is caught', (players, map) => {
  for (let seed = 1; seed < 5; seed++) {
    const match = createMatch(Array.from({ length: players }, (_, place) => ({ place, bot: 'hard' as const })), { length: 'long', map, mode: 'billiards' }, seed, seed % 2 ? 16 / 9 : 4 / 3), spots = new Map<number, { x: number; y: number }>();
    for (let i = 0; i < 70 * RATE; i++) {
      stepMatch(match, []);
      const { world } = match, { sky } = world;
      for (const o of [...world.stars, ...world.spheres.filter((s) => !s.coming)]) if (!(o.x >= 0 && o.y >= 0 && o.x <= sky.width && o.y <= sky.height)) expect.fail(`outside: ${JSON.stringify(o)}`);
      for (const s of world.spheres) if (quick(s) > BILLIARDS.most + 1) expect.fail(`too quick: ${quick(s)}`);
      // Within two seconds everybody gets somewhere
      if (i % (2 * RATE) || match.phase !== 'fly' || world.tick < 2 * RATE + 1) { if (match.phase !== 'fly') spots.clear(); continue; }
      for (const s of world.stars.filter((t) => t.out === NOBODY && t.hold === NOBODY)) { const was = spots.get(s.id); if (was && was.x === s.x && was.y === s.y) expect.fail(`${s.id} is caught`); spots.set(s.id, { x: s.x, y: s.y }); }
    }
  }
});
test('120 spheres in a corner come apart again', () => {
  const world = empty(Array.from({ length: 120 }, (_, i) => ({ x: 3 + (i % 12), y: 3 + Math.floor(i / 12), vx: (i % 7) - 3, vy: (i % 5) - 2, owner: 0 })), { x: 100, y: 45 });
  go(world, 12 * RATE);
  let close = 0;
  world.spheres.forEach((a, i) => world.spheres.slice(i + 1).forEach((b) => { if (hypot(a.x - b.x, a.y - b.y) < 1.7 * SPHERE.size) close++; }));
  expect(close).toBeLessThan(3);
});
test('the same presses give the same round', () => {
  const play = (): string => { const m = createMatch([0, 1, 2, 3].map((place) => ({ place, bot: 'medium' as const })), { length: 'short', map: null, mode: 'billiards' }, 9, skyOf(2).width / skyOf(2).height); for (let i = 0; i < 4000; i++) stepMatch(m, []); return JSON.stringify(m); };
  expect(play()).toBe(play());
  expect(MAPS.length).toBeGreaterThan(5);
});
