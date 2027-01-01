/**
 * What goes on when the page loads itself anew for a new version: who plays with what, and of a match the points, the goal, the round
 * and the maps that are still to come. Never the sky of a round, so that it fits other versions. It is checked as if anybody had written it.
 */
import { canPlay, type Label } from './input.ts';
import { checked as checkedOptions, written, type Options } from './options.ts';
import type { Sitting } from './seats.ts';
import { COLORS } from './view/look.ts';
import { checkedStanding, MOST_PLAYERS, type Standing } from './sim/index.ts';
import { TAIL_NAMES, type Tail } from './view/figure.ts';
import { SIGN_NAMES, type Sign } from './view/signs.ts';
import { checkedSaid, type Said } from './said.ts';

const KEY = 'sidera kept', MINUTE = 60_000;
/** again: another match was chosen */
export interface Kept { seats: Sitting[]; options: Options; /** Of the computer players */ chance: Tail[]; match: { standing: Standing; result: string } | null; again: boolean; full: boolean; /** Which words were the last ones for a round and for a match */ said: Said }

type Loose = Record<string, unknown>;
const loose = (v: unknown): Loose => (typeof v === 'object' && v && !Array.isArray(v) ? (v as Loose) : {});
const isText = (v: unknown, most: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= most;
const isCount = (v: unknown, most: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most;

function checkedLabel(from: unknown): Label | null {
  const l = loose(from);
  switch (l['kind']) {
    case 'key': return isText(l['code'], 40) && isText(l['text'], 40) ? { kind: 'key', code: l['code'], text: l['text'] } : null;
    case 'button': return isCount(l['button'], 99) && isCount(l['pad'], 99) && isText(l['id'], 300) ? { kind: 'button', button: l['button'], id: l['id'], pad: l['pad'], unsure: l['unsure'] === true } : null;
    case 'finger': case 'phone': return { kind: l['kind'] };
    default: return null;
  }
}
/** It has to be something that src/input.ts says: otherwise nobody could ever press it, and nobody could leave */
function fits(source: string, label: Label): boolean {
  switch (label.kind) {
    case 'key': return source === `key:${label.code}` && canPlay(label.code);
    case 'button': return source === `pad:${label.pad - 1}:${label.button}`;
    case 'finger': return /^tap:[0-7]$/.test(source);
    case 'phone': return false;
  }
}
function checkedSeats(from: unknown): Sitting[] {
  const seats: Sitting[] = [];
  for (const one of Array.isArray(from) ? from.slice(0, MOST_PLAYERS) : []) {
    const s = loose(one), label = checkedLabel(s['label']), { place, source, person, tail, sign, since } = s;
    if (!isCount(place, MOST_PLAYERS - 1) || !isText(source, 300) || !label || seats.some((o) => o.place === place || o.source === source)) continue;
    const inLobby = isText(person, 200);
    if (inLobby ? source !== `person:${person}` : !fits(source, label)) continue;
    seats.push({ place, source, label, person: inLobby ? person : null, tail: TAIL_NAMES.includes(tail as Tail) ? (tail as Tail) : TAIL_NAMES[0]!, sign: SIGN_NAMES.includes(sign as Sign) ? (sign as Sign) : SIGN_NAMES[0]!, since: isCount(since, 1e9) ? since : 0 });
  }
  return seats;
}
/** null: nothing was kept, or too long ago */
export function checkedKept(from: unknown, now: number): Kept | null {
  const k = loose(from), at = k['at'];
  if (typeof at !== 'number' || !(now - at >= 0 && now - at < MINUTE)) return null;
  const seats = checkedSeats(k['seats']), m = loose(k['match']), standing = checkedStanding(m['standing']), chance = Array.isArray(k['chance']) ? k['chance'] : [];
  // Every person in it needs a seat
  const whole = standing && isText(m['result'], 80) && seats.length > 0 && standing.players.every((p) => p.bot !== null || seats.some((s) => s.place === p.place));
  return {
    seats, options: checkedOptions(k['options']), chance: COLORS.map((_, i) => (TAIL_NAMES.includes(chance[i] as Tail) ? (chance[i] as Tail) : TAIL_NAMES[i % TAIL_NAMES.length]!)),
    match: whole ? { standing, result: m['result'] as string } : null, again: k['again'] === true, full: k['full'] === true, said: checkedSaid(k['said']),
  };
}

export function keep(kept: Kept): boolean {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...kept, options: written(kept.options), at: Date.now() })); return true; } catch { return false; }
}
/** Only once: whoever loads the page again after that begins from the beginning */
export function takeKept(): Kept | null {
  try {
    const text = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return text ? checkedKept(JSON.parse(text), Date.now()) : null;
  } catch { return null; }
}
