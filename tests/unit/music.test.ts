import { expect, test } from 'vitest';
import { glass } from '../../src/music/new/glass.ts';
import { BAR, CHORDS, HOME, LADDER, patternOf, PULSE, SIXTEENTH, STEPS, TRIUMPH } from '../../src/music/new/piece.ts';
import { FROM, HUSH, ofPiece, Score, WAIT, type Note } from '../../src/music/new/score.ts';
import { wayOf } from '../../src/music/way.ts';
import { createMatch, LEVELS, WORLD, NOBODY, RATE, stepMatch, type Happening, type Match } from '../../src/sim/index.ts';

type Played = Note & { ended: number };
interface Back { at: number; to: number; until: number }
interface Heard { notes: Played[]; backs: Back[]; events: { at: number; e: Happening; left: number }[]; steps: { at: number; name: string }[] }
const SEATS = (stars: number) => Array.from({ length: stars }, (_, place) => ({ place, bot: 'medium' as const }));

function band(): { notes: Played[]; backs: Back[]; score: Score } {
  const notes: Played[] = [], backs: Back[] = [];
  return { notes, backs, score: new Score({ play: (note) => { const n = { ...note, ended: Infinity }; notes.push(n); return { end: (at) => { n.ended = at; }, level: () => undefined }; }, stepBack: (at, to, until) => { backs.push({ at, to, until }); } }) };
}
/** What is played in so many seconds, by so many computer players, or in the menu with none */
function listen(stars: number, seconds: number, seed = 3): Heard {
  const { notes, backs, score } = band(), events: Heard['events'] = [], steps: Heard['steps'] = [], match = stars ? createMatch(SEATS(stars), { length: 'long', map: null }, seed) : null;
  for (let i = 0; i < seconds * RATE; i++) {
    const at = i / RATE;
    if (match) { const now = stepMatch(match, []); score.happened(at, now, match); for (const e of now) events.push({ at, e, left: match.world.stars.filter((s) => s.out === NOBODY).length }); }
    if (i % 3 === 0) score.tick(at, match);
    if (match?.phase === 'fly' && steps.at(-1)?.name !== score['plays'].name && score['barAt'] >= (events.filter(({ e }) => e.type === 'go').at(-1)?.at ?? 0)) steps.push({ at: score['barAt'], name: score['plays'].name });
  }
  return { notes, backs, events, steps };
}
/** A round that has just begun, without anybody who presses */
function still(stars = 4): { match: Match } & ReturnType<typeof band> { const b = band(), match = createMatch(SEATS(stars), { length: 'long', map: null }, 1); match.phase = 'fly'; b.score.happened(0, [{ type: 'go' }], match); return { match, ...b }; }
const MINOR = [0, 2, 4, 5, 7, 9, 11], rounds = [2, 4, 8].map((stars) => listen(stars, 90)), menu = listen(0, 600), all = [...rounds, menu];

test('everything is in one key, neither too low for small speakers nor shrill, and every tone is made', () => {
  for (const n of all.flatMap((h) => h.notes)) {
    if (n.kind !== 'brush') { expect(MINOR, `${n.kind} ${n.pitch}`).toContain((n.pitch - 38) % 12); expect(n.pitch).toBeLessThanOrEqual(90); }
    expect(n.pitch).toBeGreaterThanOrEqual(38); expect(n.loud).toBeGreaterThan(0); expect(n.loud).toBeLessThanOrEqual(1);
    const { from, to, step } = glass.bank[n.kind]!;
    expect(Math.max(from - n.pitch, n.pitch - to), `${n.kind} ${n.pitch}`).toBeLessThanOrEqual(Math.max(4, step));
  }
  for (const [, pitch] of TRIUMPH.melody) expect(MINOR).toContain((pitch - 38) % 12);
});
test('what people do fits to every chord, and is above the tune', () => {
  // Nothing of it is a half tone beside the chord where both are near
  for (const { over } of CHORDS) for (const up of LADDER) for (const tone of over) expect(Math.abs(up - tone), `${up} ${tone}`).not.toBe(1);
  for (const n of rounds.flatMap((h) => h.events.length ? h.notes : [])) if (['pattern', 'bright', 'second', 'pulse', 'bass', 'bed'].includes(n.kind)) expect(n.pitch).toBeLessThanOrEqual(73);
});
test('the same round gives the same music', () => { expect(listen(4, 90).notes).toEqual(rounds[1]!.notes); });

test('without anybody it is always the same eight bars', () => {
  const { match, notes, score } = still();
  for (let i = 0; i < 125 * RATE; i += 3) { if (i < 60 * RATE) match.world.tick = i; score.tick(i / RATE, match); }
  const bars = (from: number): string[] => notes.filter((n) => ofPiece(n.kind) && n.kind !== 'bed' && n.at >= from * BAR * SIXTEENTH - 0.01 && n.at < (from + 8) * BAR * SIXTEENTH - 0.01).map((n) => `${n.kind} ${n.pitch} ${Math.round(n.at / SIXTEENTH) % (BAR * 8)}`);
  expect(bars(32).length).toBeGreaterThan(100);
  expect(bars(24)).toEqual(bars(32));
  // The D is in every chord and never stops
  for (let beat = 0; beat < 100; beat++) expect(notes.some((n) => n.kind === 'pulse' && n.pitch === PULSE && Math.abs(n.at - beat * 6 * SIXTEENTH) < 0.001), `beat ${beat}`).toBe(true);
  for (const { bed } of [...CHORDS, HOME]) expect(bed).toContain(PULSE);
  for (let bar = 0; bar < 8; bar++) expect(Math.max(...patternOf(bar).map((t) => t ?? 0))).toBe(4);
});
test('the piece grows by one part after another, at the beginning of a bar, and never goes back', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const stars of [2, 4, 8]) {
    const { events, steps } = listen(stars, 75, seed), go = events.find(({ e }) => e.type === 'go')!.at, end = events.find(({ e }) => e.type === 'over')?.at ?? 75, own = steps.filter((s) => s.at < end).map((s) => s.name);
    const grown = own.filter((n) => !n.startsWith('two left')), close = own.slice(grown.length);
    expect(steps[0]!.at).toBeCloseTo(go, 5);
    expect(grown).toEqual(STEPS.slice(0, grown.length).map((s) => s.name));
    expect(close.every((n) => n.startsWith('two left'))).toBe(true);
    if (stars === 2) expect(close).toEqual([]);
  }
  expect(FROM.length).toBe(STEPS.length);
});
test('whatever somebody does is heard at most a tenth of a second later, and on the beat', () => {
  const { match, notes, score } = still();
  score.tick(0, match);
  let late = 0;
  for (let i = 0; i < 400; i++) {
    const at = 2.9 + i * 1.713, before = notes.length;
    for (let t = at - 1.7; t < at; t += 0.05) score.tick(t, match);
    const since = notes.length;
    score.happened(at, [{ type: 'take', star: i % 4, sphere: 0, x: 0, y: 0, from: NOBODY }], match);
    const [tone] = notes.slice(since), wait = tone!.at - at, off = ((tone!.at / SIXTEENTH) % 1 + 1) % 1;
    expect(before).toBeLessThan(since); expect(['touch', 'tap']).toContain(tone!.kind);
    expect(wait).toBeGreaterThanOrEqual(0); expect(wait).toBeLessThanOrEqual(WAIT + 1e-9);
    // Or at once, right after one
    if (Math.min(off, 1 - off) > 1e-6) { expect(wait).toBe(0); expect(off * SIXTEENTH).toBeLessThan(0.02); late++; }
  }
  expect(late / 400).toBeLessThan(0.25);
});
test('a dash and being out come at once', () => {
  for (const { notes, events } of rounds) for (const { at, e } of events) {
    if (e.type === 'dash') expect(notes.some((n) => n.kind === 'air' && n.at === at && n.who === e.star)).toBe(true);
    if (e.type === 'out') { expect(notes.some((n) => n.kind === 'low' && n.at === at)).toBe(true); expect(notes.some((n) => n.at === at && n.who === e.star && ['touch', 'tap'].includes(n.kind))).toBe(true); }
  }
});
test('bouncing off a planet or a sphere knocks, off the edge of the sky it is silent', () => {
  const loudest = (type: 'push' | 'take'): number => { const { match, notes, score } = still(); score.happened(1, [{ type, star: 3, sphere: 0, x: 0, y: 0, from: NOBODY } as Happening], match); return Math.max(...notes.filter((n) => n.who === 3).map((n) => n.loud)); };
  expect(loudest('push')).toBeLessThan(loudest('take') / 2);
  const { match, notes, score } = still(), knocks = (e: Happening): number => { const before = notes.length; score.happened(1, [e], match); return notes.slice(before).filter((n) => n.kind === 'knock' && n.at >= 1 && n.at <= 1 + WAIT).length; };
  expect(knocks({ type: 'push', star: 0, sphere: 0, x: 0, y: 0 })).toBe(1);
  expect(knocks({ type: 'bounce', star: 0, planet: 0, x: 0, y: 0 })).toBe(1);
  expect(knocks({ type: 'bounce', star: 0, planet: NOBODY, x: 0, y: 0 })).toBe(0);
});
test('whoever takes several climbs, and a ring has as many tones as it takes spheres', () => {
  const { match, notes, score } = still();
  const take = (at: number, from = NOBODY): void => score.happened(at, [{ type: 'take', star: 0, sphere: 0, x: 0, y: 0, from }], match), glasses = (): number[] => notes.filter((n) => n.kind === 'touch').map((n) => n.pitch);
  for (const at of [1, 1.6, 2.2]) take(at);
  expect(glasses()).toEqual([76, 78, 81]);
  take(6); expect(glasses().at(-1)).toBe(76);
  score.happened(10, [{ type: 'ring', star: 0, ring: 1, x: 0, y: 0 }], match);
  for (let i = 0; i < 6; i++) take(10 + i * 0.05, i % 2 ? 2 : NOBODY);
  const run = notes.filter((n) => n.kind === 'touch' && n.at >= 10);
  expect(run.length).toBe(6);
  for (let i = 1; i < 6; i++) { expect(run[i]!.pitch).toBeGreaterThan(run[i - 1]!.pitch); expect(run[i]!.at - run[i - 1]!.at).toBeCloseTo(SIXTEENTH, 2); }
  // What goes over from somebody who is out has no tone of its own
  const before = notes.length; take(20, 3); expect(notes.length).toBe(before);
});
test('somebody is out: half a bar without the piece, one voice falls and the other rises, and it comes back with the next chord', () => {
  for (const at of [0.5, 2.8, 4, 5.6, 7.13]) {
    const { match, notes, backs, score } = still();
    for (let t = 0; t < at; t += 0.05) score.tick(t, match);
    const bar = Math.floor(at / (BAR * SIXTEENTH));
    match.world.stars[1]!.out = 1;
    score.happened(at, [{ type: 'out', star: 1, by: 0, x: 0, y: 0 }], match);
    for (let t = at; t < at + 4; t += 0.05) score.tick(t, match);
    const { until, to } = backs.at(-1)!, low = notes.find((n) => n.kind === 'low')!, back = notes.filter((n) => ofPiece(n.kind) && n.at > at + 0.31);
    expect(to).toBe(0); expect(until - at).toBeGreaterThanOrEqual(HUSH * SIXTEENTH - 1e-6); expect(until - at).toBeLessThan((HUSH + 1) * SIXTEENTH);
    expect(low.pitch).toBe(CHORDS[bar]!.bass[0]![1]);
    expect(Math.min(...back.map((n) => n.at))).toBeCloseTo(until, 5);
    expect(back.filter((n) => n.kind === 'bed').slice(0, 3).map((n) => n.pitch)).toEqual(CHORDS[bar + 1]!.bed);
    const voice = (who: number): number[] => notes.filter((n) => n.who === who && ['touch', 'tap'].includes(n.kind)).sort((a, b) => a.at - b.at).map((n) => n.pitch), falls = voice(1), rises = voice(0);
    expect(falls).toEqual([...falls].sort((a, b) => b - a)); expect(rises).toEqual([...rises].sort((a, b) => a - b));
    expect(falls.length).toBe(4); expect(rises.length).toBe(4);
  }
});
test('the round is over: home at last, and then it rests', () => {
  for (const { notes, events } of rounds) for (const { at } of events.filter(({ e }) => e.type === 'over')) {
    const low = notes.find((n) => n.kind === 'low' && n.at > at)!, next = events.find((x) => x.at > at && x.e.type === 'ready')?.at ?? 90;
    expect(low.pitch).toBe(HOME.low); expect(low.at - at).toBeLessThan(1);
    expect(notes.filter((n) => ofPiece(n.kind) && n.kind !== 'bed' && n.at > at + 0.31 && n.at < next)).toEqual([]);
  }
});
test('few tones at once, also with eight people, and none that stays', () => {
  for (const { notes } of all) for (let at = 0; at < 90; at += 0.5) expect(notes.filter((n) => ['bed', 'drone'].includes(n.kind) && n.at <= at && n.ended > at).length).toBeLessThanOrEqual(5);
  for (let at = 0; at < 90; at++) expect(rounds[2]!.notes.filter((n) => ['touch', 'tap'].includes(n.kind) && n.at >= at && n.at < at + 1).length).toBeLessThanOrEqual(16);
  expect(menu.notes.filter((n) => n.ended === Infinity && ['bed', 'drone'].includes(n.kind)).length).toBeLessThanOrEqual(3);
});
test('a pause in a round plays the menu, and then the round goes on where it was', () => {
  const { match, notes, score } = still();
  match.world.tick = 30 * RATE;
  for (let t = 0; t < 30; t += 0.05) score.tick(t, match);
  const step = score['step'];
  expect(step).toBeGreaterThan(1);
  for (let t = 30; t < 40; t += 0.05) score.tick(t, null);
  expect(notes.some((n) => n.kind === 'bass' && n.at > 34 && n.at < 40)).toBe(false);
  for (let t = 40; t < 46; t += 0.05) score.tick(t, match);
  expect(score['step']).toBeGreaterThanOrEqual(step);
  expect(notes.some((n) => n.kind === 'bass' && n.at > 43)).toBe(true);
});
test('chosen in the middle of a round, it comes in at once with the step that fits', () => {
  const match = createMatch(SEATS(4), { length: 'long', map: null }, 2);
  const late = (seconds: number, out: number[]): { step: number; alone: boolean; first: number; many: number; next: string[] } => {
    const { notes, score } = band();
    match.phase = 'fly'; match.world.tick = seconds * RATE;
    match.world.stars.forEach((s, i) => { s.out = out[i] === undefined ? NOBODY : out[i]! * RATE; });
    // An hour after the page was opened: it does not catch up with what was never played
    for (let t = 3600; t < 3601; t += 0.05) score.tick(t, match);
    return { step: score['step'], alone: score['alone'], first: Math.min(...notes.map((n) => n.at)) - 3600, many: notes.length, next: notes.map((n) => n.kind) };
  };
  const steps = [1, 15, 35, 60].map((s) => late(s, []));
  for (const { first, many } of steps) { expect(first).toBeLessThan(0.1); expect(many).toBeLessThan(60); }
  expect(steps[0]!.step).toBe(0);
  for (let i = 1; i < steps.length; i++) expect(steps[i]!.step).toBeGreaterThan(steps[i - 1]!.step);
  expect(steps[3]!.next).toContain('bass');
  expect(late(40, [20, 39])).toMatchObject({ step: 0, alone: true });
  expect(late(60, [20, 39])).toMatchObject({ step: 1, alone: true });
});
test('in a voyage it grows with the way: from level to level, from planet to planet, and the same in every try', () => {
  const at = (level: number, planet: number, got: number[] = []): { step: number; way: number; alone: boolean } => {
    const match = createMatch(SEATS(3), { length: 'normal', map: LEVELS[level]!.id, mode: 'voyage' }, 1), { score } = band();
    match.phase = 'fly'; match.world.trip!.far = planet; match.world.trip!.got = got; match.world.stars[0]!.out = 1;
    for (let t = 0; t < 30; t += 0.05) score.tick(t, match);
    return { step: score['step'], way: wayOf(match)!, alone: score['alone'] };
  };
  const first = at(0, 0), middle = at(0, 4), last = at(LEVELS.length - 1, 0), end = at(LEVELS.length - 1, 0, [0, 1, 2, 3]), storm = at(9, 4), next = at(WORLD, 0);
  expect(first.step).toBeLessThan(middle.step); expect(first.step).toBeLessThan(last.step); expect(last.step).toBeLessThan(end.step);
  expect(end.step).toBe(STEPS.length - 1); expect(end.way).toBeLessThanOrEqual(1);
  // Every world begins quietly again
  expect(next.way).toBe(first.way); expect(storm.step).toBe(STEPS.length - 1);
  // Nobody is against anybody, so two who are left are nothing of their own
  expect([first, middle, last, end].some((x) => x.alone)).toBe(false);
  expect(wayOf(createMatch(SEATS(2), { length: 'normal', map: null }, 1))).toBeNull();
});
test('beacon, barrier and fragments are heard, and the last fragment is the highest', () => {
  for (const e of [{ type: 'beacon', star: 0, x: 0, y: 0 }, { type: 'open', star: 0, x: 0, y: 0 }] as Happening[]) { const { match, notes, score } = still(); score.happened(1, [e], match); expect(notes.filter((n) => n.kind === 'ring' && n.at >= 1).length).toBeGreaterThan(1); }
  const top = (left: number): number => { const { match, notes, score } = still(); score.happened(1, [{ type: 'fragment', star: 0, x: 0, y: 0, left }], match); return Math.max(...notes.filter((n) => n.kind === 'touch').map((n) => n.pitch)); };
  expect(top(2)).toBeLessThan(top(1)); expect(top(1)).toBeLessThan(top(0));
});
test('through a wormhole one is heard, upwards from the green end and downwards from the orange one', () => {
  const tones = (mouth: number): number[] => { const { match, notes, score } = still(); score.happened(1, [{ type: 'through', star: 0, mouth, x: 0, y: 0, toX: 9, toY: 9 }], match); return notes.filter((n) => n.kind === 'touch' && n.who === 0).sort((a, b) => a.at - b.at).map((n) => n.pitch); };
  const up = tones(0), down = tones(1);
  expect(up.length).toBe(2); expect(up[1]!).toBeGreaterThan(up[0]!); expect(down).toEqual(up.slice().reverse());
});
