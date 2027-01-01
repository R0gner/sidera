/** In Firefox the lobby reads the controllers, and the game gets their buttons as messages: everything is as with one that the game reads itself */
import type { Lobby } from 'couchgames-sdk';
import { expect, test, vi } from 'vitest';
import { Input } from '../../src/input.ts';

const PRO = '057e-2009-Pro Controller', down = new Set<number>(), buttons = (): number[] => Array.from({ length: 17 }, (_, i) => Number(down.has(i)));

test('every button does the same, is drawn the same, and is no phone', () => {
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('navigator', { getGamepads: () => [{ id: PRO, index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: buttons().map((value) => ({ value, pressed: value > 0 })) }] });
  const heard: ((m: object) => void)[] = [], seat = (person: string, pad: number | null, padId?: string) => ({ person, input: 'controller', pad, ...(padId ? { padId } : {}) });
  const people = ['ada', 'ben', 'cem'], lobby = { seats: [seat('ada', 0, PRO), seat('ben', null, PRO), seat('cem', null)], group: { people: people.map((id) => ({ id, here: true })) }, on: (t: string, f: never) => { if (t === 'pad') heard.push(f); return () => undefined; } };
  const hands = people.map((_, i) => new Input({ ...lobby, seats: [lobby.seats[i]!] } as unknown as Lobby));
  const press = (...held: number[]) => {
    down.clear();
    held.forEach((b) => down.add(b));
    for (const person of ['ben', 'cem']) for (const f of heard) f({ person, buttons: buttons(), axes: [0, 0, 0, 0] });
    return hands.map((input) => { const { downs, whats } = input.ask(performance.now()); return { whats, device: input.device, downs: downs.map(({ back, leaves, unsure, label }) => ({ back, leaves, unsure, label })) }; });
  };
  press();
  for (let b = 0; b < 16; b++) {
    const [ada, ben, cem] = press(b);
    expect(ben, `button ${b}`).toEqual(ada);
    expect(ben!.device).toEqual({ kind: 'pad', id: PRO, unsure: false });
    expect(cem!.device).toEqual({ kind: 'phone' });
    press();
  }
  vi.unstubAllGlobals();
});
