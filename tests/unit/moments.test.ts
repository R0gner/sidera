/** What a moment looks like while it goes on: everything begins at once, goes one way and comes to rest */
import { expect, test } from 'vitest';
import { createMatch, DASH, NOBODY, RATE, STAR, stepMatch, type Match } from '../../src/sim/index.ts';
import { COMET, DENT, TIMES } from '../../src/view/look.ts';
import { Scene, type Picture } from '../../src/view/scene.ts';

/** Two stars that nobody steers, far from everything but what the test puts there */
function setUp(map: string, change: (match: Match) => void): { go: (steps: number) => Picture[] } {
  const match = createMatch([0, 1].map((place) => ({ place, bot: null })), { length: 'long', map }, 3), scene = new Scene();
  while (match.phase !== 'fly') stepMatch(match, []);
  change(match);
  return { go: (steps) => Array.from({ length: steps }, () => { scene.before(match); scene.happened(stepMatch(match, []), match); return scene.picture(match, 1, 1 / RATE); }) };
}
const place = (match: Match, i: number, x: number, y: number, dx: number, dy: number): void => { Object.assign(match.world.stars[i]!, { x, y, dx, dy, hold: NOBODY }); };
const rises = (values: number[]): boolean => values.every((v, i) => !i || v >= values[i - 1]!);

test('a sphere that is taken: the circle opens once', () => {
  const seen = setUp('crown', (m) => { place(m, 0, 20, 15, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = [{ ...m.world.spheres[0]!, x: 30, y: 15, vx: 0, vy: 0, belt: NOBODY, around: NOBODY }]; }).go(90).map((p) => p.spheres[0]!), at = seen.findIndex((s) => s.owner === 0);
  expect(at).toBeGreaterThan(0);
  expect(seen.slice(0, at).every((s) => s.taken === 1)).toBe(true);
  expect(seen[at]!.taken).toBeLessThan(0.1);
  expect(rises(seen.slice(at).map((s) => s.taken))).toBe(true);
  expect(seen[at + Math.ceil(TIMES.taken * RATE) + 1]!.taken).toBe(1);
});
test('a sphere is never less than empty, also when nobody saw how it was taken', () => {
  const seen = setUp('crown', (m) => { place(m, 0, 20, 15, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = [{ ...m.world.spheres[0]!, owner: 0, young: 200, x: 90, y: 80 }]; }).go(210).map((p) => p.spheres[0]!.fill);
  expect(seen[0]).toBe(0);
  expect(rises(seen)).toBe(true);
  expect(seen.at(-1)).toBe(1);
});
test('a black hole draws in whoever it gets, and the other one wins', () => {
  let hole = { x: 0, y: 0 };
  const seen = setUp('hole', (m) => { const p = m.world.planets.find((q) => q.pull)!; hole = p; place(m, 0, p.x - p.size - 8, p.y, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = []; }).go(140), at = seen.findIndex((p) => p.stars[0]!.sunk);
  expect(at).toBeGreaterThan(0);
  const far = seen.slice(at).map((p) => Math.hypot(p.stars[0]!.x - hole.x, p.stars[0]!.y - hole.y));
  expect(rises(far.map((d) => -d))).toBe(true);
  expect(far.at(-1)).toBeLessThan(0.1);
  expect(seen.at(-1)!.stars[0]!.won).toBe(0);
  expect(rises(seen.map((p) => p.stars[1]!.won))).toBe(true);
  expect(seen[at]!.stars[1]!.won).toBeLessThan(0.05);
  expect(seen.at(-1)!.stars[1]!.won).toBe(1);
});
test('a ring draws itself, and goes when somebody flies through or nobody comes', () => {
  const rings = (stay: number, x: number) => setUp('rings', (m) => { place(m, 0, x, 45, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = []; m.world.nextRing = 1e9; m.world.rings = [{ id: 50, x: 30 + x, y: 45, draw: 30, stay }]; for (const p of m.world.planets) Object.assign(p, { x: 80, y: 20 }); }).go(200).map((p) => p.rings[0]);
  const used = rings(900, 50), at = used.findIndex((r) => r && r.used > 0);
  expect(rises(used.slice(0, 30).map((r) => r!.drawn))).toBe(true);
  expect(used.slice(31, at).every((r) => r!.drawn === 1 && r!.opacity === 1)).toBe(true);
  expect(at).toBeGreaterThan(31);
  expect(used[at]!.used).toBeLessThan(0.1);
  expect(used.at(-1)).toBeUndefined();
  const left = rings(150, 110).slice(31).map((r) => r?.opacity ?? 0);
  expect(rises(left.map((o) => -o))).toBe(true);
  expect(left.at(-1)).toBe(0);
});
test('a planet is pressed in where somebody hits it, swings out and is round again', () => {
  const seen = setUp('twins', (m) => { const p = m.world.planets[0]!; place(m, 0, p.x - p.size - 6, p.y, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = []; }).go(90).map((p) => p.planets[0]!.dents), at = seen.findIndex((d) => d.length);
  expect(at).toBeGreaterThan(0);
  const deep = seen.slice(at).map((d) => d[0]?.deep ?? 0);
  expect(Math.abs(seen[at]![0]!.angle)).toBeCloseTo(Math.PI, 1);
  expect(Math.max(...deep)).toBeGreaterThan(0.15);
  expect(Math.max(...deep)).toBeLessThanOrEqual(DENT.most);
  expect(deep.findIndex((d) => d < 0)).toBeGreaterThan(deep.indexOf(Math.max(...deep)));
  // It begins and ends softly
  expect(deep.every((d, i) => !i || Math.abs(d - deep[i - 1]!) < 0.13)).toBe(true);
  expect(deep.slice(Math.ceil(TIMES.wobbles * RATE) + 1).every((d) => d === 0)).toBe(true);
});
test('many spheres at once press a planet in no deeper than one may', () => {
  const seen = setUp('twins', (m) => { const p = m.world.planets[0]!, one = m.world.spheres[0]!; place(m, 0, 20, 80, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI, far = p.size + 3; return { ...one, id: 700 + i, owner: NOBODY, belt: NOBODY, around: NOBODY, coming: 0, x: p.x + Math.cos(a) * far, y: p.y + Math.sin(a) * far, vx: -Math.cos(a) * 9, vy: -Math.sin(a) * 9 }; }); }).go(60).map((p) => p.planets[0]!.dents.reduce((sum, d) => sum + Math.abs(d.deep), 0));
  expect(Math.max(...seen)).toBeGreaterThan(0);
  expect(Math.max(...seen)).toBeLessThanOrEqual(DENT.most + 1e-9);
});
test.each([['left', 5, 45, -1, 0, [1, 0]], ['lower', 60, 86, 0, 1, [0, -1]]] as const)('the %s edge answers where somebody hits it, once', (_, x, y, dx, dy, away) => {
  const seen = setUp('twins', (m) => { place(m, 0, x, y, dx, dy); place(m, 1, 120, 45, 1, 0); m.world.spheres = []; }).go(70).map((p) => p.edges.find((e) => e.nx === away[0] && e.ny === away[1])), at = seen.findIndex(Boolean);
  expect(at).toBeGreaterThan(0);
  const e = seen[at]!;
  expect(away[0] ? [e.x, e.y] : [e.x]).toEqual(away[0] ? [0, y] : [x]);
  expect(rises(seen.slice(at).map((s) => s?.far ?? 1))).toBe(true);
  expect(seen.at(-1)).toBeUndefined();
});
test('the head of a comet is exactly what touches', () => expect(COMET.head).toBe(STAR.size));
test('a dash is counted, and once the next one is ready that is told', () => {
  const match = createMatch([0, 1].map((place) => ({ place, bot: null })), { length: 'long', map: 'crown' }, 3), scene = new Scene();
  while (match.phase !== 'fly') stepMatch(match, []);
  place(match, 0, 12, 10, 1, 0); place(match, 1, 150, 86, 0, 1); match.world.spheres = [];
  const seen = Array.from({ length: 150 }, (_, i) => { scene.before(match); scene.happened(stepMatch(match, i === 5 ? [0] : []), match); return scene.picture(match, 1, 1 / RATE).stars[0]!; });
  expect(seen[3]).toMatchObject({ dashed: 0, told: 1, ready: 1 });
  const at = seen.findIndex((s) => s.dash), dash = seen.filter((s) => s.dash).map((s) => s.dashed);
  expect(at).toBe(5);
  expect(rises(dash)).toBe(true);
  expect(seen[at + DASH.steps + 2]!.dashed).toBeCloseTo(DASH.steps / RATE, 1);
  const ready = seen.findIndex((s, i) => i > at && s.told < 1), told = seen.slice(ready).map((s) => s.told);
  expect(ready).toBeGreaterThan(at + DASH.steps + DASH.rest - 2);
  expect(seen[ready]!.ready).toBe(1);
  expect(told[0]).toBeLessThan(0.15);
  expect(rises(told)).toBe(true);
  expect(told.at(-1)).toBe(1);
});
test('the first picture of a round has nothing left of the one before', () => {
  const match = createMatch([0, 1].map((place) => ({ place, bot: 'hard' })), { length: 'long', map: 'hole' }, 3), scene = new Scene();
  let round = 1, changed = 0;
  for (let i = 0; i < 9000; i++) {
    scene.before(match); scene.happened(stepMatch(match, []), match);
    const seen = scene.picture(match, 0.5, 1 / RATE);
    if (match.round !== round) { round = match.round; changed++; expect([seen.rings, seen.waves, seen.edges]).toEqual([[], [], []]); }
  }
  expect(changed).toBeGreaterThan(2);
});
