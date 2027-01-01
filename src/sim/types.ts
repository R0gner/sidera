/** What the rules know, all of it plain data. Whoever draws or sounds only reads it. */
import type { Grade, Length, Mode, Sky } from './numbers.ts';
import type { Rng } from './rng.ts';

/** FOE: whose spheres those of a voyage are, hostile for everybody */
/** GOLD: the last link of the snake, which everybody wants to touch */
export const NOBODY = -1, FOE = -2, GOLD = -3;

export interface Planet { x: number; y: number; size: number; field: number; pull: number; /** Lengths in a second */ vx: number; vy: number; /** One circles so many times as quick as elsewhere */ quick?: number; /** Half of an eight: the other planet of it, and how large the two circles are that touch in the middle */ eight?: { other: number; radius: number } }
/** One end of a wormhole. The first one is green, the second one orange. */
export interface Mouth { x: number; y: number }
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
  /** Steps that are left of being quicker, off a cushion */
  swift?: number;
  /** Just out of a wormhole: steps in which nobody can put it out */
  safe?: number;
}
export interface Sphere {
  id: number; owner: number;
  x: number; y: number; vx: number; vy: number;
  /** The planet it circles around, or NOBODY */
  around: number; radius: number; angle: number; spin: 1 | -1;
  /** How far it is along the belt, or NOBODY */
  belt: number;
  /** Steps in which it does nothing yet, and whether it is still on its way in over the edge */
  young: number; coming: boolean;
}
/** draw: steps until it is whole and can be used. stay: steps until it goes by itself. */
export interface Ring { id: number; x: number; y: number; draw: number; stay: number }
/** Runs outwards, and whatever it reaches belongs to that star. from: only what was theirs, NOBODY: everything, as from a ring. */
export interface Wave { id: number; x: number; y: number; radius: number; owner: number; from: number }

/** Something that can be pushed. rests: steps since it lies where it does not belong, less than 0: it is just coming again. times: how often it has come. by: the place of whoever pushed it last, and one more, 0: nobody. */
export interface Ball { x: number; y: number; vx: number; vy: number; foe: boolean; rests: number; times: number; by: number }
/** What has happened in this try of a level. balls: where they are. pressed: steps that each switch stays so. colossus: where it is, and where it is thrown for so many steps. held: how often each star has gone around its planet, by place. lit: the beacon is. open: steps that the barrier stays open. got: which fragments somebody has. woken: in which step the first one has let go, or NOBODY. hunter: where it is. snake: how far its head is on its way, or NOBODY. hands: how far those of the clock have turned. wound: how far somebody has gone around each of its marks, in turns. far: the last planet of the way that somebody has held on to. */
export interface Trip { lit: boolean; open: number; got: readonly number[]; woken: number; hunter: { x: number; y: number } | null; snake: number; hands: readonly number[]; wound: readonly number[]; balls: readonly Ball[]; pressed: readonly number[]; colossus: { x: number; y: number; dx: number; dy: number; stunned: number } | null; held: Readonly<Record<number, number>>; far: number; /** Planets that somebody has held on to */ seen: readonly number[]; /** Steps that the beacon still lights up the sky */ bright: number; /** When the last mark was lit */ since: number; /** How far the sky has closed in, 0 to 1, and how much of that it still gives back */ edge: number; back: number }

export interface World {
  /** Only in a voyage */
  trip?: Trip;
  map: string; mode: Mode;
  /** It stays like this for the whole round */
  sky: Sky;
  tick: number; rng: Rng;
  /** Only where there are wormholes, both ends of each after one another */
  mouths?: readonly Mouth[];
  planets: Planet[]; stars: Star[]; spheres: Sphere[]; rings: Ring[]; waves: Wave[];
  /** Steps until the next ring, they only count while there is room for one. Where the last one was. */
  nextRing: number; lastRing: { x: number; y: number } | null;
  /** Number of the next sphere, ring or wave */
  next: number;
  /** One star is left, or none. Nothing hurts from here on. */
  over: boolean;
  /** In a voyage: who has got through the goal, or NOBODY */
  reached?: number;
}

/** What has happened in a step. x, y: where. */
export type Happening =
  | { type: 'hold'; star: number; planet: number }
  | { type: 'release' | 'dash' | 'refused' | 'win'; star: number }
  /** planet: what it bounced off, NOBODY for the edge of the sky */
  | { type: 'bounce'; star: number; planet: number; x: number; y: number }
  /** Somebody has bounced off a sphere, and it flies off. Only in the mode billiards. */
  | { type: 'push'; star: number; sphere: number; x: number; y: number }
  /** In a voyage: off a cushion, and two balls that meet. star: whoever it was, or whoever has pushed the ball. hard: how quickly, 0 to 1. */
  | { type: 'cushion'; star: number; cushion: number; hard: number; x: number; y: number }
  | { type: 'meet'; star: number; hard: number; x: number; y: number }
  /** In a voyage: somebody is through the goal */
  | { type: 'reach'; star: number; x: number; y: number }
  /** In a voyage: the beacon is lit, a barrier opens, a fragment is found. left: how many are still missing. */
  | { type: 'beacon' | 'open'; star: number; x: number; y: number }
  | { type: 'fragment'; star: number; x: number; y: number; left: number }
  /** A sun flares up */
  | { type: 'flare'; x: number; y: number }
  /** Through a wormhole, in at this end of it. x, y: where it went in, then where it came out. */
  | { type: 'through'; star: number; mouth: number; x: number; y: number; toX: number; toY: number }
  | { type: 'carried'; sphere: number; mouth: number; x: number; y: number; toX: number; toY: number }
  /** Through the middle of an eight, now around this planet */
  | { type: 'cross'; star: number; planet: number }
  | { type: 'bump'; star: number; other: number; x: number; y: number }
  | { type: 'take'; star: number; sphere: number; x: number; y: number; from: number }
  /** by: whose sphere it was, NOBODY for a black hole or somebody who has left */
  | { type: 'out'; star: number; by: number; x: number; y: number }
  | { type: 'ring'; star: number; ring: number; x: number; y: number }
  /** It has drawn itself, from now on it can be used */
  | { type: 'whole'; ring: number }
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
export interface Settings { length: Length; /** The id of a map, or null for another one every round. In a voyage that of the level. */ map: string | null; /** Normal if it is not there */ mode?: Mode }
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
  /** Steps since the round was over, in a voyage also since a try has begun, or in the last phase since the match was won */
  past: number;
  world: World;
  /** The place of whoever has won the match, or NOBODY */
  winner: number;
  /** Only in a voyage: how often this level was tried, with this time */
  tries?: number;
  /** Only in a voyage: who has pressed on the way into a level, until it counts */
  early?: number[];
  /** What computer players have in mind */
  minds: Mind[];
}
export interface Mind { place: number; rng: Rng; /** Steps until the finger is down, NOBODY: it does not want to press */ press: number; /** Since when it has done nothing */ calm: number }
