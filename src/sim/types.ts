/** What the rules know, all of it plain data. Whoever draws or sounds only reads it. */
import type { Grade, Length, Sky } from './numbers.ts';
import type { Rng } from './rng.ts';

export const NOBODY = -1;

export interface Planet { x: number; y: number; size: number; field: number; pull: number; /** Lengths in a second */ vx: number; vy: number }
export interface Star {
  /** The place of its player, and the owner of its spheres */
  id: number;
  x: number; y: number;
  /** Where it flies to, of length 1 */
  dx: number; dy: number;
  /** The planet it holds on to, or NOBODY. Then it circles: how far away, at which angle, and which way round. */
  hold: number; radius: number; angle: number; spin: 1 | -1;
  /** Steps that are left of the dash, and until the next one */
  dash: number; rest: number;
  /** The step in which it went out, or NOBODY */
  out: number;
}
export interface Sphere {
  id: number; owner: number;
  x: number; y: number; vx: number; vy: number;
  /** The planet it circles around, or NOBODY */
  around: number; radius: number; angle: number; spin: 1 | -1;
  /** How far it is along the belt, or NOBODY */
  belt: number;
  /** Steps in which it does nothing yet, and steps until it comes in from the edge */
  young: number; coming: number;
}
/** draw: steps until it is whole and can be used. stay: steps until it goes by itself. */
export interface Ring { id: number; x: number; y: number; draw: number; stay: number }
/** Runs outwards, and whatever it reaches belongs to that star. from: only what was theirs, NOBODY: everything, as from a ring. */
export interface Wave { id: number; x: number; y: number; radius: number; owner: number; from: number }

export interface World {
  map: string;
  /** It stays like this for the whole round */
  sky: Sky;
  tick: number; rng: Rng;
  planets: Planet[]; stars: Star[]; spheres: Sphere[]; rings: Ring[]; waves: Wave[];
  /** Steps until the next ring, they only count while there is room for one. Where the last one was. */
  nextRing: number; lastRing: { x: number; y: number } | null;
  /** Number of the next sphere, ring or wave */
  next: number;
  /** One star is left, or none. Nothing hurts from here on. */
  over: boolean;
}

/** What has happened in a step. x, y: where. */
export type Happening =
  | { type: 'hold'; star: number; planet: number }
  | { type: 'release' | 'dash' | 'refused' | 'win'; star: number }
  /** planet: what it bounced off, NOBODY for the edge of the sky */
  | { type: 'bounce'; star: number; planet: number; x: number; y: number }
  /** A sphere that drifts has bounced off a planet */
  | { type: 'knock'; sphere: number; planet: number; x: number; y: number }
  | { type: 'bump'; star: number; other: number; x: number; y: number }
  | { type: 'take'; star: number; sphere: number; x: number; y: number; from: number }
  /** by: whose sphere it was, NOBODY for a black hole or somebody who has left */
  | { type: 'out'; star: number; by: number; x: number; y: number }
  | { type: 'ring'; star: number; ring: number; x: number; y: number }
  /** It has drawn itself, from now on it can be used */
  | { type: 'whole'; ring: number }
  /** coming: it is announced at the edge. more: there it is. */
  | { type: 'coming' | 'more'; sphere: number }
  /** After a round points arrive, the first, the second ... of everybody at once */
  | { type: 'count'; n: number }
  /** table: after the celebration there is something to choose */
  | { type: 'ready' | 'go' | 'over' | 'done' | 'table' };

export interface Player {
  place: number;
  /** null: a person */
  bot: Grade | null;
  points: number;
  /** Of the last round */
  won: number;
  /** All that was possible until now, for the points of the lobby: 100 for every round */
  share: number;
}
export interface Settings { length: Length; /** The id of a map, or null for another one every round */ map: string | null }
export interface Match {
  settings: Settings; rng: Rng; goal: number;
  /** Width by height of what it is shown in, for the sky of the next round. Whoever shows the match keeps it up to date. */
  shape: number;
  players: Player[];
  /** Maps that are still to come before they are shuffled again */
  deck: string[];
  round: number; phase: 'ready' | 'fly' | 'over' | 'done';
  /** Steps until the next phase */
  left: number;
  /** Steps since the round was over, or in the last phase since the match was won */
  past: number;
  world: World;
  /** The place of whoever has won the match, or NOBODY */
  winner: number;
  /** What computer players have in mind */
  minds: Mind[];
}
export interface Mind { place: number; rng: Rng; /** Steps until the finger is down, NOBODY: it does not want to press */ press: number; /** Since when it has done nothing */ calm: number }
