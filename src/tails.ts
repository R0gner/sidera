/** Which tail and which sign somebody had last, on this device: for each key, each controller and each person of a lobby */
import type { Sitting } from './seats.ts';
import { TAIL_NAMES, type Tail } from './view/figure.ts';
import { SIGN_NAMES, type Sign } from './view/signs.ts';

const MOST = 60;
type Known<T> = [who: string, what: T][];

/** A key, a place to tap or a person is always the same. Of a controller any button is: whoever holds it may press another one next time. */
export const whoIs = ({ source, label }: Pick<Sitting, 'source' | 'label'>): string => (label.kind === 'button' && source.startsWith('pad:') ? `pad:${source.split(':')[1]}:${label.id}` : source);
/** From the store anything may come */
const checked = <T extends string>(from: unknown, names: readonly T[]): Known<T> => (Array.isArray(from) ? from : []).filter((e): e is Known<T>[number] => Array.isArray(e) && e.length === 2 && typeof e[0] === 'string' && e[0].length < 200 && names.includes(e[1] as T)).slice(-MOST);
export const checkedTails = (from: unknown): Known<Tail> => checked(from, TAIL_NAMES);
/** The one after it. null: that was the last one. */
export const nextTail = (tail: Tail): Tail | null => TAIL_NAMES[TAIL_NAMES.indexOf(tail) + 1] ?? null;
/** After the last one comes the first, which is none */
export const nextSign = (sign: Sign): Sign => SIGN_NAMES[(SIGN_NAMES.indexOf(sign) + 1) % SIGN_NAMES.length]!;
export const anyTail = (): Tail => TAIL_NAMES[Math.floor(Math.random() * TAIL_NAMES.length)]!;

class Habits<T extends string> {
  private known: Known<T>;
  private readonly key: string;
  private readonly names: readonly T[];
  constructor(key: string, names: readonly T[]) { this.key = key; this.names = names; try { this.known = checked(JSON.parse(localStorage.getItem(key) ?? '[]'), names); } catch { this.known = []; } }
  of(who: string): T { return this.known.find(([w]) => w === who)?.[1] ?? this.names[0]!; }
  keep(who: string, what: T): void {
    this.known = [...this.known.filter(([w]) => w !== who), [who, what] as Known<T>[number]].slice(-MOST);
    try { localStorage.setItem(this.key, JSON.stringify(this.known)); } catch { /* private window: only for this time */ }
  }
}
export const tailHabits = (): Habits<Tail> => new Habits('sidera tails', TAIL_NAMES);
export const signHabits = (): Habits<Sign> => new Habits('sidera signs', SIGN_NAMES);
