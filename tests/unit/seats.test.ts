import { expect, test } from 'vitest';
import { canPlay, canPlayPad, meaning } from '../../src/input.ts';
import { checked } from '../../src/options.ts';
import { colorsOf, Seats } from '../../src/seats.ts';
import { COLORS } from '../../src/view/look.ts';

const key = { kind: 'key', code: 'KeyA', text: 'a' } as const, SWITCH = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', XBOX = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)';

test('every key joins once, at the first free place, and no more than eight', () => {
  const seats = new Seats();
  for (let i = 0; i < 10; i++) expect(seats.join(`key:${i}`, key)).toBe(i < 8);
  seats.leave(2);
  expect(seats.join('key:1', key)).toBe(false);
  expect(seats.join('key:new', key)).toBe(true);
  expect(seats.all[2]!.source).toBe('key:new');
});
test('computer players fill up to as many as wanted, and make room', () => {
  const seats = new Seats();
  seats.join('tap:1', key, 1);
  expect(seats.filled(3, 'hard')).toEqual([{ place: 0, bot: 'hard' }, { place: 1, bot: null }, { place: 2, bot: 'hard' }]);
  expect(seats.filled(0, 'hard')).toEqual([{ place: 1, bot: null }]);
});
test('a group comes, leaves and keeps its places', () => {
  const seats = new Seats(), people = (...ids: string[]) => ids.map((id) => ({ id, name: id, color: '#ffffff', figure: '', picture: '', here: true }));
  seats.group(people('ada', 'ben', 'cem'));
  expect(seats.group(people('ada', 'cem', 'dora'))).toEqual({ came: [1], left: [1] });
  expect(seats.of('person:cem')!.place).toBe(2);
});
test('computer players get colours that are unlike those of the people', () => {
  expect(colorsOf(Array(8).fill(null))).toEqual(COLORS);
  const colors = colorsOf([null, COLORS[0]!, '#57c7f0', null]);
  expect(colors[1]).toBe(COLORS[0]);
  expect(new Set(colors).size).toBe(4);
  expect([COLORS[0], COLORS[1]]).not.toContain(colors[0]);
});
test('what the browser needs, arrows and Escape are not for playing', () => {
  expect(['KeyA', 'Space', 'Enter', 'Numpad5', 'Slash', 'Backspace'].every(canPlay)).toBe(true);
  expect(['Escape', 'Tab', 'ArrowLeft', 'ControlLeft', 'MetaLeft', 'AltRight', 'ShiftLeft', 'F5', ''].some(canPlay)).toBe(false);
});
test('controllers: the lower button confirms and the left one goes back, the right one as people are used to', () => {
  expect([0, 1, 2, 9].map((b) => meaning(b, XBOX))).toEqual(['ok', 'back', 'back', 'menu']);
  expect([0, 1, 2, 9].map((b) => meaning(b, SWITCH))).toEqual(['ok', 'ok', 'back', 'menu']);
  expect([0, 1, 7, 9].map((b) => meaning(b, ''))).toEqual(['ok', 'back', null, 'menu']);
  expect([0, 3, 7, 9, 12].map((b) => canPlayPad(b, XBOX))).toEqual([true, true, true, false, false]);
  expect([0, 1, 7].map((b) => canPlayPad(b, ''))).toEqual([true, false, true]);
});
test('from the store comes only what there is', () => {
  const fine = checked({});
  expect(checked({ fill: 99, grade: 'toString', length: 7, map: 'nowhere', volume: -1 })).toEqual(fine);
  expect(checked(null)).toEqual(fine);
  expect(checked({ fill: 0, map: 'hole' })).toMatchObject({ fill: 0, map: 'hole' });
});
