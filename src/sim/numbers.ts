/**
 * All numbers of the rules, and nowhere else. Lengths are parts of the sky, which is 160 wide and 90 high. Times are in steps, 60 a
 * second, and speeds are lengths in a second. After a change: npm run balance.
 */
export const RATE = 60;
const seconds = (s: number): number => Math.round(s * RATE);

export const SKY = { width: 160, height: 90 } as const;
export const MOST_PLAYERS = 8;

export const STAR = {
  size: 2,
  speed: 31,
  /** How strongly two stars that meet are pushed apart, compared with their flight */
  push: 0.45,
} as const;

export const DASH = {
  /** Times as quick as flying */
  speed: 2.6,
  steps: seconds(0.24),
  /** From its end until the next one */
  rest: seconds(1),
} as const;

export const SPHERE = {
  /** The smallest thing that kills: 13 pixels across on a phone with 360 lines */
  size: 1.7,
  slow: 5, quick: 10,
  /** How near is enough, as a part of both sizes. To take one is easy, and what kills has to be seen to touch. */
  take: 1.1, kill: 0.85,
  /** Just taken, it does nothing to anybody for so long: whoever flies next to it sees it coming */
  young: seconds(0.4),
  /** At the beginning of a round nothing does anything to anybody for so long, however early it was taken */
  peace: seconds(5),
  /** Then they wake up one after another, the last one so much later */
  waking: seconds(4),
  /** From being out until the spheres one leaves are free. Until then they do nothing either, and only a ring can take them. */
  fade: seconds(1.4),
  /** How many there are at the beginning: so many, and so many more for each star */
  base: 9, each: 1.8,
  /** The way of a belt along the edge, seen from it */
  belt: 6,
} as const;

export const RING = {
  size: 4.5,
  /** How far its wave gets, and how quick */
  reach: 28, speed: 60,
  rest: seconds(8),
} as const;

/** A round that has not ended by then gets harder until it does */
export const LATE = {
  after: seconds(45),
  /** Another free sphere every so often, up to so many in the sky */
  every: seconds(1.5), most: 50,
  /** So much quicker every second, compared with the beginning, and no more than that */
  faster: 0.06, quickest: 3.5,
} as const;

export const START = {
  /** From the edge */
  edge: 8,
  /** So far from a ring, and spheres so far from a start */
  ring: 12, sphere: 13,
  /** A field is at least so far away and at most so far */
  near: 2, reach: 34,
} as const;

/** Between rounds */
export const PAUSE = { first: seconds(3), ready: seconds(1.9), over: seconds(3.6) } as const;

/** Rounds that somebody of average luck would need for the goal */
export const LENGTHS = { short: 4, normal: 8, long: 13 } as const;
export type Length = keyof typeof LENGTHS;
/** Of a match with so many: what an average player gets in a round, times the rounds */
export const goalOf = (players: number, length: Length): number => Math.round(((players - 1) / 2 + 1 / players) * LENGTHS[length]);

export interface Skill {
  /** Thinks again after so many steps, and its finger needs so many */
  every: number; delay: number;
  /** How far it looks ahead, in steps */
  ahead: number;
  /** How wrong it may be about where a sphere is, and how often it does not see one at all */
  wrong: number; blind: number;
  /** How much more has to be won before it presses */
  lazy: number;
}
export const GRADES = {
  easy: { every: 12, delay: 13, ahead: 42, wrong: 2.6, blind: 0.2, lazy: 1.1 },
  medium: { every: 9, delay: 7, ahead: 66, wrong: 1.4, blind: 0.06, lazy: 0.7 },
  hard: { every: 6, delay: 3, ahead: 90, wrong: 0.4, blind: 0.01, lazy: 0.4 },
} as const satisfies Record<string, Skill>;
export type Grade = keyof typeof GRADES;
