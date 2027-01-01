/** What a moment looks like while it goes on: everything begins at once, goes one way and comes to rest */
import { expect, test } from 'vitest';
import { createMatch, NOBODY, RATE, stepMatch, type Match } from '../../src/sim/index.ts';
import { TIMES } from '../../src/view/look.ts';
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
test('a ring that somebody flies through loses its gold slowly', () => {
  const seen = setUp('rings', (m) => { const r = m.world.rings[0]!; place(m, 0, r.x - 7, r.y, 1, 0); place(m, 1, 150, 86, 0, 1); m.world.spheres = []; }).go(120).map((p) => p.rings[0]!), at = seen.findIndex((r) => r.open < 1);
  expect(at).toBeGreaterThan(0);
  expect(seen[at]!.used).toBeLessThan(0.1);
  expect(rises(seen.slice(at).map((r) => r.used))).toBe(true);
  expect(seen.at(-1)!.used).toBe(1);
});
