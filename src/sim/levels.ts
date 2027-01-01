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
export interface Wheel { x: number; y: number; radius: number; seconds: number; at: readonly number[] }
export interface Turnstile { x: number; y: number; long: number; arms: number; seconds: number; at: number }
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
  /** Hostile spheres on a circle around a place, once round in so many seconds, less than 0: the other way. at: where each of them is, in turns. */
  wheels?: readonly Wheel[];
  /** Bars around a middle that push whoever they meet, and put nobody out */
  turnstiles?: readonly Turnstile[];
  /** Light from a planet that goes round and puts out whoever it meets. Whatever stands in its way gives shade. */
  beams?: readonly { planet: number; seconds: number; at: number }[];
  /** The same from the middle of the goal, and with every planet of marks around which somebody has gone once it turns with the next time */
  clock?: { hands: readonly { at: number; seconds: readonly number[] }[]; marks: readonly number[] };
  /** Round and smooth: whoever flies into one is thrown back quicker */
  cushions?: readonly { x: number; y: number; r: number }[];
  /** What lies there and can be pushed. foe: hostile, and only a dash pushes it. */
  balls?: readonly { x: number; y: number; foe?: true }[];
  /** A wall that is not there while a free ball has just been on every one of these places, for so many seconds */
  lock?: { wall: Wall; switches: readonly { x: number; y: number }[]; stays: number };
  /** Walls that only stop comets, and no balls */
  grates?: readonly Wall[];
  /** Whoever has gone around a planet so many times is thrown out. Not at the first one. */
  loose?: number;
  /** A very large hostile sphere with a shell for each of these speeds. A free ball breaks one. */
  colossus?: { x: number; y: number; speeds: readonly number[] };
  /** One only sees what is near somebody, what shines, and what is hostile. 'hunter': only around the one that hunts. Only the picture knows of it. */
  dark?: true | 'hunter';
  /** Whoever holds on to this planet lights up the whole sky for so many seconds */
  watch?: { planet: number; stays: number };
  /** Suns that flare up, see Flare */
  flares?: readonly Flare[];
  /** Whoever lets go of a black hole is quicker for a while, the longer the closer they were */
  sling?: true;
  /** The sky closes in from all sides, so quickly, as a part of its half in a second. Once around one of the marks gives `back` of it, and after the last one it opens again. */
  collapse?: { marks: readonly number[]; speeds: readonly number[]; back: number };
  /** The goal is only open once all of them are found */
  fragments?: readonly { x: number; y: number }[];
  /** A hostile sphere that follows whoever is nearest, so quick, once somebody has let go */
  hunter?: { x: number; y: number; speed: number };
  /** It comes from the left once somebody has let go: after so many seconds, slowly, so much quicker in every second, and at most so quick */
  storm?: { waits: number; quicker: number; speed: number };
}

/** It puts out whoever its light meets, once in so many seconds. planet: where it is, without one in the goal. at: how far it is at the beginning, in turns. from, until: only with so many marks. */
export interface Flare { planet?: number; reach: number; seconds: number; at: number; from?: number; until?: number }
/** Groups of so many close together, and a gap after each. shift: how far all of them are on their way, as a part of a group. */
const rows = (groups: number, many: number, apart: number, shift = 0.1): number[] => Array.from({ length: groups * many }, (_, i) => (((Math.floor(i / many) + (i % many) * apart + shift) / groups) % 1));
/** A wall from the top to the bottom with one way through */
const gate = (x: number, y: number, room: number): Wall[] => [{ x0: x, y0: -2, x1: x, y1: y - room / 2 }, { x0: x, y0: y + room / 2, x1: x, y1: 92 }];
const down = (x: number, seconds: number, at: number[]): Stream => ({ x0: x, y0: -3, x1: x, y1: 93, seconds, at }), up = (x: number, seconds: number, at: number[]): Stream => ({ x0: x, y0: 93, x1: x, y1: -3, seconds, at });

const full = (x: number): Wall => ({ x0: x, y0: -2, x1: x, y1: 92 });
/** So many that stand still */
const still = (x0: number, y0: number, x1: number, y1: number, many: number): Stream => ({ x0, y0, x1, y1, seconds: 0, at: Array.from({ length: many }, (_, i) => i / (many - 1)) });
/** Of a lock: it stays open */
export const FOREVER = 3600;
/** As on a table: one in front, and one more in each row behind it */
const rack = (x: number, y: number, many: number): NonNullable<Level['balls']>[number][] => Array.from({ length: many }, (_, i) => Array.from({ length: i + 1 }, (_row, k) => ({ x: x + i * 3.8, y: y + (k - i / 2) * 4.4, foe: true as const }))).flat();
/** So many above each other in a gap */
const plug = (x: number, y: number, many: number): NonNullable<Level['balls']>[number][] => Array.from({ length: many }, (_, i) => ({ x, y: y + (i - (many - 1) / 2) * 5.5, foe: true as const }));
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
  // The third world: clockwork. Three moons go round, and each of them takes one along.
  {
    id: 'satellites', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 148, y: 26 },
    planets: [{ x: 16, y: 64, size: 2.5, field: 14 }, ...[0, 1, 2].map((i): PlanetPlan => ({ x: 80, y: 45, size: 2, field: 11, kind: 'moon', path: { x: 28, y: 28, seconds: 16, at: i / 3 } })), { x: 80, y: 45, size: 7, field: 0, kind: 'sun' }],
    walls: [...gate(38, 26, 26), ...gate(122, 64, 26)],
  },
  // Two fields are one, and in the middle one changes over
  {
    id: 'eightfold', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 18, y: 24, size: 2.5, field: 14 }, { x: 66, y: 45, size: 3, field: 19, kind: 'planet', eight: 2 }, { x: 94, y: 45, size: 3, field: 19, kind: 'planet', eight: 1 }],
    walls: [{ x0: 80, y0: -2, x1: 80, y1: 37 }, { x0: 80, y0: 53, x1: 80, y1: 92 }, ...gate(118, 30, 26)],
    streams: [down(40, 14, rows(3, 4, 0.1)), up(124, 14, rows(3, 4, 0.1))],
  },
  // Where the gaps are one gets in and out
  {
    id: 'gears', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 148, y: 72 },
    planets: [{ x: 16, y: 24, size: 2.5, field: 13 }, { x: 60, y: 45, size: 3, field: 14 }, { x: 102, y: 45, size: 3, field: 14 }],
    wheels: [{ x: 60, y: 45, radius: 19, seconds: 14, at: rows(3, 3, 0.1) }, { x: 102, y: 45, radius: 19, seconds: -14, at: rows(3, 3, 0.1) }],
    walls: [{ x0: 81, y0: -2, x1: 81, y1: 32 }, { x0: 81, y0: 58, x1: 81, y1: 92 }, ...gate(128, 30, 30)],
  },
  // Behind a wall one is safe from the light
  {
    id: 'lighthouse', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 60, y: 76, size: 2.5, field: 12 }, { x: 104, y: 15, size: 2.5, field: 12 }, { x: 80, y: 45, size: 1.6, field: 0, kind: 'sun' }],
    walls: [{ x0: 38, y0: 30, x1: 38, y1: 60 }, { x0: 64, y0: 57, x1: 77, y1: 65 }, { x0: 85, y0: 25, x1: 98, y1: 35 }, { x0: 126, y0: -2, x1: 126, y1: 56 }],
    beams: [{ planet: 3, seconds: 11, at: 0.3 }],
  },
  // Nowhere else one gets round so quickly
  {
    id: 'quick', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 24 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 80, y: 45, size: 1.2, field: 30, quick: 1.5, kind: 'neutron' }],
    walls: [...gate(42, 45, 24), ...gate(118, 45, 24)],
    streams: [down(60, 12, rows(3, 5, 0.1)), up(100, 12, rows(3, 5, 0.1))],
  },
  // A field that goes lets go of everybody
  {
    id: 'blink', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 56, y: 28, size: 2.5, field: 14, beat: { on: 3, off: 2, at: 0 } }, { x: 94, y: 62, size: 2.5, field: 14, beat: { on: 3, off: 2, at: 2.5 } }, { x: 131, y: 28, size: 2.5, field: 13, beat: { on: 3, off: 2, at: 0 } }],
    walls: [...gate(37, 45, 24), ...gate(75, 45, 24), ...gate(113, 45, 24)],
    streams: [down(41, 14, rows(3, 4, 0.1)), up(79, 14, rows(3, 4, 0.1)), down(117, 14, rows(3, 4, 0.1))],
  },
  // It pushes, and puts nobody out
  {
    id: 'turnstile', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 78, y: 72, size: 2.5, field: 13 }, { x: 78, y: 18, size: 2.5, field: 13 }, { x: 134, y: 72, size: 2.5, field: 12 }],
    walls: [...gate(48, 45, 30), ...gate(108, 45, 30)], turnstiles: [{ x: 48, y: 45, long: 13, arms: 3, seconds: 9, at: 0 }, { x: 108, y: 45, long: 13, arms: 3, seconds: -9, at: 0.1 }],
    streams: [down(63, 14, rows(3, 3, 0.1)), up(93, 14, rows(3, 3, 0.1))],
  },
  // And the shade goes round with the moon
  {
    id: 'twolights', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 16, y: 45, size: 2.5, field: 13 }, { x: 80, y: 45, size: 3.5, field: 15, kind: 'planet' }, { x: 80, y: 45, size: 3, field: 9, kind: 'moon', path: { x: 27, y: 27, seconds: 10, at: 0.5 } }, { x: 56, y: 12, size: 1.6, field: 0, kind: 'sun' }, { x: 104, y: 78, size: 1.6, field: 0, kind: 'sun' }],
    walls: [{ x0: 32, y0: 14, x1: 32, y1: 64 }, { x0: 128, y0: 26, x1: 128, y1: 76 }],
    beams: [{ planet: 3, seconds: 10, at: 0.25 }, { planet: 4, seconds: -10, at: 0.5 }],
  },
  // Everything in the same beat
  {
    id: 'works', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 62, y: 30, size: 3, field: 13 }, { x: 104, y: 66, size: 2.5, field: 14, beat: { on: 3, off: 3, at: 0 } }, { x: 134, y: 84, size: 1.6, field: 0, kind: 'sun' }],
    walls: [...gate(38, 45, 28), ...gate(84, 60, 26), { x0: 120, y0: 44, x1: 120, y1: 92 }], turnstiles: [{ x: 84, y: 60, long: 11, arms: 2, seconds: 12, at: 0 }],
    wheels: [{ x: 62, y: 30, radius: 18, seconds: 12, at: rows(3, 6, 0.1) }], beams: [{ planet: 3, seconds: 6, at: 0.5 }], streams: [down(44, 12, rows(3, 5, 0.1)), up(126, 12, rows(3, 4, 0.1))],
  },
  // Once around each of the four, and with each of them the quick hand gets quicker
  {
    id: 'clock', rings: 0, start: { radius: 7.5, spin: 1 }, goal: { x: 80, y: 45 },
    planets: [{ x: 13, y: 45, size: 2.5, field: 11 }, { x: 44, y: 16, size: 2.5, field: 12 }, { x: 116, y: 16, size: 2.5, field: 12 }, { x: 116, y: 74, size: 2.5, field: 12 }, { x: 44, y: 74, size: 2.5, field: 12 }],
    walls: [{ x0: 28, y0: 31, x1: 28, y1: 59 }, { x0: 142, y0: 31, x1: 142, y1: 59 }],
    clock: { hands: [{ at: 0.72, seconds: [32, 32, 32, 32] }, { at: 0.28, seconds: [-20, -17, -14, -11] }], marks: [1, 2, 3, 4] },
  },
  // The fourth world: collision course. Off a cushion one is quicker than before
  {
    id: 'cushions', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 78, y: 70, size: 2.5, field: 15 }, { x: 122, y: 24, size: 2.5, field: 15 }],
    cushions: [{ x: 48, y: 30, r: 6 }, { x: 48, y: 62, r: 6 }, { x: 78, y: 34, r: 7 }, { x: 102, y: 60, r: 6 }, { x: 126, y: 58, r: 6 }],
  },
  // It lies there, and behind it is the place where it belongs
  {
    id: 'push', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 60, y: 74, size: 2.5, field: 12 }, { x: 122, y: 64, size: 2.5, field: 14 }],
    balls: [{ x: 48, y: 36 }], lock: { wall: full(98), switches: [{ x: 78, y: 36 }], stays: FOREVER },
    walls: [{ x0: 64, y0: 18, x1: 78, y1: 27 }, { x0: 64, y0: 54, x1: 78, y1: 45 }],
  },
  // Somebody has to begin
  {
    id: 'break', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 45 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 108, y: 64, size: 2.5, field: 14 }],
    walls: [...gate(66, 36, 34), ...gate(130, 45, 30)],
    balls: [{ x: 44, y: 36 }, ...rack(64, 36, 4)],
  },
  // Through the grate only what is round and has no tail
  {
    id: 'longshot', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 },
    planets: [{ x: 18, y: 30, size: 2.5, field: 14 }, { x: 62, y: 66, size: 2.5, field: 14 }, { x: 122, y: 45, size: 2.5, field: 14 }],
    balls: [{ x: 50, y: 21 }, { x: 72, y: 42 }], grates: [{ x0: 84, y0: -2, x1: 84, y1: 60 }], lock: { wall: { x0: 84, y0: 60, x1: 84, y1: 92 }, switches: [{ x: 95, y: 21 }], stays: FOREVER },
    walls: [{ x0: 104, y0: 8, x1: 104, y1: 40 }], streams: [down(134, 14, rows(3, 3, 0.1))],
  },
  // A dash pushes them as well, and only a dash
  {
    id: 'clear', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 70, y: 38, size: 2.5, field: 14 }, { x: 116, y: 62, size: 2.5, field: 14 }],
    walls: [...gate(44, 53, 18), ...gate(94, 45, 20), ...gate(136, 28, 30)],
    balls: [...plug(44, 53, 2), ...plug(94, 45, 3)],
  },
  // Once around, and out
  {
    id: 'loose', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 }, loose: 1,
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 58, y: 28, size: 2.5, field: 14 }, { x: 98, y: 62, size: 2.5, field: 14 }, { x: 132, y: 26, size: 2.5, field: 14 }],
    walls: [...gate(38, 45, 24), ...gate(78, 45, 24), ...gate(116, 45, 24)],
    streams: [down(42, 14, rows(3, 5, 0.1)), up(82, 14, rows(3, 4, 0.1)), down(121, 14, rows(3, 5, 0.1))],
  },
  // Open only for a while
  {
    id: 'giveandtake', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 24 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 62, y: 68, size: 2.5, field: 14 }, { x: 116, y: 62, size: 2.5, field: 14 }],
    balls: [{ x: 42, y: 36 }, { x: 62, y: 46 }], lock: { wall: full(98), switches: [{ x: 76, y: 36 }], stays: 6 },
    streams: [up(132, 13, rows(3, 4, 0.1))],
  },
  // From one to the next
  {
    id: 'pinball', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 18, y: 24, size: 2.5, field: 14 }, { x: 64, y: 66, size: 2.5, field: 14 }, { x: 114, y: 24, size: 2.5, field: 14 }],
    cushions: [{ x: 42, y: 45, r: 6 }, { x: 62, y: 24, r: 6 }, { x: 90, y: 45, r: 7 }, { x: 114, y: 62, r: 6 }, { x: 138, y: 45, r: 6 }],
    balls: [{ x: 76, y: 28, foe: true }, { x: 104, y: 48, foe: true }, { x: 128, y: 70, foe: true }, { x: 46, y: 64, foe: true }, { x: 78, y: 62, foe: true }, { x: 98, y: 26, foe: true }, { x: 132, y: 24, foe: true }],
    streams: [down(52, 14, rows(3, 5, 0.1)), up(100, 14, rows(3, 5, 0.1)), down(140, 14, rows(3, 3, 0.1))],
  },
  // All of it on one table
  {
    id: 'table', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 20 }, loose: 1,
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 60, y: 70, size: 2.5, field: 13 }, { x: 116, y: 66, size: 2.5, field: 14 }],
    balls: [{ x: 42, y: 36 }, { x: 70, y: 52 }, { x: 58, y: 29, foe: true }, { x: 58, y: 44, foe: true }, { x: 108, y: 40, foe: true }, ...plug(137, 32, 2)], walls: gate(137, 32, 18),
    cushions: [{ x: 78, y: 15, r: 6 }], lock: { wall: full(94), switches: [{ x: 78, y: 36 }], stays: 5 },
    streams: [up(124, 12, rows(3, 5, 0.1)), down(86, 14, rows(3, 3, 0.1))],
  },
  // Each ball breaks one shell of it
  {
    id: 'colossus', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 134, y: 45 },
    planets: [{ x: 18, y: 45, size: 2.5, field: 14 }, { x: 62, y: 17, size: 2.5, field: 12 }, { x: 62, y: 73, size: 2.5, field: 12 }, { x: 104, y: 17, size: 2.5, field: 12 }, { x: 104, y: 73, size: 2.5, field: 12 }],
    balls: [{ x: 44, y: 36 }, { x: 84, y: 30 }, { x: 84, y: 60 }], colossus: { x: 134, y: 45, speeds: [5, 7.5, 10] },
  },
  // The fifth world: the dark. Nothing can happen, and one only sees what is near
  {
    id: 'lantern', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 }, dark: true,
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 56, y: 28, size: 2.5, field: 15 }, { x: 94, y: 62, size: 2.5, field: 15 }, { x: 131, y: 28, size: 2.5, field: 14 }],
    walls: [...gate(37, 45, 30), ...gate(75, 45, 30), ...gate(113, 45, 30)],
  },
  // Each of them draws inwards, and between them one changes over
  {
    id: 'twoholes', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 16, y: 62, size: 2.5, field: 14 }, { x: 60, y: 30, size: 4, field: 24, pull: 5 }, { x: 102, y: 60, size: 4, field: 24, pull: 5 }, { x: 138, y: 24, size: 2.5, field: 13 }],
    walls: [{ x0: 60, y0: 64, x1: 60, y1: 92 }, { x0: 102, y0: -2, x1: 102, y1: 26 }], streams: [down(34, 14, rows(3, 4, 0.1)), up(126, 14, rows(3, 4, 0.1))],
  },
  // What is hostile one sees from everywhere, and the walls only from near
  {
    id: 'shadows', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 24 }, dark: true,
    planets: [{ x: 18, y: 28, size: 2.5, field: 14 }, { x: 56, y: 62, size: 2.5, field: 14 }, { x: 94, y: 28, size: 2.5, field: 14 }, { x: 131, y: 62, size: 2.5, field: 13 }],
    walls: [...gate(37, 45, 24), ...gate(75, 45, 24), ...gate(113, 45, 24)],
    streams: [down(41, 14, rows(3, 4, 0.1)), up(79, 14, rows(3, 4, 0.1)), down(117, 14, rows(3, 4, 0.1))],
  },
  // It glows before it burns, and behind a wall or outside of its circle one is safe
  {
    id: 'flare', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 24 },
    planets: [{ x: 16, y: 62, size: 2.5, field: 13 }, { x: 64, y: 74, size: 2.5, field: 13 }, { x: 112, y: 18, size: 2.5, field: 13 }, { x: 64, y: 36, size: 3, field: 0, kind: 'sun' }, { x: 112, y: 58, size: 3, field: 0, kind: 'sun' }],
    walls: [{ x0: 54, y0: 58, x1: 74, y1: 58 }, { x0: 102, y0: 34, x1: 122, y1: 34 }, ...gate(88, 45, 40)],
    flares: [{ planet: 3, reach: 30, seconds: 9, at: 0 }, { planet: 4, reach: 30, seconds: 9, at: 0.5 }],
  },
  // For a while one sees all of it, and then one has to know it
  {
    id: 'watch', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 }, dark: true, watch: { planet: 1, stays: 4 },
    planets: [{ x: 16, y: 62, size: 2.5, field: 13 }, { x: 50, y: 24, size: 3, field: 14 }, { x: 86, y: 64, size: 2.5, field: 14 }, { x: 122, y: 28, size: 2.5, field: 14 }],
    walls: [...gate(33, 45, 24), ...gate(68, 60, 20), ...gate(104, 30, 20), ...gate(136, 62, 22)],
    streams: [up(72, 14, rows(3, 4, 0.1)), down(108, 14, rows(3, 4, 0.1))],
  },
  // The closer one goes round it, the further it throws
  {
    id: 'slingshot', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 72 }, sling: true,
    planets: [{ x: 16, y: 20, size: 2.5, field: 14 }, { x: 60, y: 45, size: 4, field: 27, pull: 6 }, { x: 136, y: 24, size: 2.5, field: 12 }],
    walls: [{ x0: 60, y0: -2, x1: 60, y1: 14 }, { x0: 60, y0: 76, x1: 60, y1: 92 }],
    streams: [down(96, 8, rows(3, 7, 0.1)), up(103, 8, rows(3, 7, 0.1)), down(110, 8, rows(3, 7, 0.1))],
  },
  // It brings the dark along
  {
    id: 'eclipse', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 24 }, dark: 'hunter', hunter: { x: 138, y: 72, speed: 17 },
    planets: [{ x: 18, y: 62, size: 2.5, field: 14 }, { x: 56, y: 28, size: 2.5, field: 14 }, { x: 94, y: 62, size: 2.5, field: 14 }, { x: 131, y: 28, size: 2.5, field: 12 }],
    walls: [...gate(37, 45, 22), ...gate(75, 45, 22), ...gate(113, 45, 22)],
    streams: [down(41, 11, rows(3, 5, 0.1)), up(79, 11, rows(3, 5, 0.1)), down(117, 11, rows(3, 5, 0.1))],
  },
  // Both ends shine, and what lies between them one does not see
  {
    id: 'nightway', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 24 }, dark: true,
    planets: [{ x: 16, y: 28, size: 2.5, field: 13 }, { x: 70, y: 66, size: 2.5, field: 14 }, { x: 118, y: 62, size: 2.5, field: 14 }],
    holes: [{ x: 30, y: 74 }, { x: 64, y: 24 }, { x: 84, y: 20 }, { x: 110, y: 22 }],
    walls: [full(45), full(97), ...gate(134, 50, 22)], streams: [up(56, 14, rows(3, 4, 0.1)), up(129, 14, rows(3, 4, 0.1))],
  },
  // One after the other, and from shade to shade
  {
    id: 'wind', rings: 0, start: { radius: 9, spin: 1 }, goal: { x: 149, y: 70 },
    planets: [{ x: 14, y: 62, size: 2.5, field: 11 }, { x: 46, y: 76, size: 2.5, field: 11 }, { x: 80, y: 14, size: 2.5, field: 11 }, { x: 114, y: 76, size: 2.5, field: 11 }, { x: 46, y: 36, size: 2.5, field: 0, kind: 'sun' }, { x: 80, y: 54, size: 2.5, field: 0, kind: 'sun' }, { x: 114, y: 36, size: 2.5, field: 0, kind: 'sun' }],
    walls: [{ x0: 38, y0: 62, x1: 54, y1: 62 }, { x0: 72, y0: 28, x1: 88, y1: 28 }, { x0: 106, y0: 62, x1: 122, y1: 62 }],
    flares: [{ planet: 4, reach: 30, seconds: 3.4, at: 0 }, { planet: 5, reach: 30, seconds: 3.4, at: 0.66 }, { planet: 6, reach: 30, seconds: 3.4, at: 0.33 }],
    streams: [down(63, 14, rows(3, 5, 0.1)), up(97, 14, rows(3, 5, 0.1)), down(131, 14, rows(3, 5, 0.1))],
  },
  // The star falls into itself. Once around each of the three holds the sky up for a moment, and then the star is the way out.
  {
    id: 'collapse', rings: 0, start: { radius: 8, spin: 1 }, goal: { x: 80, y: 45 },
    planets: [{ x: 24, y: 45, size: 2.5, field: 11 }, { x: 52, y: 20, size: 2.5, field: 11 }, { x: 118, y: 45, size: 2.5, field: 11 }, { x: 52, y: 70, size: 2.5, field: 11 }],
    collapse: { marks: [1, 2, 3], speeds: [0.036, 0.046, 0.058], back: 0.13 }, flares: [{ reach: 26, seconds: 6, at: 0, from: 1, until: 2 }, { reach: 30, seconds: 4.5, at: 0, from: 2, until: 3 }],
    walls: [{ x0: 66, y0: 30, x1: 72, y1: 24 }, { x0: 66, y0: 60, x1: 72, y1: 66 }],
  },
];

export const levelOf = (id: string): Level | undefined => LEVELS.find((l) => l.id === id);

/** What of a level lies in a sky of this shape */
export interface Laid { level: Level; goal: { x: number; y: number }; walls: readonly Wall[]; /** With the barrier */ shut: readonly Wall[]; streams: readonly Stream[]; fragments: readonly { x: number; y: number }[]; ends: readonly End[]; /** Where the one of the door lies then */ there: Mouth | null; /** The way of the snake, a place for every STEP of it. jump: here it has just come out of this end. */ way: readonly Link[]; /** So many things have to be found or caught before the goal opens */ needs: number; wheels: readonly Wheel[]; turnstiles: readonly Turnstile[]; beams: NonNullable<Level['beams']>; cushions: readonly { x: number; y: number; r: number }[]; /** Of the balls */ places: readonly Mouth[]; switches: readonly Mouth[]; grates: readonly Wall[]; flares: readonly Flare[]; /** Planets that one has to go around */ marks: readonly number[] }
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
  const { beams = [], clock } = level, ends = (level.holes ?? []).map((e): End => ({ ...spot(e), ...(e.path && { path: { ...e.path, x: e.path.x * wide, y: e.path.y * high } }) })), { door, snake } = level;
  const laid: Laid = {
    level, goal: spot(level.goal), walls, shut: level.barrier || level.lock ? [...walls, lay((level.barrier ?? level.lock)!.wall)] : walls, cushions: (level.cushions ?? []).map(spot), places: (level.balls ?? []).map(({ x, y }) => spot({ x, y })), switches: (level.lock?.switches ?? []).map(spot), grates: (level.grates ?? []).map(lay), streams: (level.streams ?? []).map(lay), fragments: (level.fragments ?? []).map(spot),
    ends, there: door ? spot(door.to) : null, way: snake ? wayOf(snake.way.map((part) => part.map(([x, y]) => spot({ x, y }))), ends) : [], flares: level.flares ?? [], marks: level.clock?.marks ?? level.collapse?.marks ?? [], needs: level.collapse ? level.collapse.marks.length : level.colossus ? level.colossus.speeds.length : clock ? clock.marks.length : snake ? snake.speeds.length : (level.fragments ?? []).length,
    wheels: (level.wheels ?? []).map(spot), turnstiles: (level.turnstiles ?? []).map(spot), beams,
  };
  last = { id, width, height, laid };
  return laid;
}
