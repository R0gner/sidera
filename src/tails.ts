/** Which tail somebody had last, on this device: for each key, each controller and each person of a lobby */
import type { Sitting } from './seats.ts';
import { TAIL_NAMES, type Tail } from './view/figure.ts';

const KEY = 'sidera tails', MOST = 60;
type Known = [who: string, tail: Tail][];

/** A key, a place to tap or a person is always the same. Of a controller any button is: whoever holds it may press another one next time. */
export const whoIs = ({ source, label }: Pick<Sitting, 'source' | 'label'>): string => (label.kind === 'button' && source.startsWith('pad:') ? `pad:${source.split(':')[1]}:${label.id}` : source);
/** From the store anything may come */
export const checkedTails = (from: unknown): Known => (Array.isArray(from) ? from : []).filter((e): e is Known[number] => Array.isArray(e) && e.length === 2 && typeof e[0] === 'string' && e[0].length < 200 && TAIL_NAMES.includes(e[1] as Tail)).slice(-MOST);
/** The one after it. null: that was the last one. */
export const nextTail = (tail: Tail): Tail | null => TAIL_NAMES[TAIL_NAMES.indexOf(tail) + 1] ?? null;
export const anyTail = (): Tail => TAIL_NAMES[Math.floor(Math.random() * TAIL_NAMES.length)]!;

export class Tails {
  private known: Known;
  constructor() { try { this.known = checkedTails(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { this.known = []; } }
  of(who: string): Tail { return this.known.find(([w]) => w === who)?.[1] ?? TAIL_NAMES[0]!; }
  keep(who: string, tail: Tail): void {
    this.known = [...this.known.filter(([w]) => w !== who), [who, tail] as Known[number]].slice(-MOST);
    try { localStorage.setItem(KEY, JSON.stringify(this.known)); } catch { /* private window: only for this time */ }
  }
}
