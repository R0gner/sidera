/** Nothing that is drawn shakes, jumps or flickers in a round. How: steady.ts */
import { test } from 'vitest';
import { VOYAGES, PLAYS, steady } from './steady.ts';

test('nothing looks wrong at any picture rate', () => steady(PLAYS.filter((p) => !VOYAGES.includes(p))), 120_000);
