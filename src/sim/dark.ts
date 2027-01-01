/**
 * What the last world has of its own: suns that flare up, a beacon that lights the sky for a while, and the sky that closes in. The dark
 * itself is no rule at all: it is a cover in the picture, and whoever plays with closed eyes plays the same game.
 */
import type { Flare, Laid, Wall } from './levels.ts';
import { cos, hypot, sin } from './math.ts';
import { DARK, RATE, STAR } from './numbers.ts';
import { toPlanet, toWall } from './turning.ts';
import { NOBODY, type Planet, type Star, type Trip } from './types.ts';

/** glows: how far it is on its way to the next flare, 0 to 1, and 0 long before it. burns: 1 when it begins, down to 0, and 0 whenever it does nothing. */
export interface FlareNow { x: number; y: number; reach: number; glows: number; burns: number }
export function flareAt(f: Flare, tick: number): { glows: number; burns: number } {
  const all = f.seconds * RATE, now = (((tick + f.at * all) % all) + all) % all, left = all - DARK.burns - now;
  if (left <= 0) return { glows: 0, burns: 1 + left / DARK.burns };
  return { glows: left < DARK.glows ? 1 - left / DARK.glows : 0, burns: 0 };
}
/** All that are there now. Those that wait for a mark begin anew with it, so that nobody is ever hit without having seen it glow. */
export function flaresAt({ flares, goal }: Laid, planets: readonly { x: number; y: number }[], trip: Trip, tick: number): FlareNow[] {
  return flares.filter((f) => f.from === undefined || (trip.got.length >= f.from && trip.got.length < f.until!)).map((f) => { const { x, y } = f.planet === undefined ? goal : planets[f.planet]!; return { x, y, reach: f.reach, ...flareAt(f, f.from === undefined ? tick : tick - trip.since) }; });
}
/** How far the light gets in this direction. Walls and planets give shade. */
export function shines({ x, y, reach }: Pick<FlareNow, 'x' | 'y' | 'reach'>, dx: number, dy: number, walls: readonly Wall[], planets: readonly Planet[]): number {
  let far = reach;
  for (const w of walls) far = Math.min(far, toWall(x, y, dx, dy, w));
  for (const p of planets) if (hypot(p.x - x, p.y - y) > p.size) far = Math.min(far, toPlanet(x, y, dx, dy, p));
  return far;
}
/** The edge of all it reaches, with every shade in it */
export function lightOf(f: Pick<FlareNow, 'x' | 'y' | 'reach'>, walls: readonly Wall[], planets: readonly Planet[], many = 180): [number, number][] {
  return Array.from({ length: many }, (_, i) => { const a = (i / many) * Math.PI * 2, dx = cos(a), dy = sin(a), far = shines(f, dx, dy, walls, planets); return [f.x + dx * far, f.y + dy * far]; });
}
export function burnt(f: FlareNow, star: Star, walls: readonly Wall[], planets: readonly Planet[]): boolean {
  const x = star.x - f.x, y = star.y - f.y, far = hypot(x, y);
  return f.burns > 0 && far < f.reach && shines(f, x / (far || 1), y / (far || 1), walls, planets) >= far;
}
/** How far in the edge of the sky has come, as a part of its half: 0 not at all, 1 to the middle */
export function closes(trip: Trip, { level: { collapse }, needs }: Laid): void {
  if (!collapse || trip.woken === NOBODY) return;
  // With the last mark it opens again. Each one before gives some of it back, softly.
  const isOver = trip.got.length === needs, back = trip.back > 0 || isOver ? DARK.opens / RATE : 0;
  trip.back = Math.max(0, trip.back - back);
  trip.edge = Math.max(0, trip.edge + (back ? -back : collapse.speeds[trip.got.length]! / RATE));
}
export const isOutside = (trip: Trip, { width, height }: { width: number; height: number }, { x, y }: Star): boolean => trip.edge > 0 && (Math.abs(x - width / 2) > (width / 2) * (1 - trip.edge) - STAR.size * 0.85 || Math.abs(y - height / 2) > (height / 2) * (1 - trip.edge) - STAR.size * 0.85);
