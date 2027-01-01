/** In which words it is said who has won */
import { expect, test } from 'vitest';
import { de } from '../../src/i18n/de.ts';
import { en } from '../../src/i18n/en.ts';
import { another, checkedSaid } from '../../src/said.ts';

test('never the same twice in a row, and each of them comes', () => {
  const seen = new Set<number>();
  for (let i = 0, last = -1; i < 2000; i++) { const next = another(12, last); expect(next).not.toBe(last); expect(next).toBeGreaterThanOrEqual(0); expect(next).toBeLessThan(12); seen.add(next); last = next; }
  expect(seen.size).toBe(12);
  // The last one is none of them any more
  for (let i = 0; i < 100; i++) expect(another(8, 11)).toBeLessThan(8);
});
test('enough of them in both languages, all different, and each with the name', () => {
  for (const t of [en, de]) for (const [list, count] of [[t.wins, 12], [t.won, 8]] as const) {
    const all = list.map((say) => say('Zoë'));
    expect(new Set(all).size).toBe(count);
    for (const text of all) expect(text).toContain('Zoë');
  }
});
test('what was kept may be anything', () => {
  expect(checkedSaid({ round: 3, match: 0 })).toEqual({ round: 3, match: 0 });
  for (const wrong of [undefined, null, 4, {}, { round: 'x', match: -2 }, { round: 1.5, match: NaN }]) expect(checkedSaid(wrong)).toEqual({ round: -1, match: -1 });
});
