import { expect, test } from 'vitest';
import { toward, type Way } from '../../src/ui/ways.ts';

const at = (x: number, y: number) => ({ x, y, width: 90, height: 40 }), ways = (spots: ReturnType<typeof at>[], from: number): number[] => (['left', 'right', 'up', 'down'] as Way[]).map((w) => toward(spots, from, w));
test('beside each other: left and right, and up and down lead along', () => {
  expect(ways([at(0, 0), at(100, 0)], 0)).toEqual([0, 1, 1, 1]);
  expect(ways([at(0, 0), at(100, 0)], 1)).toEqual([0, 1, 0, 0]);
});
test('on top of each other: up and down go round, left and right lead nowhere', () => {
  const column = [at(0, 0), at(0, 50), at(0, 100)];
  expect(ways(column, 0)).toEqual([0, 0, 2, 1]);
  expect(ways(column, 2)).toEqual([2, 2, 1, 0]);
});
test('the order does not matter, only the place', () => expect(ways([at(100, 50), at(0, 0), at(100, 0), at(0, 50)], 1)).toEqual([1, 2, 3, 3]));
test('nothing there yet', () => expect(toward([], 0, 'down')).toBe(0));
