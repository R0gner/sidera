/** After a round and after a match: points arrive one by one, and the match is celebrated before anything can be chosen */
import { expect, test } from 'vitest';
import { createMatch, GLORY, goalOf, landing, NOBODY, PAUSE, RATE, stepMatch, TALLY } from '../../src/sim/index.ts';
import { rowsOf } from '../../src/view/tally.ts';
import { gloryAt } from '../../src/view/triumph.ts';

const player = (place: number, points: number, won: number) => ({ place, bot: null, points, won, share: 0 });
const match = { goal: 20, players: [player(0, 9, 1), player(1, 12, 4), player(2, 10, 0), player(3, 18, 3)] };

test('all points are there 2.5 seconds after the round, however many, and then the rows change places', () => {
  for (let most = 1; most <= 8; most++) { expect(landing(most - 1, most)).toBeLessThanOrEqual(2.5 * RATE); expect(landing(0, most)).toBeGreaterThan(RATE); }
  expect(TALLY.glide[0]).toBeGreaterThanOrEqual(2.5 * RATE);
  expect(TALLY.glide[1]).toBeLessThan(PAUSE.last);
  expect(PAUSE.over).toBeLessThanOrEqual(5 * RATE);
});
test('before and after', () => {
  const first = rowsOf(match, 0, NOBODY), last = rowsOf(match, 1e6, NOBODY);
  expect(first.map((r) => [r.place, r.shown, r.coming, r.from, r.glide])).toEqual([[3, 15, 3, 0, 0], [1, 8, 4, 3, 0], [2, 10, 0, 1, 0], [0, 8, 1, 2, 0]]);
  expect(last.map((r) => [r.place, r.shown, r.coming, r.glide])).toEqual([[3, 18, 0, 1], [1, 12, 0, 1], [2, 10, 0, 1], [0, 9, 0, 1]]);
  // With four of them one round is 4 points at most
  expect(last.map((r) => r.near)).toEqual([1, 0, 0, 0]);
});
test('every point is somewhere at every moment: still to come, on its way or there', () => {
  for (let past = 0; past < 300; past += 0.7) for (const r of rowsOf(match, past, NOBODY)) {
    const p = match.players.find((q) => q.place === r.place)!;
    expect(r.shown + r.coming + r.flying.length).toBe(p.points);
  }
});
test('in a match: one sound for each point, then the next round, and after the last one a celebration', () => {
  const m = createMatch([0, 1, 2].map((place) => ({ place, bot: 'hard' as const })), { length: 'short', map: null }, 4);
  let counts = 0, won = 0, rounds = 0;
  for (let i = 0; i < 1e6 && m.phase !== 'done'; i++) for (const e of stepMatch(m, [])) {
    if (e.type === 'over') { expect(counts).toBe(won); counts = 0; won = Math.max(...m.players.map((p) => p.won)); rounds++; }
    if (e.type === 'count') expect(e.n).toBe(counts++);
  }
  expect(rounds).toBeGreaterThan(1);
  const events = Array.from({ length: 2 * GLORY.table }, () => stepMatch(m, [])).flat();
  expect(events).toEqual([{ type: 'table' }]);
  expect(m.past).toBe(2 * GLORY.table);
});
test('the goal is half as far again', () => expect([2, 3, 8].map((n) => goalOf(n, 'normal'))).toEqual([12, 16, 44]));
test.each([[1920, 1080], [915, 412], [412, 915], [560, 360]])('%i x %i: the winner and the name are in the window, and above the table', (width, height) => {
  for (const seconds of [1, 4, 5, 9]) { const { y, r, name, size } = gloryAt(width, height, seconds); expect(y - 1.62 * r).toBeGreaterThan(0); expect(name + size).toBeLessThan(height * (seconds > 4.9 ? 0.5 : 0.8)); }
});
