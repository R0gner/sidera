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
test('the order does not matter, only the place', () => expect(ways([at(100, 50), at(0, 0), at(100, 0), at(0, 50)], 1)).toEqual([1, 2, 0, 3]));
test('up and down alone lead everywhere, also to what stands beside a column', () => {
  const page = [at(100, 0), at(100, 50), at(100, 100), at(0, 60), at(0, 110)];
  for (const way of ['up', 'down'] as const) { const been = [0]; for (let i = 1; i < page.length; i++) been.push(toward(page, been.at(-1)!, way)); expect(new Set(been).size).toBe(page.length); expect(toward(page, been.at(-1)!, way)).toBe(0); }
});
test('two columns, and what comes first stands above the left one: nobody gets stuck there', () => {
  const page = [at(0, 0), at(100, 0), at(100, 50), at(100, 100), at(0, 110)];
  for (const way of ['up', 'down'] as const) { const been = [0]; for (let i = 1; i < page.length; i++) been.push(toward(page, been.at(-1)!, way)); expect(new Set(been).size).toBe(page.length); expect(toward(page, been.at(-1)!, way)).toBe(0); }
});
test('nothing there yet', () => expect(toward([], 0, 'down')).toBe(0));
test('one column that ends with two things side by side: up alone and down alone lead to both', () => {
  const page = [{ x: 0, y: 0, width: 200, height: 40 }, { x: 0, y: 50, width: 200, height: 40 }, at(0, 100), at(110, 100)];
  const walk = (way: Way): number[] => { const been = [0]; for (let i = 0; i < 4; i++) been.push(toward(page, been.at(-1)!, way)); return been; };
  expect(walk('down')).toEqual([0, 1, 2, 3, 0]);
  expect(walk('up')).toEqual([0, 3, 2, 1, 0]);
  expect(toward(page, 3, 'left')).toBe(2);
});
test('a wide one above two side by side, and a column beside them: each way leads to everything', () => {
  const page = [{ x: 0, y: 0, width: 200, height: 40 }, at(300, 0), at(300, 50), at(300, 100), at(0, 110), at(110, 110)];
  const walk = (way: Way): number[] => { const been = [0]; for (let i = 0; i < 6; i++) been.push(toward(page, been.at(-1)!, way)); return been; };
  expect(walk('down')).toEqual([0, 4, 5, 1, 2, 3, 0]);
  expect(walk('up')).toEqual(walk('down').reverse());
});
