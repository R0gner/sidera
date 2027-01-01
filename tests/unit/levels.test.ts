/** The voyage: every level can be done by one person alone, and the rules of being together */
import { expect, test } from 'vitest';
import { createMatch, createVoyage, FOE, hypot, laidIn, LEVELS, NOBODY, RATE, skyOf, SPHERE, STAR, stepMatch, stepVoyage, VOYAGE, type Happening, type Match } from '../../src/sim/index.ts';
import { replay } from '../../tools/levels/search.ts';
import proof from './levels.proof.json' with { type: 'json' };

const SKIES = { '4:3': 4 / 3, '16:9': 16 / 9, '21:9': 21 / 9 }, ways = proof as Record<string, Record<string, number[]>>;
const begin = (people: number, map: string = LEVELS[0]!.id): Match => createMatch(Array.from({ length: people }, (_, place) => ({ place, bot: null })), { length: 'normal', map, mode: 'voyage' }, 1, 16 / 9);
const until = (match: Match, phase: Match['phase'], most = 3000): Happening[] => { const all: Happening[] = []; for (let i = 0; i < most && match.phase !== phase; i++) all.push(...stepMatch(match, [])); expect(match.phase).toBe(phase); return all; };

for (const { id } of LEVELS) for (const [name, shape] of Object.entries(SKIES)) test(`${id} can be done alone in a sky of ${name}: otherwise npm run levels`, () => {
  const steps = replay(id, skyOf(shape), ways[id]?.[name] ?? []);
  expect(steps).not.toBe(NOBODY);
  // Nobody is through before others have looked
  expect(steps / RATE).toBeGreaterThan(3);
});
test('in every sky one begins safely, waits safely, and nothing lies in the way of the goal or outside', () => {
  for (const { id } of LEVELS) for (const shape of Object.values(SKIES)) {
    const sky = skyOf(shape), world = createVoyage(id, [0, 1, 2, 3, 4, 5, 6, 7], 1, sky), { goal, walls } = laidIn(id, sky), room = VOYAGE.goal + 1;
    expect(goal.x > room && goal.y > room && goal.x < sky.width - room && goal.y < sky.height - room, `${id} ${shape}`).toBe(true);
    for (const p of world.planets) expect(hypot(p.x - goal.x, p.y - goal.y), `${id} ${shape}`).toBeGreaterThan(p.size + VOYAGE.goal);
    for (let i = 0; i < 40 * RATE; i++) stepVoyage(world, [], []);
    expect(world.stars.every((s) => s.out === NOBODY && s.hold === 0), `${id} ${shape}`).toBe(true);
    for (const s of world.stars) for (const w of walls) expect(Math.min(hypot(s.x - w.x0, s.y - w.y0), hypot(s.x - w.x1, s.y - w.y1)), id).toBeGreaterThan(VOYAGE.wall + STAR.size - 0.01);
  }
});
test('a hostile sphere puts out whoever touches it, and not in a dash', () => {
  for (const dash of [0, 10]) {
    const world = createVoyage('streams', [0, 1], 1), events: Happening[] = [], foe = world.spheres.find((s) => s.y > 30 && s.y < 60)!;
    expect(foe.owner).toBe(FOE);
    Object.assign(world.stars[0]!, { x: foe.x - SPHERE.size, y: foe.y, dx: 1, dy: 0, hold: NOBODY, dash });
    stepVoyage(world, [], events);
    expect(events.some((e) => e.type === 'out')).toBe(!dash);
    expect(world.over).toBe(false);
  }
});
test('one at the goal is enough, then comes the next level, and after the last one it is celebrated', () => {
  const match = begin(3, LEVELS.at(-2)!.id);
  until(match, 'fly');
  Object.assign(match.world.stars[1]!, { out: 1 });
  const { goal } = laidIn(match.world.map, match.world.sky);
  const through = (): void => { Object.assign(match.world.stars[0]!, { x: goal.x, y: goal.y, hold: NOBODY }); };
  through();
  expect(stepMatch(match, []).map((e) => e.type)).toEqual(['reach', 'over']);
  until(match, 'ready');
  expect([match.world.map, match.tries]).toEqual([LEVELS.at(-1)!.id, 1]);
  expect(match.world.stars.every((s) => s.out === NOBODY)).toBe(true);
  until(match, 'fly');
  Object.assign(match.world.stars[0]!, { ...laidIn(match.world.map, match.world.sky).goal, hold: NOBODY });
  until(match, 'done');
  expect(match.winner).toBe(0);
});
test('all out: the same level again within a second, and the tries are counted', () => {
  const match = begin(2, 'streams');
  until(match, 'fly');
  for (const s of match.world.stars) s.out = 1;
  let steps = 0;
  do { stepMatch(match, []); steps++; } while (match.phase !== 'fly');
  expect(steps).toBeLessThanOrEqual(RATE);
  expect([match.world.map, match.tries]).toEqual(['streams', 2]);
});
