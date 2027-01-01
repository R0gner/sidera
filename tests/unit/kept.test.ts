/** What goes on after the page was loaded anew */
import { expect, test } from 'vitest';
import { checkedKept } from '../../src/kept.ts';
import { Seats } from '../../src/seats.ts';
import { checkedStanding, createMatch, leaderOf, NOBODY, resumeMatch, standingOf, stepMatch, type Match, type Standing } from '../../src/sim/index.ts';

/** As far as the end of this round */
function played(rounds: number): Match {
  const match = createMatch([0, 1, 2, 3].map((place) => ({ place, bot: 'hard' as const })), { length: 'long', map: null, mode: 'billiards' }, 7);
  for (let i = 0; i < 1e6 && !(match.phase === 'over' && match.round === rounds); i++) stepMatch(match, []);
  return match;
}
const key = (code: string) => ({ kind: 'key', code, text: 'a' }), seat = (place: number, more: object = {}) => ({ place, source: 'key:KeyA', label: key('KeyA'), person: null, tail: 'fire', since: 1, ...more });
const standing = (): Standing => JSON.parse(JSON.stringify(standingOf(played(1)))) as Standing;

test('a match goes on with its points, its goal, the next round and the maps that are still to come', () => {
  const match = played(3), kept = checkedStanding(JSON.parse(JSON.stringify(standingOf(match))))!, next = resumeMatch(kept, 5, 2);
  expect(next).toMatchObject({ round: 4, goal: match.goal, phase: 'ready', settings: match.settings });
  expect(next.players.map((p) => [p.place, p.bot, p.points, p.share, p.won])).toEqual(match.players.map((p) => [p.place, p.bot, p.points, p.share, 0]));
  expect([next.world.map, ...next.deck]).toEqual(match.deck);
  for (let i = 0; i < 1e6 && next.phase !== 'done'; i++) stepMatch(next, []);
  expect(leaderOf(next)).toBe(next.winner);
  expect(next.winner).not.toBe(NOBODY);
});
test('after the last map of the deck it is not the same one again', () => {
  const s = { ...standing(), deck: [], map: 'belt' };
  for (let seed = 0; seed < 60; seed++) expect(resumeMatch(s, seed, 1.7).world.map).not.toBe('belt');
});
test('a standing that makes no sense is none', () => {
  const s = standing(), broken: unknown[] = [null, 3, [], {}, { ...s, goal: 0 }, { ...s, goal: 'x' }, { ...s, round: -1 }, { ...s, round: 1.5 }, { ...s, deck: null }, { ...s, settings: null }, { ...s, settings: { length: 'eternal', map: null } }, { ...s, settings: { length: 'long', map: 'gone' } }, { ...s, players: s.players.slice(0, 1) }, { ...s, players: [s.players[0], s.players[0]] }, { ...s, players: [null, null] }, { ...s, players: s.players.map((p) => ({ ...p, points: NaN })) }, { ...s, players: s.players.map((p) => ({ ...p, bot: 'god' })) }, { ...s, players: s.players.map((p, i) => ({ ...p, points: i ? 0 : 9999 })) }];
  expect(checkedStanding(s)).toEqual(s);
  for (const b of broken) expect(checkedStanding(b)).toBeNull();
  // Another version may not know how this one is played
  expect(checkedStanding({ ...s, settings: { ...s.settings, mode: 'chess' } })!.settings.mode).toBe('normal');
  // A map that there is no more is left out
  expect(checkedStanding({ ...s, deck: ['gone', s.deck[0]] })!.deck).toEqual([s.deck[0]]);
});
test('it counts for a minute, and whoever does not fit is left out', () => {
  const people = (k: unknown) => checkedKept(k, 1000)?.seats.map((s) => s.place);
  expect(people({ at: 0, seats: [seat(0)] })).toEqual([0]);
  for (const at of [undefined, 'x', -60_000, 2000]) expect(checkedKept({ at, seats: [seat(0)] }, 1000)).toBeNull();
  for (const wrong of [seat(8), seat(0, { label: null }), seat(0, { source: 'key:KeyB' }), seat(0, { source: 'key:Escape', label: key('Escape') }), seat(0, { source: 'pad:0:3' }), seat(0, { person: 'x' }), seat(0, { source: 'tap:9', label: { kind: 'finger' } }), null, 4]) expect(people({ at: 0, seats: [wrong] })).toEqual([]);
  expect(people({ at: 0, seats: [seat(0), seat(1), seat(0, { source: 'tap:2', label: { kind: 'finger' } }), seat(2, { source: 'tap:2', label: { kind: 'finger' } })] })).toEqual([0, 2]);
  expect(checkedKept({ at: 0, seats: [seat(0, { tail: 'gone' })] }, 1000)!.seats[0]!.tail).toBe('light');
  for (const [sign, is] of [['paw', 'paw'], ['gone', 'none'], [undefined, 'none']]) expect(checkedKept({ at: 0, seats: [seat(0, { sign })] }, 1000)!.seats[0]!.sign).toBe(is);
});
test('a match only goes on if every person in it is there', () => {
  const s = standing(), match = { standing: { ...s, players: s.players.map((p, i) => ({ ...p, bot: i ? p.bot : null })) }, result: 'abc' };
  expect(checkedKept({ at: 0, seats: [seat(0)], match }, 1)!.match).not.toBeNull();
  expect(checkedKept({ at: 0, seats: [seat(1)], match }, 1)).toMatchObject({ match: null, seats: [{ place: 1 }] });
});
test('controllers that got another number are found by what they are called', () => {
  const pad = (place: number, index: number, button: number, id: string) => ({ place, source: `pad:${index}:${button}`, label: { kind: 'button' as const, button, id, pad: index + 1, unsure: false }, person: null, tail: 'fire' as const, sign: 'none' as const, since: place + 1 });
  const sorted = (names: [number, string][]): string[] => { const seats = new Seats(); seats.again([pad(0, 0, 4, 'one'), pad(1, 0, 5, 'one'), pad(2, 1, 0, 'two'), pad(3, 2, 0, 'two')], false); seats.sorted(new Map(names)); return seats.people.map((s) => s.source); };
  expect(sorted([[0, 'one'], [1, 'two'], [2, 'two']])).toEqual(['pad:0:4', 'pad:0:5', 'pad:1:0', 'pad:2:0']);
  expect(sorted([[0, 'two'], [1, 'two'], [2, 'one']])).toEqual(['pad:2:4', 'pad:2:5', 'pad:1:0', 'pad:0:0']);
  // One that is not there yet keeps its place
  expect(sorted([[1, 'two']])).toEqual(['pad:0:4', 'pad:0:5', 'pad:1:0', 'pad:2:0']);
});
