/**
 * The levels of the voyage, as data like the maps: everybody begins on the left, holding on to the first planet, and one of them has to get
 * through the goal. Written down for a sky of 160 x 90. In another shape places move apart or together, sizes stay. What is hostile goes
 * by the step alone, so every try is the same and one can learn it. After a change: npm run levels, which proves that each can be done.
 */
import type { MapPlan } from './maps.ts';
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
}

/** Groups of so many close together, and a gap after each. shift: how far all of them are on their way, as a part of a group. */
const rows = (groups: number, many: number, apart: number, shift = 0): number[] => Array.from({ length: groups * many }, (_, i) => (((Math.floor(i / many) + (i % many) * apart + shift) / groups) % 1));
/** A wall from the top to the bottom with one way through */
const gate = (x: number, y: number, room: number): Wall[] => [{ x0: x, y0: -2, x1: x, y1: y - room / 2 }, { x0: x, y0: y + room / 2, x1: x, y1: 92 }];
const down = (x: number, seconds: number, at: number[]): Stream => ({ x0: x, y0: -3, x1: x, y1: 93, seconds, at }), up = (x: number, seconds: number, at: number[]): Stream => ({ x0: x, y0: 93, x1: x, y1: -3, seconds, at });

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
    walls: [...gate(37, 66, 24), ...gate(75, 24, 24), ...gate(113, 66, 24)],
    streams: [down(33, 14, rows(3, 3, 0.1)), up(71, 14, rows(3, 3, 0.1)), down(109, 14, rows(3, 3, 0.1)), { x0: 60, y0: 88, x1: 163, y1: 88, seconds: 12, at: rows(4, 3, 0.15) }],
  },
];

export const levelOf = (id: string): Level | undefined => LEVELS.find((l) => l.id === id);

/** What of a level lies in a sky of this shape */
export interface Laid { level: Level; goal: { x: number; y: number }; walls: readonly Wall[]; streams: readonly Stream[] }
let last: { id: string; width: number; height: number; laid: Laid } | null = null;
export function laidIn(id: string, { width, height }: Sky): Laid {
  if (last?.id === id && last.width === width && last.height === height) return last.laid;
  const level = levelOf(id) ?? LEVELS[0]!, wide = width / SKY.width, high = height / SKY.height;
  const lay = <W extends Wall>(w: W): W => ({ ...w, x0: w.x0 * wide, y0: w.y0 * high, x1: w.x1 * wide, y1: w.y1 * high });
  const laid = { level, goal: { x: level.goal.x * wide, y: level.goal.y * high }, walls: (level.walls ?? []).map(lay), streams: (level.streams ?? []).map(lay) };
  last = { id, width, height, laid };
  return laid;
}
