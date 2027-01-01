import { expect, test } from 'vitest';
import { canPlay, canPlayPad, Feel, meaning } from '../../src/input.ts';
import { checked } from '../../src/options.ts';
import { colorsOf, Seats } from '../../src/seats.ts';
import { checkedTails, nextTail, whoIs } from '../../src/tails.ts';
import { TAIL_NAMES } from '../../src/view/figure.ts';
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
test('everybody from a lobby gets the colour of the chart that is nearest to their own, and nobody the same', () => {
  expect(colorsOf(Array(8).fill(null))).toEqual(COLORS);
  // Red, blue, green, nearly black, violet, magenta, petrol and maroon: what people have in the lobby
  const lobby = ['#e20018', '#2366ff', '#0e8441', '#232631', '#510096', '#d105ac', '#005c71', '#822a38'], all = colorsOf(lobby);
  expect([...all].sort()).toEqual([...COLORS].sort());
  // With all eight there, red, blue, green, violet and magenta can still be recognized
  expect([0, 1, 2, 4, 5].map((i) => all[i])).toEqual([0, 1, 3, 5, 6].map((i) => COLORS[i]));
  for (const [i, color] of [[0, COLORS[0]], [1, COLORS[1]], [2, COLORS[3]], [4, COLORS[5]]] as const) expect(colorsOf(lobby.map((c, k) => (k === i ? c : null)))[i]).toBe(color);
  expect(new Set(colorsOf(Array(8).fill('#e20018'))).size).toBe(8);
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

test('triggers and sticks that rest somewhere else than at 0 never count, and every real press does', () => {
  const feel = new Feel(), pad = (trigger: number, button: number, x = -1, y = -1) => ({ buttons: [{ pressed: button > 0, value: button }, { pressed: trigger > 0.1, value: trigger }], axes: [x, y, -1, 3.28] });
  // The first press shows the controller, and it counts. The trigger rests at a half, and the browser calls that pressed.
  expect([...feel.read(pad(0.5, 1)).on]).toEqual([0]);
  for (let i = 0; i < 5; i++) { const { on, way } = feel.read(pad(0.5, 0)); expect([on.size, way]).toEqual([0, null]); }
  expect([...feel.read(pad(1, 0)).on]).toEqual([1]);
  expect(feel.read(pad(0.5, 0)).on.size).toBe(0);
  // Once the stick has been in its middle it chooses
  feel.read(pad(0.5, 0, 0, 0));
  expect(feel.read(pad(0.5, 0, 1, 0)).way).toBe('right');
  // One that appears in the middle of a press and is let go is as any other afterwards
  const late = new Feel(); late.read(pad(0.7, 0)); late.read(pad(0, 0)); expect([...late.read(pad(0.7, 0)).on]).toEqual([1]);
});

test('tails: one after the other, and after the last one none', () => {
  const seen = [TAIL_NAMES[0]!];
  for (let next = nextTail(seen[0]!); next; next = nextTail(next)) seen.push(next);
  expect(seen).toEqual(TAIL_NAMES);
  expect(seen).toHaveLength(8);
});
test('a tail is kept for a key, a person, and a controller with all its buttons', () => {
  const button = (source: string, id: string) => ({ source, label: { kind: 'button', button: 0, id, pad: 1, unsure: false } }) as const;
  expect(whoIs({ source: 'key:KeyA', label: key })).toBe('key:KeyA');
  expect(whoIs(button('pad:0:7', XBOX))).toBe(whoIs(button('pad:0:1', XBOX)));
  expect(whoIs(button('pad:0:7', XBOX))).not.toBe(whoIs(button('pad:1:7', XBOX)));
  expect(whoIs(button('pad:0:7', XBOX))).not.toBe(whoIs(button('pad:0:7', SWITCH)));
  expect(whoIs(button('person:ada', XBOX))).toBe('person:ada');
});
test('of the tails in the store only those come that there are, and not more and more of them', () => {
  expect(checkedTails(null)).toEqual([]);
  expect(checkedTails([['a', 'light'], ['b', 'toString'], 'c', [1, 'light'], ['d']])).toEqual([['a', 'light']]);
  expect(checkedTails(Array.from({ length: 500 }, (_, i) => [`k${i}`, 'fire']))).toHaveLength(60);
});
