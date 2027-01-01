/**
 * The levels of the voyage, as data like the maps: everybody begins on the left, holding on to the first planet, and one of them has to get
 * through the goal. Written down for a sky of 160 x 90. In another shape places move apart or together, sizes stay. What is hostile goes
 * by the step alone, so every try is the same and one can learn it. After a change: npm run levels, which proves that each can be done.
 */
import type { MapPlan, PlanetPlan } from './maps.ts';
import { SKY, type Sky } from './numbers.ts';

/** From one place to another, and a comet bounces off it */
export interface Wall { x0: number; y0: number; x1: number; y1: number }
/** Hostile spheres, one after the other along a line that begins and ends outside of the sky. seconds: for all of it, 0: they stand still. at: where they are on it, 0 to 1. */
export interface Stream extends Wall { seconds: number; at: readonly number[] }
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
];

export const levelOf = (id: string): Level | undefined => LEVELS.find((l) => l.id === id);

/** What of a level lies in a sky of this shape */
export interface Laid { level: Level; goal: { x: number; y: number }; walls: readonly Wall[]; /** With the barrier */ shut: readonly Wall[]; streams: readonly Stream[]; fragments: readonly { x: number; y: number }[] }
let last: { id: string; width: number; height: number; laid: Laid } | null = null;
export function laidIn(id: string, { width, height }: Sky): Laid {
  if (last?.id === id && last.width === width && last.height === height) return last.laid;
  const level = levelOf(id) ?? LEVELS[0]!, wide = width / SKY.width, high = height / SKY.height;
  const lay = <W extends Wall>(w: W): W => ({ ...w, x0: w.x0 * wide, y0: w.y0 * high, x1: w.x1 * wide, y1: w.y1 * high });
  const walls = (level.walls ?? []).map(lay), spot = <S extends { x: number; y: number }>(s: S): S => ({ ...s, x: s.x * wide, y: s.y * high });
  const laid = { level, goal: spot(level.goal), walls, shut: level.barrier ? [...walls, lay(level.barrier.wall)] : walls, streams: (level.streams ?? []).map(lay), fragments: (level.fragments ?? []).map(spot) };
  last = { id, width, height, laid };
  return laid;
}
