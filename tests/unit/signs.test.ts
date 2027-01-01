/** The sign in the head of a comet: which one comes next, and that its head turns softly */
import { expect, test } from 'vitest';
import { de } from '../../src/i18n/de.ts';
import { en } from '../../src/i18n/en.ts';
import { createMatch, NOBODY, stepMatch, type Mode } from '../../src/sim/index.ts';
import { nextSign } from '../../src/tails.ts';
import { Scene } from '../../src/view/scene.ts';
import { SIGN_NAMES } from '../../src/view/signs.ts';

test('the first is none, all of them come, and then the first again', () => {
  const seen = [SIGN_NAMES[0]!];
  while (nextSign(seen.at(-1)!) !== seen[0]) seen.push(nextSign(seen.at(-1)!));
  expect(seen).toEqual(SIGN_NAMES);
  expect(seen[0]).toBe('none');
  for (const t of [en, de]) expect(Object.keys(t.signs)).toEqual(SIGN_NAMES);
});

const apart = (a: number, b: number): number => { const d = Math.abs(a - b) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); };
test.each([['normal', 'crown'], ['billiards', 'wanderers'], ['normal', 'hole']] as [Mode, string][])('a head never jumps to another way, not even after a bounce: %s, %s', (mode, map) => {
  const match = createMatch(Array.from({ length: 8 }, (_, place) => ({ place, bot: 'hard' as const })), { length: 'long', map, mode }, 11), scene = new Scene(), last = new Map<number, number>(), straight = new Map<number, { way: number; steps: number }>();
  let most = 0, bounces = 0, late = 0, looked = 0;
  for (let i = 0; i < 2400; i++) {
    const { world } = match;
    scene.before(match);
    const events = stepMatch(match, []);
    bounces += events.filter((e) => e.type === 'bounce').length;
    scene.happened(events, match);
    if (match.world !== world) { last.clear(); straight.clear(); continue; }
    // Four pictures for each step
    for (const part of [0.25, 0.5, 0.75, 1]) for (const s of scene.picture(match, part, 1 / 240).stars) {
      const before = last.get(s.place);
      if (before !== undefined) most = Math.max(most, apart(before, s.turn));
      last.set(s.place, s.turn);
    }
    for (const star of world.stars) {
      const way = Math.atan2(star.dy, star.dx), flown = straight.get(star.id), same = flown && star.hold === NOBODY && star.out === NOBODY && apart(flown.way, way) < 0.001;
      straight.set(star.id, { way, steps: same ? flown.steps + 1 : 0 });
      // Half a second after it was turned it looks where it flies to
      if (same && flown.steps > 30) { looked++; late = Math.max(late, apart(last.get(star.id)!, way)); }
    }
  }
  expect(bounces).toBeGreaterThan(3);
  // At most a fifth of a half turn in a step
  expect(most).toBeLessThan((0.2 * Math.PI) / 4 + 0.01);
  if (map !== 'hole') expect(looked).toBeGreaterThan(20);
  expect(late).toBeLessThan(0.05);
});
