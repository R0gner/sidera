/** Who sits at which of the eight places, and what they are called */
import type { Person } from 'couchgames-sdk';
import type { Label } from './input.ts';
import { MOST_PLAYERS, type Grade } from './sim/index.ts';
import { COLORS } from './view/look.ts';

export interface Sitting { place: number; source: string; label: Label; /** From a lobby */ person: string | null }

export class Seats {
  readonly all: (Sitting | null)[] = Array.from({ length: MOST_PLAYERS }, () => null);
  get people(): Sitting[] { return this.all.filter((s) => s !== null); }
  of(source: string): Sitting | undefined { return this.people.find((s) => s.source === source); }

  /** At this place, or the first one that is free. false: there is none. */
  join(source: string, label: Label, place = this.all.indexOf(null), person: string | null = null): boolean {
    if (this.of(source) || place < 0 || this.all[place]) return false;
    this.all[place] = { place, source, label, person };
    return true;
  }
  leave(place: number): void { this.all[place] = null; }

  /** In a lobby the places are those of the group. Returns who is new and who has left. */
  group(people: readonly Person[]): { came: number[]; left: number[] } {
    const left = this.people.filter((s) => !people.some((p) => p.id === s.person)).map((s) => s.place), came: number[] = [];
    left.forEach((place) => this.leave(place));
    for (const { id } of people) if (!this.of(`person:${id}`) && this.join(`person:${id}`, { kind: 'phone' }, undefined, id)) came.push(this.of(`person:${id}`)!.place);
    return { came, left };
  }

  /** People, and computer players at the next places until there are so many */
  filled(fill: number, grade: Grade): { place: number; bot: Grade | null }[] {
    const out: { place: number; bot: Grade | null }[] = this.people.map(({ place }) => ({ place, bot: null }));
    for (let place = 0; place < MOST_PLAYERS && out.length < fill; place++) if (!this.all[place]) out.push({ place, bot: grade });
    return out.sort((a, b) => a.place - b.place);
  }
}

const apart = (a: string, b: string): number => [1, 3, 5].reduce((sum, i) => sum + (parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) ** 2, 0);
/** People from a lobby keep their colours, and everybody else gets those that are least like them */
export function colorsOf(own: readonly (string | null)[]): string[] {
  const taken = own.filter((c) => c !== null);
  if (!taken.length) return COLORS.slice();
  const out = own.slice();
  for (let i = 0; i < out.length; i++) {
    if (out[i]) continue;
    const far = (c: string): number => Math.min(...out.filter((o) => o !== null).map((o) => apart(o, c)));
    out[i] = COLORS.reduce((best, c) => (far(c) > far(best) ? c : best));
  }
  return out as string[];
}
