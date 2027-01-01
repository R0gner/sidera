/** What only some maps have: wormholes, neutron stars, and two planets that one circles in an eight */
import { describe, expect, test } from 'vitest';
import { createMatch, createWorld, DASH, hypot, MAPS, MOUTH, NOBODY, RATE, SHAPES, SKY, skyOf, STAR, stepMatch, stepWorld, type Happening, type Sphere, type Star, type Versus, type World } from '../../src/sim/index.ts';
import { mouthsIn, placeOf, planIn } from '../../src/sim/maps.ts';

const SKIES = [SHAPES.least, 1.6, 16 / 9, 2.2, SHAPES.most].map(skyOf), MODES: Versus[] = ['normal', 'billiards'];
/** Somebody alone, and nothing that is in their way */
function alone(map: string, star: Partial<Star>, mode: Versus = 'normal', sky = SKY as { width: number; height: number }): { world: World; star: Star; step: (presses?: boolean) => Happening[] } {
  const world = createWorld(map, [0, 1], 1, sky, mode);
  world.spheres = []; world.over = true; world.stars = [world.stars[0]!]; world.nextRing = 1e9;
  Object.assign(world.stars[0]!, star);
  return { world, star: world.stars[0]!, step: (presses = false) => { const events: Happening[] = []; stepWorld(world, presses ? [0] : [], events); return events; } };
}
const ball = (s: Partial<Sphere>): Sphere => ({ id: 900, owner: NOBODY, x: 0, y: 0, vx: 0, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: false, ...s });
const length = (s: { dx: number; dy: number }): number => hypot(s.dx, s.dy);

describe('wormholes', () => {
  const MAP = 'wormhole', [green, orange] = mouthsIn(MAP, SKY)! as [{ x: number; y: number }, { x: number; y: number }];
  test.each(MODES)('in at one end, out at the other, as quick and in the same direction, and not back again: %s', (mode) => {
    for (const [from, to, end] of [[green, orange, 0], [orange, green, 1]] as const) for (let turn = 0; turn < 16; turn++) for (const dash of [0, DASH.steps]) {
      const angle = (turn * Math.PI) / 8, dx = Math.cos(angle), dy = Math.sin(angle), { star, step } = alone(MAP, { x: from.x - dx * 4, y: from.y - dy * 4, dx, dy, dash, hold: NOBODY }, mode), seen: Happening[] = [];
      let last = { x: star.x, y: star.y };
      for (let i = 0; i < (dash ? 6 : 12); i++) {
        const events = step(), gone = events.find((e) => e.type === 'through');
        const way = hypot(star.x - last.x, star.y - last.y), usual = (STAR.speed * (i < dash ? DASH.speed : 1)) / RATE;
        // Or it jumps in the picture
        if (gone) { expect(hypot(star.x - to.x, star.y - to.y)).toBeLessThan(MOUTH.reach); expect((star.x - to.x) * dx + (star.y - to.y) * dy).toBeGreaterThan(0); } else expect(way).toBeCloseTo(usual);
        last = { x: star.x, y: star.y };
        seen.push(...events);
      }
      expect(seen.filter((e) => e.type === 'through').map((e) => e.type === 'through' && e.mouth)).toEqual([end]);
      expect([star.dx, star.dy]).toEqual([expect.closeTo(dx), expect.closeTo(dy)]);
    }
  });
  test('whoever only passes the rim flies on', () => {
    const { star, step } = alone(MAP, { x: green.x - 2, y: green.y - 6, dx: 0, dy: 1, hold: NOBODY });
    star.x = green.x + MOUTH.reach + 0.1;
    for (let i = 0; i < 20; i++) expect(step().filter((e) => e.type === 'through')).toEqual([]);
  });
  test.each(MODES)('spheres go through as well, and keep their flight: %s', (mode) => {
    const { world, step } = alone(MAP, { x: 80, y: 45, dx: 1, dy: 0, hold: NOBODY }, mode), s = ball({ x: green.x + 5, y: green.y + 0.5, vx: -8, vy: 0 });
    world.spheres = [s];
    let times = 0;
    for (let i = 0; i < RATE; i++) times += step().filter((e) => e.type === 'carried').length;
    expect(times).toBe(1);
    expect([s.vx, s.vy]).toEqual([-8, 0]);
    expect(hypot(s.x - orange.x, s.y - orange.y)).toBeLessThan(9);
  });
  test.each(MODES)('nobody is put out by what lies where they come out, nor by what comes out where they are: %s', (mode) => {
    for (const who of ['star', 'sphere']) {
      const world = createWorld(MAP, [0, 1], 1, SKY, mode), [a, b] = world.stars as [Star, Star], events: Happening[] = [];
      world.nextRing = 1e9;
      Object.assign(b, { x: 80, y: 45, dx: 0, dy: 1, hold: NOBODY });
      if (who === 'star') { Object.assign(a, { x: green.x + 4, y: green.y, dx: -1, dy: 0, hold: NOBODY }); world.spheres = [ball({ owner: 1, x: orange.x - 3, y: orange.y })]; }
      else { Object.assign(a, { x: orange.x - 3, y: orange.y - 2, dx: 0, dy: 1, hold: NOBODY }); world.spheres = [ball({ owner: 1, x: green.x + 3, y: green.y, vx: -9 })]; }
      for (let i = 0; i < MOUTH.safe; i++) stepWorld(world, [], events);
      expect(events.some((e) => e.type === (who === 'star' ? 'through' : 'carried'))).toBe(true);
      expect(events.filter((e) => e.type === 'out')).toEqual([]);
    }
  });
  test('after that moment one is as easy to put out as ever', () => {
    const world = createWorld(MAP, [0, 1], 1), [a, b] = world.stars as [Star, Star], events: Happening[] = [];
    world.nextRing = 1e9;
    Object.assign(a, { x: 80, y: 42, dx: 0, dy: 1, hold: NOBODY, safe: 3 }); Object.assign(b, { x: 60, y: 80, dx: 1, dy: 0, hold: NOBODY });
    world.spheres = [ball({ owner: 1, x: 80, y: 46 })];
    for (let i = 0; i < 12; i++) stepWorld(world, [], events);
    expect(events.filter((e) => e.type === 'out').length).toBe(1);
  });
  test('no field, no planet and no edge is where one comes out, in every sky and at all times', () => {
    for (const map of MAPS.filter((m) => m.mouths)) for (const sky of SKIES) for (const m of mouthsIn(map.id, sky)!) {
      expect(Math.min(m.x, m.y, sky.width - m.x, sky.height - m.y)).toBeGreaterThanOrEqual(MOUTH.edge);
      for (const p of planIn(map.id, sky)) for (let tick = 0; tick < (p.path ? 180 * RATE : 1); tick += 20) { const at = placeOf(p, tick); expect(hypot(at.x - m.x, at.y - m.y), map.id).toBeGreaterThan(p.field + MOUTH.size + MOUTH.beside); }
    }
  });
});

describe('a neutron star', () => {
  test('is the smallest of all, holds more of the sky than any planet, and one circles quicker in it', () => {
    for (const map of MAPS) for (const p of map.planets) if (p.kind === 'neutron') {
      expect(p.size).toBeLessThan(Math.min(...MAPS.flatMap((m) => m.planets).filter((q) => q.kind !== 'neutron').map((q) => q.size)));
      expect(p.field).toBeGreaterThanOrEqual(30);
    }
    const { star, step } = alone('neutron', { x: 60, y: 45, dx: 0, dy: 1, hold: NOBODY });
    step(true);
    const ways: number[] = [];
    for (let i = 0; i < 30; i++) { const { x, y } = star; step(); ways.push(hypot(star.x - x, star.y - y)); }
    for (const way of ways) expect(way).toBeCloseTo((STAR.speed * 1.5) / RATE, 1);
    const { dx, dy } = star, angle = star.angle;
    step(true);
    expect(length(star)).toBeCloseTo(1);
    expect(star.dx * Math.cos(angle) + star.dy * Math.sin(angle)).toBeCloseTo(0);
    expect([dx, dy]).not.toEqual([star.dx, star.dy]);
    const { x, y } = star;
    step();
    // Outside of its hold one is as quick as everybody
    expect(hypot(star.x - x, star.y - y)).toBeCloseTo(STAR.speed / RATE);
  });
});

describe('an eight', () => {
  test.each(MAPS.filter((m) => m.planets.some((p) => p.eight !== undefined)).map((m) => m.id))('%s: both say so, stand still, stay as far apart, and their bodies are in nobodys way, in every sky', (id) => {
    for (const sky of SKIES) {
      const plans = planIn(id, sky);
      plans.forEach((p, i) => {
        if (p.eight === undefined) return;
        const q = plans[p.eight]!, apart = hypot(p.x - q.x, p.y - q.y), written = MAPS.find((m) => m.id === id)!.planets, far = hypot(written[i]!.x - written[p.eight]!.x, written[i]!.y - written[p.eight]!.y);
        expect(q.eight).toBe(i); expect(p.path).toBeUndefined(); expect(apart).toBeCloseTo(far); expect(q.size).toBe(p.size); expect(q.field).toBe(p.field);
        // The fields join, and the edge of one is not inside of the other body
        expect(p.field).toBeGreaterThan(apart / 2); expect(p.field).toBeLessThan(apart - q.size - STAR.size);
      });
    }
  });
  test.each(MODES)('from wherever one holds on: softly onto it, always through the middle, one way round and then the other, without a kink: %s', (mode) => {
    for (const map of ['eight', 'eights']) for (let turn = 0; turn < 12; turn++) for (const part of [0.35, 0.6, 0.8, 0.98]) for (const way of [1, -1]) {
      const plan = MAPS.find((m) => m.id === map)!.planets, p = plan[0]!, q = plan[1]!, angle = (turn * Math.PI) / 6, far = p.field * part, x = p.x + Math.cos(angle) * far, y = p.y + Math.sin(angle) * far;
      const { star, step } = alone(map, { x, y, dx: -Math.sin(angle) * way, dy: Math.cos(angle) * way, hold: NOBODY }, mode), mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      const first = step(true).find((e) => e.type === 'hold');
      expect(first).toBeDefined();
      let old: { x: number; y: number } | null = null, spins: number[] = [], holds: number[] = [], last = { x: star.x, y: star.y };
      for (let i = 0; i < 14 * RATE; i++) {
        const spin = star.spin, events = step(), dx = star.x - last.x, dy = star.y - last.y, quick = hypot(dx, dy);
        expect(quick * RATE).toBeGreaterThan(STAR.speed * 0.9); expect(quick * RATE).toBeLessThan(STAR.speed * 1.1);
        // How much it turns in one step: a circle of half the size would be more
        if (old) expect(Math.abs(Math.atan2(old.x * dy - old.y * dx, old.x * dx + old.y * dy))).toBeLessThan((STAR.speed / RATE / Math.min(star.radius, 12)) * 1.8 + 0.01);
        if (events.some((e) => e.type === 'cross')) { spins.push(spin, star.spin); holds.push(star.hold); expect(hypot(star.x - mid.x, star.y - mid.y)).toBeLessThan(STAR.speed / RATE); }
        old = { x: dx, y: dy }; last = { x: star.x, y: star.y };
      }
      expect(holds.length, `${map} ${turn} ${part}`).toBeGreaterThanOrEqual(3);
      holds.forEach((h, i) => { if (i) expect(h).not.toBe(holds[i - 1]); expect(spins[2 * i]).toBe(-spins[2 * i + 1]!); });
    }
  });
  test('whoever lets go flies straight on as they were flying, also in the middle and on the way onto it', () => {
    for (const after of [1, 20, 45, 90, 130, 200, 260]) {
      const { star, step } = alone('eight', { x: 66, y: 30, dx: 1, dy: 0, hold: NOBODY });
      step(true);
      let { x, y } = star;
      for (let i = 0; i < after; i++) { ({ x, y } = star); step(); }
      const dx = star.x - x, dy = star.y - y, quick = hypot(dx, dy);
      step(true);
      expect((star.dx * dx + star.dy * dy) / quick).toBeGreaterThan(0.999);
    }
  });
  test('two that go the opposite way meet in the middle, and both lose hold', () => {
    const world = createWorld('eight', [0, 1], 1), [a, b] = world.stars as [Star, Star], events: Happening[] = [];
    world.spheres = []; world.nextRing = 1e9;
    const R = 14;
    Object.assign(a, { hold: 0, radius: R, angle: -1, spin: 1 }); Object.assign(b, { hold: 1, radius: R, angle: Math.PI - 1, spin: 1 });
    for (let i = 0; i < RATE && !events.length; i++) stepWorld(world, [], events);
    expect(events[0]).toMatchObject({ type: 'bump' });
    expect(hypot((events[0] as { x: number }).x - 80, (events[0] as { y: number }).y - 45)).toBeLessThan(2);
    expect([a.hold, b.hold]).toEqual([NOBODY, NOBODY]);
  });
});

test('computer players use all of it, with every grade', () => {
  const count = (map: string, grade: 'easy' | 'medium' | 'hard', what: (e: Happening) => boolean): number => {
    let n = 0;
    for (let seed = 0; seed < 3; seed++) { const match = createMatch([0, 1, 2, 3].map((place) => ({ place, bot: grade })), { length: 'short', map }, seed); while (match.round === 1 && match.phase !== 'over') n += stepMatch(match, []).filter(what).length; }
    return n;
  };
  for (const grade of ['easy', 'medium', 'hard'] as const) {
    expect(count('wormhole', grade, (e) => e.type === 'through'), grade).toBeGreaterThan(2);
    expect(count('neutron', grade, (e) => e.type === 'hold' && e.planet === 0), grade).toBeGreaterThan(5);
    expect(count('eight', grade, (e) => e.type === 'cross'), grade).toBeGreaterThan(2);
  }
});
