/** Who sits at which of the eight places, and what they are called */
import type { Person } from 'couchgames-sdk';
import type { Label } from './input.ts';
import { MOST_PLAYERS, type Grade } from './sim/index.ts';
import { TAIL_NAMES, type Tail } from './view/figure.ts';
import { SIGN_NAMES, type Sign } from './view/signs.ts';
import { COLORS } from './view/look.ts';

export interface Sitting { place: number; source: string; label: Label; /** From a lobby */ person: string | null; tail: Tail; /** In the head */ sign: Sign; /** Who has come later has more */ since: number }

export class Seats {
  private come = 0;
  readonly all: (Sitting | null)[] = Array.from({ length: MOST_PLAYERS }, () => null);
  get people(): Sitting[] { return this.all.filter((s) => s !== null); }
  of(source: string): Sitting | undefined { return this.people.find((s) => s.source === source); }

  /** At this place, or the first one that is free. false: there is none. */
  join(source: string, label: Label, place = this.all.indexOf(null), person: string | null = null): boolean {
    if (this.of(source) || place < 0 || this.all[place]) return false;
    this.all[place] = { place, source, label, person, tail: TAIL_NAMES[0]!, sign: SIGN_NAMES[0]!, since: ++this.come };
    return true;
  }
  leave(place: number): void { this.all[place] = null; }
  /** Who was there before the page was loaded anew */
  again(seats: readonly Sitting[], lobby: boolean): void {
    for (const s of seats) if ((s.person !== null) === lobby) { this.all[s.place] = { ...s }; this.come = Math.max(this.come, s.since); }
  }
  /** Browsers number controllers, and after the page was loaded anew the numbers may be other ones. names: what each is called now. */
  sorted(names: ReadonlyMap<number, string>): void {
    const pads = this.people.flatMap((s) => (s.label.kind === 'button' && !s.person ? [{ s, label: s.label }] : [])), lost = pads.filter(({ label }) => names.get(label.pad - 1) !== label.id);
    const free = [...names].filter(([i]) => !pads.some(({ s, label }) => label.pad - 1 === i && names.get(i) === label.id && s)), moved = new Map<number, number>();
    for (const { s, label } of lost) {
      // Two people can share one controller, they stay together
      const before = label.pad - 1, now = moved.get(before) ?? free.find(([i, id]) => id === label.id && ![...moved.values()].includes(i))?.[0];
      if (now === undefined) continue;
      moved.set(before, now);
      s.source = `pad:${now}:${label.button}`; s.label = { ...label, pad: now + 1 };
    }
  }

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

/** Where a colour is on the wheel, 0 to 1, and how colourful it is */
function hueOf(color: string): { hue: number; much: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) as [number, number, number], most = Math.max(r, g, b), much = most - Math.min(r, g, b);
  const around = much ? (most === r ? (g - b) / much + 6 : most === g ? (b - r) / much + 2 : (r - g) / much + 4) : 0;
  return { hue: (around % 6) / 6, much };
}
/** Mostly the place on the wheel. Strong colours stay strong: red is nearer to red than to pink. */
const apart = (a: string, b: string): number => { const [one, other] = [hueOf(a), hueOf(b)], far = Math.abs(one.hue - other.hue); return Math.min(far, 1 - far) + 0.1 * Math.abs(one.much - other.much); };
/**
 * The colours of a lobby are made for a light page, and some of them could not be seen on the chart. So everybody gets one of the eight
 * here, as near to their own as there is: the strongest first, so that blue stays blue, then those who are nearly black or grey, then everybody else.
 */
export function colorsOf(own: readonly (string | null)[]): string[] {
  if (own.every((c) => c === null)) return COLORS.slice();
  const out: (string | null)[] = own.map(() => null), left = COLORS.slice(), take = (i: number, color: string): void => { out[i] = color; left.splice(left.indexOf(color), 1); };
  const clear = own.flatMap((c, i) => (c && hueOf(c).much > 0.2 ? [{ i, c }] : [])).sort((a, b) => hueOf(b.c).much - hueOf(a.c).much);
  for (const { i, c } of clear) take(i, left.reduce((best, color) => (apart(c, color) < apart(c, best) ? color : best)));
  for (const first of [true, false]) own.forEach((c, i) => { if (!out[i] && !!c === first) take(i, left.includes(COLORS[i]!) ? COLORS[i]! : left[0]!); });
  return out as string[];
}
