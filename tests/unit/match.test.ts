import { expect, test } from 'vitest';
import { createMatch, goalOf, joinMatch, leaveMatch, MAPS, NOBODY, stepMatch, type Match } from '../../src/sim/index.ts';
import { leaderOf, pointsOf } from '../../src/sim/match.ts';

const bots = (n: number) => Array.from({ length: n }, (_, place) => ({ place, bot: 'medium' as const }));
const playOut = (match: Match, rounds = 200): string[] => {
  const maps = [match.world.map];
  for (let i = 0; i < 2_000_000 && match.phase !== 'done' && maps.length <= rounds; i++) if (stepMatch(match, []).some((e) => e.type === 'ready')) maps.push(match.world.map);
  return maps;
};
const outs = (...at: number[]) => ({ stars: at.map((out, id) => ({ id, out })) }) as unknown as Match['world'];

test('one point for everybody whom one has outlived, and one more for the last one', () => {
  const world = outs(50, 10, NOBODY, 30, 20);
  expect([0, 1, 2, 3, 4].map((p) => pointsOf(world, p))).toEqual([3, 0, 5, 2, 1]);
});
test('whoever goes out in the same step shares the place, and nobody has won if that were the last two', () => {
  expect([0, 1, 2, 3].map((p) => pointsOf(outs(10, 30, 30, NOBODY), p))).toEqual([0, 1, 1, 4]);
  expect([0, 1, 2].map((p) => pointsOf(outs(10, 30, 30), p))).toEqual([0, 1, 1]);
});
test('somebody has won the match with enough points and more than all others', () => {
  const of = (...points: number[]) => leaderOf({ goal: 10, players: points.map((p, place) => ({ place, points: p, bot: null, won: 0, share: 0 })) });
  expect(of(9, 3)).toBe(NOBODY);
  expect(of(11, 10)).toBe(0);
  expect(of(4, 12, 12)).toBe(NOBODY);
});
test('the goal grows with the players and with the length', () => {
  expect(goalOf(8, 'normal')).toBeGreaterThan(goalOf(4, 'normal'));
  expect(goalOf(4, 'long')).toBeGreaterThan(goalOf(4, 'short'));
});
test('a match comes to an end, and the same seed plays the same one', () => {
  const a = createMatch(bots(4), { length: 'short', map: null }, 7), b = createMatch(bots(4), { length: 'short', map: null }, 7);
  playOut(a);
  playOut(b);
  expect(a.phase).toBe('done');
  expect(a.winner).not.toBe(NOBODY);
  expect(b).toEqual(a);
});
test('every map comes once before one comes again, or always the one that was chosen', () => {
  const match = createMatch(bots(2), { length: 'long', map: null }, 3);
  match.goal = 10_000;
  const maps = playOut(match, 2 * MAPS.length);
  for (const part of [maps.slice(0, MAPS.length), maps.slice(MAPS.length, 2 * MAPS.length)]) expect(new Set(part).size).toBe(MAPS.length);
  expect(maps[MAPS.length]).not.toBe(maps[MAPS.length - 1]);
  expect(new Set(playOut(createMatch(bots(2), { length: 'short', map: 'hole' }, 3)))).toEqual(new Set(['hole']));
});
test('before a round nothing flies, and presses only show where one is', () => {
  const match = createMatch([{ place: 0, bot: null }, { place: 1, bot: null }], { length: 'short', map: null }, 1), x = match.world.stars[0]!.x;
  expect(stepMatch(match, [0])).toEqual([{ type: 'refused', star: 0 }]);
  expect(match.world.stars[0]!.x).toBe(x);
});
test('people come and leave in the middle of a match', () => {
  const match = createMatch(bots(3), { length: 'normal', map: null }, 5);
  while (match.phase === 'ready') stepMatch(match, []);
  match.players.forEach((p, i) => { p.points = i + 2; });
  expect(leaveMatch(match, 1).some((e) => e.type === 'out')).toBe(true);
  joinMatch(match, { place: 5, bot: null });
  joinMatch(match, { place: 5, bot: null });
  expect(match.players.map((p) => [p.place, p.points])).toEqual([[0, 2], [2, 4], [5, 2]]);
  expect(match.world.stars.some((s) => s.id === 5)).toBe(false);
  while (match.round === 1) stepMatch(match, []);
  expect(match.world.stars.map((s) => s.id)).toEqual([0, 2, 5]);
});
test('better computer players win more often', () => {
  let hard = 0;
  for (let seed = 0; seed < 24; seed++) {
    const match = createMatch([{ place: 0, bot: 'easy' }, { place: 1, bot: 'hard' }], { length: 'short', map: null }, seed);
    playOut(match);
    hard += match.winner;
  }
  expect(hard).toBeGreaterThan(16);
});
