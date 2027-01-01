/** What is kept on a device: only what somebody has chosen, so that everybody else gets what is new */
import { expect, test } from 'vitest';
import { checkedKept } from '../../src/kept.ts';
import { checked, DEFAULT, written } from '../../src/options.ts';

test('what was written down without having been chosen does not count any more, and everything else does', () => {
  expect(checked({ fill: 2, volume: 5, design: 'chart', spheres: 'plain', music: 'before' })).toEqual({ ...DEFAULT, fill: 2, volume: 5 });
  expect(checked({ design: 'ship', spheres: 'globes' })).toMatchObject({ design: 'ship', spheres: 'globes' });
  for (const nothing of [null, 3, 'x', [], {}]) expect(checked(nothing)).toEqual(DEFAULT);
});
test('only what is not as at first is written down, and comes back as it was', () => {
  expect(Object.keys(written(DEFAULT))).toEqual(['form']);
  const chosen = { ...DEFAULT, design: 'chart', spheres: 'plain', map: 'belt', fill: 0 } as const;
  expect(checked(JSON.parse(JSON.stringify(written(chosen))))).toEqual(chosen);
});
test('a page that loads itself anew for this version brings the old look along, and it does not count either', () => {
  expect(checkedKept({ at: 0, seats: [], options: { ...DEFAULT, design: 'chart', spheres: 'plain' } }, 1)!.options).toEqual(DEFAULT);
  expect(checkedKept({ at: 0, seats: [], options: written({ ...DEFAULT, design: 'chart' }) }, 1)!.options.design).toBe('chart');
});
