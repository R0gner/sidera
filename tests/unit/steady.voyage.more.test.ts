/** The same for the voyage, the other half of its plays. How: steady.ts */
import { test } from 'vitest';
import { steady, VOYAGES } from './steady.ts';

test('nothing looks wrong in the voyage at any picture rate', () => steady(VOYAGES.filter((_, i) => i % 2 === 1)), 120_000);
