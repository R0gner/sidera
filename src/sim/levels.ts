/**
 * The levels of the voyage, as data like the maps: everybody begins on the left, holding on to the first planet, and one of them has to get
 * through the goal. Written down for a sky of 160 x 90. In another shape places move apart or together, sizes stay. What is hostile goes
 * by the step alone, so every try is the same and one can learn it. After a change: npm run levels, which proves that each can be done.
 */
import { hypot } from './math.ts';
import { placeOf, type MapPlan, type PlanetPlan } from './maps.ts';
import { SKY, type Sky } from './numbers.ts';
import type { Mouth } from './types.ts';

/** From one place to another, and a comet bounces off it */
export interface Wall { x0: number; y0: number; x1: number; y1: number }
/** Hostile spheres, one after the other along a line that begins and ends outside of the sky. seconds: for all of it, 0: they stand still. at: where they are on it, 0 to 1. */
export interface Stream extends Wall { seconds: number; at: readonly number[]; /** It leads through the middle of this end of a wormhole, and goes on from the other one */ hole?: number }
/** One end of a wormhole, in a voyage it may move like a planet */
export type End = Pick<PlanetPlan, 'x' | 'y' | 'path'>;
export interface Level extends MapPlan {
  /** How far from the first planet everybody begins, and which way round */
  start: { radius: number; spin: 1 | -1 };
  goal: { x: number; y: number };
  walls?: readonly Wall[];
  streams?: readonly Stream[];
  /** Which planet is one: whoever holds on to it first brings back everybody who is out, and the next try begins there */
  beacon?: number;
  /** A wall that is not there while somebody holds on to this planet, and for so many seconds after that */
  barrier?: { planet: number; wall: Wall; stays: number };
  /** Both ends of each wormhole, one after the other */
  holes?: readonly End[];
  /** While somebody holds on to this planet, and for so many seconds after that, this end lies somewhere else */
  door?: { planet: number; end: number; to: { x: number; y: number }; stays: number };
  /** A chain of hostile spheres that goes round on its way for ever, and its last link is gold. Whoever touches that makes it shorter, and it goes on with the next speed. Without any link the goal opens. way: each part of it ends in a wormhole, and the next one begins at the other end. */
  snake?: { way: readonly (readonly (readonly [number, number])[])[]; links: number; speeds: readonly number[] };
  /** The goal is only open once all of them are found */
  fragments?: readonly { x: number; y: number }[];
  /** A hostile sphere that follows whoever is nearest, so quick, once somebody has let go */
  hunter?: { x: number; y: number; speed: number };
  /** It comes from the left once somebody has let go: after so many seconds, slowly, so much quicker in every second, and at most so quick */
  storm?: { waits: number; quicker: number; speed: number };
}

/** Groups of so many close together, and a gap after each. shift: how far all of them are on their way, as a part of a group. */
const rows = (groups: number, many: number, apart: number, shift = 0.1): number[] => Array.from({ length: groups * many }, (_, i) => (((Math.floor(i / many) + (i % many) * apart + shift) / groups) % 1));
/** A wall from the top to the bottom with one way through */
const gate = (x: number, y: number, room: number): Wall[] => [{ x0: x, y0: -2, x1: x, y1: y - room / 2 }, { x0: x, y0: y + room / 2, x1: x, y1: 92 }];
const down = (x: number, seconds: number, at: number[]): Stream => ({ x0: x, y0: -3, x1: x, y1: 93, seconds, at }), up = (x: number, seconds: number, at: number[]): Stream => ({ x0: x, y0: 93, x1: x, y1: -3, seconds, at });

const full = (x: number): Wall => ({ x0: x, y0: -2, x1: x, y1: 92 });
/** So many that stand still */
const still = (x0: number, y0: number, x1: number, y1: number, many: number): Stream => ({ x0, y0, x1, y1, seconds: 0, at: Array.from({ length: many }, (_, i) => i / (many - 1)) });
/** So many levels are one world, and the last of them is a boss */
export const WORLD = 10;
/** It goes up and down, once in so many seconds */
const ferry = (x: number, seconds: number, at: number): PlanetPlan => ({ x, y: 45, size: 2.5, field: 14, path: { x: 0, y: 26, seconds, at } });

export const LEVELS: readonly Level[] = [
  // Nothing can happen: one swings round every corner
  {
    id: 'orbits', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 148, y: 74 },
    planets: [{ x: 16, y: 30, size: 2.5, field: 14 }, { x: 42, y: 72, size: 2.5, field: 16 }, { x: 80, y: 18, size: 2.5, field: 16 }, { x: 118, y: 72, size: 2.5, field: 16 }, { x: 146, y: 20, size: 2.5, field: 13 }],
    walls: [{ x0: 42, y0: -2, x1: 42, y1: 54 }, { x0: 80, y0: 36, x1: 80, y1: 92 }, { x0: 118, y0: -2, x1: 118, y1: 54 }, { x0: 134, y0: 42, x1: 162, y1: 42 }],
  },
  // Along every wall a stream with breaks: when is the way through free?
  {
    id: 'streams', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 60, size: 2.5, field: 14 }, { x: 56, y: 28, size: 2.5, field: 14 }, { x: 94, y: 62, size: 2.5, field: 14 }, { x: 131, y: 30, size: 2.5, field: 12 }],
    walls: [...gate(37, 45, 20), ...gate(75, 45, 20), ...gate(113, 45, 20)],
    streams: [down(33, 14, rows(3, 4, 0.1)), up(71, 14, rows(3, 4, 0.1, 0.5)), down(109, 14, rows(3, 4, 0.1))],
  },
  {
    id: 'walls', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 },
    planets: [{ x: 18, y: 32, size: 2.5, field: 14 }, { x: 56, y: 58, size: 2.5, field: 14 }, { x: 94, y: 32, size: 2.5, field: 14 }, { x: 131, y: 58, size: 2.5, field: 12 }],
    walls: [...gate(37, 66, 27), ...gate(75, 24, 27), ...gate(113, 66, 27)],
    streams: [down(33, 14, rows(3, 3, 0.1)), up(71, 14, rows(3, 3, 0.1)), down(109, 14, rows(3, 3, 0.1))],
  },
  // The planets go up and down themselves
  {
    id: 'ferries', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, ferry(56, 9, 0), ferry(94, 9, 0.5), { ...ferry(131, 9, 0), field: 12 }],
    walls: [...gate(37, 20, 22), ...gate(75, 70, 24), ...gate(113, 20, 22)],
    streams: [down(33, 14, rows(3, 3, 0.1)), up(71, 14, rows(3, 2, 0.1)), down(109, 14, rows(3, 3, 0.1))],
  },
  // There and back, and in the middle of the way it gets easier for everybody
  {
    id: 'beacon', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 14, y: 69 }, beacon: 3,
    planets: [{ x: 16, y: 21, size: 2.5, field: 13 }, { x: 60, y: 22, size: 2.5, field: 13 }, { x: 104, y: 22, size: 2.5, field: 13 }, { x: 144, y: 45, size: 3, field: 14 }, { x: 104, y: 68, size: 2.5, field: 13 }, { x: 60, y: 68, size: 2.5, field: 13 }],
    walls: [{ x0: -2, y0: 45, x1: 124, y1: 45 }, { x0: 38, y0: -2, x1: 38, y1: 24 }, { x0: 82, y0: 21, x1: 82, y1: 45 }, { x0: 82, y0: 69, x1: 82, y1: 92 }, { x0: 38, y0: 45, x1: 38, y1: 66 }],
    streams: [down(42, 14, rows(3, 6, 0.1)), up(86, 14, rows(3, 6, 0.1)), down(124, 14, rows(3, 7, 0.1))],
  },
  // Only it leads round the corner, and it draws whoever holds on inwards
  {
    id: 'pull', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 75, y: 45, size: 4.5, field: 30, pull: 6 }, { x: 131, y: 28, size: 2.5, field: 13 }],
    walls: [...gate(37, 22, 17), ...gate(113, 22, 17), { x0: 75, y0: -2, x1: 75, y1: 30 }],
    streams: [down(33, 14, rows(3, 5, 0.1)), up(41, 14, rows(3, 4, 0.1)), down(109, 14, rows(3, 6, 0.1))],
  },
  // One holds the door open for the others, and alone one has to be quick
  {
    id: 'barrier', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 56, y: 70, size: 2.5, field: 14 }, { x: 78, y: 24, size: 2.5, field: 14 }, { x: 122, y: 62, size: 2.5, field: 14 }],
    walls: [...gate(37, 45, 17), ...gate(98, 26, 22)], barrier: { planet: 1, wall: { x0: 98, y0: 15, x1: 98, y1: 37 }, stays: 2.5 },
    streams: [down(33, 14, rows(3, 5, 0.1)), up(94, 14, rows(3, 5, 0.1)), down(136, 14, rows(3, 5, 0.1))],
  },
  // The goal is shut until all three are found, and everybody can go for another one
  {
    id: 'fragments', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 60, y: 22, size: 2.5, field: 14 }, { x: 60, y: 68, size: 2.5, field: 14 }, { x: 108, y: 45, size: 3, field: 15 }],
    fragments: [{ x: 60, y: 45 }, { x: 108, y: 12 }, { x: 108, y: 78 }],
    streams: [down(37, 14, rows(3, 3, 0.1)), up(83, 14, rows(3, 4, 0.1)), down(132, 14, rows(3, 4, 0.1))],
  },
  // It is slow, but it never stops
  {
    id: 'hunter', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 }, hunter: { x: 140, y: 20, speed: 11.5 },
    planets: [{ x: 18, y: 28, size: 2.5, field: 14 }, { x: 56, y: 62, size: 2.5, field: 14 }, { x: 94, y: 28, size: 2.5, field: 14 }, { x: 131, y: 62, size: 2.5, field: 12 }],
    walls: [...gate(37, 64, 22), ...gate(75, 26, 22), ...gate(113, 64, 22)],
    streams: [down(33, 14, rows(3, 3, 0.1)), up(71, 14, rows(3, 3, 0.1)), down(109, 14, rows(3, 3, 0.1))],
  },
  // Nobody can wait any more
  {
    id: 'storm', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 }, storm: { waits: 5, quicker: 7, speed: 23 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 52, y: 28, size: 2.5, field: 13 }, { x: 85, y: 62, size: 2.5, field: 13 }, { x: 118, y: 28, size: 2.5, field: 13 }, { x: 146, y: 62, size: 2.5, field: 12 }],
    walls: [...gate(35, 30, 22), ...gate(68, 60, 22), ...gate(101, 30, 22), ...gate(133, 60, 22)],
    streams: [down(64, 14, rows(3, 3, 0.1)), up(97, 14, rows(3, 5, 0.1)), down(129, 14, rows(3, 5, 0.1))],
  },

  // The second world: wormholes. There is no way through the wall but this one.
  {
    id: 'through', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 148, y: 74 },
    planets: [{ x: 18, y: 42, size: 2.5, field: 14 }, { x: 54, y: 54, size: 2.5, field: 15 }, { x: 112, y: 56, size: 2.5, field: 15 }, { x: 146, y: 32, size: 2.5, field: 13 }],
    walls: [full(80), ...gate(130, 24, 26)], holes: [{ x: 67, y: 36 }, { x: 97, y: 24 }],
  },
  // One comes out as one went in: only whoever flies upwards gets out of the shaft
  {
    id: 'sideways', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 18, y: 42, size: 2.5, field: 14 }, { x: 52, y: 62, size: 2.5, field: 15 }, { x: 110, y: 14, size: 2.5, field: 12 }, { x: 140, y: 32, size: 2.5, field: 13 }],
    walls: [full(78), { x0: 98, y0: 30, x1: 98, y1: 92 }, { x0: 122, y0: 30, x1: 122, y1: 92 }], holes: [{ x: 64, y: 40 }, { x: 110, y: 66 }],
    streams: [still(101, 36, 101, 88, 12), still(119, 36, 119, 88, 12), down(33, 14, rows(3, 2, 0.1))],
  },
  // A stream comes through it as well
  {
    id: 'counter', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 60, size: 2.5, field: 14 }, { x: 52, y: 34, size: 2.5, field: 15 }, { x: 116, y: 52, size: 2.5, field: 14 }, { x: 146, y: 62, size: 2.5, field: 12 }],
    walls: [full(80), ...gate(132, 66, 24)], holes: [{ x: 66, y: 50 }, { x: 98, y: 36 }],
    streams: [down(33, 14, rows(3, 4, 0.1)), { x0: 98, y0: -40, x1: 98, y1: 90, seconds: 16, at: rows(4, 4, 0.09), hole: 1 }, up(128, 14, rows(3, 3, 0.1))],
  },
  // Three chambers
  {
    id: 'pairs', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 58, size: 2.5, field: 14 }, { x: 80, y: 42, size: 2.5, field: 15 }, { x: 135, y: 54, size: 2.5, field: 14 }],
    walls: [full(53), full(107)], holes: [{ x: 36, y: 38 }, { x: 66, y: 66 }, { x: 94, y: 20 }, { x: 120, y: 70 }],
    streams: [up(46, 14, rows(3, 5, 0.1)), down(62, 14, rows(3, 5, 0.1)), up(99, 14, rows(3, 5, 0.1)), down(143, 14, rows(3, 5, 0.1))],
  },
  // When one goes in decides where one comes out
  {
    id: 'drifting', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 },
    planets: [{ x: 18, y: 46, size: 2.5, field: 14 }, { x: 52, y: 54, size: 2.5, field: 15 }, { x: 134, y: 30, size: 2.5, field: 14 }],
    walls: [full(78), ...gate(114, 30, 26)], holes: [{ x: 66, y: 38 }, { x: 94, y: 45, path: { x: 0, y: 28, seconds: 9, at: 0 } }],
    streams: [down(33, 14, rows(3, 4, 0.1)), up(109, 14, rows(3, 4, 0.1))],
  },
  // To the right there is the fragment, and further down the goal
  {
    id: 'twice', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 144, y: 78 },
    planets: [{ x: 18, y: 40, size: 2.5, field: 14 }, { x: 56, y: 52, size: 2.5, field: 15 }, { x: 128, y: 28, size: 2.5, field: 14 }, { x: 118, y: 78, size: 2.5, field: 9 }],
    walls: [full(82), { x0: 82, y0: 62, x1: 98, y1: 62 }, { x0: 108, y0: 62, x1: 162, y1: 62 }], holes: [{ x: 66, y: 32 }, { x: 103, y: 62 }], fragments: [{ x: 128, y: 12 }],
    streams: [down(34, 14, rows(3, 3, 0.1)), up(112, 14, rows(2, 2, 0.06))],
  },
  // One of them leads back to the beginning
  {
    id: 'crossroads', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 54, size: 2.5, field: 14 }, { x: 78, y: 45, size: 3, field: 16 }, { x: 135, y: 54, size: 2.5, field: 14 }],
    walls: [...gate(44, 66, 16), full(112)], holes: [{ x: 98, y: 22 }, { x: 124, y: 74 }, { x: 98, y: 68 }, { x: 28, y: 18 }],
    streams: [down(50, 14, rows(3, 5, 0.1)), up(90, 14, rows(3, 6, 0.1)), down(143, 14, rows(3, 6, 0.1))],
  },
  // The other end is at the beginning, and only as long as somebody holds on it is where one wants to go
  {
    id: 'hold', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 58, size: 2.5, field: 14 }, { x: 54, y: 24, size: 2.5, field: 14 }, { x: 78, y: 62, size: 2.5, field: 14 }, { x: 138, y: 54, size: 2.5, field: 14 }],
    walls: [...gate(38, 40, 22), full(106)], holes: [{ x: 94, y: 42 }, { x: 20, y: 18 }], door: { planet: 1, end: 1, to: { x: 120, y: 72 }, stays: 3 },
    streams: [down(34, 14, rows(3, 4, 0.1)), up(68, 14, rows(3, 4, 0.1)), down(128, 14, rows(3, 4, 0.1))],
  },
  // It knows the short way too
  {
    id: 'follows', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 }, hunter: { x: 75, y: 9, speed: 12 },
    planets: [{ x: 18, y: 58, size: 2.5, field: 14 }, { x: 52, y: 36, size: 2.5, field: 14 }, { x: 108, y: 48, size: 2.5, field: 14 }, { x: 138, y: 34, size: 2.5, field: 13 }],
    walls: [full(82), ...gate(124, 30, 24)], holes: [{ x: 66, y: 52 }, { x: 96, y: 72 }],
    streams: [down(34, 14, rows(3, 4, 0.1)), up(73, 14, rows(3, 5, 0.1)), down(120, 14, rows(3, 5, 0.1))],
  },
  // It winds through both wormholes, and whoever catches its last link three times has won
  {
    id: 'snake', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 16, y: 45, size: 2.5, field: 13 }, { x: 60, y: 45, size: 2.5, field: 14 }, { x: 104, y: 45, size: 2.5, field: 14 }],
    holes: [{ x: 38, y: 16 }, { x: 128, y: 74 }, { x: 38, y: 74 }, { x: 128, y: 16 }],
    streams: [up(82, 14, rows(3, 6, 0.1))],
    snake: { links: 27, speeds: [19, 24, 29], way: [[[128, 74], [140, 62], [124, 45], [104, 30], [82, 45], [60, 62], [44, 45], [38, 74]], [[128, 16], [104, 12], [82, 26], [82, 64], [104, 78], [82, 84], [60, 74], [44, 56], [48, 36], [38, 16]]] },
  },
];

export const levelOf = (id: string): Level | undefined => LEVELS.find((l) => l.id === id);

/** What of a level lies in a sky of this shape */
export interface Laid { level: Level; goal: { x: number; y: number }; walls: readonly Wall[]; /** With the barrier */ shut: readonly Wall[]; streams: readonly Stream[]; fragments: readonly { x: number; y: number }[]; ends: readonly End[]; /** Where the one of the door lies then */ there: Mouth | null; /** The way of the snake, a place for every STEP of it. jump: here it has just come out of this end. */ way: readonly Link[]; /** So many things have to be found or caught before the goal opens */ needs: number }
export interface Link { x: number; y: number; jump?: number }
/** So far apart are two places on the way of the snake */
export const STEP = 0.2;
/** A soft line through all these places */
function wayOf(parts: readonly (readonly Mouth[])[], ends: readonly Mouth[]): Link[] {
  const way: Link[] = [], FINE = 40;
  parts.forEach((part) => {
    const at = (i: number): Mouth => part[Math.min(part.length - 1, Math.max(0, i))]!, first = way.length;
    let from = at(0), left = 0;
    for (let i = 0; i + 1 < part.length; i++) for (let k = 1; k <= FINE; k++) {
      const t = k / FINE, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], of = (v: 'x' | 'y'): number => b[v] + (t * (c[v] - a[v] + t * (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v] + t * (3 * (b[v] - c[v]) + d[v] - a[v])))) / 2;
      const to = { x: of('x'), y: of('y') }, far = hypot(to.x - from.x, to.y - from.y);
      for (; left < far; left += STEP) way.push({ x: from.x + ((to.x - from.x) * left) / far, y: from.y + ((to.y - from.y) * left) / far });
      left -= far; from = to;
    }
    // Here it has come out of the end that is nearest
    if (ends.length && way[first]) way[first]!.jump = ends.reduce((best, e, i) => (hypot(e.x - at(0).x, e.y - at(0).y) < hypot(ends[best]!.x - at(0).x, ends[best]!.y - at(0).y) ? i : best), 0);
  });
  return way;
}
/** Where all ends of wormholes are in this step. open: the door is. */
export function endsAt({ ends, there, level: { door } }: Laid, tick: number, open: boolean): readonly Mouth[] {
  return ends.map((e, i): Mouth => { const { x, y } = open && door && i === door.end ? there! : placeOf({ ...e, size: 0, field: 0 }, tick); return { x, y }; });
}
let last: { id: string; width: number; height: number; laid: Laid } | null = null;
export function laidIn(id: string, { width, height }: Sky): Laid {
  if (last?.id === id && last.width === width && last.height === height) return last.laid;
  const level = levelOf(id) ?? LEVELS[0]!, wide = width / SKY.width, high = height / SKY.height;
  const lay = <W extends Wall>(w: W): W => ({ ...w, x0: w.x0 * wide, y0: w.y0 * high, x1: w.x1 * wide, y1: w.y1 * high });
  const walls = (level.walls ?? []).map(lay), spot = <S extends { x: number; y: number }>(s: S): S => ({ ...s, x: s.x * wide, y: s.y * high });
  const ends = (level.holes ?? []).map((e): End => ({ ...spot(e), ...(e.path && { path: { ...e.path, x: e.path.x * wide, y: e.path.y * high } }) })), { door, snake } = level;
  const laid: Laid = {
    level, goal: spot(level.goal), walls, shut: level.barrier ? [...walls, lay(level.barrier.wall)] : walls, streams: (level.streams ?? []).map(lay), fragments: (level.fragments ?? []).map(spot),
    ends, there: door ? spot(door.to) : null, way: snake ? wayOf(snake.way.map((part) => part.map(([x, y]) => spot({ x, y }))), ends) : [], needs: snake ? snake.speeds.length : (level.fragments ?? []).length,
  };
  last = { id, width, height, laid };
  return laid;
}
