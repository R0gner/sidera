import { expect, test } from 'vitest';
import { glass } from '../../src/music/before/glass.ts';
import { Score, STAYS, type Note } from '../../src/music/before/score.ts';
import { createMatch, RATE, stepMatch } from '../../src/sim/index.ts';

const CHARACTERS = [glass];
interface Played extends Note { ended: number }
/** What is played in so many seconds, by so many computer players, or in the menu with none */
function listen(music: number, stars: number, seconds: number, seed = 3): Played[] {
  const all: Played[] = [], style = CHARACTERS[music]!.style;
  const score = new Score(style, { play: (note) => { const n = { ...note, ended: Infinity }; all.push(n); return { end: (at) => { n.ended = at; }, level: () => undefined }; } }, seed);
  const match = stars ? createMatch(Array.from({ length: stars }, (_, place) => ({ place, bot: 'easy' as const })), { length: 'long', map: null }, seed) : null;
  for (let i = 0; i < seconds * RATE; i++) {
    if (match) score.happened(i / RATE, stepMatch(match, []), match);
    if (i % 4 === 0) score.tick(i / RATE, match);
  }
  return all;
}
const SCALE = [0, 2, 4, 5, 7, 9, 11];

for (const [i, { id, style, bank }] of CHARACTERS.entries()) {
  const eight = listen(i, 8, 90), two = listen(i, 2, 90), menu = listen(i, 0, 3600);
  test(`${id}: everything is in one key, neither too low for small speakers nor shrill`, () => {
    for (const n of [...eight, ...two, ...menu]) {
      expect(SCALE, `${n.kind} ${n.pitch}`).toContain((n.pitch - style.key) % 12);
      expect(n.pitch).toBeGreaterThanOrEqual(style.key); expect(n.pitch).toBeLessThanOrEqual(88);
      expect(n.loud).toBeGreaterThan(0); expect(n.loud).toBeLessThanOrEqual(1.1);
    }
  });
  test(`${id}: what begins together is never next to each other`, () => {
    for (const [k, a] of eight.entries()) for (const b of eight.slice(k + 1, k + 8)) if (Math.abs(a.at - b.at) < 0.05 && a.kind !== 'air' && b.kind !== 'air') expect(Math.abs(a.pitch - b.pitch), `${a.kind} ${a.pitch} ${b.kind} ${b.pitch} at ${a.at}`).not.toBe(1);
  });
  test(`${id}: few voices at once, also with eight people`, () => {
    for (let at = 0; at < 90; at += 0.5) {
      const held = eight.filter((n) => n.seconds === Infinity && n.at <= at && n.ended > at), voices = eight.filter((n) => n.kind === 'voice' && n.at <= at && n.at + n.seconds * 0.7 > at);
      expect(held.length).toBeLessThanOrEqual(style.tones + 3); expect(voices.length).toBeLessThanOrEqual(style.most);
    }
    // Somebody takes something all the time then, and still no second is full of it
    for (let at = 0; at < 90; at++) expect(eight.filter((n) => n.kind === 'touch' && n.at >= at && n.at < at + 1).length).toBeLessThanOrEqual(12);
  });
  test(`${id}: an hour has no tone that stays, no gap that is too long and nothing that comes again`, () => {
    const beds = [...new Set(menu.filter((n) => n.kind === 'bed').map((n) => n.at))], voices = menu.filter((n) => n.kind === 'voice');
    for (let k = 1; k < beds.length; k++) { expect(beds[k]! - beds[k - 1]!).toBeGreaterThan(STAYS[0] - 7); expect(beds[k]! - beds[k - 1]!).toBeLessThan(STAYS[1] + 7); }
    expect(menu.filter((n) => n.seconds === Infinity && n.ended === Infinity).length).toBeLessThanOrEqual(style.tones);
    for (let k = 1; k < voices.length; k++) expect(voices[k]!.at - voices[k - 1]!.at).toBeLessThan(15);
    const rows = voices.map((_, k) => voices.slice(k, k + 7).map((n) => n.pitch).join(' ')).slice(0, -7);
    expect(new Set(rows).size / rows.length).toBeGreaterThan(0.995);
  });
  test(`${id}: every kind of tone is made`, () => { for (const n of [...eight, ...two, ...menu]) expect(bank[n.kind], n.kind).toBeDefined(); });
}
test('the fuller the sky, the fuller the sound', () => {
  for (const i of CHARACTERS.keys()) { const many = (stars: number) => [1, 2, 3].reduce((n, seed) => n + listen(i, stars, 40, seed).filter((x) => ['voice', 'touch', 'drone'].includes(x.kind)).length, 0); expect(many(8)).toBeGreaterThan(many(2) * 1.5); }
});
test('through a wormhole one is heard, upwards from the green end and downwards from the orange one, in the key', () => {
  for (const { style } of CHARACTERS) {
    const tones = (mouth: number): Note[] => {
      const notes: Note[] = [], match = createMatch([{ place: 0, bot: 'easy' }, { place: 1, bot: 'easy' }], { length: 'long', map: null }, 3);
      new Score(style, { play: (note) => { notes.push(note); return { end: () => undefined, level: () => undefined }; } }, 3).happened(1, [{ type: 'through', star: 0, mouth, x: 0, y: 0, toX: 9, toY: 9 }], match);
      return notes.sort((a, b) => a.at - b.at);
    };
    const up = tones(0), down = tones(1);
    expect(up.length).toBe(2); expect(up[1]!.pitch).toBeGreaterThan(up[0]!.pitch); expect(down[1]!.pitch).toBeLessThan(down[0]!.pitch);
    for (const n of [...up, ...down]) { expect(SCALE).toContain((n.pitch - style.key) % 12); expect(n.at).toBeLessThan(1.2); }
  }
});
