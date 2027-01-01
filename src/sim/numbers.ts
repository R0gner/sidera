/**
 * All numbers of the rules, and nowhere else. Lengths are parts of the sky, which is 160 wide and 90 high, or as large in another shape. Times are in steps, 60 a
 * second, and speeds are lengths in a second. After a change: npm run balance.
 */
export const RATE = 60;
const seconds = (s: number): number => Math.round(s * RATE);

export interface Sky { width: number; height: number }
/** As the maps are written down, and the widest and the narrowest there is: 4:3 and 21:9 */
export const SKY = { width: 160, height: 90 } as const, SHAPES = { least: 4 / 3, most: 21 / 9 } as const;
/** The sky in the shape of a screen, always the same area. shape: width by height. */
export function skyOf(shape: number): Sky {
  const height = Math.sqrt((SKY.width * SKY.height) / Math.min(SHAPES.most, Math.max(SHAPES.least, shape || SKY.width / SKY.height)));
  return { width: (SKY.width * SKY.height) / height, height };
}
export const MOST_PLAYERS = 8;

export const STAR = {
  /** Exactly as large as the head that one sees */
  size: 1.3,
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
  /** As large as the head of a comet: 11 pixels across on a phone with 360 lines */
  size: STAR.size,
  slow: 5, quick: 10,
  /** How near is enough, as a part of both sizes. To take one is easy, and what kills has to be seen to touch. */
  take: 1.1, kill: 0.85,
  /** Just taken, it does nothing to anybody for so long: whoever flies next to it sees it coming */
  young: seconds(1),
  /** In the first seconds of a round it takes longer: this part of what is left of them comes on top, so it gets shorter little by little */
  first: seconds(6), longer: 0.6,
  /** The way of a belt along the edge, seen from it */
  belt: 6,
} as const;

export const RING = {
  size: 4.5,
  /** How far its wave gets, and how quick */
  reach: 28, speed: 60,
  /** It draws itself for so long, and only when it is whole it can be used. Then it stays so long at most. */
  draw: seconds(1), stay: seconds(15),
  /** Until the first one, from the one before to the next, and until it looks again if there was no good place */
  first: [seconds(3), seconds(6)], again: [seconds(4), seconds(8)], later: seconds(0.5),
  /** From the edge of the sky, and from a field */
  edge: 9, beside: 1.5,
  /** From the last one and from others. The nearest star is at least so far away, and best as far as the way of about a second. */
  apart: 30, room: 20, way: 31,
} as const;

export const MOUTH = {
  /** As large as it is seen, and how near to its middle one is through */
  size: 4.2, reach: 2.9,
  /** Whoever has just come out cannot be put out for so long, and a sphere that has does nothing */
  safe: seconds(0.5),
  /** From the edge of the sky, from fields, and so far is a start from it */
  edge: 7, beside: 2, start: 14,
} as const;
/** On the way onto an eight: how quickly one gets nearer to its circle at most, and how evenly that slows down, so that one arrives without a kink. Lengths in a second, and how much less of it a second later. */
export const EIGHT = { most: 8, slows: 4 } as const;

/** Spheres at the beginning of a round, and a new one every so often from then on. So the sky fills up, and the round comes to an end by itself. */
export const SUPPLY = {
  base: 5,
  /** Seconds between two: so many with one star, and with more of them so much less */
  every: 2, less: 0.11,
  /** It begins so far outside of the edge that nothing of it is seen yet, and no star is so near to that place */
  outside: 0.5, room: 24,
  /** Nobody gets that far. It only keeps the state small. */
  most: 120,
} as const;
/** Steps between two new spheres, by how many stars have begun the round */
export const paceOf = (stars: number): number => seconds(SUPPLY.every - SUPPLY.less * stars);

/** How one plays. billiards: everything bounces off everything, see billiards.ts. */
export const MODES = ['normal', 'billiards'] as const;
/** Against each other. And voyage: together against a level, see voyage.ts. */
export type Versus = (typeof MODES)[number];
export type Mode = Versus | 'voyage';
export const VOYAGE = {
  /** Half as thick as a wall is */
  wall: 0.8,
  /** The goal is as large as this, and so near is enough */
  goal: 5.5,
  /** So near is enough for a fragment */
  fragment: 3.2,
  /** Whoever touches an end of a wormhole is through: it is the way on, and not one of many things in the sky */
  mouth: 4.2,
  /** How quick one is off a cushion, as times of flying, and for how long */
  swift: 1.9, swiftly: seconds(0.45),
  /** Half as thick as a beam is */
  beam: 0.9,
  /** And for the last link of the snake */
  catches: 2.8,
  /** How long the name of a new level stands there, or which try it is: everybody flies already. What one sees after nobody is left, and after the goal. */
  ready: seconds(1.9), again: seconds(0.9), lost: seconds(0.35), won: seconds(1.7),
  /** The way of everybody into the first circle: from one level to the next, and back when it is tried again */
  slides: seconds(1.1), comes: seconds(0.65),
  /** From then on a press counts. On the way into a new level it waits for that, and before a new try nobody is to be seen yet. */
  lands: seconds(0.5), seen: seconds(0.15),
} as const;
/** What the last world of the voyage has of its own */
export const DARK = {
  /** A sun glows so long before it flares up, and burns so long. That is longer than a dash. */
  glows: seconds(2), burns: seconds(0.5),
  /** How quickly the sky opens again, as a part of its half in a second */
  opens: 0.16,
  /** Whoever goes round a black hole close to it and lets go is quicker for so long at most */
  sling: seconds(1.5),
} as const;
/** What lies in a level of the voyage and can be pushed */
export const BALLS = {
  /** What it gets of the flight of whoever pushes it, how quick it is at most, and how much of that is left after a second. Slower than `still` it lies. */
  push: 0.95, most: 62, slows: 0.5, still: 1.2,
  /** A hostile one flies away quicker than any dash, or it would put out whoever has pushed it, and is slow again sooner */
  flees: 90, tires: 0.22,
  /** Half as thick as a wall is, and how much of its speed a cushion gives back */
  wall: 0.8, cushion: 1.25,
  /** So near is enough for a switch. From a little further away it draws a ball in, or nobody would ever hit it. */
  switch: 2, pocket: 7,
  /** Where it cannot be used it is gone after so long, and comes again where it was. Each of both takes so long. */
  stays: seconds(3.5), fades: seconds(0.4),
  /** How large the colossus is with each of its shells, how quick a ball has to be to break a shell, how far that throws it back, and for how long */
  colossus: [10, 8.5, 7], breaks: 11, thrown: 34, stuns: seconds(1),
} as const;
export const BILLIARDS = {
  /** What a sphere gets of the flight of whoever pushes it, and how quick it is at most then. A dash pushes harder, because it is quicker. */
  push: 0.9, most: 60,
  /** So much of what is quicker than the usual drift is left after a second */
  slows: 0.35,
  /** So often somebody changes their way in one step at most */
  turns: 2,
  /** What lies nearly still gets so much quicker in each step */
  wakes: 1.02,
} as const;

/** The wave with which the spheres of whoever is out go over to somebody else, until it has reached them all */
export const HEIR = { speed: 75 } as const;

export const START = {
  /** From the edge */
  edge: 8,
  /** So far are spheres from a start */
  sphere: 13,
  /** A field is at least so far away and at most so far */
  near: 2, reach: 34,
} as const;

/** Between rounds */
export const PAUSE = { first: seconds(3), ready: seconds(1.9), over: seconds(4.8), /** Of the last round, until the celebration */ last: seconds(3.4) } as const;

/** After a round the points arrive one by one, in steps since it was over: the first ones fly off, how long each flies, how long it takes at most until the last one has gone, and when the rows change places */
export const TALLY = { begins: seconds(0.95), fly: seconds(0.3), gap: seconds(0.17), within: seconds(1.2), glide: [seconds(2.6), seconds(3.2)] } as const;
/** When the point with this number arrives, 0 is the first, if somebody gets so many */
export const landing = (i: number, most: number): number => TALLY.begins + TALLY.fly + i * (most > 1 ? Math.min(TALLY.gap, Math.floor(TALLY.within / (most - 1))) : 0);
/** Somebody has won the match: when the table and what can be chosen come, and when it gets calmer */
export const GLORY = { table: seconds(4), calm: seconds(8) } as const;

/** Rounds that somebody of average luck would need for the goal */
export const LENGTHS = { short: 6, normal: 12, long: 20 } as const;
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
  /** How much it wants to get nearer to a ring: a part of what the ring is worth */
  keen: number;
}
export const GRADES = {
  easy: { every: 12, delay: 13, ahead: 42, wrong: 2.6, blind: 0.2, lazy: 1.1, keen: 0.2 },
  medium: { every: 9, delay: 7, ahead: 66, wrong: 1.4, blind: 0.06, lazy: 0.7, keen: 0.4 },
  hard: { every: 6, delay: 3, ahead: 90, wrong: 0.4, blind: 0.01, lazy: 0.4, keen: 0.6 },
} as const satisfies Record<string, Skill>;
export type Grade = keyof typeof GRADES;
