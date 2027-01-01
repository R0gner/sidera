/** How one circles: once around a planet, or in an eight around two of them. Computer players look ahead with the same. */
import { atan2, hypot } from './math.ts';
import { EIGHT, RATE, STAR } from './numbers.ts';
import type { Planet, Star } from './types.ts';

const TURN = Math.PI * 2;
export type Orbit = Pick<Star, 'hold' | 'radius' | 'angle' | 'spin'>;

export const quickOf = (p: Pick<Planet, 'quick'>): number => STAR.speed * (p.quick ?? 1);
/** How quickly whoever holds on gets farther out, to the circle of an eight. Lengths in a second. */
export function glideOf(radius: number, { eight }: Pick<Planet, 'eight'>): number {
  const left = eight ? eight.radius - radius : 0;
  return Math.sign(left) * Math.min(EIGHT.most, Math.sqrt(2 * EIGHT.slows * Math.abs(left)));
}
export const eightOf = (planets: readonly Planet[], i: number, other: number): Planet['eight'] => ({ other, radius: hypot(planets[other]!.x - planets[i]!.x, planets[other]!.y - planets[i]!.y) / 2 });

/**
 * On by so many steps. In an eight one glides onto its circle first, and changes over in the middle only when one is exactly on it:
 * there both circles touch, so it has no kink. Whoever is not there yet goes round once more. Returns whether one has changed over.
 */
export function round(o: Orbit, planets: readonly Planet[], steps: number): boolean {
  const p = planets[o.hold]!, { eight } = p, before = o.angle;
  o.radius -= (p.pull * steps) / RATE;
  if (eight) {
    const by = (glideOf(o.radius, p) * steps) / RATE;
    o.radius = Math.abs(eight.radius - o.radius) <= Math.abs(by) ? eight.radius : o.radius + by;
  }
  o.angle += (o.spin * quickOf(p) * steps) / RATE / o.radius;
  if (!eight || o.radius !== eight.radius) return false;
  const q = planets[eight.other]!, middle = atan2(q.y - p.y, q.x - p.x), turns = ((o.spin * (before - middle)) / TURN) % 1, left = -((turns + 1) % 1) + 1, way = (Math.abs(o.angle - before)) / TURN;
  if (left > way || left === 1) return false;
  o.spin = o.spin === 1 ? -1 : 1;
  o.angle = middle + Math.PI + o.spin * (way - left) * TURN;
  o.hold = eight.other;
  return true;
}
