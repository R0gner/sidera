/** The same for the voyage, the first half of its plays. How: steady.ts */
import { test } from 'vitest';
import { steady, VOYAGES } from './steady.ts';

test('nothing looks wrong in the voyage at any picture rate', () => steady(VOYAGES.filter((_, i) => i % 2 === 0)), 120_000);
